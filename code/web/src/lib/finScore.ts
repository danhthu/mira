import type { MoneyMonth } from '@mira/contract';

/**
 * Điểm sức khoẻ tài chính, 0–100 (29/11/2026, theo ý Founder).
 *
 * ─────────────────────── BỐN PHẦN, MỖI PHẦN MỘT CÂU HỎI ───────────────────────
 *
 *   Mức dư      30 điểm  Thu nhập tháng này có đủ cho chi tiêu, lãng phí, trả nợ, trả vay?
 *                        ≥ +20% thu nhập là đủ điểm, ≤ −20% là 0, ở giữa chia đều.
 *   Nợ          25 điểm  Tổng nợ trên tổng tài sản. 0% đủ điểm, ≥ 50% là 0.
 *   Dự phòng    25 điểm  Tiền mặt, tiết kiệm chia cho chi tiêu một tháng (chi + lãng phí).
 *                        ≥ 6 tháng là đủ điểm, 0 tháng là 0.
 *   Vay bù      20 điểm  Tháng này có phải vay ngắn hạn để bù không. Không vay đủ điểm;
 *                        vay bằng 20% thu nhập trở lên là 0.
 *
 * Mọi ngưỡng ở đây là ĐẶT TAY, không đo từ dữ liệu ai: 6 tháng dự phòng và nợ dưới 50%
 * tài sản là hai mốc quen thuộc của sách tài chính cá nhân, phần còn lại là chọn cho
 * tròn. Đổi ngưỡng thì đổi ở `PHAN`, bài kiểm ở `__tests__/finScore.test.ts` sẽ nói gì đổi.
 *
 * Thiếu số nào thì bỏ phần đó và quy phần còn lại lên thang 100. Ít hơn ba phần thì
 * không chấm: một con số dựng từ một câu hỏi là phán xét, không phải điểm.
 */

export interface ScorePart {
  readonly key: 'surplus' | 'debt' | 'reserve' | 'loan';
  readonly ten: string;
  readonly max: number;
  /** Điểm đạt được, null khi thiếu số để chấm. */
  readonly diem: number | null;
  /** Một câu nói con số thật đằng sau điểm. */
  readonly chu: string;
}

