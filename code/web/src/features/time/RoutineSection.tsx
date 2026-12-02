import { useState } from 'react';
import {
  ROUTINE_CAP,
  TIME_BUCKETS,
  type Routine,
  type RoutineDay,
  type TimeBucket,
} from '@mira/contract';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { minutes as fmtMinutes } from '../../lib/format';
import { GOLDEN_HOURS } from '../../lib/features';
import { weekdayShort } from '../../lib/date';
import { t } from '../../i18n';
import { bucketLabel } from './bucketLabel';

/**
 * Nếp: khai một luật thay vì gõ lại mỗi ngày.
 *
 * MẶC ĐỊNH LÀ ĐÃ LÀM. App thói quen thường bắt tick để xác nhận; ở đây việc đã khai là
 * nếp thì coi như đã làm, người dùng chỉ động tay khi **không** làm. Giảm ma sát ghi là
 * đòn bẩy +39%, và cách giảm mạnh nhất là bỏ hẳn thao tác cho trường hợp thường gặp.
 *
 * Mira chỉ sinh bù tối đa bảy ngày gần nhất. Vắng lâu hơn thì quãng đó để trống, vì để
 * trống là thật còn điền bừa là nói dối.
 */
// Khoá '1'…'7' là thứ hai…chủ nhật; tên viết tắt lấy theo ngôn ngữ (thứ hai = 0).
const THU = ['1', '2', '3', '4', '5', '6', '7'].map((k, i) => ({ k, n: weekdayShort(i) }));

export function RoutineSection({
  nep,
  ngay,
  homNay,
  onChanged,
}: {
  readonly nep: readonly Routine[];
  readonly ngay: readonly RoutineDay[];
  readonly homNay: string;
  readonly onChanged: () => void;
}) {
  const ofToday = ngay.filter((x) => x.date === homNay);
  const previous = ngay.filter((x) => x.date !== homNay && x.state === 'da-ghi');

  return (
    <>
      {ofToday.length > 0 && (
        <div className="card">
          <div className="label">{t('time.todayByRoutine')}</div>
          <p className="sm" style={{ marginTop: 6, lineHeight: 1.5 }}>
            {ofToday.every((x) => x.state === 'bo-qua')
              ? t('time.allSkipped')
              : t('time.prefilled')}
          </p>
          {ofToday.map((x) => (
            <DayRow key={x.routineId} x={x} onChanged={onChanged} />
          ))}
        </div>
      )}

      {previous.length > 0 && (
        <p className="empty">{t('time.backfilled', { n: previous.length })}</p>
      )}

      <div className="card">
        <div className="row">
          <div className="label">{t('time.activeRoutines')}</div>
          <div className="sm">
            {nep.length}/{ROUTINE_CAP}
          </div>
        </div>

        {nep.length === 0 ? (
          <p className="empty" style={{ marginTop: 8 }}>
            {t('time.noRoutines')}
          </p>
        ) : (
          nep.map((n) => <RoutineRow2 key={n.id} n={n} onChanged={onChanged} />)
        )}

        {nep.length < ROUTINE_CAP && <AddRoutine onDone={onChanged} />}
      </div>
    </>
  );
}

function DayRow({ x, onChanged }: { readonly x: RoutineDay; readonly onChanged: () => void }) {
  const [busy, setDangChay] = useState(false);
  const boQua = x.state === 'bo-qua';

  const bam = (): void => {
    setDangChay(true);
    track('habit_checked', { kind: boQua ? 'unskip' : 'skip' });
    const viec = boQua
      ? store.unskipRoutineDay(x.routineId, x.date)
      : store.skipRoutineDay(x.routineId, x.date);
    void viec.finally(() => {
      setDangChay(false);
      onChanged();
    });
  };

  return (
    <div className="nep-ngay">
      <span className={boQua ? 'nep-ngay__t is-bo' : 'nep-ngay__t'}>
        {x.title} · {fmtMinutes(x.minutes)}
      </span>
      <button type="button" disabled={busy} onClick={bam}>
        {boQua ? t('time.undoSkip') : t('time.skip')}
      </button>
    </div>
  );
}

