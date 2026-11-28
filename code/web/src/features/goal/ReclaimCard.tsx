import { minutes as fmtMinutes, vnd } from '../../lib/format';
import type { Reclaim } from '../../lib/reclaim';
import { MIN_AFTER } from '../../lib/reclaim';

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
      <div className="label">Lãng phí → Mục tiêu</div>

      <Hang
        ten="Giờ"
        r={time}
        fmtMuc={(v) => `${fmtMinutes(Math.round(v))}/ngày`}
        giu={`${fmtMinutes(time.perWeek)}/tuần`}
        phan={phanGio}
        dich={
          neededMinutes === 0
            ? 'Chưa mục tiêu nào cần giờ từ lãng phí.'
            : time.perWeek >= neededMinutes
              ? `Đủ ${fmtMinutes(neededMinutes)}/tuần các mục tiêu cần.`
              : `Mục tiêu cần ${fmtMinutes(neededMinutes)}/tuần · còn ${fmtMinutes(neededMinutes - time.perWeek)}.`
        }
      />

      <Hang
        ten="Tiền"
        r={money}
        fmtMuc={(v) => `${vnd(Math.round(v))}/tuần`}
        giu={`${vnd(money.perWeek)}/tuần`}
        phan={phanTien}
        dich={
          money.perWeek === 0
            ? investedWeekly !== null && investedWeekly > 0
              ? `Đầu tư ${vnd(investedWeekly)}/tuần.`
              : ''
            : investedWeekly === null || investedWeekly === 0
              ? 'Chưa chuyển đồng nào sang Đầu tư. Bớt được mà không chuyển thì tiền dễ trôi sang chi khác.'
              : investedWeekly >= money.perWeek
                ? `Đã đầu tư ${vnd(investedWeekly)}/tuần — nhiều hơn phần giành lại.`
                : `Đã đầu tư ${vnd(investedWeekly)}/tuần trong ${vnd(money.perWeek)} giành lại.`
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
  const chu =
    r.baseline === null
      ? 'Chưa có mức đầu: ghi đủ hai tuần là có.'
      : r.current === null
        ? `Mức đầu ${fmtMuc(r.baseline)}${r.fromStart ? ' (hai tuần đầu bạn ghi)' : ''}. Ghi đủ thêm ${MIN_AFTER - r.weeksAfter} tuần nữa là thấy giành lại được bao nhiêu.`
        : r.above
          ? r.hard
            ? `Đang ${fmtMuc(r.current)}, cao hơn mức đầu ${fmtMuc(r.baseline)}. Mấy tuần nay nặng — giữ được nhịp ghi đã là việc khó.`
            : `Đang ${fmtMuc(r.current)}, cao hơn mức đầu ${fmtMuc(r.baseline)}. Chưa giành lại được.`
          : `Từ ${fmtMuc(r.baseline)}${r.fromStart ? ' (hai tuần đầu bạn ghi)' : ' (trước mục tiêu)'} xuống ${fmtMuc(r.current)} (4 tuần gần đây).`;

  return (
    <div className="giu__hang">
      <div className="row">
        <b>{ten}</b>
        <b className={r.perWeek > 0 ? 'giu__so giu__so--tot' : 'giu__so'}>
          {r.current === null ? '—' : `Giành lại ${giu}`}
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
