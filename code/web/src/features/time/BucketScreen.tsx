import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TIME_BUCKETS, type Category, type TimeEntry } from '@mira/contract';
import { t } from '../../i18n';
import { bucketLabel } from './bucketLabel';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, labelDay, today, weekStartOf } from '../../lib/date';
import { minutes as fmtMinutes, perMille } from '../../lib/format';
import { groupEntries, isGroup, type EntryGroup } from '../../lib/group';
import { catalogOf, longestIn } from '../../lib/timeCatalog';
import { groupByDay } from '../../lib/byDay';
import { CategoryManager } from './CategoryManager';
import { CategoryPicker } from './CategoryPicker';
import { Dong, GroupRow } from './EntryRow';
import { BUCKET_FILL, BUCKET_ICON } from '../../lib/bucketColors';
import { GOLDEN_HOURS } from '../../lib/features';
import { timeStyle } from '../../lib/categoryStyle';
import { Icon } from '../../ui/Icon';
import { DayHead } from '../../ui/DayHead';
import { AddButton } from '../../ui/AddButton';
import { Sheet } from '../../ui/Sheet';
import { afterTime } from '../../ui/AlertHost';

const MAU = BUCKET_FILL;

/** Bốn tuần gần nhất đủ để thấy một nếp, chưa đủ dài để thành biểu đồ phải học cách đọc. */
const WEEK_COUNT = 4;

/**
 * Chi tiết một nhóm việc. Chạm vào lát donut hoặc dòng chú giải thì tới đây.
 *
 * Dựng lại 29/11/2026 theo khuôn chi tiết bên tiền (`MoneyCellScreen`), theo ý Founder:
 *
 *   bốn tuần dạng cột  →  danh mục kèm tổng  →  nếp lặp  →  từng mục theo ngày  →  nút +
 *
 * Mỗi mục mở ra là gán lại được nhóm (lãng phí, cá nhân…) VÀ danh mục, không chỉ số giờ.
 */
