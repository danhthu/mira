import { useState } from 'react';
import { Link } from 'react-router-dom';
import { JourneyNav } from '../../ui/JourneyNav';
import type { PersonalTargets } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, monthOf, today, weekStartOf } from '../../lib/date';
import { minutes as fmtMinutes, vnd } from '../../lib/format';
import { weekStarts, weeklySeries, type WeekPoint } from '../../lib/weekly';
import { anchorWeek, investedPerWeek, reclaim } from '../../lib/reclaim';
import { habitSeries } from '../../lib/habits';
import { budgetRows, budgetTotal, monthPace } from '../../lib/budget';
import { GOLDEN_HOURS } from '../../lib/features';
import { buildKpis, countByStatus, suggest, type Kpi, type KpiStatus } from '../../lib/kpi';
import { softly } from '../../lib/netIssue';
import { currencySymbol } from '../../lib/currency';
import { amountForInput, parseAmount } from '../../lib/amount';
import { t } from '../../i18n';

// Chữ của một người nói về chính mình, không phải chữ của bảng điều hành (28/11/2026,
// theo ý Founder: "chỉ số thiết kế lại cho đúng cá nhân"). Cách tính không đổi.
const NHAN: Record<KpiStatus, string> = {
  dat: t('kpi.statusReached'),
  'theo-doi': t('kpi.statusClose'),
  'chu-y': t('kpi.statusWatch'),
  'chua-co': t('kpi.statusNoData'),
};

/** Thứ tự trên thanh tổng: tốt trước, chưa có số sau cùng. */
const THU_TU: readonly KpiStatus[] = ['dat', 'theo-doi', 'chu-y', 'chua-co'];

/** Mỗi nhóm trả lời một câu người ta tự hỏi mình. */
const CAU_HOI: Record<string, string> = {
  'lang-phi': t('kpi.qWaste'),
  'muc-tieu': t('kpi.qGoals'),
  'tai-chinh': t('kpi.qMoney'),
  'nguoi-va-nhip': t('kpi.qPeople'),
};

const fmtMin = (m: number) => fmtMinutes(Math.round(m));
const prevMonth = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y ?? 2026, (mm ?? 1) - 2, 1));
  return d.toISOString().slice(0, 7);
};

/** Trung bình tối đa 4 tuần đã xong và đủ số gần nhất. */
function recent(series: readonly WeekPoint[]): number | null {
  const ok = series.filter((p) => !p.partial && p.value !== null).slice(-4);
  return ok.length === 0 ? null : ok.reduce((t, p) => t + (p.value ?? 0), 0) / ok.length;
}

/**
 * Chỉ số quản trị bản thân. Khuôn lấy từ bảng chỉ số điều hành: mỗi dòng một chỉ số, thanh
 * là phần trăm của mục tiêu, vạch đen là mục tiêu, nền nhạt là ba vùng ngưỡng. Cách tính
 * và ai đặt con số nào nằm ở `lib/kpi.ts`.
 */
