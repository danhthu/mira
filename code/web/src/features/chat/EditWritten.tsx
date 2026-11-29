import { useState } from 'react';
import {
  MONEY_FLOW_CELLS,
  TIME_BUCKETS,
  type Intent,
  type MomentKind,
  type MoneyFlowCell,
  type TimeBucket,
} from '@mira/contract';
import { GRAIN_KINDS } from '../../lib/grain';
import { store } from '../../lib/store';
import { shiftWeekday } from '../../lib/reminder';
import { Sheet } from '../../ui/Sheet';
import { locale, t } from '../../i18n';
import { currencySymbol } from '../../lib/currency';
import { parseAmount } from '../../lib/amount';
import { bucketLabel, cellLabel, grainLabel } from './labels';

/**
 * Khay sửa / xoá một mục Mira vừa ghi từ câu chat.
 *
 * Trước 27/11/2026 thẻ kết quả chỉ có Hoàn tác — gỡ CẢ câu. Đọc đúng việc mà sai số
 * ("họp 2 tiếng" thật ra 1 tiếng rưỡi) thì phải gỡ rồi gõ lại, hoặc sang tab Thời gian
 * tìm đúng dòng. Giờ chạm thẻ là mở khay này, sửa và xoá cùng một chỗ.
 *
 * Trả về ý ĐÃ SỬA để thẻ trong khung chat vẽ lại đúng số mới, hoặc `null` khi đã xoá.
 */
export function EditWritten({
  y,
  id,
  onClose,
  onDone,
}: {
  readonly y: Intent | null;
  readonly id: string | null;
  readonly onClose: () => void;
  readonly onDone: (moi: Intent | null) => void;
}) {
  const open = y !== null && id !== null;
  return (
    <Sheet open={open} headline={y === null ? '' : tieuDe(y)} onClose={onClose}>
      {/* key: đổi mục là dựng lại ô nhập, không mang số của mục trước sang. */}
      {open && <Body key={id} y={y} id={id} onDone={onDone} />}
    </Sheet>
  );
}

function tieuDe(y: Intent): string {
  if (y.kind === 'time') return t('chat.editTime');
  if (y.kind === 'money') return t('chat.editMoney');
  if (y.kind === 'grain') return t('chat.editGrain');
  if (y.kind === 'reminder') return t('chat.reminder');
  return '';
}

/** "60.000", "60k", "1,2m", "1tr2" → số tiền. Không đọc được thì NaN. Xem `lib/amount.ts`. */
export const docTien = parseAmount;

const nhom = (n: number): string => n.toLocaleString(locale());