export function BucketScreen() {
  const { bucket } = useParams<{ bucket: string }>();
  const group = TIME_BUCKETS.find((b) => b === bucket) ?? null;
  const day = today();
  const tuanNay = weekStartOf(day);
  const tuDau = addDays(tuanNay, -7 * (WEEK_COUNT - 1));
  const [sheetOpen, setSheetOpen] = useState(false);

  const state = useAsync(async () => {
    if (group === null) return null;
    const categories = await store.listCategories();
    const [entries, ...tuan] = await Promise.all([
      store.listTimeEntries(tuDau, addDays(tuanNay, 6)),
      ...Array.from({ length: WEEK_COUNT }, (_, i) =>
        store.weekSummary(addDays(tuanNay, -7 * (WEEK_COUNT - 1 - i))),
      ),
    ]);
    return { entries: entries.filter((e) => e.bucket === group), tuan, categories };
  }, [group, tuanNay]);

  if (group === null) {
    return (
      <div className="screen-body">
        <p className="empty">{t('time.noSuchBucket')}</p>
        <Link to="/thoi-gian" className="sm">
          {t('time.backToTimeScreen')}
        </Link>
      </div>
    );
  }

  const color = MAU[group];
  const allCategories = state.data?.categories ?? [];
  const entries = [...(state.data?.entries ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const tuan = state.data?.tuan ?? [];
  const slice = tuan.map((w) => w.slices.find((s) => s.bucket === group) ?? null);
  const nayLat = slice[slice.length - 1] ?? null;
  const caoNhat = Math.max(1, ...slice.map((s) => s?.minutes ?? 0));

  const total = entries.reduce((t, e) => t + e.minutes, 0);
  const vang = entries.filter((e) => e.golden).reduce((t, e) => t + e.minutes, 0);
  const dungNhat = Math.max(1, ...entries.map((e) => e.minutes));

  // Nếp lặp gom thành một dòng; mục lẻ xếp theo ngày như bên tiền.
  const gom = groupEntries(entries);
  const nep = gom.filter(isGroup) as EntryGroup[];
  const le = gom.filter((x): x is TimeEntry => !isGroup(x));

  // Danh mục trong bốn tuần, có thanh tỉ lệ: ở đây người ta đang so bên trong một nhóm.
  const rows = catalogOf(entries, allCategories)[0]?.rows ?? [];
  const longest = longestIn(rows);

  // Tra cả danh mục đã cất: mục giờ cũ vẫn trỏ về nó và vẫn phải đọc được tên.
  const theoId = new Map(allCategories.map((d) => [d.id, d]));
  const categoryOf = (id: string | null): Category | null =>
    id === null ? null : (theoId.get(id) ?? null);

  return (
    <div className="screen-body">
      <div className="row">
        <div className="title">{bucketLabel(group)}</div>
        <Link to="/thoi-gian" className="sm">
          {t('time.backToTime')}
        </Link>
      </div>

      <div className="card">
        <div className="big" style={{ color }}>
          {nayLat === null ? '—' : fmtMinutes(nayLat.minutes)}
        </div>
        <div className="sm" style={{ marginTop: 4 }}>
          {t('time.thisWeekShare', {
            pct: nayLat === null ? '—' : perMille(nayLat.perMille),
          })}
        </div>

        <div className="bars" style={{ marginTop: 16 }}>
          {slice.map((s, i) => {
            const last = i === slice.length - 1;
            return (
              <div className="bars__i" key={i}>
                <span
                  style={{
                    height: `${Math.round(((s?.minutes ?? 0) * 100) / caoNhat)}%`,
                    background: last ? color : '#cfd7e2',
                  }}
                />
                <b className={last ? 'is-on' : undefined}>
                  {s === null || s.minutes === 0 ? '—' : fmtMinutes(s.minutes)}
                </b>
                <span className="bars__label">
                  {last ? t('time.thisWeekLower') : t('time.weeksAgo', { n: WEEK_COUNT - 1 - i })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {GOLDEN_HOURS && group === 'family' && vang > 0 && (
        <div className="card">
          <div className="label">{t('time.goldenFourWeeks')}</div>
          <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, marginTop: 10 }}>
            {t('time.goldenOf', { golden: fmtMinutes(vang), total: fmtMinutes(total) })}
          </div>
          <div className="sm" style={{ marginTop: 6 }}>
            {t('time.goldenExplain')}
          </div>
        </div>
      )}

      <CategoryManager
        bucket={group}
        categories={allCategories.filter((d) => d.bucket === group)}
        onChanged={state.reload}
      />

      {rows.length > 0 && (
        <div className="card">
          <div className="label">{t('time.catsFourWeeks')}</div>
          {rows.map((r) => {
            const kieu = timeStyle(
              allCategories.find((c) => c.id === r.categoryId),
              group,
              BUCKET_ICON[group],
            );
            return (
              <div className="cat-row" key={r.categoryId ?? ''}>
                <div className="cat-row__icon" style={{ color: kieu.color }}>
                  <Icon name={kieu.icon} size={19} />
                </div>
                <div className="cat-row__giua">
                  <div className="row" style={{ alignItems: 'baseline' }}>
                    <div className="cat-row__name">{r.name}</div>
                    <b style={{ color, marginLeft: 'auto' }}>{fmtMinutes(r.total)}</b>
                  </div>
                  <div className="bar" style={{ marginTop: 6 }}>
                    <i
                      style={{
                        width: `${Math.round((r.total * 100) / longest)}%`,
                        background: color,
                      }}
                    />
                  </div>
                  <div className="sm" style={{ marginTop: 5 }}>
                    {t('time.catStats', {
                      n: r.count,
                      avg: fmtMinutes(Math.round(r.total / r.count)),
                      day: labelDay(r.lastDate),
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {state.loading && state.data === null && <p className="empty">{t('time.fetching')}</p>}

      {!state.loading && entries.length === 0 && <p className="empty">{t('time.bucketEmpty')}</p>}

      {nep.length > 0 && (
        <>
          <div className="row" style={{ marginTop: 6 }}>
            <div className="label">{t('time.recurring')}</div>
            <div className="sm">{t('time.openToEdit')}</div>
          </div>
          <div className="list">
            {nep.map((x) => (
              <GroupRow
                key={`${x.bucket}|${x.categoryId ?? x.note}|${x.golden}`}
                group={x}
                color={color}
                dungNhat={dungNhat}
                onChanged={state.reload}
                categoryOf={categoryOf}
                categories={allCategories}
              />
            ))}
          </div>
        </>
      )}

      {le.length > 0 && (
        <>
          <div className="row" style={{ marginTop: 6 }}>
            <div className="label">{t('time.entriesFourWeeks')}</div>
            <div className="sm">{t('time.itemsCount', { n: le.length })}</div>
          </div>
          <div className="list">
            {groupByDay(le, (e) => e.minutes).map((ng) => (
              <div key={ng.date}>
                <DayHead date={ng.date} total={fmtMinutes(ng.total)} />
                {ng.items.map((e) => (
                  <Dong
                    key={e.id}
                    e={e}
                    color={color}
                    dungNhat={dungNhat}
                    onChanged={state.reload}
                    categoryOf={categoryOf}
                    categories={allCategories}
                    hideDate
                  />
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Ghi thẳng từ đây, khoá sẵn nhóm: người đang xem "Lãng phí" thì muốn ghi lãng phí. */}
      <AddButton
        label={t('time.logBucketToday', { bucket: bucketLabel(group).toLowerCase() })}
        onPress={() => setSheetOpen(true)}
      />
      <Sheet
        open={sheetOpen}
        headline={`${bucketLabel(group)} · ${labelDay(day)}`}
        onClose={() => setSheetOpen(false)}
      >
        <AddInBucket
          bucket={group}
          day={day}
          categories={allCategories}
          onCategoryCreated={state.reload}
          onDone={() => {
            setSheetOpen(false);
            state.reload();
          }}
        />
      </Sheet>
    </div>
  );
}

/** Ghi một mục giờ hôm nay vào đúng nhóm đang xem: danh mục, ghi chú, số giờ. */
function AddInBucket({
  bucket,
  day,
  categories,
  onCategoryCreated,
  onDone,
}: {
  readonly bucket: (typeof TIME_BUCKETS)[number];
  readonly day: string;
  readonly categories: readonly Category[];
  readonly onCategoryCreated: () => void;
  readonly onDone: () => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [gio, setGio] = useState('1');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const phut = Math.round(Number(gio.replace(',', '.')) * 60);
  const hopLe = Number.isInteger(phut) && phut > 0 && phut <= 1440;

  async function save(): Promise<void> {
    setBusy(true);
    setLoi(null);
    try {
      await store.createTimeEntry({
        date: day,
        minutes: phut,
        bucket,
        golden: false,
        note: note.trim() === '' ? null : note.trim(),
        categoryId: pick,
      });
      afterTime({ date: day, minutes: phut, bucket });
      setNote('');
      setBusy(false);
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setBusy(false);
    }
  }

  return (
    <div>
      <CategoryPicker
        categories={categories}
        bucket={bucket}
        pick={pick}
        onPick={setPick}
        onCreated={(dm) => {
          setPick(dm.id);
          onCategoryCreated();
        }}
      />
      <input
        className="edit__text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t('time.notePlaceholder')}
        aria-label={t('common.note')}
      />
      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          value={gio}
          onChange={(event) => setGio(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && hopLe && !busy) void save();
          }}
          inputMode="decimal"
          aria-label={t('common.hours')}
        />
        <span className="sm">{t('time.hoursUnit')}</span>
        <button
          type="button"
          className="edit__save"
          disabled={!hopLe || busy}
          onClick={() => void save()}
        >
          {busy ? t('common.saving') : t('common.save')}
        </button>
      </div>
      {!hopLe && (
        <p className="empty" style={{ marginTop: 8 }}>
          {t('time.hoursInvalid')}
        </p>
      )}
      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {loi}
        </p>
      )}
    </div>
  );
}