export function KpiScreen() {
  const day = today();
  const week = weekStartOf(day);
  const month = monthOf(day);

  const state = useAsync(async () => {
    const tu = addDays(week, -105);
    const den = addDays(week, 6);
    const ws4 = [1, 2, 3, 4].map((i) => addDays(week, -7 * i));
    const [entries, moments, money, goals, budget, cats, targets, cur, prev, habitWeeks, sums] =
      await Promise.all([
        store.listTimeEntries(tu, den).catch(softly([])),
        store.listMoments(tu, den).catch(softly([])),
        store.listMoneyEntries(tu, den).catch(softly([])),
        store.listGoals(),
        store.goalBudget(week),
        store.listMoneyCategories(),
        store.getTargets(),
        store.getMoney(month).catch(softly(null)),
        store.getMoney(prevMonth(month)).catch(softly(null)),
        Promise.all(ws4.map((w) => store.habitWeek(w).catch(softly([])))),
        Promise.all(ws4.map((w) => store.weekSummary(w).catch(softly(null)))),
      ]);
    return {
      entries,
      moments,
      money,
      goals,
      budget,
      cats,
      targets,
      cur,
      prev,
      ws4,
      habitWeeks,
      sums,
    };
  }, [week, month]);

  const d = state.data;
  const groups = (() => {
    if (d === null || d === undefined) return null;
    const ws = weekStarts(week, 16);
    const sTime = weeklySeries('waste', ws, week, d.entries, d.moments);
    const sMoney = weeklySeries('wastedMoney', ws, week, d.entries, d.moments, d.money);
    const moc = anchorWeek(
      d.goals.filter((g) => g.sourceBucket === 'waste').map((g) => g.startedOn),
      weekStartOf,
    );
    // Không có mục tiêu nào thì mức đầu là hai tuần đầu tiên ghi (mốc trước mọi tuần).
    const neo = moc ?? '0000-01-01';
    const rt = reclaim(sTime, neo, true);
    const rm = reclaim(sMoney, neo, false);
    const hs = habitSeries(
      d.ws4,
      new Map(d.ws4.map((w, i) => [w, d.habitWeeks[i] ?? []])),
      week,
      [],
    );
    const rows = budgetRows(d.cats, d.money, month, day);
    const tong = budgetTotal(rows);
    const goldenWeeks = d.sums.filter((s) => s !== null && s.recordedDays >= 2);
    const tuNgay = addDays(day, -27);
    const ngay = new Set<string>();
    for (const e of d.entries)
      if (e.routineId === null && e.date >= tuNgay && e.date <= day) ngay.add(e.date);
    for (const e of d.money) if (e.date >= tuNgay && e.date <= day) ngay.add(e.date);
    for (const m of d.moments) if (m.date >= tuNgay && m.date <= day) ngay.add(m.date);
    const pm = d.prev?.month ?? null;

    return buildKpis({
      fmtMin,
      fmtVnd: (v) => vnd(Math.round(v)),
      wasteMin: { now: recent(sTime), baseline: rt.baseline },
      wasteMoney: { now: recent(sMoney), baseline: rm.baseline },
      targets: d.targets,
      budget: rows.length === 0 ? null : { ...tong, pace: monthPace(month, day) },
      reclaimTime: {
        perWeek: rt.perWeek,
        needed: d.budget.neededMinutes,
        ready: rt.current !== null,
      },
      reclaimMoney: {
        perWeek: rm.perWeek,
        invested: moc === null ? null : investedPerWeek(d.money, moc, week),
        ready: rm.current !== null,
      },
      habits: {
        done: hs.reduce((t, p) => t + p.done, 0),
        target: hs.reduce((t, p) => t + p.target, 0),
      },
      freeCapitalMonths:
        d.cur?.derived.freeCapitalMonths ?? d.prev?.derived.freeCapitalMonths ?? null,
      investRate:
        pm === null || pm.netIncome === null || pm.netIncome <= 0
          ? null
          : { investment: pm.investment ?? 0, income: pm.netIncome, month: pm.month },
      goldenWeekly:
        goldenWeeks.length === 0
          ? null
          : goldenWeeks.reduce((t, s) => t + (s?.goldenMinutes ?? 0), 0) / goldenWeeks.length,
      loggedDays: ngay.size,
    });
  })();

  const dem = groups === null ? null : countByStatus(groups);

  return (
    <div className="screen-body">
      <JourneyNav here="/chi-so" />

      {dem !== null && <KpiSummary dem={dem} />}

      {d !== null && d !== undefined && (
        <TargetsCard
          targets={d.targets}
          onSaved={state.reload}
          suggestions={(() => {
            const ws = weekStarts(week, 16);
            const moc =
              anchorWeek(
                d.goals.filter((g) => g.sourceBucket === 'waste').map((g) => g.startedOn),
                weekStartOf,
              ) ?? '0000-01-01';
            const bt = reclaim(
              weeklySeries('waste', ws, week, d.entries, d.moments),
              moc,
              true,
            ).baseline;
            const bm = reclaim(
              weeklySeries('wastedMoney', ws, week, d.entries, d.moments, d.money),
              moc,
              false,
            ).baseline;
            return {
              wasteMinutesDaily: bt === null ? null : suggest(bt),
              wasteMoneyWeekly: bm === null ? null : Math.round(suggest(bm) / 1000) * 1000,
            };
          })()}
        />
      )}

      {groups?.map((g) => (
        <section key={g.id} className={`card kpi-nhom kpi-nhom--${g.id}`}>
          <div className="kpi-nhom__dau">
            <h2>{g.name}</h2>
            {CAU_HOI[g.id] !== undefined && <p className="kpi-nhom__hoi">{CAU_HOI[g.id]}</p>}
          </div>
          {g.items.map((k) => (
            <KpiRow key={k.id} k={k} />
          ))}
        </section>
      ))}

      <div className="sm kpi-chu">
        <p>{t('kpi.footnote')}</p>
      </div>
    </div>
  );
}

