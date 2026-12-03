/**
 * Chỉ số tổng hợp về cách người dùng dùng Mira — một bản dựng, hai chỗ gọi (3/12/2026).
 *
 * Trước file này, các truy vấn nằm thẳng trong `src/cli/doLuong.ts` và chỉ chạy được
 * bằng tay trên máy có `.env` trỏ vào CSDL thật. Trang Quản trị cần đúng những con số
 * đó qua HTTP, nên phần truy vấn chuyển về đây; `doLuong.ts` giữ phần in ra terminal.
 * Hai đường cùng một bản dựng, nên không có chuyện trang web nói một số, CLI nói số khác.
 *
 * ──────────────────────── LUẬT CỦA FILE NÀY ────────────────────────
 *
 * Bốn luật dưới đây đi theo từ `doLuong.ts`, nguyên văn, vì chuyển sang HTTP làm chúng
 * quan trọng hơn chứ không nhẹ đi: terminal thì chỉ Founder đọc, còn endpoint thì bất kỳ
 * ai có token cũng gọi thử được.
 *
 * 1. CHỈ SỐ TỔNG HỢP. Không trả tên, email, username, user_id, và tuyệt đối không trả nội
 *    dung câu nào trong `chat_log.cau`. Mọi truy vấn phải là count, avg, hoặc phân bố.
 * 2. KHÔNG GHI. Chỉ SELECT. Không tạo bảng, không cache kết quả vào CSDL.
 * 3. BỎ TÀI KHOẢN MẪU. `danhthu` và `demo` được nạp dữ liệu mẫu nên làm lệch mọi con số;
 *    `thunghiem` là tài khoản Founder tự đi lại luồng người mới, cũng không phải người thật.
 * 4. NÓI RÕ KHI SỐ QUÁ NHỎ. Dưới `TOI_THIEU` người thì cờ `du_lieu_mong` bật, và trang web
 *    phải hiện cảnh báo — phần trăm trên năm người là con số vô nghĩa.
 *
 * Luật 1 không phải để đẹp hồ sơ. `chat_log.cau` là nhật ký đời người viết bằng lời của
 * chính họ; `.gitignore` đã cấm commit bản xuất của nó. Trả nó qua JSON cũng là một dạng
 * mang nó ra ngoài.
 */
import type { IDatabase } from '../shared/interfaces/IDatabase';
import type { UserRepository } from '../database/repositories/UserRepository';
import { DomainError } from '../shared/errors';

/**
 * Tài khoản không phải người dùng thật: `danhthu` và `demo` được nạp dữ liệu mẫu,
 * `thunghiem` là tài khoản rỗng Founder dùng để tự đi lại luồng người mới (2/12/2026).
 *
 * Thêm một dòng vào đây mỗi khi tạo tài khoản thử trên bản thật. Quên thì một người thử
 * trông y như một người dùng, và trên mẫu vài người thì một hàng giả làm lệch cả bảng.
 */
export const TAI_KHOAN_MAU = ['danhthu', 'demo', 'thunghiem'];

/** Dưới ngần này người thì phần trăm không nói lên điều gì. */
export const TOI_THIEU = 10;

/** Cửa sổ đo mặc định, tính bằng ngày. */
export const CUA_SO_MAC_DINH = 28;

/** Trụ nào có người dùng. Khoá chứ không phải chữ hiển thị: nhãn do nơi hiển thị đặt. */
export type TruKey = 'thoi_gian' | 'tien' | 'hu' | 'thoi_quen' | 'muc_tieu';

