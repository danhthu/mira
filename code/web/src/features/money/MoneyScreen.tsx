import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import type { WasteTrend } from '../../lib/waste';
import { WasteRow } from '../../ui/WasteBand';
import { monthOf, today } from '../../lib/date';
import { CashFlow } from './CashFlow';
import { FinHeader } from './FinHeader';
import { splitIncome } from '../../lib/incomeKind';
import { splitExpense } from '../../lib/expenseKind';
import { MoneyForm } from './MoneyForm';
import { MoneyEntryRow } from './MoneyEntryRow';
import { MoneyCatalog } from './MoneyCatalog';
import { groupByDay } from '../../lib/byDay';
import { DayHead } from '../../ui/DayHead';
import { Sheet } from '../../ui/Sheet';
import { AddButton } from '../../ui/AddButton';
import { BudgetCard } from './BudgetCard';
import { vnd } from '../../lib/format';
import { softly } from '../../lib/netIssue';
import { t } from '../../i18n';
import { monthInline, monthLabel as tenThang, rich } from './labels';

/**
 * Màn Tài chính. **Chỉ còn phần đọc** — ô nhập nằm sau nút cộng ở góc dưới.
 *
 * TỪ 26/11/2026 TIỀN GHI THEO TỪNG KHOẢN, đúng khuôn mục Thời gian: số tiền + danh mục
 * + ngày. Năm ô dòng chảy của tháng là TỔNG các khoản, không gõ tay được nữa. Hai ô mức
 * — dư nợ, tài sản ròng — vẫn gõ một con số, vì chúng là ảnh chụp chứ không phải tổng.
 *
 * Trước đây thẻ nhập nằm lẫn giữa các thẻ đọc, và nó đẩy vòng dòng tiền cùng vốn tự do
 * xuống dưới màn hình thứ hai. Hai việc khác hẳn nhau: người mở app để NGÓ phải cuộn qua
 * ô nhập, người mở app để GHI phải cuộn tìm ô nhập. Tách ra thì cả hai đều đỡ.
 *
 * NHỊP Ở ĐÂY LÀ THÁNG, KHÔNG PHẢI TUẦN. Mọi số của Mira nói "bạn là ai" nhiều hơn "tuần
 * này khác gì" (tỉ số ≥ 2,7), nhưng số tiền là rõ nhất. Nên tách: số tuần ở màn Thời
 * gian, số tháng ở đây, và chọn mốc là Tháng · Quý · Năm.
 *
 * Không có viên "Tuần" dù concept có vẽ: tiền lưu theo tháng, không có số tuần nào để
 * hiện. Một viên bấm vào rồi chẳng đổi gì là một lời hứa hão.
 */
type Moc = 'thang' | 'quy' | 'nam';

/** YYYY-MM lùi `n` tháng. */
function monthsBack(thang: string, n: number): string {
  const [y, m] = thang.split('-').map(Number);
  const d = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 - n, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * Ngày cuối của một tháng YYYY-MM.
 *
 * `${month}-31` cho tháng 30 ngày là một ngày KHÔNG TỒN TẠI. Hiện vẫn ra đúng kết quả
 * vì máy chủ so chuỗi chứ không so ngày — nhưng đó là may. Đổi sang so kiểu ngày một
 * cái là mất sạch khoản ngày 30.
 */
function ngayCuoiThang(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, m ?? 1, 0)).toISOString().slice(0, 10);
}

const monthLabel = (thang: string): string => tenThang(thang);

