import type { TimeBucket } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { monthOf, today, weekStartOf } from '../../lib/date';
import { vnd } from '../../lib/format';
import { softly } from '../../lib/netIssue';
import { weekStarts } from '../../lib/weekly';
import { grainDot } from '../../lib/grain';
import {
  habitSteadiness,
  joyPattern,
  keepOrChange,
  monthColumns,
  wasteVsSweet,
  type MonthColumn,
} from '../../lib/review';
import { JourneyNav } from '../../ui/JourneyNav';
import { decimalSep, t } from '../../i18n';

/**
 * Nhìn lại (28/11/2026, theo ý Founder): một màn trong tab Hành trình, trả lời năm câu
 * persona hỏi mà app đã có đủ số nhưng chưa ai tính. Cách tính nằm ở `lib/review.ts`.
 *
 * Không có phần trăm hoàn thành, không chấm điểm. Số thật, chiều đi, và câu chữ thường.
 * Thứ "tốt lên" tô xanh lá; thứ đi xuống để chữ thường, không đỏ.
 */
/** Tên thứ, Chủ nhật là 0 (getUTCDay). */
const thu = (day: number): string => t(`review.day${day}`);

const gioTuan = (min: number) => t('review.hoursShort', { n: Math.round(min / 60) });
const phut = (m: number) =>
  m >= 60
    ? t('review.hoursShort', {
        n: String(Math.round((m / 60) * 10) / 10).replace('.', decimalSep()),
      })
    : t('review.minutesLong', { n: m });
const thangNgan = (m: string) => t(`review.mon${Number(m.slice(5, 7))}`);

/** Chữ từ điển có `<b>…</b>`: tách ra thành thẻ in đậm thật. */
function rich(s: string, className?: string): React.ReactNode {
  return s.split(/<b>(.*?)<\/b>/).map((part, i) =>
    i % 2 === 1 ? (
      <b key={i} className={className}>
        {part}
      </b>
    ) : (
      part
    ),
  );
}

function lui(month: string, n: number): string {
  const [y, mm] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y ?? 2026, (mm ?? 1) - 1 - n, 1));
  return d.toISOString().slice(0, 7);
}