export interface ChiSoQuanTri {
  readonly cua_so_ngay: number;
  readonly luc: string;
  readonly nguoi_dung_that: number;
  /** Số người dưới `toi_thieu` — đọc số tuyệt đối, đừng đọc phần trăm. */
  readonly du_lieu_mong: boolean;
  readonly toi_thieu: number;
  /** Mốc "ghi cách ngày" của kỳ này, bằng `RULE.loggedDays` của app. */
  readonly moc_cach_ngay: number;
  readonly nhip_ghi: {
    readonly co_ghi: number;
    readonly im_lang: number;
    readonly chi_ghi_mot_ngay: number;
    readonly dat_moc_cach_ngay: number;
    readonly trung_binh_ngay: number;
  };
  readonly bo_doc_cau: {
    readonly tong: number;
    readonly luat: number;
    readonly ai: number;
    readonly chiu: number;
  };
  readonly nam_tru: readonly { readonly tru: TruKey; readonly nguoi: number; readonly muc: number }[];
  readonly chua_ghi_gi_bao_gio: number;
  readonly duong_vao: { readonly google: number; readonly ten_rieng: number };
  /** Mỗi ngày trong kỳ: bao nhiêu người có ghi, bao nhiêu mục. Ngày trống vẫn có hàng. */
  readonly theo_ngay: readonly { readonly ngay: string; readonly nguoi: number; readonly muc: number }[];
}

/**
 * Người này có được xem trang Quản trị không.
 *
 * So theo **username**, không theo email: Mira cho đăng nhập bằng tên riêng (không có
 * email) lẫn bằng Google, nên email có thể rỗng — mà một danh sách cho phép mà khoá so
 * sánh có thể rỗng thì sớm muộn cũng cho lọt người lạ. PUKATO so theo email vì ở đó mọi
 * tài khoản đều có email.
 *
 * Danh sách rỗng nghĩa là **không ai** được xem, không phải mọi người. Máy chủ chưa đặt
 * `ADMIN_USERS` thì endpoint đóng.
 */
export async function laQuanTri(
  users: UserRepository,
  userId: string,
  danhSach: readonly string[],
): Promise<boolean> {
  if (danhSach.length === 0) return false;
  const u = await users.findById(userId);
  if (u === null) return false;
  return danhSach.some((ten) => ten.toLowerCase() === u.username.toLowerCase());
}

/** 403 chứ không phải 404: token hợp lệ, chỉ là không đủ quyền. */
export const khongDuQuyen = (): DomainError =>
  new DomainError('unauthorized', 403, 'err.notAdmin');

/** Cửa sổ đo: số nguyên dương, chặn trên để một tham số query không quét cả CSDL. */
export function docCuaSo(raw: string | undefined, mac_dinh = CUA_SO_MAC_DINH): number {
  const v = Number(raw);
  if (!Number.isFinite(v) || v <= 0) return mac_dinh;
  return Math.min(Math.floor(v), 365);
}

