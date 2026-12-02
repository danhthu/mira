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
 * ──────────────────────── LUẬT CỦA FILE NÀY ────────────────────────
 *
 * 1. CHỈ SỐ TỔNG HỢP. Không in tên, email, username, user_id, và tuyệt đối không in nội
 *    dung câu nào trong `chat_log.cau`. Mọi truy vấn phải là count, avg, hoặc phân bố.
 * 2. KHÔNG GHI. Script chỉ SELECT. Không tạo bảng, không cache kết quả vào CSDL.
 * 3. BỎ TÀI KHOẢN MẪU. `danhthu` và `demo` được nạp dữ liệu mẫu nên làm lệch mọi con số.
 * 4. NÓI RÕ KHI SỐ QUÁ NHỎ. Dưới `TOI_THIEU` người thì in cảnh báo, vì phần trăm trên
 *    năm người là con số vô nghĩa.
 *
 * Luật 1 không phải để đẹp hồ sơ. `chat_log.cau` là nhật ký đời người viết bằng lời của
 * chính họ; `.gitignore` đã cấm commit bản xuất của nó. In ra màn hình cũng là một dạng
 * mang nó ra ngoài.
 */
import { env } from '../env';
import { PostgresAdapter } from '../database/PostgresAdapter';

/** Tài khoản được nạp dữ liệu mẫu, không phải người dùng thật. */
const TAI_KHOAN_MAU = ['danhthu', 'demo'];

/** Dưới ngần này người thì phần trăm không nói lên điều gì. */
const TOI_THIEU = 10;

