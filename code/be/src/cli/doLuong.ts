/**
 * Đo cách người dùng dùng Mira (2/12/2026, theo yêu cầu của Founder).
 *
 *   npm run do-luong -w mira-be
 *   npm run do-luong -w mira-be -- --ngay 56      (đổi cửa sổ, mặc định 28 ngày)
 *   npm run do-luong -w mira-be -- --json          (ra JSON để nhập vào bảng theo dõi)
 *
 * ──────────────────────── VÌ SAO KHÔNG DÙNG GA4 ────────────────────────
 *
 * Dữ liệu cần để trả lời "người dùng dùng app thế nào" ĐÃ nằm trong Postgres của Mira.
 * Thêm Firebase Analytics hay GA4 nghĩa là: thêm một SDK, gửi dữ liệu sang bên thứ ba,
 * thêm mã định danh thiết bị, và phải sửa cả chính sách riêng tư lẫn khai báo Data safety.
 * Đếm trên CSDL của chính mình không cần gì trong số đó.
 *
 * Đổi lại, script này KHÔNG biết những thứ chỉ máy khách mới thấy: màn nào được mở, nút
 * nào được bấm, app bị đóng ở đâu. Nó chỉ thấy dấu vết còn lại: ai đã ghi gì, ngày nào.
 * Với câu hỏi "người ta có quay lại ghi tiếp không" thì vết đó là đủ.
 *
 * ──────────────────────── TRUY VẤN NẰM Ở ĐÂU ────────────────────────
 *
 * Từ 3/12/2026, các truy vấn chuyển sang `src/services/chiSoQuanTri.ts` để trang Quản trị
 * (`GET /admin/chi-so`) và script này dùng **cùng một bản dựng**. File này giờ chỉ còn hai
 * việc: đọc tham số dòng lệnh, và in ra terminal.
 *
 * Bốn luật về riêng tư — chỉ số tổng hợp, chỉ SELECT, bỏ tài khoản mẫu, nói rõ khi số quá
 * nhỏ — nằm trong chú thích đầu service đó. Chúng vẫn là luật, chỉ đổi chỗ ở.
 */
import { env } from '../env';
import { PostgresAdapter } from '../database/PostgresAdapter';
import {
  CUA_SO_MAC_DINH,
  TAI_KHOAN_MAU,
  chiSoQuanTri,
  type TruKey,
} from '../services/chiSoQuanTri';

interface Hang {
  readonly nhan: string;
  readonly so: string;
}

/** Nhãn tiếng Việt cho khoá trụ. Service trả khoá để nơi hiển thị tự đặt chữ. */
const TEN_TRU: Record<TruKey, string> = {
  thoi_gian: 'Thời gian',
  tien: 'Tiền',
  hu: 'Hũ (hạt)',
  thoi_quen: 'Thói quen',
  muc_tieu: 'Mục tiêu',
};

function doc(argv: readonly string[], ten: string, mac_dinh: number): number {
  const i = argv.indexOf(`--${ten}`);
  if (i === -1) return mac_dinh;
  const v = Number(argv[i + 1]);
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : mac_dinh;
}

function bang(tieu_de: string, hang: readonly Hang[]): string {
  const rong = Math.max(...hang.map((h) => h.nhan.length), 0);
  const than = hang.map((h) => `  ${h.nhan.padEnd(rong)}  ${h.so}`).join('\n');
  return `\n${tieu_de}\n${'─'.repeat(tieu_de.length)}\n${than}`;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const ngay = doc(argv, 'ngay', CUA_SO_MAC_DINH);
  const raJson = argv.includes('--json');

  if (!env.hasDatabase) throw new Error('Thiếu cấu hình CSDL trong .env.');

  const db = new PostgresAdapter();

  try {
    const cs = await chiSoQuanTri(db, ngay);

    if (raJson) {
      console.log(JSON.stringify(cs, null, 2));
      return;
    }

    if (cs.nguoi_dung_that === 0) {
      console.log('Chưa có tài khoản thật nào ngoài tài khoản mẫu. Không có gì để đo.');
      return;
    }

    const n = cs.nguoi_dung_that;
    const pt = (so: number, mau: number): string =>
      mau === 0 ? '—' : `${so} (${Math.round((so / mau) * 100)}%)`;

    console.log(`\nMira · đo ${ngay} ngày gần nhất · ${cs.luc.slice(0, 10)}`);
    console.log(`Người dùng thật: ${n} (đã bỏ ${TAI_KHOAN_MAU.join(', ')})`);
    if (cs.du_lieu_mong) {
      console.log(
        `\n⚠ Mới ${n} người. Phần trăm dưới đây chưa nói lên điều gì —\n` +
          `  đọc số tuyệt đối thôi, đừng rút kết luận về tỷ lệ.`,
      );
    }

    console.log(
      bang('Nhịp ghi — người ta có quay lại không', [
        { nhan: 'Có ghi ít nhất một ngày', so: pt(cs.nhip_ghi.co_ghi, n) },
        { nhan: 'Im lặng cả kỳ', so: pt(cs.nhip_ghi.im_lang, n) },
        { nhan: 'Chỉ ghi đúng một ngày', so: pt(cs.nhip_ghi.chi_ghi_mot_ngay, n) },
        {
          nhan: `Đạt mốc cách ngày (≥${cs.moc_cach_ngay}/${ngay})`,
          so: pt(cs.nhip_ghi.dat_moc_cach_ngay, n),
        },
        {
          nhan: 'Trung bình số ngày (trong nhóm có ghi)',
          so: String(cs.nhip_ghi.trung_binh_ngay),
        },
      ]),
    );

    console.log(
      bang('Bộ đọc câu', [
        { nhan: 'Tổng số câu đã gõ', so: String(cs.bo_doc_cau.tong) },
        { nhan: 'Luật đọc được', so: pt(cs.bo_doc_cau.luat, cs.bo_doc_cau.tong) },
        { nhan: 'Phải nhờ AI', so: pt(cs.bo_doc_cau.ai, cs.bo_doc_cau.tong) },
        { nhan: 'Chịu — người dùng thấy lỗi', so: pt(cs.bo_doc_cau.chiu, cs.bo_doc_cau.tong) },
      ]),
    );

    console.log(
      bang(
        'Năm trụ — trụ nào có người dùng',
        cs.nam_tru.map((r) => ({
          nhan: TEN_TRU[r.tru],
          so: `${r.nguoi} người · ${r.muc} mục`,
        })),
      ),
    );

    console.log(
      bang('Bỏ cuộc và đường vào', [
        { nhan: 'Tạo tài khoản, chưa ghi gì bao giờ', so: pt(cs.chua_ghi_gi_bao_gio, n) },
        { nhan: 'Vào bằng Google', so: pt(cs.duong_vao.google, n) },
        { nhan: 'Vào bằng tên riêng', so: pt(cs.duong_vao.ten_rieng, n) },
      ]),
    );
    console.log('');
  } finally {
    await db.close();
  }
}

void main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
