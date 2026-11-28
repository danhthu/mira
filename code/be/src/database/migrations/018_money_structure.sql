-- Cơ cấu tài sản, cơ cấu nợ, và khoản vay ngắn hạn (29/11/2026).
--
-- ─────────────────────── HAI Ô DÒNG CHẢY MỚI ───────────────────────
--
-- `shortTermLoan`: vay ngắn hạn để bù một tháng chi vượt thu. Tiền VÀO nhưng không phải
-- thu nhập, nên nó là một ô riêng, không phải một danh mục của thu nhập.
-- `loanRepayment`: trả lại khoản ấy, kể cả lãi. Tách khỏi `debtPayment` (trả góp đều
-- đặn) để thấy tháng nào đang trả cho tháng trước.
--
-- ─────────────────────── NĂM Ô MỨC MỚI ───────────────────────
--
-- Ba loại tài sản và hai loại nợ, ảnh chụp cuối tháng như `net_worth`. Khi có cơ cấu
-- thì tài sản ròng và dư nợ suy ra từ đây (xem `effectiveLevels` bên services/money);
-- hai cột cũ KHÔNG bị ghi đè.
--
-- Cột tiền mức chuyển sang BIGINT: một căn nhà 7,5 tỷ đã vượt INTEGER (2,1 tỷ).

ALTER TABLE money ALTER COLUMN net_worth TYPE BIGINT;
ALTER TABLE money ALTER COLUMN debt_balance TYPE BIGINT;

ALTER TABLE money ADD COLUMN IF NOT EXISTS real_estate BIGINT;
ALTER TABLE money ADD COLUMN IF NOT EXISTS financial_assets BIGINT;
ALTER TABLE money ADD COLUMN IF NOT EXISTS cash_savings BIGINT;
ALTER TABLE money ADD COLUMN IF NOT EXISTS long_term_debt BIGINT;
ALTER TABLE money ADD COLUMN IF NOT EXISTS short_term_debt BIGINT;

ALTER TABLE money_entry DROP CONSTRAINT IF EXISTS money_entry_cell_check;
ALTER TABLE money_entry ADD CONSTRAINT money_entry_cell_check CHECK (
  cell IN ('netIncome', 'monthlyExpense', 'investment', 'wastedMoney', 'debtPayment',
           'shortTermLoan', 'loanRepayment')
);

ALTER TABLE money_category DROP CONSTRAINT IF EXISTS money_category_cell_check;
ALTER TABLE money_category ADD CONSTRAINT money_category_cell_check CHECK (
  cell IN ('netIncome', 'monthlyExpense', 'investment', 'wastedMoney', 'debtPayment',
           'shortTermLoan', 'loanRepayment')
);