export interface FinScore {
  /** 0–100, null khi chưa đủ ba phần. */
  readonly score: number | null;
  readonly label: string;
  readonly parts: readonly ScorePart[];
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function totalAssets(m: MoneyMonth | null): number | null {
  if (m === null) return null;
  const xs = [m.realEstate, m.financialAssets, m.cashSavings];
  return xs.every((v) => v === null) ? null : xs.reduce<number>((t, v) => t + (v ?? 0), 0);
}

export function totalDebt(m: MoneyMonth | null): number | null {
  if (m === null) return null;
  const xs = [m.longTermDebt, m.shortTermDebt];
  if (xs.every((v) => v === null)) return m.debtBalance;
  return xs.reduce<number>((t, v) => t + (v ?? 0), 0);
}

/** Câu của phần Mức dư, kèm cân đối sau đầu tư khi có đầu tư. */
function chuMucDu(s: number, sauDauTu: number, dauTu: number): string {
  const dau = `${s >= 0 ? 'Dư' : 'Thiếu'} ${pct(Math.abs(s))} thu nhập sau chi, trả nợ, trả vay.`;
  if (dauTu <= 0) return dau;
  return `${dau} Tính cả ${trieu(dauTu)} đầu tư thì ${sauDauTu >= 0 ? 'dư' : 'hụt'} ${trieu(Math.abs(sauDauTu))}.`;
}

/** "2,2tr", "900k": cùng cách ghi với thẻ Dòng tiền. */
function trieu(v: number): string {
  return v >= 1e6
    ? `${(Math.round(v / 1e5) / 10).toString().replace('.', ',')}tr`
    : `${Math.round(v / 1e3)}k`;
}

/** Tiền ra trừ đầu tư: thứ thu nhập phải gánh. Đầu tư chuyển sang tài sản, không mất. */
export function spentOut(m: MoneyMonth): number {
  return (
    (m.monthlyExpense ?? 0) + (m.wastedMoney ?? 0) + (m.debtPayment ?? 0) + (m.loanRepayment ?? 0)
  );
}

export function finScore(m: MoneyMonth | null): FinScore {
  const thu = m?.netIncome ?? null;
  const coThu = thu !== null && thu > 0;

  const surplus: ScorePart = (() => {
    if (m === null || !coThu || m.monthlyExpense === null) {
      return {
        key: 'surplus',
        ten: 'Mức dư',
        max: 30,
        diem: null,
        chu: 'Chưa có thu nhập và chi tiêu tháng này.',
      };
    }
    const s = (thu - spentOut(m)) / thu;
    return {
      key: 'surplus',
      ten: 'Mức dư',
      max: 30,
      diem: 30 * clamp01((s + 0.2) / 0.4),
      // Nói cả con số của thẻ Dòng tiền (28/11/2026, audit): Mức dư không trừ đầu tư — đầu
      // tư là để dành — còn Dòng tiền trừ cả đầu tư. Hai câu đặt cạnh nhau thì người đọc
      // thấy vì sao "thiếu 4%" và "hụt 2,2tr" cùng đúng.
      chu: chuMucDu(s, thu - spentOut(m) - (m.investment ?? 0), m.investment ?? 0),
    };
  })();

  const debt: ScorePart = (() => {
    const ts = totalAssets(m);
    const no = totalDebt(m);
    if (ts === null || ts <= 0 || no === null) {
      return { key: 'debt', ten: 'Nợ', max: 25, diem: null, chu: 'Chưa khai tài sản và nợ.' };
    }
    const d = no / ts;
    return {
      key: 'debt',
      ten: 'Nợ',
      max: 25,
      diem: 25 * clamp01(1 - d / 0.5),
      chu: `Nợ bằng ${pct(d)} tổng tài sản.`,
    };
  })();

  const reserve: ScorePart = (() => {
    const chi = (m?.monthlyExpense ?? 0) + (m?.wastedMoney ?? 0);
    if (m === null || m.cashSavings === null || chi <= 0) {
      return {
        key: 'reserve',
        ten: 'Dự phòng',
        max: 25,
        diem: null,
        chu: 'Chưa khai tiền mặt, tiết kiệm.',
      };
    }
    const thang = m.cashSavings / chi;
    return {
      key: 'reserve',
      ten: 'Dự phòng',
      max: 25,
      diem: 25 * clamp01(thang / 6),
      chu: `Tiền mặt đủ sống ${thang >= 100 ? 'trên 100' : thang.toFixed(1).replace('.', ',')} tháng.`,
    };
  })();

  const loan: ScorePart = (() => {
    if (m === null || !coThu) {
      return {
        key: 'loan',
        ten: 'Vay bù',
        max: 20,
        diem: null,
        chu: 'Chưa có thu nhập tháng này.',
      };
    }
    const vay = m.shortTermLoan ?? 0;
    return {
      key: 'loan',
      ten: 'Vay bù',
      max: 20,
      diem: 20 * clamp01(1 - vay / (0.2 * thu)),
      chu: vay > 0 ? `Vay ngắn hạn ${pct(vay / thu)} thu nhập để bù.` : 'Không phải vay để bù.',
    };
  })();

  const parts = [surplus, debt, reserve, loan];
  const co = parts.filter((p) => p.diem !== null);
  // Ít nhất BA phần (28/11/2026, audit): chỉ có Mức dư và Vay bù thì điểm từng ra 100
  // "Vững" cho một tháng mới ghi 900k chi tiêu — Vay bù không vay là đủ điểm, nên hai phần
  // ấy chưa nói được gì về sức khoẻ.
  if (co.length < 3) return { score: null, label: 'Chưa đủ số', parts };
  const diem = co.reduce((t, p) => t + (p.diem ?? 0), 0);
  const tran = co.reduce((t, p) => t + p.max, 0);
  const score = Math.round((diem * 100) / tran);
  return { score, label: nhan(score), parts };
}

function nhan(score: number): string {
  if (score >= 80) return 'Vững';
  if (score >= 60) return 'Ổn';
  if (score >= 40) return 'Cần để ý';
  return 'Chông chênh';
}