export async function chiSoQuanTri(db: IDatabase, ngay: number): Promise<ChiSoQuanTri> {
  const luc = new Date().toISOString();

  // Danh sách người dùng thật. Mọi truy vấn sau đều lọc theo nó.
  const that = await db.query<{ id: string }>(
    `SELECT id FROM app_user
      WHERE deleted_at IS NULL AND lower(username) <> ALL($1::text[])`,
    [TAI_KHOAN_MAU],
  );
  const ids = that.rows.map((r) => r.id);
  const mocCachNgay = Math.round(ngay / 2);

  if (ids.length === 0) {
    return {
      cua_so_ngay: ngay,
      luc,
      nguoi_dung_that: 0,
      du_lieu_mong: true,
      toi_thieu: TOI_THIEU,
      moc_cach_ngay: mocCachNgay,
      nhip_ghi: { co_ghi: 0, im_lang: 0, chi_ghi_mot_ngay: 0, dat_moc_cach_ngay: 0, trung_binh_ngay: 0 },
      bo_doc_cau: { tong: 0, luat: 0, ai: 0, chiu: 0 },
      nam_tru: [],
      chua_ghi_gi_bao_gio: 0,
      duong_vao: { google: 0, ten_rieng: 0 },
      theo_ngay: [],
    };
  }

  // ─────────────── 1. Nhịp ghi: chỉ số giữ chân ───────────────
  //
  // Gộp mọi loại mục mà người dùng TỰ ghi thành "ngày có ghi", đúng như KPI `logged`
  // trong code/web/src/lib/kpi.ts tính cho từng người. Ở đây chỉ gộp lại cho tất cả.
  const ngayGhi = await db.query<{ user_id: string; so_ngay: string }>(
    `WITH ghi AS (
       SELECT user_id, date::date AS d FROM time_entry
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION
       SELECT user_id, date::date FROM money_entry
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION
       SELECT user_id, date::date FROM moment
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION
       SELECT user_id, date::date FROM habit_check
         WHERE user_id = ANY($1::text[]) AND date::date > current_date - $2::int
     )
     SELECT user_id, count(*)::text AS so_ngay FROM ghi GROUP BY user_id`,
    [ids, ngay],
  );

  const soNgay = ngayGhi.rows.map((r) => Number(r.so_ngay));
  const coGhi = soNgay.length;
  const tong = soNgay.reduce((a, b) => a + b, 0);
  // Mốc 14/28 là quy tắc `RULE.loggedDays` của app: ghi cách ngày.
  const datMoc = soNgay.filter((n) => n >= mocCachNgay).length;
  const motLan = soNgay.filter((n) => n === 1).length;

  // ─────────────── 2. Bộ đọc câu: luật, AI, hay chịu ───────────────
  //
  // "Chịu" là lần người dùng gõ một câu và Mira không hiểu — họ NHÌN THẤY điều đó.
  // Đây là chỉ số chất lượng quan trọng nhất của khung chat, và cũng là chỉ số tiền:
  // mỗi lượt 'ai' là một lần gọi Anthropic.
  //
  // CỘT TÊN `source`, KHÔNG PHẢI `nguon`: migration 011 đổi hết tên cột sang tiếng Anh.
  // Và giá trị có HAI ĐỜI TỪ VỰNG — ràng buộc hiện tại cho cả ('rules','ai','unparsed')
  // lẫn ('luat','chiu') vì dòng cũ giữ nguyên chữ cũ. Gộp nhầm hai đời là đếm thiếu một
  // nửa lịch sử. Chỉ đọc cột `source`, không chạm tới cột câu.
  const nguon = await db.query<{ source: string; n: string }>(
    `SELECT source, count(*)::text AS n FROM chat_log
      WHERE user_id = ANY($1::text[]) AND created_at > now() - ($2::int || ' days')::interval
      GROUP BY source`,
    [ids, ngay],
  );
  const thoDoc = { luat: 0, ai: 0, chiu: 0 };
  for (const r of nguon.rows) {
    const n = Number(r.n);
    if (r.source === 'rules' || r.source === 'luat') thoDoc.luat += n;
    else if (r.source === 'ai') thoDoc.ai += n;
    else thoDoc.chiu += n; // 'unparsed' và 'chiu'
  }

  // ─────────────── 3. Năm trụ: trụ nào thực sự được dùng ───────────────
  //
  // Mira bán năm thứ. Câu hỏi thật: có trụ nào không ai đụng tới không.
  const tru = await db.query<{ tru: TruKey; nguoi: string; muc: string }>(
    `SELECT 'thoi_gian' AS tru, count(DISTINCT user_id)::text AS nguoi, count(*)::text AS muc
       FROM time_entry WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
         AND date::date > current_date - $2::int
     UNION ALL
     SELECT 'tien', count(DISTINCT user_id)::text, count(*)::text
       FROM money_entry WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
         AND date::date > current_date - $2::int
     UNION ALL
     SELECT 'hu', count(DISTINCT user_id)::text, count(*)::text
       FROM moment WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
         AND date::date > current_date - $2::int
     UNION ALL
     SELECT 'thoi_quen', count(DISTINCT user_id)::text, count(*)::text
       FROM habit_check WHERE user_id = ANY($1::text[])
         AND date::date > current_date - $2::int
     UNION ALL
     SELECT 'muc_tieu', count(DISTINCT user_id)::text, count(*)::text
       FROM goal WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
         AND created_at::date > current_date - $2::int`,
    [ids, ngay],
  );

  // ─────────────── 4. Bỏ cuộc ở đâu ───────────────
  //
  // Người tạo tài khoản rồi không ghi gì bao giờ là người rơi ở màn đầu, khác hẳn
  // người ghi được một tuần rồi nguội. Hai nhóm cần hai cách sửa khác nhau.
  const chuaGhi = await db.queryOne<{ n: string }>(
    `SELECT count(*)::text AS n FROM app_user u
      WHERE u.deleted_at IS NULL AND u.id = ANY($1::text[])
        AND NOT EXISTS (SELECT 1 FROM time_entry  WHERE user_id = u.id AND deleted_at IS NULL)
        AND NOT EXISTS (SELECT 1 FROM money_entry WHERE user_id = u.id AND deleted_at IS NULL)
        AND NOT EXISTS (SELECT 1 FROM moment      WHERE user_id = u.id AND deleted_at IS NULL)`,
    [ids],
  );

  // ─────────────── 5. Đường vào: Google hay tên đăng nhập ───────────────
  const duongVao = await db.queryOne<{ google: string; rieng: string }>(
    `SELECT count(*) FILTER (WHERE google_sub IS NOT NULL)::text AS google,
            count(*) FILTER (WHERE google_sub IS NULL)::text     AS rieng
       FROM app_user WHERE deleted_at IS NULL AND id = ANY($1::text[])`,
    [ids],
  );

  // ─────────────── 6. Từng ngày: hình dáng của kỳ ───────────────
  //
  // Bốn khối trên cho bốn con số của cả kỳ, nhưng không cho biết kỳ đó đang lên hay
  // đang xuống. `generate_series` để ngày không ai ghi vẫn có một hàng số 0 — thiếu
  // hàng đó thì bảng tự khép khoảng trống lại và một tuần im lặng trông như không có.
  const theoNgay = await db.query<{ ngay: string; nguoi: string; muc: string }>(
    `WITH ghi AS (
       SELECT user_id, date::date AS d FROM time_entry
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT user_id, date::date FROM money_entry
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT user_id, date::date FROM moment
         WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT user_id, date::date FROM habit_check
         WHERE user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
     )
     SELECT to_char(k.d, 'YYYY-MM-DD')             AS ngay,
            count(DISTINCT ghi.user_id)::text      AS nguoi,
            count(ghi.user_id)::text               AS muc
       FROM generate_series(current_date - ($2::int - 1), current_date, '1 day') AS k(d)
       LEFT JOIN ghi ON ghi.d = k.d
      GROUP BY k.d
      ORDER BY k.d`,
    [ids, ngay],
  );

  return {
    cua_so_ngay: ngay,
    luc,
    nguoi_dung_that: ids.length,
    du_lieu_mong: ids.length < TOI_THIEU,
    toi_thieu: TOI_THIEU,
    moc_cach_ngay: mocCachNgay,
    nhip_ghi: {
      co_ghi: coGhi,
      im_lang: ids.length - coGhi,
      chi_ghi_mot_ngay: motLan,
      dat_moc_cach_ngay: datMoc,
      trung_binh_ngay: coGhi === 0 ? 0 : Math.round((tong / coGhi) * 10) / 10,
    },
    bo_doc_cau: { tong: thoDoc.luat + thoDoc.ai + thoDoc.chiu, ...thoDoc },
    nam_tru: tru.rows.map((r) => ({ tru: r.tru, nguoi: Number(r.nguoi), muc: Number(r.muc) })),
    chua_ghi_gi_bao_gio: Number(chuaGhi?.n ?? '0'),
    duong_vao: {
      google: Number(duongVao?.google ?? '0'),
      ten_rieng: Number(duongVao?.rieng ?? '0'),
    },
    theo_ngay: theoNgay.rows.map((r) => ({
      ngay: r.ngay,
      nguoi: Number(r.nguoi),
      muc: Number(r.muc),
    })),
  };
}
