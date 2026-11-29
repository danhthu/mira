import { minutes as fmtMinutes, vnd } from '../../lib/format';
import type { Reclaim } from '../../lib/reclaim';
import { MIN_AFTER } from '../../lib/reclaim';
import { t } from '../../i18n';

const perDay = (x: string): string => t('goal.perDayX', { x });
const perWeek = (x: string): string => t('goal.perWeekX', { x });

/**
 * "Lãng phí → Mục tiêu": phần lãng phí giành lại được, và nó đã đi vào mục tiêu chưa.
 *
 * Thay thẻ "Nguyên liệu lấy từ đâu" (27/11/2026). Thẻ cũ lấy GIỜ LÃNG PHÍ ĐÃ GHI làm
 * nguồn, nên lãng phí càng nhiều càng "đủ nguyên liệu". Lý do đầy đủ ở `lib/reclaim.ts`.
 *
 * Hai hàng, cùng một câu hỏi: giờ bớt được có đủ nuôi các mục tiêu không; tiền bớt được
 * đã chuyển sang đầu tư chưa.
 */
export function ReclaimCard({
  time,
  money,
  neededMinutes,
  investedWeekly,
}: {
  readonly time: Reclaim;
  readonly money: Reclaim;
  /** Tổng giờ mỗi tuần các mục tiêu đang chạy cần lấy từ lãng phí. */
  readonly neededMinutes: number;
  /** Trung bình tiền đầu tư mỗi tuần, cùng những tuần với "hiện tại". */
  readonly investedWeekly: number | null;
}) {
  const phanGio = neededMinutes === 0 ? 0 : Math.min(1, time.perWeek / neededMinutes);
  const phanTien =
    money.perWeek === 0 || investedWeekly === null
      ? 0
      : Math.min(1, investedWeekly / money.perWeek);

  return (
    <div className="card giu">
      <div className="label">{t('goal.wasteToGoal')}</div>

      <Hang
        ten={t('goal.rowTime')}
        r={time}
        fmtMuc={(v) => perDay(fmtMinutes(Math.round(v)))}
        giu={perWeek(fmtMinutes(time.perWeek))}
        phan={phanGio}
        dich={
          neededMinutes === 0
            ? t('goal.noGoalNeedsTime')
            : time.perWeek >= neededMinutes
              ? t('goal.enoughTime', { x: fmtMinutes(neededMinutes) })
              : t('goal.needTime', {
                  x: fmtMinutes(neededMinutes),
                  y: fmtMinutes(neededMinutes - time.perWeek),
                })
        }
      />

      <Hang
        ten={t('goal.rowMoney')}
        r={money}
        fmtMuc={(v) => perWeek(vnd(Math.round(v)))}
        giu={perWeek(vnd(money.perWeek))}
        phan={phanTien}
        dich={
          money.perWeek === 0
            ? investedWeekly !== null && investedWeekly > 0
              ? t('goal.investedOnly', { x: vnd(investedWeekly) })
              : ''
            : investedWeekly === null || investedWeekly === 0
              ? t('goal.notInvested')
              : investedWeekly >= money.perWeek
                ? t('goal.investedMore', { x: vnd(investedWeekly) })
                : t('goal.investedPart', { x: vnd(investedWeekly), y: vnd(money.perWeek) })
        }
      />
    </div>
  );
}

function Hang({
  ten,
  r,
  fmtMuc,
  giu,
  phan,
  dich,
}: {
  readonly ten: string;
  readonly r: Reclaim;
  readonly fmtMuc: (v: number) => string;
  readonly giu: string;
  readonly phan: number;
  readonly dich: string;
}) {
  // Bốn trạng thái, mỗi trạng thái một câu. Không trạng thái nào là lời trách.
  const dauGhi = ` (${t('goal.fromStart')})`;
  const chu =
    r.baseline === null
      ? t('goal.noBaseline')
      : r.current === null
        ? t('goal.baselineWait', {
            base: fmtMuc(r.baseline),
            note: r.fromStart ? dauGhi : '',
            n: MIN_AFTER - r.weeksAfter,
          })
        : r.above
          ? r.hard
            ? t('goal.aboveHard', { cur: fmtMuc(r.current), base: fmtMuc(r.baseline) })
            : t('goal.above', { cur: fmtMuc(r.current), base: fmtMuc(r.baseline) })
          : t('goal.down', {
              base: fmtMuc(r.baseline),
              note: r.fromStart ? dauGhi : ` (${t('goal.beforeGoal')})`,
              cur: fmtMuc(r.current),
            });

  return (
    <div className="giu__hang">
      <div className="row">
        <b>{ten}</b>
        <b className={r.perWeek > 0 ? 'giu__so giu__so--tot' : 'giu__so'}>
          {r.current === null ? '—' : t('goal.reclaimed', { x: giu })}
        </b>
      </div>
      <div className="giu__thanh" aria-hidden="true">
        <i style={{ width: `${Math.round(phan * 100)}%` }} />
      </div>
      <div className="sm giu__chu">{chu}</div>
      {dich !== '' && r.baseline !== null && <div className="sm giu__chu">{dich}</div>}
    </div>
  );
}
