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

const NHAN: Record<KpiStatus, string> = {
  dat: 'Đạt',
  'theo-doi': 'Theo dõi',
  'chu-y': 'Cần chú ý',
  'chua-co': 'Chưa có số',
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
        store.listTimeEntries(tu, den).catch(() => []),
        store.listMoments(tu, den).catch(() => []),
        store.listMoneyEntries(tu, den).catch(() => []),
        store.listGoals(),
        store.goalBudget(week),
        store.listMoneyCategories(),
        store.getTargets(),
        store.getMoney(month).catch(() => null),
        store.getMoney(prevMonth(month)).catch(() => null),
        Promise.all(ws4.map((w) => store.habitWeek(w).catch(() => []))),
        Promise.all(ws4.map((w) => store.weekSummary(w).catch(() => null))),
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
      <div className="row">
        <div className="title">Chỉ số</div>
        <div className="sm">
          {groups === null ? '' : `${groups.reduce((t, g) => t + g.items.length, 0)} chỉ số`}
        </div>
      </div>

      {dem !== null && (
        <div className="kpi-tong">
          <TongO so={dem.dat} chu="chỉ số đạt" lop="dat" />
          <TongO so={dem['theo-doi']} chu="cần theo dõi" lop="theo-doi" />
          <TongO so={dem['chu-y']} chu="cần chú ý" lop="chu-y" />
          <TongO so={dem['chua-co']} chu="chưa có số" lop="chua-co" />
        </div>
      )}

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
            <span className="kpi-nhom__cot">Hiện tại so với mục tiêu</span>
          </div>
          {g.items.map((k) => (
            <KpiRow key={k.id} k={k} />
          ))}
        </section>
      ))}

      <div className="sm kpi-chu">
        <p>
          Cách đọc: mỗi chỉ số là phần trăm của mục tiêu, càng cao càng tốt. Với lãng phí, 100%
          nghĩa là đã xuống tới mục tiêu. Vạch đen là mục tiêu; nền nhạt là ba vùng: cần chú ý, theo
          dõi, đạt.
        </p>
        <p>
          Mục tiêu ghi “bạn đặt” là của bạn. “Mira gợi ý” là mức đầu trừ 10%, bậc đầu của thang mục
          tiêu, cho tới khi bạn tự đặt. “Quy tắc chung” là mốc phổ biến (quỹ dự phòng 6 tháng, đầu
          tư 20% thu nhập), không phải lời khuyên tài chính riêng cho bạn.
        </p>
        <p>Chạm một chỉ số để mở màn có số gốc.</p>
      </div>
    </div>
  );
}

function TongO({
  so,
  chu,
  lop,
}: {
  readonly so: number;
  readonly chu: string;
  readonly lop: KpiStatus;
}) {
  return (
    <div className="kpi-tong__o">
      <span className={`kpi-cham kpi-cham--${lop}`} aria-hidden="true" />
      <div>
        <b>{so}</b>
        <span>{chu}</span>
      </div>
    </div>
  );
}

