import { useState } from 'react';
import { Link } from 'react-router-dom';
import { topWaste, wasteName } from '../../lib/waste';
import { TIME_BUCKETS, type TimeBucket } from '@mira/contract';
import { t } from '../../i18n';
import { bucketLabel } from './bucketLabel';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, labelDay, today, weekStartOf } from '../../lib/date';
import { minutes as fmtMinutes, perMille } from '../../lib/format';
import { Donut, Legend, type LegendRow } from '../../ui/Donut';
import { Suggestion, findRoutine } from './Suggestion';
import { RoutineSection } from './RoutineSection';
import { CategoryPicker } from './CategoryPicker';
import { BUCKET_FILL } from '../../lib/bucketColors';
import { GOLDEN_HOURS } from '../../lib/features';
import { Sheet } from '../../ui/Sheet';
import { AddButton } from '../../ui/AddButton';
import { TimeCatalog } from './TimeCatalog';
import { Icon } from '../../ui/Icon';
import { ownTimeMinutes, ownTimePerMille } from '../../lib/ownTime';
import { fourWeekTrend, weekStarts, weeklySeries } from '../../lib/weekly';
import { DayBars } from '../../ui/DayBars';
import { WasteRow } from '../../ui/WasteBand';
import { afterTime } from '../../ui/AlertHost';
import { softly } from '../../lib/netIssue';

const COLOR = BUCKET_FILL;

/**
 * Màn Thời gian. Donut là catalog nhóm việc — không có chỉ số nào gộp bốn nhóm thành
 * một con số, vì một con số duy nhất không nói được "tuần rồi tôi đã sống thế nào".
 */
