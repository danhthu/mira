import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { MoneyMonth } from '@mira/contract';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { monthOf, today } from '../../lib/date';
import { vnd } from '../../lib/format';
import { softly } from '../../lib/netIssue';
import { t } from '../../i18n';
import { monthName } from '../../lib/date';
import { monthWord } from './labels';

/** YYYY-MM lùi `n` tháng. */
function lui(thang: string, n: number): string {
  const [y, m] = thang.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 - n, 1)).toISOString().slice(0, 7);
}

/** Bốn khoản ra, xếp chồng. Cùng thứ tự và màu với vòng dòng tiền. */
const RA = [
  // Không đỏ (28/11/2026, audit): đỏ chỉ dùng trong thẻ Dòng tiền. Cùng màu ô Chi tiêu ở đó.
  { key: 'monthlyExpense', ten: t('money.tileExpense'), color: 'var(--tile-expense)' },
  { key: 'wastedMoney', ten: t('money.tileWaste'), color: 'var(--waste)' },
  { key: 'investment', ten: t('money.tileInvest'), color: 'var(--work)' },
  { key: 'debtPayment', ten: t('money.tileDebt'), color: 'var(--navy)' },
  { key: 'loanRepayment', ten: t('money.tileRepayShort'), color: 'var(--candy)' },
] as const;

const SO_THANG = 6;

/**
 * "Xem tất cả" của thẻ Tổng quan tháng này: sáu tháng, cột chồng bốn khoản ra, vạch
 * ngang là thu nhập tháng đó. Cột vượt vạch là tháng tiêu quá thu. Đúng khuôn màn Từng
 * tuần bên Thời gian (28/11/2026).
 */
export function MonthsScreen() {
  const now = monthOf(today());
  const thang = Array.from({ length: SO_THANG }, (_, i) => lui(now, SO_THANG - 1 - i));
  const state = useAsync(
    async () =>
      Promise.all(
        thang.map((t) =>
          store
            .getMoney(t)
            .then((r) => r.month)
            .catch(softly(null)),
        ),
      ),
    [now],
  );
  const [pick, setPick] = useState<number>(SO_THANG - 1);

  const rows: readonly (MoneyMonth | null)[] = state.data ?? [];
  const ra = (r: MoneyMonth | null) => RA.reduce((t, k) => t + (r?.[k.key] ?? 0), 0);
  const coMuc = new Set(
    RA.filter((k) => (state.data ?? []).some((r) => (r?.[k.key] ?? 0) > 0)).map((k) => k.key),
  );
  const chon = rows[pick] ?? null;

  const W = 336;
  const H = 150;
  const top = 10;
  const base = 124;
  const slot = W / SO_THANG;
  const bw = slot * 0.56;
  const max = Math.max(1, ...rows.map((r) => Math.max(ra(r), r?.netIncome ?? 0))) * 1.08;
  const h = (v: number) => ((base - top) * v) / max;
  const x = (i: number) => i * slot + (slot - bw) / 2;

  return (
    <div className="screen-body">
      <Link to="/tai-chinh" className="sm">
        ‹ {t('common.tabMoney')}
      </Link>
      <div className="title">{t('money.byMonth')}</div>

      <div className="card tuan">
        <div className="row">
          <div className="label">{t('money.lastSixMonths')}</div>
        </div>

        <div className="tuan__so">
          {chon === null ? (
            <>
              <b>—</b>
              <span>
                {t('money.monthNoData', { month: monthName(Number(thang[pick]?.slice(5))) })}
              </span>
            </>
          ) : (
            <>
              <b>{vnd(ra(chon))}</b>
              <span>
                {t('money.outInMonth', { month: monthWord(Number(thang[pick]?.slice(5))) })}
                {chon.netIncome != null && chon.netIncome > 0
                  ? t(
                      chon.netIncome - ra(chon) >= 0
                        ? 'money.incomeAndLeft'
                        : 'money.incomeAndShort',
                      {
                        income: vnd(chon.netIncome),
                        diff: vnd(Math.abs(chon.netIncome - ra(chon))),
                      },
                    )
                  : ''}
              </span>
            </>
          )}
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="tuan__svg"
          role="img"
          aria-label={t('money.chartAria')}
        >
          <line x1={0} x2={W} y1={base} y2={base} stroke="var(--line)" strokeWidth={1} />
          {thang.map((thangI, i) => {
            const r = rows[i] ?? null;
            const mo = pick === i ? 1 : 0.5;
            let y = base;
            const thu = r?.netIncome ?? 0;
            return (
              <g key={thangI} onClick={() => setPick(i)} style={{ cursor: 'pointer' }}>
                <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
                {ra(r) === 0 && (
                  <rect x={x(i)} y={base - 3} width={bw} height={3} rx={1.5} fill="var(--line)" />
                )}
                {RA.map((k) => {
                  const hh = h(r?.[k.key] ?? 0);
                  if (hh <= 0) return null;
                  y -= hh;
                  return (
                    <rect
                      key={k.key}
                      x={x(i)}
                      y={y}
                      width={bw}
                      height={hh}
                      fill={k.color}
                      opacity={mo}
                    />
                  );
                })}
                {thu > 0 && (
                  <line
                    x1={x(i) - 4}
                    x2={x(i) + bw + 4}
                    y1={base - h(thu)}
                    y2={base - h(thu)}
                    stroke="var(--family-ink)"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    opacity={mo}
                  />
                )}
                <text
                  x={x(i) + bw / 2}
                  y={H - 6}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={pick === i ? 700 : 400}
                  fill={pick === i ? 'var(--fg)' : 'var(--fg-dim)'}
                >
                  {i === SO_THANG - 1
                    ? t('money.thisMonthCol')
                    : t(`money.monShort${Number(thangI.slice(5))}`)}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="sm tuan__chu">
          {/* Mục nào sáu tháng đều bằng 0 thì không vào chú giải ("Trả vay 0"). */}
          {RA.filter((k) => coMuc.has(k.key)).map((k) => (
            <span key={k.key} className="tuan__muc">
              <span className="tuan__o" style={{ background: k.color }} />
              {k.ten}
              {chon !== null && ` ${vnd(chon[k.key] ?? 0)}`}
            </span>
          ))}
          <span className="tuan__muc">
            <span className="tuan__o" style={{ background: 'var(--family-ink)', height: 3 }} />
            {t('money.incomeLegend')}
          </span>
        </div>
        <div className="sm tuan__chu">{t('money.chartNote')}</div>
        {/* Màn Tài chính không còn nút lùi tháng: tháng cũ mở từ đây. */}
        {chon !== null && (
          <Link
            to={pick === SO_THANG - 1 ? '/tai-chinh' : `/tai-chinh?thang=${thang[pick] ?? ''}`}
            className="xem-het"
            style={{ display: 'inline-block', marginTop: 10 }}
          >
            {t('money.seeMonthFlow', { month: monthWord(Number(thang[pick]?.slice(5))) })}{' '}
            <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
    </div>
  );
}