function Body({
  y,
  id,
  onDone,
}: {
  readonly y: Intent;
  readonly id: string;
  readonly onDone: (moi: Intent | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [hoiXoa, setHoiXoa] = useState(false);

  // Giờ
  const [gio, setGio] = useState(
    y.kind === 'time' ? (y.minutes / 60).toFixed(2).replace(/\.?0+$/, '') : '',
  );
  const [bucket, setBucket] = useState<TimeBucket>(y.kind === 'time' ? y.bucket : 'personal');
  const [ten, setTen] = useState(y.kind === 'time' ? y.name : '');
  // Tiền
  const [tien, setTien] = useState(y.kind === 'money' ? nhom(y.vnd) : '');
  const [cell, setCell] = useState<MoneyFlowCell>(
    y.kind === 'money' && (MONEY_FLOW_CELLS as readonly string[]).includes(y.cell)
      ? (y.cell as MoneyFlowCell)
      : 'monthlyExpense',
  );
  // Hạt
  const [chu, setChu] = useState(y.kind === 'grain' ? (y.text ?? '') : '');
  const [loaiHat, setLoaiHat] = useState<MomentKind>(y.kind === 'grain' ? y.grain : 'candy');

  const phut = Math.round(Number(gio.replace(',', '.')) * 60);
  const vnd = docTien(tien);

  let hopLe = true;
  let moi: Intent = y;
  if (y.kind === 'time') {
    hopLe = Number.isInteger(phut) && phut > 0 && phut <= 1440;
    moi = { ...y, minutes: phut, bucket, name: ten.trim() || y.name, bucketGuessed: false };
  } else if (y.kind === 'money') {
    hopLe = Number.isFinite(vnd) && vnd > 0;
    moi = { ...y, vnd, cell };
  } else if (y.kind === 'grain') {
    moi = { ...y, text: chu.trim(), grain: loaiHat };
  }

  async function chay(viec: () => Promise<void>, ketQua: Intent | null): Promise<void> {
    setBusy(true);
    setLoi(null);
    try {
      await viec();
      onDone(ketQua);
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setBusy(false);
    }
  }

  function luu(): void {
    if (y.kind === 'time' && moi.kind === 'time') {
      void chay(
        () =>
          store
            .updateTimeEntry(id, {
              minutes: moi.minutes,
              bucket: moi.bucket,
              // Có danh mục thì tên là tên danh mục, ghi chú để trống như lúc ghi.
              ...(y.categoryId === null ? { note: moi.name } : {}),
            })
            .then(() => undefined),
        moi,
      );
    } else if (y.kind === 'money' && moi.kind === 'money') {
      void chay(
        () =>
          store
            .updateMoneyEntry(id, {
              amount: moi.vnd,
              cell: moi.cell as MoneyFlowCell,
              // Đổi ô thì danh mục cũ (thuộc ô cũ) không còn đúng nữa.
              ...(moi.cell !== y.cell ? { categoryId: null } : {}),
            })
            .then(() => undefined),
        moi,
      );
    } else if (y.kind === 'grain' && moi.kind === 'grain') {
      void chay(
        () =>
          store
            .updateMoment(id, { text: moi.text === '' ? null : moi.text, kind: moi.grain })
            .then(() => undefined),
        moi,
      );
    }
  }

  function xoa(): void {
    void chay(async () => {
      if (y.kind === 'time') await store.deleteTimeEntry(id);
      else if (y.kind === 'money') await store.deleteMoneyEntry(id);
      else if (y.kind === 'grain') await store.deleteMoment(id);
      else if (y.kind === 'reminder') await store.deleteReminder(id);
    }, null);
  }

  return (
    <div className="suaghi">
      {y.kind === 'time' && (
        <>
          <div className="pills pills--small" style={{ flexWrap: 'wrap' }}>
            {TIME_BUCKETS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={bucket === b}
                onClick={() => setBucket(b)}
              >
                {bucketLabel(b)}
              </button>
            ))}
          </div>
          {y.categoryId === null && (
            <input
              className="edit__text"
              value={ten}
              onChange={(e) => setTen(e.target.value)}
              aria-label={t('chat.taskName')}
            />
          )}
          <div className="edit__row" style={{ marginTop: 10 }}>
            <input
              value={gio}
              onChange={(e) => setGio(e.target.value)}
              inputMode="decimal"
              aria-label={t('common.hours')}
            />
            <span className="sm">{t('chat.hoursUnit')}</span>
          </div>
          {!hopLe && <p className="empty">{t('chat.hoursInvalid')}</p>}
        </>
      )}

      {y.kind === 'money' && (
        <>
          <div className="pills pills--small" style={{ flexWrap: 'wrap' }}>
            {MONEY_FLOW_CELLS.map((c) => (
              <button key={c} type="button" aria-pressed={cell === c} onClick={() => setCell(c)}>
                {cellLabel(c)}
              </button>
            ))}
          </div>
          <div className="edit__row" style={{ marginTop: 10 }}>
            <input
              value={tien}
              onChange={(e) => setTien(e.target.value)}
              inputMode="text"
              aria-label={t('common.amount')}
              style={{ width: 160 }}
            />
            <span className="sm">{t('chat.amountHint', { cur: currencySymbol() })}</span>
          </div>
          {!hopLe && <p className="empty">{t('chat.amountInvalid')}</p>}
        </>
      )}

      {y.kind === 'grain' && (
        <>
          <div className="pills pills--wrap">
            {GRAIN_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={loaiHat === k}
                onClick={() => setLoaiHat(k)}
              >
                {grainLabel(k)}
              </button>
            ))}
          </div>
          <input
            className="edit__text"
            value={chu}
            onChange={(e) => setChu(e.target.value)}
            aria-label={t('chat.grainText')}
          />
        </>
      )}

      {y.kind === 'reminder' && (
        <p className="sm" style={{ lineHeight: 1.55 }}>
          {y.text === null
            ? t('chat.reminderInfo', { at: y.at, days: shiftWeekday(y.days) })
            : t('chat.reminderInfoText', { at: y.at, days: shiftWeekday(y.days), text: y.text })}
        </p>
      )}

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)' }}>
          {loi}
        </p>
      )}

      <div className="suaghi__chan">
        {hoiXoa ? (
          <>
            <button type="button" className="edit__delete" disabled={busy} onClick={xoa}>
              {busy ? t('chat.deleting') : t('chat.deleteForGood')}
            </button>
            <button type="button" className="edit__cancel" onClick={() => setHoiXoa(false)}>
              {t('chat.nevermind')}
            </button>
          </>
        ) : (
          <button type="button" className="edit__openDelete" onClick={() => setHoiXoa(true)}>
            {t('chat.deleteThis')}
          </button>
        )}
        {y.kind !== 'reminder' && !hoiXoa && (
          <button type="button" className="edit__save" disabled={!hopLe || busy} onClick={luu}>
            {busy ? t('common.saving') : t('common.save')}
          </button>
        )}
      </div>
    </div>
  );
}