export function MoneyScreen() {
  // Bỏ viên Tháng · Quý · Năm và nút lùi/tới (29/11/2026, theo ý Founder): màn này nói
  // tháng hiện tại. Tháng cũ mở từ "Xem tất cả" (màn Từng tháng), đi qua `?thang=`.
  const [q] = useSearchParams();
  const nay = monthOf(today());
  const chon = q.get('thang');
  const month = chon !== null && /^\d{4}-\d{2}$/.test(chon) && chon <= nay ? chon : nay;
  const lui = month === nay ? 0 : 1;
  const mark: Moc = 'thang';
  const state = useAsync(async () => {
    const truoc = monthsBack(month, 1);
    // Tháng đang chạy: so tới đúng ngày này của tháng trước. Tháng đã qua: so trọn tháng.
    const denNgay = lui === 0 ? `${truoc}-${today().slice(8, 10)}` : ngayCuoiThang(truoc);
    const [tien, khoan, danhMuc, khoanTruoc, thuBaThang] = await Promise.all([
      store.getMoney(month),
      // Cả tháng: từ mùng 1 tới ngày 31. Ngày 31 không có thật ở tháng ngắn, nhưng so
      // chuỗi thì "2026-02-28" vẫn nhỏ hơn "2026-02-31", nên khoảng này luôn phủ đủ.
      store.listMoneyEntries(`${month}-01`, ngayCuoiThang(month)),
      store.listMoneyCategories(),
      store.listMoneyEntries(`${truoc}-01`, denNgay),
      // Ba tháng trước, để đoán khoản thu nào là thường xuyên (lib/incomeKind).
      store
        .listMoneyEntries(`${monthsBack(month, 3)}-01`, ngayCuoiThang(truoc))
        .then((xs) => xs.filter((e) => e.cell === 'netIncome'))
        .catch(softly([])),
    ]);
    return { tien, khoan, danhMuc, khoanTruoc, thuBaThang };
  }, [month]);

  const [sheetOpen, setMoKhay] = useState(false);

  const row = state.data?.tien.month ?? null;
  const derived = state.data?.tien.derived ?? null;
  const khoan = state.data?.khoan ?? [];
  const danhMuc = state.data?.danhMuc ?? [];
  // Sáu khoản mới nhất, mới trước cũ sau. Bản đầy đủ nằm ở /tai-chinh/:cell.
  const ganDay = [...khoan].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  // Mốc cho thanh tỉ lệ lấy từ ĐÚNG sáu dòng đang hiện, không lấy từ cả tháng: lấy mốc
  // từ cả tháng thì sáu thanh này teo lại vì một khoản lương 15 triệu nằm ngoài danh sách.
  const lonNhatGanDay = Math.max(1, ...ganDay.map((e) => e.amount));

  return (
    <div className="screen-body">
      {/* Dải Mức dư đứng thay tiêu đề: đây là con số người ta liếc mỗi tháng, và thanh tab
          đã nói đây là màn Tài chính. */}
      {/* Dải Tổng quan tài chính đứng thay tiêu đề (29/11/2026): điểm sức khoẻ và tài sản
          ròng, chạm vào mở trang chi tiết. Mức dư cũ nay nằm trong điểm, phần Mức dư. */}
      <FinHeader row={row} month={month} freeMonths={derived?.freeCapitalMonths ?? null} />

      {/* Vòng dòng tiền đứng trước: "tháng này tiền vào đi đâu" là câu người ta hỏi
          đầu tiên khi mở màn Tài chính. Vốn tự do là câu hỏi dài hạn, đứng sau. */}
      <CashFlow
        row={row}
        income={splitIncome(khoan, state.data?.thuBaThang ?? [], danhMuc)}
        expense={splitExpense(khoan, danhMuc)}
        title={
          lui === 0
            ? t('money.cashFlowThisMonth')
            : t('money.cashFlowOf', { month: monthInline(month) })
        }
      />

      {/* Lãng phí ra một nút riêng (27/11/2026): đây là khoản người ta bớt được. */}
      {/* Một dòng (29/11/2026, theo ý Founder): tên, tăng/giảm theo phần trăm so cùng kỳ
          tháng trước, số tiền. Từng mục nằm ở màn chi tiết. */}
      <WasteRow
        to="/tai-chinh/wastedMoney"
        title={
          lui === 0 ? t('money.wasteThisMonth') : t('money.wasteOf', { month: monthInline(month) })
        }
        value={row?.wastedMoney == null || row.wastedMoney === 0 ? null : vnd(row.wastedMoney)}
        trend={
          state.data === null || state.data === undefined
            ? null
            : xuTien(
                // Cả hai phía đều cộng từ từng khoản, để so táo với táo.
                khoan.filter((e) => e.cell === 'wastedMoney').reduce((t, e) => t + e.amount, 0),
                state.data.khoanTruoc
                  .filter((e) => e.cell === 'wastedMoney')
                  .reduce((t, e) => t + e.amount, 0),
              )
        }
      />

      {/* Ngân sách chỉ có nghĩa theo tháng: ở mốc quý hay năm thì ẩn. */}
      {mark === 'thang' && state.data !== null && state.data !== undefined && (
        <BudgetCard
          month={month}
          today={today()}
          categories={danhMuc}
          entries={khoan}
          onChanged={state.reload}
        />
      )}

      {/* Bỏ thẻ Vốn tự do và thẻ Nợ (29/11/2026, theo ý Founder): số tháng tự do và tổng nợ
          đã đứng ở dải Tổng quan tài chính, chi tiết nợ ở trang Tổng quan. */}

      {/* TẦNG CATALOG — chỗ bản đầu bỏ sót, và bỏ sót nó thì cả màn vô dụng.
          Vòng dòng tiền nói "chi tiêu 900k"; danh sách phẳng nói "60k, 55k, 40k…" ba
          mươi lần. Câu người ta thật sự hỏi nằm ở giữa: ăn trưa hết bao nhiêu. */}
      <MoneyCatalog entries={khoan} categories={danhMuc} />

      {/* Sáu khoản gần nhất thôi. Bản đầy đủ nằm trong màn chi tiết từng ô — giống hệt
          "Ghi gần đây" bên Thời gian, nơi danh sách dài nằm ở /thoi-gian/:bucket. */}
      <div className="row" style={{ marginTop: 6 }}>
        <div className="label">{t('money.recent')}</div>
        {khoan.length > 0 && (
          <div className="sm">{t('money.entriesInMonth', { n: khoan.length })}</div>
        )}
      </div>

      {state.loading && <p className="empty">{t('money.fetching')}</p>}

      {!state.loading && khoan.length === 0 && (
        <p className="empty">{rich(t('money.monthEmpty'), { plus: <b>+</b> })}</p>
      )}

      {ganDay.length > 0 && (
        <div className="list">
          {/* Nhóm theo ngày, kèm tổng ngày — khuôn Money Lover. Tổng mang dấu của ô, nên
              một ngày toàn chi hiện số âm, ngày có lương hiện số dương. */}
          {groupByDay(ganDay, (e) => (e.cell === 'netIncome' ? e.amount : -e.amount)).map((ng) => (
            <div key={ng.date}>
              <DayHead
                date={ng.date}
                total={`${ng.total > 0 ? '+' : ng.total < 0 ? '−' : ''}${vnd(Math.abs(ng.total))}`}
              />
              {ng.items.map((e) => (
                <MoneyEntryRow
                  key={e.id}
                  e={e}
                  categories={danhMuc}
                  longest={lonNhatGanDay}
                  onChanged={state.reload}
                  hideDate
                />
              ))}
            </div>
          ))}
        </div>
      )}

      <p className="empty">{t('money.noBankApi')}</p>

      <AddButton label={t('money.addMoneyEntry')} onPress={() => setMoKhay(true)} />

      <Sheet
        open={sheetOpen}
        headline={t('money.addEntryHeadline', { month: monthLabel(month) })}
        onClose={() => {
          setMoKhay(false);
          state.reload();
        }}
      >
        <MoneyForm
          month={month}
          row={row}
          categories={danhMuc}
          onSaved={state.reload}
          onDone={() => setMoKhay(false)}
        />
      </Sheet>
    </div>
  );
}

/**
 * Tăng/giảm lãng phí, viết gọn cho hàng nền tối: "↓ 50k". Dưới 10k coi như bằng: lệch
 * một ly trà đá không phải xu hướng. Chưa có tháng trước để so thì nói thẳng.
 */
function xuTien(now: number, before: number): WasteTrend | null {
  // Theo phần trăm (29/11/2026): "↓ 71%". Tháng trước bằng 0 thì không có mẫu số: để
  // trống (28/11/2026, theo ý Founder — không viết "chưa so được").
  if (before === 0) return null;
  const d = now - before;
  if (Math.abs(d) <= 10_000) return { text: t('money.sameAsBefore'), good: null };
  const p = Math.round((Math.abs(d) * 100) / before);
  return d < 0 ? { text: `↓ ${p}%`, good: true } : { text: `↑ ${p}%`, good: false };
}
