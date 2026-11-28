import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MONEY_CELL_LABEL_VI, type MoneyMonth } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { monthOf, today } from '../../lib/date';
import { vnd } from '../../lib/format';
import { finScore, totalAssets, totalDebt } from '../../lib/finScore';

/** YYYY-MM lùi một tháng. */
function thangTruoc(t: string): string {
  const [y, m] = t.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 2, 1)).toISOString().slice(0, 7);
}

const TAI_SAN = [
  { key: 'realEstate', color: 'var(--tile-asset1)' },
  { key: 'financialAssets', color: 'var(--tile-invest)' },
  { key: 'cashSavings', color: 'var(--tile-asset3)' },
] as const;

const NO = [
  { key: 'longTermDebt', color: 'var(--tile-waste)' },
  { key: 'shortTermDebt', color: 'var(--tile-debt)' },
] as const;

type CoCau = (typeof TAI_SAN)[number]['key'] | (typeof NO)[number]['key'];

/**
 * Trang Tổng quan tài chính (29/11/2026, theo bản thiết kế Founder gửi): điểm sức khoẻ và
 * bốn phần của nó, tài sản ròng so với tháng trước, tổng tài sản và tổng nợ, rồi cơ cấu
 * từng bên. Năm ô cơ cấu nhập ngay ở cuối trang.
 */
export function FinOverviewScreen() {
  const [q] = useSearchParams();
  const month = q.get('thang') ?? monthOf(today());
  const state = useAsync(async () => {
    const [nay, truoc] = await Promise.all([
      store.getMoney(month),
      store.getMoney(thangTruoc(month)).catch(() => null),
    ]);
    return { nay: nay.month, truoc: truoc?.month ?? null };
  }, [month]);
  const [sua, setSua] = useState(false);

  const row = state.data?.nay ?? null;
  const truoc = state.data?.truoc ?? null;
  const s = finScore(row);
  const ts = totalAssets(row);
  const no = totalDebt(row);
  const tang =
    row?.netWorth != null && truoc?.netWorth != null ? row.netWorth - truoc.netWorth : null;

  return (
    <div className="screen-body">
      <Link to="/tai-chinh" className="sm">
        ‹ Tài chính
      </Link>
      <div className="title">Tổng quan tài chính</div>
      <div className="sm" style={{ marginTop: -6 }}>
        Tháng {Number(month.slice(5))}/{month.slice(0, 4)}
      </div>

      {/* Điểm và bốn phần của nó: con số nào cũng phải chỉ ra được nó đến từ đâu. */}
      <div className="card tq-diem">
        <div className="label">Sức khoẻ tài chính</div>
        <div className="tq-diem__so">
          <b>{s.score ?? '—'}</b>
          <span>/100 · {s.label}</span>
        </div>
        {s.parts.map((p) => (
          <div className="tq-diem__phan" key={p.key}>
            <div className="tq-diem__dong">
              <span>{p.ten}</span>
              <b>{p.diem === null ? '—' : `${Math.round(p.diem)}/${p.max}`}</b>
            </div>
            <div className="bar" style={{ height: 6 }}>
              <i
                style={{
                  width: `${p.diem === null ? 0 : Math.round((p.diem * 100) / p.max)}%`,
                  background: 'var(--family-ink)',
                }}
              />
            </div>
            <div className="sm">{p.chu}</div>
          </div>
        ))}
      </div>

      <div className="tq-rong">
        <div className="tq-rong__nhan">Tài sản ròng</div>
        <b>{vnd(row?.netWorth ?? null)}</b>
        {tang !== null && (
          <span>
            {tang >= 0 ? '↗ Tăng' : '↘ Giảm'} {vnd(Math.abs(tang))} so với tháng trước
          </span>
        )}
      </div>

      <div className="grid2">
        <div className="card tq-o">
          <div className="tq-o__nhan">Tổng tài sản</div>
          <b>{vnd(ts)}</b>
          <span>{ts === null ? 'Chưa khai' : 'Ba loại cộng lại'}</span>
        </div>
        <div className="card tq-o">
          <div className="tq-o__nhan">Tổng nợ</div>
          <b style={{ color: 'var(--waste-ink)' }}>{vnd(no)}</b>
          <span>
            {ts !== null && ts > 0 && no !== null
              ? `${Math.round((no * 100) / ts)}% tổng tài sản`
              : 'Chưa khai'}
          </span>
        </div>
      </div>

      <CoCauCard ten="Cơ cấu tài sản" row={row} dong={TAI_SAN} tong={ts} />
      <CoCauCard ten="Cơ cấu nợ" row={row} dong={NO} tong={no} />

      {sua ? (
        <SuaCoCau
          month={month}
          row={row}
          onDone={() => {
            setSua(false);
            state.reload();
          }}
        />
      ) : (
        <button type="button" className="nhac__them tq-sua" onClick={() => setSua(true)}>
          Sửa tài sản và nợ tháng này
        </button>
      )}
    </div>
  );
}

