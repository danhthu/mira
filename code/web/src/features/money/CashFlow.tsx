/**
 * Dòng tiền tháng: NGUỒN TIỀN ở trên, SỬ DỤNG TIỀN ở dưới (29/11/2026, theo bản thiết kế
 * Founder gửi). Thay cho vòng dòng tiền.
 *
 * ─────────────────────── VÌ SAO BỎ VÒNG ───────────────────────
 *
 * Vòng chỉ có một mẫu số. Tháng chi vượt thu rồi vay bù thì vòng phải chọn: lấy thu nhập
 * làm mẫu thì các lát tràn quá 100%, lấy tổng ra làm mẫu thì khoản vay biến mất. Hai thanh
 * tách được hai câu: tiền từ đâu (thu nhập, và phần sọc là đi vay), rồi tiền đi đâu (mỗi ô
 * to theo số tiền, phần trăm so với thu nhập).
 *
 * Khung của phần Sử dụng = thu nhập + vay. Còn thiếu mà chưa ghi vay thì phần thiếu là
 * một đoạn sọc riêng ở thanh Nguồn, gọi đúng tên "chưa rõ nguồn bù", không đoán là vay.
 *
 * ─────────────────────── MÀU ───────────────────────
 *
 * Thâm hụt và phần sọc ở thanh Nguồn tô ĐỎ, đúng bản thiết kế. Founder mở ngoại lệ cho
 * ràng buộc cứng số 3 ở chỗ này (29/11/2026): một tháng tiêu quá thu là tín hiệu cần nhìn
 * thấy ngay. Các ô dùng bộ token `--tile-*`, đủ tối để chữ trắng đạt 4,5:1 —
 * `npm run check-colors` canh.
 */
import type { MoneyFlowCell, MoneyMonth } from '@mira/contract';
import { Link } from 'react-router-dom';
import { vnd } from '../../lib/format';
import type { IncomeSplit } from '../../lib/incomeKind';
import type { ExpenseSplit } from '../../lib/expenseKind';
import { t } from '../../i18n';
import { rich } from './labels';

interface O {
  readonly ten: string;
  readonly so: number;
  readonly color: string;
  readonly soc?: boolean;
  readonly cell: MoneyFlowCell | null;
}