export function ReviewScreen() {
  const day = today();
  const week = weekStartOf(day);
  const thang = monthOf(day);
  const months = [lui(thang, 2), lui(thang, 1), thang];

  const state = useAsync(async () => {
    const tu = `${months[0]}-01`;
    const tuan12 = weekStarts(week, 12);
    const tuan8 = weekStarts(week, 8);
    const tuNgay = tuan12[0]! < tu ? tuan12[0]! : tu;
    const [entries, moments, money, habitRs] = await Promise.all([
      store.listTimeEntries(tuNgay, day).catch(softly([])),
      store.listMoments(tuNgay, day).catch(softly([])),
      Promise.all(months.map((m) => store.getMoney(m).catch(softly(null)))),
      Promise.all(tuan8.map((w) => store.habitWeek(w).catch(softly([])))),
    ]);
    return { entries, moments, money, habitRs, tuan12, tuan8 };
  }, [day]);

  const d = state.data;
  if (d === null || d === undefined) {
    return (
      <div className="screen-body">
        <JourneyNav here="/nhin-lai" />
        <p className="empty">{state.loading ? t('review.loading') : ''}</p>
      </div>
    );
  }

  const tien = new Map(
    months.map((m, i) => {
      const r = d.money[i] ?? null;
      return [
        m,
        r === null ? null : { month: r.month, surplusPerMille: r.derived.surplusPerMille },
      ];
    }),
  );
  const ba = d.entries.filter((e) => e.date >= `${months[0]}-01`);
  const baHat = d.moments.filter((m) => m.date >= `${months[0]}-01`);
  const cols = monthColumns(months, ba, baHat, tien);
  const vui = wasteVsSweet(d.tuan12, d.entries, d.moments);
  const ngayVui = joyPattern(ba, baHat);
  const deu = habitSteadiness(
    d.tuan8,
    new Map(d.tuan8.map((w, i) => [w, d.habitRs[i] ?? []])),
    week,
  );
  const doi = keepOrChange(cols);
  const giu = doi.filter((x) => x.better);
  const doiThu = doi.filter((x) => !x.better);

  return (
    <div className="screen-body">
      <JourneyNav here="/nhin-lai" />

      <section className="card nl">
        <h2 className="nl__ten">{t('review.threeMonths')}</h2>
        <p className="nl__hoi">{t('review.howChanged')}</p>
        <BaThang cols={cols} />
        <p className="nl__chu">{t('review.tableNote', { m: thangNgan(thang) })}</p>
      </section>

      <section className="card nl">
        <h2 className="nl__ten">{t('review.lessWasteHappier')}</h2>
        {vui === null ? (
          <p className="nl__chu">{t('review.needFourWeeks')}</p>
        ) : (
          <>
            <Ngot
              ten={t('review.lowWasteWeeks', { x: phut(vui.splitMinutes) })}
              phan={vui.low.sweetPct}
              tuan={vui.low.weeks}
            />
            <Ngot ten={t('review.highWasteWeeks')} phan={vui.high.sweetPct} tuan={vui.high.weeks} />
            <p className="nl__chu">
              {vui.low.sweetPct > vui.high.sweetPct
                ? t('review.lowSweeter')
                : vui.low.sweetPct < vui.high.sweetPct
                  ? t('review.highSweeter')
                  : t('review.sameSweet')}{' '}
              {t('review.notCause', { n: vui.low.weeks + vui.high.weeks })}
            </p>
          </>
        )}
      </section>

      <section className="card nl">
        <h2 className="nl__ten">{t('review.joyDays')}</h2>
        {ngayVui.candyDays < 3 ? (
          <p className="nl__chu">{t('review.needThreeDays')}</p>
        ) : (
          <ul className="nl__ds">
            <li>
              {rich(
                ngayVui.topWeekday === null
                  ? t('review.candyDays', { n: ngayVui.candyDays })
                  : t('review.candyDaysTop', {
                      n: ngayVui.candyDays,
                      day: thu(ngayVui.topWeekday.day),
                    }),
              )}
            </li>
            {ngayVui.familyOnCandyDays !== null && ngayVui.familyOtherDays !== null && (
              <li>
                {rich(
                  t('review.familyOnCandy', {
                    a: phut(ngayVui.familyOnCandyDays),
                    b: phut(ngayVui.familyOtherDays),
                  }),
                )}
              </li>
            )}
          </ul>
        )}
      </section>

      <section className="card nl">
        <h2 className="nl__ten">{t('review.habitsSteady')}</h2>
        {deu.length === 0 ? (
          <p className="nl__chu">{t('review.noHabitWeek')}</p>
        ) : (
          <ul className="nl__ds">
            {deu.map((h) => (
              <li key={h.id}>
                <b>{h.title}</b>
                {rich(
                  h.recentRun >= 2
                    ? t('review.habitRun', {
                        target: h.target,
                        ok: h.okWeeks,
                        weeks: h.weeks,
                        run: h.recentRun,
                      })
                    : h.recentRun === 1
                      ? t('review.habitLastOk', { target: h.target, ok: h.okWeeks, weeks: h.weeks })
                      : t('review.habitLastNot', {
                          target: h.target,
                          ok: h.okWeeks,
                          weeks: h.weeks,
                        }),
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card nl">
        <h2 className="nl__ten">{t('review.nextWeek')}</h2>
        {doi.length === 0 ? (
          <p className="nl__chu">{t('review.noChange')}</p>
        ) : (
          <ul className="nl__ds">
            {giu.length > 0 && (
              <li>
                {rich(
                  t('review.keep', { list: giu.map((x) => x.label.toLowerCase()).join(', ') }),
                  'nl__tot',
                )}
              </li>
            )}
            {doiThu.length > 0 && (
              <li>
                {rich(
                  t('review.tryChange', {
                    list: doiThu.map((x) => x.label.toLowerCase()).join(', '),
                  }),
                )}
              </li>
            )}
          </ul>
        )}
        <p className="nl__chu">{t('review.noSave')}</p>
      </section>
    </div>
  );
}

/** Bảng ba cột tháng. Cột cuối tô xanh khi tốt hơn cột đầu. */
function BaThang({ cols }: { readonly cols: readonly MonthColumn[] }) {
  const dong = (
    ten: React.ReactNode,
    lay: (c: MonthColumn) => number | null,
    hien: (n: number) => string,
    nhieuLaTot: boolean,
    khoa: string,
  ) => {
    // So tháng ĐẦU TIÊN CÓ SỐ với tháng cuối: tháng đầu trống thì vẫn so được.
    const coSo = cols.map(lay).filter((v): v is number => v !== null);
    const a = coSo.length >= 2 ? (coSo[0] ?? null) : null;
    const z = lay(cols[cols.length - 1]!);
    const tot = a !== null && z !== null && (nhieuLaTot ? z > a : z < a);
    return (
      <div className="nl__dong" key={khoa}>
        <span className="nl__nhan">{ten}</span>
        {cols.map((c, i) => {
          const v = lay(c);
          return (
            <b key={c.month} className={i === cols.length - 1 && tot ? 'nl__tot' : undefined}>
              {v === null ? '—' : hien(v)}
            </b>
          );
        })}
      </div>
    );
  };
  const gio = (b: TimeBucket) => (c: MonthColumn) => (c.perWeek === null ? null : c.perWeek[b]);
  return (
    <div className="nl__bang">
      <div className="nl__dong nl__dong--dau">
        <span />
        {cols.map((c) => (
          <span key={c.month}>{thangNgan(c.month)}</span>
        ))}
      </div>
      <div className="nl__nhom">{t('review.hoursPerWeek')}</div>
      {dong(t('review.rowFamily'), gio('family'), gioTuan, true, 'gd')}
      {dong(t('review.rowSelf'), gio('personal'), gioTuan, true, 'bt')}
      {dong(t('review.rowWaste'), gio('waste'), gioTuan, false, 'lp')}
      {dong(t('review.rowWork'), gio('work'), gioTuan, false, 'cv')}
      <div className="nl__nhom">{t('review.moneyPerMonth')}</div>
      {dong(
        t('review.rowWaste'),
        (c) => c.wastedMoney,
        (n) => vnd(n),
        false,
        'tlp',
      )}
      {dong(
        t('review.monthEnd'),
        (c) => c.surplus,
        (n) => (n < 0 ? t('review.short', { x: vnd(-n) }) : t('review.surplus', { x: vnd(n) })),
        true,
        'ct',
      )}
      <div className="nl__nhom">{t('review.grainsInJar')}</div>
      {dong(
        <>
          <i className="nl__cham" style={grainDot('candy')} />
          {t('review.sugar')}
        </>,
        (c) => c.candy,
        String,
        true,
        'hd',
      )}
      {dong(
        <>
          <i className="nl__cham" style={grainDot('salt')} />
          {t('review.salt')}
        </>,
        (c) => c.salt,
        String,
        false,
        'hm',
      )}
      {dong(
        <>
          <i className="nl__cham" style={grainDot('seed')} />
          {t('review.seed')}
        </>,
        (c) => c.seed,
        String,
        true,
        'hg',
      )}
    </div>
  );
}

/** Một thanh: trong mười hạt có mấy hạt đường. Không ghi phần trăm. */
function Ngot({
  ten,
  phan,
  tuan,
}: {
  readonly ten: string;
  readonly phan: number;
  readonly tuan: number;
}) {
  const muoi = Math.round(phan / 10);
  return (
    <div className="nl__ngot">
      <div className="row">
        <span>{ten}</span>
        <span className="sm">{t('review.weeks', { n: tuan })}</span>
      </div>
      <div className="nl__thanh" aria-hidden="true">
        <i style={{ flexGrow: phan }} className="nl__thanh-keo" />
        <i style={{ flexGrow: 100 - phan }} className="nl__thanh-muoi" />
      </div>
      <span className="sm">{t('review.sugarOfTen', { n: muoi })}</span>
    </div>
  );
}