export function TimeScreen() {
  const day = today();
  const week = weekStartOf(day);
  // Số ngày đã qua trong tuần, tính cả hôm nay: thứ Hai là 1, Chủ nhật là 7.
  const soNgay = [0, 1, 2, 3, 4, 5, 6].findIndex((i) => addDays(week, i) === day) + 1;
  const tongPhut = Math.max(1, soNgay) * 24 * 60;
  const state = useAsync(async () => {
    // Chạy nếp TRƯỚC khi đọc: hàng do nếp sinh phải có mặt trong tổng tuần ngay lần
    // mở đầu tiên, không phải chờ lần mở sau.
    const ngayNep = await store.runRoutines(day);
    const tu = addDays(week, -77);
    const den = addDays(week, 6);
    const [summary, entries, previous, nep, categories, history, moments] = await Promise.all([
      store.weekSummary(week),
      store.listTimeEntries(week, addDays(week, 6)),
      // Bốn tuần trước, chỉ để tìm nếp cho gợi ý một chạm.
      store.listTimeEntries(addDays(week, -28), addDays(week, -1)),
      store.listRoutines(),
      store.listCategories(),
      // Mười hai tuần cho thẻ "Từng tuần". Hạt và tiền hỏng thì thẻ vẫn vẽ phần giờ.
      store.listTimeEntries(tu, den),
      store.listMoments(tu, den).catch(softly([])),
    ]);
    return { summary, entries, previous, nep, ngayNep, categories, history, moments };
  }, [week]);

  const [bucket, setBucket] = useState<TimeBucket>('family');
  const [hours, setHours] = useState('1');
  const [note, setNote] = useState('');
  const [categoryId, setDanhMucId] = useState<string | null>(null);
  const [golden, setGolden] = useState(false);
  const [dismissSuggestion, setBoGoiY] = useState(false);
  // Thẻ "Ghi hôm nay" chuyển vào khay sau nút cộng, giống màn Tài chính: màn hình là chỗ
  // ĐỌC, khay là chỗ GHI. Trộn hai việc vào một dòng cuộn thì cả hai đều phải cuộn.
  const [sheetOpen, setMoKhay] = useState(false);

  async function add(): Promise<void> {
    const value = Math.round(Number(hours.replace(',', '.')) * 60);
    if (!Number.isInteger(value) || value <= 0) return;
    await store.createTimeEntry({
      date: today(),
      minutes: value,
      bucket,
      golden: bucket === 'family' && golden,
      note: note.trim() === '' ? null : note.trim(),
      categoryId,
    });
    afterTime({ date: today(), minutes: value, bucket });
    setNote('');
    setMoKhay(false);
    state.reload();
  }

  const summary = state.data?.summary ?? null;
  const entries = state.data?.entries ?? [];
  // Những ngày tuần này ghi quá 24 giờ: gần như chắc chắn là ghi trùng.
  const quaNgay = (() => {
    const theoNgay = new Map<string, number>();
    for (const e of entries) theoNgay.set(e.date, (theoNgay.get(e.date) ?? 0) + e.minutes);
    return [...theoNgay]
      .filter(([, m]) => m > 24 * 60)
      .map(([date, minutes]) => ({ date, minutes }))
      .sort((a, b) => a.date.localeCompare(b.date));
  })();
  // Hôm nay đã ghi rồi thì không gợi ý nữa: gợi ý lúc đó chỉ mời ghi trùng.
  const loggedToday = entries.some((e) => e.date === day);
  const nep =
    loggedToday || dismissSuggestion
      ? null
      : findRoutine([...(state.data?.previous ?? []), ...entries], day);
  const family = summary?.slices.find((s) => s.bucket === 'family') ?? null;
  const waste = summary?.slices.find((s) => s.bucket === 'waste') ?? null;

  const weeks = weekStarts(week);
  const history = state.data?.history ?? [];
  const moments = state.data?.moments ?? [];
  // Dòng xu hướng của dải Lãng phí dùng đúng phép so của thẻ Từng tuần: bốn tuần với bốn
  // tuần, mỗi ngày có ghi. So "cùng kỳ tuần trước" đúng chiều 45% số lần (thay-doi.mjs).
  const wasteTrend4 = fourWeekTrend(weeklySeries('waste', weeks, week, history, moments), 10);
  const goldenShare =
    summary !== null && family !== null && family.minutes > 0
      ? Math.round((summary.goldenMinutes * 100) / family.minutes)
      : 0;

  return (
    <div className="screen-body">
      {/* Dải "Cho mình và gia đình" đứng thay tiêu đề: một con số liếc là biết, và thanh
          tab đã nói đây là màn Thời gian. */}
      <ChoMinh
        perMille={summary === null ? null : ownTimePerMille(summary.slices, summary.loggedMinutes)}
        phut={summary === null ? 0 : ownTimeMinutes(summary.slices)}
        daGhi={summary?.loggedMinutes ?? 0}
      />

      {nep !== null && (
        <Suggestion
          nep={nep}
          onSave={async (entry) => {
            await store.createTimeEntry(entry);
            afterTime(entry);
            state.reload();
          }}
          onDismiss={() => setBoGoiY(true)}
        />
      )}

      {/* Tổng quan tuần này (28/11/2026, theo bản thiết kế): vòng, chú giải có cả số giờ,
          rồi bảy cột từng ngày. Nhãn nhóm nằm ngoài thẻ, "Xem tất cả" mở mười hai tuần. */}
      <section className="card tq">
        <div className="row">
          <div className="label">{t('time.weekOverview')}</div>
          <Link to="/thoi-gian/tung-tuan" className="xem-het">
            {t('common.seeAll')} <span aria-hidden="true">›</span>
          </Link>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {/* Một mẫu số cho cả vòng (28/11/2026, audit): tâm ghi 24h × số ngày đã qua, nên
              từng phần cũng chia cho đúng số đó. Trước đây phần trăm lấy perMille của máy
              chủ, tính trên giờ thức CẢ TUẦN — tâm một số, vòng một số. */}
          <Donut
            parts={(summary?.slices ?? []).map((s) => ({
              color: COLOR[s.bucket],
              value: (s.minutes * 100) / tongPhut,
            }))}
          >
            {/* Tâm vòng (28/11/2026, theo ý Founder): tổng giờ của tuần tính đủ 24 giờ mỗi
                ngày, từ thứ Hai tới hôm nay. Không phải giờ đã ghi: con số đó ở dải trên. */}
            <b className="tq__tong">{t('time.donutHours', { n: soNgay * 24 })}</b>
            <span className="tq__phu">{t('time.donutSub', { n: soNgay })}</span>
          </Donut>
          <Legend
            rows={TIME_BUCKETS.map((b): LegendRow => {
              const slice = summary?.slices.find((s) => s.bucket === b) ?? null;
              return {
                color: COLOR[b],
                label: bucketLabel(b),
                value:
                  slice === null ? '—' : perMille(Math.round((slice.minutes * 1000) / tongPhut)),
                to: `/thoi-gian/${b}`,
              };
            }).concat(
              // Phần xám của vòng phải có tên. Không có dòng này thì cột phần trăm cộng lại
              // chỉ được một nửa mà không ai giải thích vì sao.
              summary === null
                ? []
                : [
                    {
                      color: 'var(--line)',
                      // Giờ ngủ nằm trong phần này: tâm vòng tính đủ 24h mỗi ngày.
                      label: t('time.sleepUnlogged'),
                      value: perMille(
                        Math.max(
                          0,
                          1000 -
                            Math.round(
                              (summary.slices.reduce((t, s) => t + s.minutes, 0) * 1000) / tongPhut,
                            ),
                        ),
                      ),
                      valueColor: 'var(--fg-dim)',
                    },
                  ],
            )}
          />
        </div>
        <DayBars week={week} today={day} entries={entries} />
        {/* Một ngày chỉ có 24 giờ (28/11/2026, audit): ngày 26/11 từng ghi 36,9h vì mục bị
            ghi trùng, và màn không nói gì. Quá 24h thì nói thẳng, kèm lối sửa. */}
        {quaNgay.length > 0 && (
          <p className="canh-bao-ngay">
            {t('time.overDayWarn', {
              days: quaNgay
                .map((q) =>
                  t('time.overDayItem', { day: labelDay(q.date), time: fmtMinutes(q.minutes) }),
                )
                .join('; '),
            })}
          </p>
        )}
      </section>

      {/* Gọn một dòng, nền tối (28/11/2026): số giờ làm tròn và tăng/giảm. Từng mục nằm
          ở màn chi tiết. Mũi tên so trung bình mỗi ngày, cùng phép so của thẻ Từng tuần. */}
      <WasteRow
        to="/thoi-gian/waste"
        title={t('time.wasteThisWeek')}
        sub={(() => {
          const top = topWaste(
            entries
              .filter((e) => e.bucket === 'waste')
              .map((e) => ({
                name: wasteName(
                  (state.data?.categories ?? []).find((c) => c.id === e.categoryId)?.name,
                  e.note,
                ),
                amount: e.minutes,
              })),
          ).slice(0, 2);
          return top.length === 0
            ? null
            : t('time.wasteMostly', { list: top.map((x) => x.name.toLowerCase()).join(', ') });
        })()}
        // Cùng cách ghi với nhóm Lãng phí bên dưới ("17h 18m"), không làm tròn riêng.
        value={waste === null || waste.minutes === 0 ? null : fmtMinutes(waste.minutes)}
        trend={
          // Chưa đủ tuần để so, hoặc kỳ trước bằng 0: để trống (28/11/2026, theo ý Founder).
          wasteTrend4 === null || wasteTrend4.before <= 0
            ? null
            : wasteTrend4.dir === 0
              ? { text: t('time.trendSame'), good: null }
              : {
                  // Phần trăm so với cũ (28/11/2026).
                  text: `${wasteTrend4.dir === -1 ? '↓' : '↑'} ${Math.round((Math.abs(wasteTrend4.now - wasteTrend4.before) * 100) / wasteTrend4.before)}%`,
                  // Mấy tuần nặng thì số lên không tô màu: không trách.
                  good: wasteTrend4.dir === -1 ? true : wasteTrend4.hard ? null : false,
                }
        }
      />

      {GOLDEN_HOURS && (
        <div className="card">
          <div className="label">{t('time.inFamily')}</div>
          <div className="split">
            <i style={{ width: `${goldenShare}%`, background: 'var(--green)' }} />
            <i style={{ width: `${100 - goldenShare}%`, background: '#cbe2d8' }} />
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600 }}>
              {t('time.goldenTime', {
                time: summary === null ? '—' : fmtMinutes(summary.goldenMinutes),
              })}
            </div>
            <div style={{ fontSize: 'var(--fs-base)', color: 'var(--fg-dim)' }}>
              {t('time.remaining', {
                time:
                  summary === null || family === null
                    ? '—'
                    : fmtMinutes(Math.max(0, family.minutes - summary.goldenMinutes)),
              })}
            </div>
          </div>
          <div className="sm" style={{ marginTop: 9 }}>
            {t('time.goldenExplain')}
          </div>
        </div>
      )}

      <AddButton label={t('time.logToday')} onPress={() => setMoKhay(true)} />

      <Sheet
        open={sheetOpen}
        headline={t('time.logSheetTitle', { day: labelDay(day) })}
        onClose={() => setMoKhay(false)}
      >
        <div className="pills" style={{ flexWrap: 'wrap' }}>
          {TIME_BUCKETS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={bucket === b}
              onClick={() => {
                setBucket(b);
                // Danh mục thuộc về đúng một ô, nên đổi ô thì bỏ chọn.
                setDanhMucId(null);
              }}
            >
              {bucketLabel(b)}
            </button>
          ))}
        </div>
        <CategoryPicker
          categories={state.data?.categories ?? []}
          bucket={bucket}
          pick={categoryId}
          onPick={setDanhMucId}
          onCreated={(dm) => {
            setDanhMucId(dm.id);
            state.reload();
          }}
        />

        {/* Ghi chú. Danh mục nói việc gì; ghi chú nói riêng hôm nay thế nào. */}
        <input
          id="time-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void add();
          }}
          placeholder={t('time.todayNotePlaceholder')}
          style={{
            width: '100%',
            marginTop: 12,
            background: 'var(--surface)',
            border: '1.5px solid #d7dfe9',
            borderRadius: 12,
            padding: '10px 13px',
            fontSize: 'var(--fs-lg)',
          }}
        />

        <div className="row" style={{ marginTop: 12 }}>
          <input
            id="time-hours"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
            inputMode="decimal"
            style={{
              width: 90,
              background: 'var(--surface)',
              border: '1.5px solid #d7dfe9',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 'var(--fs-lg)',
            }}
          />
          <span className="sm">{t('time.hoursUnit')}</span>
          <button
            type="button"
            onClick={() => void add()}
            style={{
              marginLeft: 'auto',
              background: 'var(--brand)',
              color: '#fff',
              borderRadius: 12,
              padding: '10px 18px',
              fontWeight: 600,
            }}
          >
            {t('common.add')}
          </button>
        </div>
        {GOLDEN_HOURS && bucket === 'family' && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 12,
              fontSize: 'var(--fs-md)',
            }}
          >
            <input
              id="time-golden"
              type="checkbox"
              checked={golden}
              onChange={(event) => setGolden(event.target.checked)}
            />
            {t('time.goldenCheck')}
          </label>
        )}
      </Sheet>

      <RoutineSection
        nep={state.data?.nep ?? []}
        ngay={state.data?.ngayNep ?? []}
        homNay={day}
        onChanged={state.reload}
      />

      {/* Catalog: tầng giữa, y khuôn màn Tài chính.
          Donut nói "công việc 89%", danh sách dưới nói "8h, 2h, 8h…". Câu người ta thật
          sự hỏi nằm ở giữa — tuần này HỌP mất mấy giờ — và trước đây không chỗ nào trả
          lời. Bấm một dòng thì xuống /thoi-gian/:bucket xem từng mục. */}
      <TimeCatalog entries={entries} categories={state.data?.categories ?? []} />

      {/* Danh sách "Ghi gần đây" đã bỏ 27/11/2026 theo ý Founder. Sửa và xoá từng mục vẫn
          có ở /thoi-gian/:bucket — bấm một dòng catalog hay một dòng chú thích của vòng. */}
      {!state.loading && entries.length === 0 && <p className="empty">{t('time.noneThisWeek')}</p>}
    </div>
  );
}

