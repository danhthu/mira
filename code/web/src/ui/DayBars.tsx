import { addDays, weekdayShort } from '../lib/date';
import { hours as fmtHours } from '../lib/format';
import { t } from '../i18n';
import { Columns } from './Columns';

const THU = [0, 1, 2, 3, 4, 5, 6].map(weekdayShort);

/**
 * Bảy cột giờ đã ghi từng ngày trong tuần, ngày đang chọn tô đậm kèm nhãn nổi. Mặc định
 * chọn hôm nay; chạm cột khác để xem ngày đó. Ngày chưa tới thì không vẽ cột.
 */
export function DayBars({
  week,
  today,
  entries,
}: {
  readonly week: string;
  readonly today: string;
  readonly entries: readonly { readonly date: string; readonly minutes: number }[];
}) {
  const days = THU.map((_, i) => addDays(week, i));
  const values = days.map((d) =>
    d > today ? null : entries.filter((e) => e.date === d).reduce((t, e) => t + e.minutes, 0),
  );
  // Chọn sẵn ngày chiếm nhiều giờ nhất, tô cam (28/11/2026, theo ý Founder): câu mắt hỏi
  // trước là "ngày nào ngốn nhất", không phải "hôm nay bao nhiêu". Bằng nhau thì lấy ngày
  // đầu. Tuần chưa ghi gì thì rơi về hôm nay.
  const nhieuNhat = values.reduce<number>(
    (best, v, i) => ((v ?? 0) > (values[best] ?? 0) ? i : best),
    0,
  );
  const initial = (values[nhieuNhat] ?? 0) > 0 ? nhieuNhat : Math.max(0, days.indexOf(today));
  // key theo cột chọn sẵn: số liệu về sau lần dựng đầu thì chọn lại, không kẹt ở hôm nay.
  return (
    <Columns
      key={initial}
      labels={THU}
      values={values}
      initial={initial}
      fmt={fmtHours}
      floor={60}
      color="var(--peak)"
      ariaLabel={t('ui.dayBarsAria')}
    />
  );
}

/** Năm đoạn của một tháng: 1–7, 8–14, 15–21, 22–28, 29 tới cuối tháng. */
const DOAN = [
  [1, 7],
  [8, 14],
  [15, 21],
  [22, 28],
  [29, 31],
] as const;

/**
 * Chi ra theo từng tuần của tháng (chi tiêu cộng lãng phí): năm cột, đoạn chứa hôm nay
 * chọn sẵn. Tháng đã qua thì chọn đoạn cuối. Đoạn chưa tới thì không vẽ.
 */
export function MonthBars({
  month,
  today,
  entries,
  fmt,
}: {
  readonly month: string;
  readonly today: string;
  readonly entries: readonly { readonly date: string; readonly amount: number }[];
  readonly fmt: (n: number) => string;
}) {
  const [y, m] = month.split('-').map(Number);
  const cuoi = new Date(Date.UTC(y ?? 2026, m ?? 1, 0)).getUTCDate();
  const thangNay = today.slice(0, 7) === month;
  const homNay = thangNay ? Number(today.slice(8, 10)) : 99;
  const values = DOAN.map(([a, b]) =>
    a > homNay
      ? null
      : entries
          .filter((e) => {
            const d = Number(e.date.slice(8, 10));
            return e.date.startsWith(month) && d >= a && d <= b;
          })
          .reduce((t, e) => t + e.amount, 0),
  );
  const labels = DOAN.map(([a, b]) => `${a}–${Math.min(b, cuoi)}`);
  const initial = thangNay ? DOAN.findIndex(([a, b]) => homNay >= a && homNay <= b) : 4;
  return (
    <Columns
      labels={labels}
      values={values}
      initial={Math.max(0, initial)}
      fmt={fmt}
      ariaLabel={t('ui.monthBarsAria')}
    />
  );
}