function RoutineRow2({ n, onChanged }: { readonly n: Routine; readonly onChanged: () => void }) {
  const [confirming, setChac] = useState(false);

  return (
    <div className="nep-dong">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600 }}>{n.title}</div>
        <div className="sm" style={{ marginTop: 2 }}>
          {bucketLabel(n.bucket)} · {fmtMinutes(n.minutes)} · {weekdayLabel(n.days)}
          {GOLDEN_HOURS && n.golden ? ` · ${t('time.goldenLower')}` : ''}
        </div>
      </div>
      {confirming ? (
        <>
          <button type="button" className="edit__cancel" onClick={() => setChac(false)}>
            {t('time.notNow')}
          </button>
          <button
            type="button"
            className="edit__delete"
            onClick={() => void store.endRoutine(n.id).then(onChanged)}
          >
            {t('time.stop')}
          </button>
        </>
      ) : (
        <button type="button" className="edit__openDelete" onClick={() => setChac(true)}>
          {t('time.stop')}
        </button>
      )}
    </div>
  );
}

function AddRoutine({ onDone }: { readonly onDone: () => void }) {
  const [open, setMo] = useState(false);
  const [title, setTitle] = useState('');
  const [bucket, setBucket] = useState<TimeBucket>('personal');
  const [gio, setGio] = useState('0.5');
  const [days, setDays] = useState('1234567');
  const [golden, setGolden] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [busy, setDangChay] = useState(false);

  const phut = Math.round(Number(gio.replace(',', '.')) * 60);
  const hopLe = title.trim() !== '' && Number.isInteger(phut) && phut > 0 && days !== '';

  async function tao(): Promise<void> {
    setDangChay(true);
    setLoi(null);
    try {
      await store.createRoutine({ title: title.trim(), bucket, minutes: phut, golden, days });
      setTitle('');
      setMo(false);
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('time.createRoutineFailed'));
    } finally {
      setDangChay(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="nep-them" onClick={() => setMo(true)}>
        {t('time.addRoutine')}
      </button>
    );
  }

  return (
    <div className="edit" style={{ marginTop: 12 }}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t('time.routinePlaceholder')}
        style={o}
      />

      <div className="pills" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        {TIME_BUCKETS.map((b) => (
          <button key={b} type="button" aria-pressed={bucket === b} onClick={() => setBucket(b)}>
            {bucketLabel(b)}
          </button>
        ))}
      </div>

      <div className="nep-thu">
        {THU.map((d) => {
          const on = days.includes(d.k);
          return (
            <button
              key={d.k}
              type="button"
              aria-pressed={on}
              className={on ? 'is-on' : undefined}
              onClick={() =>
                setDays(
                  on
                    ? days
                        .split('')
                        .filter((x) => x !== d.k)
                        .join('')
                    : [...days.split(''), d.k].sort().join(''),
                )
              }
            >
              {d.n}
            </button>
          );
        })}
      </div>

      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          value={gio}
          onChange={(e) => setGio(e.target.value)}
          inputMode="decimal"
          aria-label={t('common.hours')}
        />
        <span className="sm">{t('time.hoursEach')}</span>
        <button
          type="button"
          className="edit__save"
          disabled={!hopLe || busy}
          onClick={() => void tao()}
        >
          {t('time.declare')}
        </button>
      </div>

      {bucket === 'family' && (
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 10,
            fontSize: 'var(--fs-md)',
          }}
        >
          <input type="checkbox" checked={golden} onChange={(e) => setGolden(e.target.checked)} />
          {t('time.goldenCheck')}
        </label>
      )}

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {loi}
        </p>
      )}

      <button type="button" className="edit__openDelete" onClick={() => setMo(false)}>
        {t('time.notNow')}
      </button>
    </div>
  );
}

const o = {
  width: '100%',
  background: 'var(--surface)',
  border: '1.5px solid #d7dfe9',
  borderRadius: 12,
  padding: '10px 13px',
  fontSize: 'var(--fs-lg)',
} as const;

/** "1234567" → "mỗi ngày", "12345" → "T2–T6", còn lại liệt kê. */
function weekdayLabel(days: string): string {
  if (days === '1234567') return t('time.everyDay');
  if (days === '12345') return `${weekdayShort(0)}–${weekdayShort(4)}`;
  if (days === '67') return t('time.weekend');
  return days
    .split('')
    .map((k) => THU.find((d) => d.k === k)?.n ?? k)
    .join(' ');
}