/**
 * Dải "cho mình và gia đình tuần này": giờ gia đình cộng giờ cá nhân, trên giờ đã ghi.
 *
 * Dùng lại khuôn .mucdu của Tài chính. Thước năm nấc cũng là thước, không phải biểu đồ:
 * 0, 10%, 20%, 30%, 40% trở lên.
 */
function ChoMinh({
  perMille: pm,
  phut,
  daGhi,
}: {
  readonly perMille: number | null;
  readonly phut: number;
  readonly daGhi: number;
}) {
  const nac = pm === null ? -1 : Math.min(4, Math.floor(pm / 100));

  return (
    // Bản nhẹ (28/11/2026, theo thiết kế): hai dòng. Dòng một là tên, thước và con số;
    // dòng hai là một câu ngắn. Viền mảnh, nền nhạt, biểu tượng trong vòng tròn xanh.
    <div className="cm">
      <span className="cm__icon" aria-hidden="true">
        <Icon name="heart" size={16} />
      </span>
      <div className="cm__giua">
        <b className="cm__ten">{t('time.ownTitle')}</b>
        <span className="cm__chu">
          {pm === null
            ? t('time.ownEmpty')
            : t('time.ownOf', { own: fmtMinutes(phut), logged: fmtMinutes(daGhi) })}
        </span>
      </div>
      <div className="mucdu__thuoc" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i
            key={i}
            className={i <= nac ? 'is-on' : undefined}
            style={{ height: `${(i + 1) * 20}%` }}
          />
        ))}
      </div>
      <b className="cm__so">{perMille(pm)}</b>
    </div>
  );
}