function CoCauCard({
  ten,
  row,
  dong,
  tong,
}: {
  readonly ten: string;
  readonly row: MoneyMonth | null;
  readonly dong: readonly { readonly key: CoCau; readonly color: string }[];
  readonly tong: number | null;
}) {
  const co = dong.filter((d) => (row?.[d.key] ?? 0) > 0);
  return (
    <div className="card tq-cc">
      <div className="label">{ten}</div>
      {co.length === 0 || tong === null || tong <= 0 ? (
        <p className="empty">Chưa khai. Bấm "Sửa tài sản và nợ" ở dưới.</p>
      ) : (
        <>
          <div className="tq-cc__thanh">
            {co.map((d) => (
              <i key={d.key} style={{ flexGrow: row?.[d.key] ?? 0, background: d.color }} />
            ))}
          </div>
          {co.map((d) => (
            <div className="tq-cc__dong" key={d.key}>
              <i style={{ background: d.color }} />
              <span>{MONEY_CELL_LABEL_VI[d.key]}</span>
              <b>
                {vnd(row?.[d.key] ?? 0)} · {Math.round(((row?.[d.key] ?? 0) * 100) / tong)}%
              </b>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/** "7.500.000.000" khi gõ, để khỏi đếm số 0. */
const nhom = (s: string) => s.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function SuaCoCau({
  month,
  row,
  onDone,
}: {
  readonly month: string;
  readonly row: MoneyMonth | null;
  readonly onDone: () => void;
}) {
  const keys: readonly CoCau[] = [...TAI_SAN, ...NO].map((d) => d.key);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(keys.map((k) => [k, row?.[k] == null ? '' : String(row[k])])),
  );
  const [dang, setDang] = useState(false);

  async function luu(): Promise<void> {
    setDang(true);
    try {
      // Ô trống là chưa khai (null), không phải số 0.
      const patch = Object.fromEntries(
        keys.map((k) => {
          const so = (draft[k] ?? '').replace(/\D/g, '');
          return [k, so === '' ? null : Number(so)];
        }),
      );
      await store.saveMoney(month, patch);
      onDone();
    } finally {
      setDang(false);
    }
  }

  return (
    <div className="card">
      <div className="label">Tài sản và nợ, cuối tháng</div>
      <p className="sm" style={{ lineHeight: 1.5 }}>
        Ảnh chụp, không cộng dồn: con số sau thay con số trước. Có cơ cấu thì tài sản ròng và dư nợ
        tự tính từ đây.
      </p>
      <div className="money-table money-table--sheet">
        {keys.map((k) => (
          <div className="money-row" key={k}>
            <label htmlFor={`cc-${k}`}>
              <b>{MONEY_CELL_LABEL_VI[k]}</b>
            </label>
            <input
              id={`cc-${k}`}
              value={nhom(draft[k] ?? '')}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value.replace(/\D/g, '') })}
              inputMode="numeric"
              placeholder="—"
              className="money-input"
            />
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end', gap: 8 }}>
        <button type="button" className="edit__cancel" onClick={onDone} disabled={dang}>
          Huỷ
        </button>
        <button type="button" className="edit__save" onClick={() => void luu()} disabled={dang}>
          {dang ? 'Đang lưu…' : 'Lưu'}
        </button>
      </div>
    </div>
  );
}