interface Rect {
  readonly o: O;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/**
 * Chia khung theo kiểu cắt đôi: nhóm đầu gom tới khi đủ nửa tổng, cắt theo cạnh dài, rồi
 * chia tiếp từng nửa. Ô lớn nhất đứng một mình ở góc trái, như bản thiết kế.
 */
function chia(os: readonly O[], x: number, y: number, w: number, h: number): Rect[] {
  if (os.length === 0) return [];
  const [dau] = os;
  if (os.length === 1 && dau !== undefined) return [{ o: dau, x, y, w, h }];
  const tong = os.reduce((t, o) => t + o.so, 0);
  let k = 0;
  let a = 0;
  while (k < os.length - 1 && a + (os[k]?.so ?? 0) <= tong / 2) {
    a += os[k]?.so ?? 0;
    k += 1;
  }
  if (k === 0) {
    a = os[0]?.so ?? 0;
    k = 1;
  }
  const A = os.slice(0, k);
  const B = os.slice(k);
  const r = a / tong;
  return w >= h
    ? [...chia(A, x, y, w * r, h), ...chia(B, x + w * r, y, w * (1 - r), h)]
    : [...chia(A, x, y, w, h * r), ...chia(B, x, y + h * r, w, h * (1 - r))];
}

export function CashFlow({
  row,
  title,
  income,
  expense,
}: {
  readonly row: MoneyMonth | null;
  readonly title: string;
  /** Thu nhập tách thường xuyên / phát sinh. Tổng hai phần bằng `row.netIncome`. */
  readonly income: IncomeSplit;
  /** Chi tiêu tách thiết yếu / hưởng thụ. Tổng hai phần bằng `row.monthlyExpense`. */
  readonly expense: ExpenseSplit;
}) {
  const thu = row?.netIncome ?? null;

  // Chưa nhập thu nhập thì KHÔNG vẽ. Phần trăm không có mẫu số là phần trăm bịa.
  if (thu === null || thu <= 0) {
    return (
      <div className="card">
        <div className="label">{title}</div>
        <p className="empty" style={{ marginTop: 10 }}>
          {rich(t('money.cashFlowEmpty'), {
            income: <b>{t('money.netIncomeTerm')}</b>,
            plus: <b>+</b>,
          })}
        </p>
      </div>
    );
  }

  const chi = row?.monthlyExpense ?? 0;
  const phi = row?.wastedMoney ?? 0;
  const dauTu = row?.investment ?? 0;
  const traNo = row?.debtPayment ?? 0;
  const traVay = row?.loanRepayment ?? 0;
  const vay = row?.shortTermLoan ?? 0;

  const ra = chi + phi + dauTu + traNo + traVay;
  // Cân đối của tháng: thu nhập trừ MỌI khoản ra, kể cả đầu tư. Khác "mức dư" (không trừ
  // đầu tư): câu ở đây là "tháng này tiền có đủ chảy không", và tiền gửi tiết kiệm cũng
  // phải có nguồn.
  const can = thu - ra;
  const thieuChuaRo = Math.max(0, -can - vay);
  const conLai = Math.max(0, can + vay);
  const nho = Math.abs(can) < thu * 0.01;

  // Một dòng nhỏ (29/11/2026, theo ý Founder): "Thu nhập: 15tr, hụt: −2,2tr". Chỉ nói
  // khi HỤT (28/11/2026): phần dư đã nằm trong ô Còn lại của biểu đồ, nói lại là đếm hai lần.
  const hut = can < 0 && !nho;

  const khung = thu + vay + thieuChuaRo;
  const hepTx = income.regular > 0 && income.regular / khung < 0.3;
  const pct = (n: number) => `${Math.round((n * 100) / thu)}%`;

  const os: readonly O[] = (
    [
      // Chi tiêu tách hai ô (29/11/2026, theo bản thiết kế): thiết yếu và hưởng thụ.
      // Hai phần không khớp tổng (chưa tải xong khoản lẻ) thì giữ một ô Chi tiêu.
      ...(expense.essential + expense.leisure === chi
        ? [
            {
              ten: t('money.tileEssential'),
              so: expense.essential,
              color: 'var(--tile-expense)',
              cell: 'monthlyExpense' as const,
            },
            {
              ten: t('money.tileLeisure'),
              so: expense.leisure,
              color: 'var(--tile-leisure)',
              cell: 'monthlyExpense' as const,
            },
          ]
        : [
            {
              ten: t('money.tileExpense'),
              so: chi,
              color: 'var(--tile-expense)',
              cell: 'monthlyExpense' as const,
            },
          ]),
      { ten: t('money.tileInvest'), so: dauTu, color: 'var(--tile-invest)', cell: 'investment' },
      { ten: t('money.tileWaste'), so: phi, color: 'var(--tile-waste)', cell: 'wastedMoney' },
      { ten: t('money.tileDebt'), so: traNo, color: 'var(--tile-debt)', cell: 'debtPayment' },
      {
        ten: t('money.tileRepay'),
        so: traVay,
        color: 'var(--tile-repay)',
        soc: true,
        cell: 'loanRepayment',
      },
      { ten: t('money.tileLeft'), so: conLai, color: 'var(--tile-left)', cell: null },
    ] as const satisfies readonly O[]
  )
    .filter((o) => o.so > 0)
    .sort((a, b) => b.so - a.so);

  // Khung danh nghĩa 340 × 300 để chọn hướng cắt; vẽ ra bằng phần trăm.
  const W = 340;
  const H = 190;
  const rects = chia(os, 0, 0, W, H);

  return (
    <section className="card dt" aria-label={title}>
      <div className="row">
        <div className="label">{title}</div>
        <Link to="/tai-chinh/tung-thang" className="xem-het">
          {t('common.seeAll')} <span aria-hidden="true">›</span>
        </Link>
      </div>

      <div className="dt__so dt__so--nho">
        {rich(t('money.cfIncome'), { amount: <b>{vnd(thu)}</b> })}
        {hut && (
          <>
            , <b className="dt__hut">{t('money.cfShort', { amount: vnd(can) })}</b>
          </>
        )}
      </div>

      <div className="dt__nguon">
        {/* Thu nhập hai màu (29/11/2026): thường xuyên và phát sinh. Phần nào quá hẹp
            thì không chữ, tên và số nằm ở dòng chú dưới thanh. */}
        {income.regular > 0 && (
          <Link
            to="/tai-chinh/netIncome"
            className="dt__thu"
            style={{ flexGrow: income.regular / khung }}
            aria-label={t('money.incomeRegularAria', { amount: vnd(income.regular) })}
          >
            {income.regular / khung >= 0.3
              ? t('money.incomeRegular', { amount: vnd(income.regular) })
              : ''}
          </Link>
        )}
        {income.extra > 0 && (
          <Link
            to="/tai-chinh/netIncome"
            className="dt__thu dt__thu--ps"
            style={{ flexGrow: income.extra / khung }}
            aria-label={t('money.incomeExtraAria', { amount: vnd(income.extra) })}
          >
            {/* Không nhãn (28/11/2026, theo ý Founder): màu đoạn đã nói đây là phần thêm. */}
          </Link>
        )}
        {income.regular + income.extra === 0 && (
          <Link to="/tai-chinh/netIncome" className="dt__thu" style={{ flexGrow: thu / khung }}>
            {t('money.incomeTotal', { amount: vnd(thu) })}
          </Link>
        )}
        {vay > 0 && (
          <Link
            to="/tai-chinh/shortTermLoan"
            className="dt__vay"
            style={{ flexGrow: vay / khung }}
            aria-label={t('money.loanAmount', { amount: vnd(vay) })}
          />
        )}
        {thieuChuaRo > 0 && (
          <span
            className="dt__vay dt__vay--chua"
            style={{ flexGrow: thieuChuaRo / khung }}
            aria-label={t('money.stillShort', { amount: vnd(thieuChuaRo) })}
          />
        )}
      </div>
      {/* Phần thiếu chưa rõ nguồn: chỉ còn đoạn sọc, không nhãn (29/11/2026). Câu cuối thẻ
          đã nói con số. */}
      {/* Dòng chú dưới thanh: chỉ cho phần quá hẹp không ghi chữ được bên trong. */}
      {(vay > 0 || hepTx) && (
        <div className="dt__nguon-chu">
          {hepTx && (
            <span className="dt__chu-tx">
              {t('money.incomeRegular', { amount: vnd(income.regular) })}
            </span>
          )}
          {vay > 0 && <span>{t('money.loanAmount', { amount: vnd(vay) })}</span>}
        </div>
      )}

      {/* Khung kiểu bản đồ nhiệt chứng khoán (29/11/2026): chữ nằm giữa ô, ô vừa thì chỉ
          còn phần trăm, ô nhỏ thì không chữ. Tên và số đầy đủ nằm ở chú giải màu bên dưới. */}
      <div className="dt__map">
        {rects.map(({ o, x, y, w, h }) => {
          const muc = w >= 110 && h >= 64 ? 'du' : w >= 52 && h >= 34 ? 'so' : 'trong';
          return (
            <Link
              key={o.ten}
              to={o.cell === null ? '/tai-chinh/netIncome' : `/tai-chinh/${o.cell}`}
              className={`dt__o${o.soc === true ? ' dt__o--soc' : ''}`}
              aria-label={`${o.ten} ${pct(o.so)} · ${vnd(o.so)}`}
              style={{
                left: `${(x * 100) / W}%`,
                top: `${(y * 100) / H}%`,
                width: `${(w * 100) / W}%`,
                height: `${(h * 100) / H}%`,
                ['--o' as string]: o.color,
              }}
            >
              {muc === 'du' && <b>{o.ten}</b>}
              {muc !== 'trong' && <span>{pct(o.so)}</span>}
            </Link>
          );
        })}
      </div>
      <div className="dt__giai">
        {os.map((o) => (
          <span key={o.ten}>
            <i className={o.soc === true ? 'is-soc' : undefined} style={{ background: o.color }} />
            {/* Chỉ tên (29/11/2026): số tiền đọc ở nhãn từng nhóm bên dưới. */}
            {o.ten}
          </span>
        ))}
      </div>

      <p className="sm dt__chu">
        {vay > 0 && <>{t('money.cfNoteFrame', { total: vnd(khung) })}</>}
        {vay > 0 && dauTu > 0 && (
          <>{t('money.cfNoteLoanInvest', { loan: vnd(vay), invest: vnd(dauTu) })}</>
        )}
        {traVay > 0 && <>{t('money.cfNoteRepay')}</>}
      </p>
    </section>
  );
}