/**
 * Thẻ tổng (28/11/2026, theo ý Founder): một thanh ngang chia màu theo số chỉ số mỗi
 * trạng thái, số và chữ nằm dưới thanh. Thay cho bốn ô trên nền xanh đậm.
 */
function KpiSummary({ dem }: { readonly dem: Record<KpiStatus, number> }) {
  const tong = THU_TU.reduce((t, s) => t + dem[s], 0);
  return (
    <section className="card kpi-sum">
      <div className="row">
        <b className="kpi-sum__ten">{t('kpi.myPicture')}</b>
        <span className="sm">{t('kpi.metricsCount', { n: tong })}</span>
      </div>
      <div
        className="kpi-sum__thanh"
        role="img"
        aria-label={THU_TU.map((s) =>
          t('kpi.summaryPart', { n: dem[s], label: NHAN[s].toLowerCase() }),
        ).join(', ')}
      >
        {THU_TU.filter((s) => dem[s] > 0).map((s) => (
          <i key={s} className={`kpi-sum__doan kpi-sum__doan--${s}`} style={{ flexGrow: dem[s] }} />
        ))}
      </div>
      <div className="kpi-sum__so">
        {THU_TU.map((s) => (
          <div key={s} className={dem[s] === 0 ? 'is-0' : undefined}>
            <b>
              <i className={`kpi-sum__cham kpi-sum__doan--${s}`} aria-hidden="true" />
              {dem[s]}
            </b>
            <span>{NHAN[s]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const NGUON: Record<string, string> = {
  user: t('kpi.srcUser'),
  suggested: t('kpi.srcSuggested'),
  rule: t('kpi.srcRule'),
};

function KpiRow({ k }: { readonly k: Kpi }) {
  // Thang của thanh: tới 125% mục tiêu, để vùng "Đạt" có chỗ nằm sau vạch mục tiêu.
  const max = k.greenAt * 1.25;
  const x = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <Link to={k.to} className="kpi">
      <div className="kpi__trai">
        <b className="kpi__ten">{k.name}</b>
        <span className="kpi__so">{k.detail}</span>
        {/* Chỉ còn nói mục tiêu của ai; nguồn số nằm ở màn mở ra khi chạm. */}
        {k.targetFrom !== null && (
          <span className="kpi__nguon">
            {t('kpi.targetFrom', { src: NGUON[k.targetFrom] ?? '' })}
          </span>
        )}
      </div>
      <div className="kpi__phai">
        <div className="kpi__thanh" aria-hidden="true">
          {k.pct !== null && (
            <i className={`kpi__dat kpi__dat--${k.status}`} style={{ width: x(k.pct) }} />
          )}
          <i className="kpi__moc" style={{ left: x(k.greenAt) }} />
        </div>
        {k.pct === null && k.missing !== null && <span className="kpi__nguong">{k.missing}</span>}
      </div>
      <div className="kpi__ket">
        <span className={`kpi__nhan kpi__nhan--${k.status}`}>{NHAN[k.status]}</span>
      </div>
    </Link>
  );
}

/**
 * Ba mục tiêu người dùng tự đặt. Gợi ý (mức đầu −10%) hiện làm chữ mờ trong ô, không tự
 * điền: con số Mira chọn thì không phải mục tiêu của ai.
 */
function TargetsCard({
  targets,
  suggestions,
  onSaved,
}: {
  readonly targets: PersonalTargets;
  readonly suggestions: { wasteMinutesDaily: number | null; wasteMoneyWeekly: number | null };
  readonly onSaved: () => void;
}) {
  const [mo, setMo] = useState(false);
  const [phut, setPhut] = useState(targets.wasteMinutesDaily?.toString() ?? '');
  const [tien, setTien] = useState(
    targets.wasteMoneyWeekly === null ? '' : amountForInput(targets.wasteMoneyWeekly),
  );
  const [vang, setVang] = useState(
    targets.goldenMinutesWeekly === null ? '' : String(targets.goldenMinutesWeekly / 60),
  );
  const [loi, setLoi] = useState<string | null>(null);

  const so = (s: string, nhan: number): number | null | undefined => {
    if (s.trim() === '') return null;
    const v = Math.round(Number(s.replace(',', '.')) * nhan);
    return Number.isFinite(v) && v >= 0 ? v : undefined;
  };

  const tienHop = (v: number): number | undefined => (Number.isFinite(v) && v >= 0 ? v : undefined);

  async function luu(): Promise<void> {
    const dat = {
      wasteMinutesDaily: so(phut, 1),
      // Tiền nhập thẳng, gõ tắt k/m/b được (29/11/2026); trước đây nhập theo nghìn.
      wasteMoneyWeekly: tien.trim() === '' ? null : tienHop(parseAmount(tien)),
      goldenMinutesWeekly: so(vang, 60),
    };
    if (Object.values(dat).some((v) => v === undefined)) {
      setLoi(t('kpi.onlyNumbers'));
      return;
    }
    try {
      await store.putTargets(dat as PersonalTargets);
      setLoi(null);
      setMo(false);
      onSaved();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : t('common.saveFailed'));
    }
  }

  const tomTat = [
    targets.wasteMinutesDaily === null
      ? null
      : t('kpi.sumWaste', { x: fmtMin(targets.wasteMinutesDaily) }),
    targets.wasteMoneyWeekly === null
      ? null
      : t('kpi.sumMoney', { x: vnd(targets.wasteMoneyWeekly) }),
    !GOLDEN_HOURS || targets.goldenMinutesWeekly === null
      ? null
      : t('kpi.sumGolden', { x: fmtMin(targets.goldenMinutesWeekly) }),
  ].filter((x) => x !== null);

  return (
    <div className="card">
      <div className="row">
        <div className="label">{t('kpi.myTargets')}</div>
        <button type="button" className="nhac__them" onClick={() => setMo(!mo)}>
          {mo ? t('common.close') : tomTat.length === 0 ? t('kpi.setTargets') : t('common.edit')}
        </button>
      </div>
      {!mo && (
        <p className="sm day__chu">
          {tomTat.length === 0 ? t('kpi.notSetYet') : tomTat.join(' · ')}
        </p>
      )}
      {mo && (
        <div className="kpi-dat">
          <label htmlFor="mt-phut">{t('kpi.labelWasteMin')}</label>
          <div className="kpi-dat__o">
            <input
              id="mt-phut"
              inputMode="numeric"
              value={phut}
              placeholder={
                suggestions.wasteMinutesDaily === null
                  ? ''
                  : t('kpi.suggestion', { n: suggestions.wasteMinutesDaily })
              }
              onChange={(e) => setPhut(e.target.value)}
            />
            <span className="sm">{t('kpi.unitMinutes')}</span>
          </div>
          <label htmlFor="mt-tien">{t('kpi.labelWasteMoney')}</label>
          <div className="kpi-dat__o">
            <input
              id="mt-tien"
              inputMode="decimal"
              value={tien}
              placeholder={
                suggestions.wasteMoneyWeekly === null
                  ? ''
                  : t('kpi.suggestion', { n: amountForInput(suggestions.wasteMoneyWeekly) })
              }
              onChange={(e) => setTien(e.target.value)}
            />
            <span className="sm">{currencySymbol()}</span>
          </div>
          {GOLDEN_HOURS && (
            <>
              <label htmlFor="mt-vang">{t('kpi.labelGolden')}</label>
              <div className="kpi-dat__o">
                <input
                  id="mt-vang"
                  inputMode="decimal"
                  value={vang}
                  onChange={(e) => setVang(e.target.value)}
                />
                <span className="sm">{t('kpi.unitHours')}</span>
              </div>
            </>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <span className="sm faint">{t('kpi.blankNotSet')}</span>
            <button type="button" className="edit__save" onClick={() => void luu()}>
              {t('common.save')}
            </button>
          </div>
          {loi !== null && <p className="sm day__chu">{loi}</p>}
        </div>
      )}
    </div>
  );
}