interface Hang {
  readonly nhan: string;
  readonly so: string;
}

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
  const ngay = doc(argv, 'ngay', 28);
  const raJson = argv.includes('--json');

  if (!env.hasDatabase) throw new Error('Thiếu cấu hình CSDL trong .env.');

  const db = new PostgresAdapter();
  const ketQua: Record<string, unknown> = { cua_so_ngay: ngay, luc: new Date().toISOString() };

  try {
    // Danh sách người dùng thật. Mọi truy vấn sau đều lọc theo nó.
    const that = await db.query<{ id: string }>(
      `SELECT id FROM app_user
        WHERE deleted_at IS NULL AND lower(username) <> ALL($1::text[])`,
      [TAI_KHOAN_MAU],
    );
    const ids = that.rows.map((r) => r.id);
    ketQua['nguoi_dung_that'] = ids.length;

    if (ids.length === 0) {
      console.log('Chưa có tài khoản thật nào ngoài tài khoản mẫu. Không có gì để đo.');
      return;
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

    const soNgayTheoNguoi = new Map(ngayGhi.rows.map((r) => [r.user_id, Number(r.so_ngay)]));
    const coGhi = ngayGhi.rows.length;
    const imLang = ids.length - coGhi;
    const tong = [...soNgayTheoNguoi.values()].reduce((a, b) => a + b, 0);

    // Mốc 14/28 là quy tắc `RULE.loggedDays` của app: ghi cách ngày.
    const mocCachNgay = Math.round(ngay / 2);
    const datMoc = [...soNgayTheoNguoi.values()].filter((n) => n >= mocCachNgay).length;
    const motLan = [...soNgayTheoNguoi.values()].filter((n) => n === 1).length;

    ketQua['nhip_ghi'] = {
      co_ghi: coGhi,
      im_lang: imLang,
      chi_ghi_mot_ngay: motLan,
      dat_moc_cach_ngay: datMoc,
      trung_binh_ngay: coGhi === 0 ? 0 : Math.round((tong / coGhi) * 10) / 10,
    };

    // ─────────────── 2. Bộ đọc câu: luật, AI, hay chịu ───────────────
    //
    // "Chịu" là lần người dùng gõ một câu và Mira không hiểu — họ NHÌN THẤY điều đó.
    // Đây là chỉ số chất lượng quan trọng nhất của khung chat, và cũng là chỉ số tiền:
    // mỗi lượt 'ai' là một lần gọi Anthropic.
    //
    // CỘT TÊN `source`, KHÔNG PHẢI `nguon`: migration 011 đổi hết tên cột sang tiếng Anh.
    // Và giá trị có HAI ĐỜI TỪ VỰNG — ràng buộc hiện tại cho cả
    // ('rules','ai','unparsed') lẫn ('luat','chiu') vì dòng cũ giữ nguyên chữ cũ. Gộp
    // nhầm hai đời là đếm thiếu một nửa lịch sử.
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
    const tongCau = thoDoc.luat + thoDoc.ai + thoDoc.chiu;
    ketQua['bo_doc_cau'] = { tong: tongCau, ...thoDoc };

    // ─────────────── 3. Năm trụ: trụ nào thực sự được dùng ───────────────
    //
    // Mira bán năm thứ. Câu hỏi thật: có trụ nào không ai đụng tới không.
    const tru = await db.query<{ tru: string; nguoi: string; muc: string }>(
      `SELECT 'Thời gian' AS tru, count(DISTINCT user_id)::text AS nguoi, count(*)::text AS muc
         FROM time_entry WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT 'Tiền', count(DISTINCT user_id)::text, count(*)::text
         FROM money_entry WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT 'Hũ (hạt)', count(DISTINCT user_id)::text, count(*)::text
         FROM moment WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT 'Thói quen', count(DISTINCT user_id)::text, count(*)::text
         FROM habit_check WHERE user_id = ANY($1::text[])
           AND date::date > current_date - $2::int
       UNION ALL
       SELECT 'Mục tiêu', count(DISTINCT user_id)::text, count(*)::text
         FROM goal WHERE deleted_at IS NULL AND user_id = ANY($1::text[])
           AND created_at::date > current_date - $2::int`,
      [ids, ngay],
    );
    ketQua['nam_tru'] = tru.rows.map((r) => ({
      tru: r.tru,
      nguoi: Number(r.nguoi),
      muc: Number(r.muc),
    }));

    // ─────────────── 4. Bỏ cuộc ở đâu ───────────────
    //
    // Người tạo tài khoản rồi không ghi gì bao giờ là người rơi ở màn đầu, khác hẳn
    // người ghi được một tuần rồi nguội. Hai nhóm cần hai cách sửa khác nhau.
    const chuaGhiGiBaoGio = await db.queryOne<{ n: string }>(
      `SELECT count(*)::text AS n FROM app_user u
        WHERE u.deleted_at IS NULL AND u.id = ANY($1::text[])
          AND NOT EXISTS (SELECT 1 FROM time_entry  WHERE user_id = u.id AND deleted_at IS NULL)
          AND NOT EXISTS (SELECT 1 FROM money_entry WHERE user_id = u.id AND deleted_at IS NULL)
          AND NOT EXISTS (SELECT 1 FROM moment      WHERE user_id = u.id AND deleted_at IS NULL)`,
      [ids],
    );
    ketQua['chua_ghi_gi_bao_gio'] = Number(chuaGhiGiBaoGio?.n ?? '0');

    // ─────────────── 5. Đường vào: Google hay tên đăng nhập ───────────────
    const duongVao = await db.queryOne<{ google: string; rieng: string }>(
      `SELECT count(*) FILTER (WHERE google_sub IS NOT NULL)::text AS google,
              count(*) FILTER (WHERE google_sub IS NULL)::text     AS rieng
         FROM app_user WHERE deleted_at IS NULL AND id = ANY($1::text[])`,
      [ids],
    );
    ketQua['duong_vao'] = {
      google: Number(duongVao?.google ?? '0'),
      ten_rieng: Number(duongVao?.rieng ?? '0'),
    };

    // ─────────────── In ───────────────
    if (raJson) {
      console.log(JSON.stringify(ketQua, null, 2));
      return;
    }

    const pt = (n: number, mau: number): string =>
      mau === 0 ? '—' : `${n} (${Math.round((n / mau) * 100)}%)`;

    console.log(`\nMira · đo ${ngay} ngày gần nhất · ${new Date().toISOString().slice(0, 10)}`);
    console.log(`Người dùng thật: ${ids.length} (đã bỏ ${TAI_KHOAN_MAU.join(', ')})`);
    if (ids.length < TOI_THIEU) {
      console.log(
        `\n⚠ Mới ${ids.length} người. Phần trăm dưới đây chưa nói lên điều gì —\n` +
          `  đọc số tuyệt đối thôi, đừng rút kết luận về tỷ lệ.`,
      );
    }

    console.log(
      bang('Nhịp ghi — người ta có quay lại không', [
        { nhan: 'Có ghi ít nhất một ngày', so: pt(coGhi, ids.length) },
        { nhan: 'Im lặng cả kỳ', so: pt(imLang, ids.length) },
        { nhan: 'Chỉ ghi đúng một ngày', so: pt(motLan, ids.length) },
        { nhan: `Đạt mốc cách ngày (≥${mocCachNgay}/${ngay})`, so: pt(datMoc, ids.length) },
        {
          nhan: 'Trung bình số ngày (trong nhóm có ghi)',
          so: String(coGhi === 0 ? 0 : Math.round((tong / coGhi) * 10) / 10),
        },
      ]),
    );

    console.log(
      bang('Bộ đọc câu', [
        { nhan: 'Tổng số câu đã gõ', so: String(tongCau) },
        { nhan: 'Luật đọc được', so: pt(thoDoc.luat, tongCau) },
        { nhan: 'Phải nhờ AI', so: pt(thoDoc.ai, tongCau) },
        { nhan: 'Chịu — người dùng thấy lỗi', so: pt(thoDoc.chiu, tongCau) },
      ]),
    );

    console.log(
      bang(
        'Năm trụ — trụ nào có người dùng',
        (ketQua['nam_tru'] as { tru: string; nguoi: number; muc: number }[]).map((r) => ({
          nhan: r.tru,
          so: `${r.nguoi} người · ${r.muc} mục`,
        })),
      ),
    );

    console.log(
      bang('Bỏ cuộc và đường vào', [
        {
          nhan: 'Tạo tài khoản, chưa ghi gì bao giờ',
          so: pt(Number(chuaGhiGiBaoGio?.n ?? '0'), ids.length),
        },
        { nhan: 'Vào bằng Google', so: pt(Number(duongVao?.google ?? '0'), ids.length) },
        { nhan: 'Vào bằng tên riêng', so: pt(Number(duongVao?.rieng ?? '0'), ids.length) },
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