const NGUON: Record<string, string> = {
  user: 'bạn đặt',
  suggested: 'Mira gợi ý',
  rule: 'quy tắc chung',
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
        <span className="kpi__nguon">
          {k.source}
          {k.targetFrom === null ? '' : ` · mục tiêu: ${NGUON[k.targetFrom]}`}
        </span>
      </div>
      <div className="kpi__phai">
        <div className="kpi__thanh" aria-hidden="true">
          <i className="kpi__vung kpi__vung--chu-y" style={{ left: 0, width: x(k.yellowAt) }} />
          <i
            className="kpi__vung kpi__vung--theo-doi"
            style={{ left: x(k.yellowAt), width: `calc(${x(k.greenAt)} - ${x(k.yellowAt)})` }}
          />
          <i className="kpi__vung kpi__vung--dat" style={{ left: x(k.greenAt), right: 0 }} />
          {k.pct !== null && (
            <i className={`kpi__dat kpi__dat--${k.status}`} style={{ width: x(k.pct) }} />
          )}
          <i className="kpi__moc" style={{ left: x(k.greenAt) }} />
        </div>
        <span className="kpi__nguong">
          {k.pct === null ? k.missing : `Ngưỡng theo dõi ${k.yellowAt}% · đạt ${k.greenAt}%`}
        </span>
      </div>
      <div className="kpi__ket">
        <b className={`kpi__pct kpi__pct--${k.status}`}>
          {k.pct === null
            ? '—'
            : k.pct >= 200
              ? '200%+'
              : `${String(Math.round(k.pct * 10) / 10).replace('.', ',')}%`}
        </b>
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
    targets.wasteMoneyWeekly === null ? '' : String(targets.wasteMoneyWeekly / 1000),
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

  async function luu(): Promise<void> {
    const t = {
      wasteMinutesDaily: so(phut, 1),
      wasteMoneyWeekly: so(tien, 1000),
      goldenMinutesWeekly: so(vang, 60),
    };
    if (Object.values(t).some((v) => v === undefined)) {
      setLoi('Chỉ nhập số. Để trống là chưa đặt.');
      return;
    }
    try {
      await store.putTargets(t as PersonalTargets);
      setLoi(null);
      setMo(false);
      onSaved();
    } catch (e: unknown) {
      setLoi(e instanceof Error ? e.message : 'Không lưu được.');
    }
  }

  const tomTat = [
    targets.wasteMinutesDaily === null
      ? null
      : `lãng phí ≤ ${fmtMin(targets.wasteMinutesDaily)}/ngày`,
    targets.wasteMoneyWeekly === null ? null : `tiền phí ≤ ${vnd(targets.wasteMoneyWeekly)}/tuần`,
    !GOLDEN_HOURS || targets.goldenMinutesWeekly === null
      ? null
      : `giờ vàng ≥ ${fmtMin(targets.goldenMinutesWeekly)}/tuần`,
  ].filter((x) => x !== null);

  return (
    <div className="card">
      <div className="row">
        <div className="label">Mục tiêu của tôi</div>
        <button type="button" className="nhac__them" onClick={() => setMo(!mo)}>
          {mo ? 'Đóng' : tomTat.length === 0 ? 'Đặt mục tiêu' : 'Sửa'}
        </button>
      </div>
      {!mo && (
        <p className="sm day__chu">
          {tomTat.length === 0
            ? 'Chưa đặt. Mira đang dùng gợi ý: mức đầu của bạn trừ 10%.'
            : tomTat.join(' · ')}
        </p>
      )}
      {mo && (
        <div className="kpi-dat">
          <label htmlFor="mt-phut">Giờ lãng phí tối đa mỗi ngày</label>
          <div className="kpi-dat__o">
            <input
              id="mt-phut"
              inputMode="numeric"
              value={phut}
              placeholder={
                suggestions.wasteMinutesDaily === null
                  ? ''
                  : `gợi ý ${suggestions.wasteMinutesDaily}`
              }
              onChange={(e) => setPhut(e.target.value)}
            />
            <span className="sm">phút</span>
          </div>
          <label htmlFor="mt-tien">Tiền lãng phí tối đa mỗi tuần</label>
          <div className="kpi-dat__o">
            <input
              id="mt-tien"
              inputMode="decimal"
              value={tien}
              placeholder={
                suggestions.wasteMoneyWeekly === null
                  ? ''
                  : `gợi ý ${suggestions.wasteMoneyWeekly / 1000}`
              }
              onChange={(e) => setTien(e.target.value)}
            />
            <span className="sm">nghìn đồng</span>
          </div>
          {GOLDEN_HOURS && (
            <>
              <label htmlFor="mt-vang">Giờ vàng mỗi tuần</label>
              <div className="kpi-dat__o">
                <input
                  id="mt-vang"
                  inputMode="decimal"
                  value={vang}
                  onChange={(e) => setVang(e.target.value)}
                />
                <span className="sm">giờ</span>
              </div>
            </>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <span className="sm faint">Để trống là chưa đặt.</span>
            <button type="button" className="edit__save" onClick={() => void luu()}>
              Lưu
            </button>
          </div>
          {loi !== null && <p className="sm day__chu">{loi}</p>}
        </div>
      )}
    </div>
  );
}
