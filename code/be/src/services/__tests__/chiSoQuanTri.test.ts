/**
 * Cửa chặn của trang Quản trị. Đây là endpoint duy nhất đọc dữ liệu của người khác, nên
 * phần đáng kiểm nhất không phải con số mà là ai được xem.
 *
 * Bài kiểm quan trọng nhất ở file này là `danh sách rỗng thì không ai vào được`. Mặc định
 * mở là một lỗi không ai nhìn thấy: máy chủ chạy bình thường, trang hiện ra bình thường,
 * và chỉ sai ở chỗ bất kỳ người dùng nào cũng đọc được số của cả sản phẩm.
 */
import { describe, expect, it } from 'vitest';
import type { IDatabase, QueryResult } from '../../shared/interfaces/IDatabase';
import { UserRepository } from '../../database/repositories/UserRepository';
import { chiSoQuanTri, docCuaSo, laQuanTri, CUA_SO_MAC_DINH } from '../chiSoQuanTri';

/** Trả sẵn từng đợt hàng theo thứ tự gọi, và ghi lại SQL để kiểm "chỉ SELECT". */
class FakeDb implements IDatabase {
  readonly calls: { sql: string; params: unknown[] }[] = [];
  private readonly queue: unknown[][];

  constructor(responses: unknown[][]) {
    this.queue = [...responses];
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
    this.calls.push({ sql, params });
    const rows = this.queue.shift() ?? [];
    return { rows: rows as T[], rowCount: rows.length };
  }

  async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
    const r = await this.query<T>(sql, params);
    return r.rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
    const r = await this.query<unknown>(sql, params);
    return { rowCount: r.rowCount };
  }

  async transaction<T>(fn: (db: IDatabase) => Promise<T>): Promise<T> {
    return fn(this);
  }

  async close(): Promise<void> {}
}

const userDb = (username: string | null): IDatabase =>
  new FakeDb(
    username === null
      ? [[]]
      : [[{ id: 'u1', username, password_hash: null, display_name: null, email: null }]],
  );

describe('laQuanTri', () => {
  it('danh sách rỗng thì không ai vào được, kể cả người có tài khoản', async () => {
    const users = new UserRepository(userDb('danhthu'));
    expect(await laQuanTri(users, 'u1', [])).toBe(false);
  });

  it('tên có trong danh sách thì vào được, không phân biệt chữ hoa', async () => {
    const users = new UserRepository(userDb('DanhThu'));
    expect(await laQuanTri(users, 'u1', ['danhthu'])).toBe(true);
  });

  it('tên không có trong danh sách thì không vào được', async () => {
    const users = new UserRepository(userDb('nguoila'));
    expect(await laQuanTri(users, 'u1', ['danhthu'])).toBe(false);
  });

  it('token hợp lệ nhưng tài khoản đã xoá thì không vào được', async () => {
    const users = new UserRepository(userDb(null));
    expect(await laQuanTri(users, 'u1', ['danhthu'])).toBe(false);
  });
});

describe('docCuaSo', () => {
  it('thiếu hoặc vô nghĩa thì về mặc định', () => {
    expect(docCuaSo(undefined)).toBe(CUA_SO_MAC_DINH);
    expect(docCuaSo('')).toBe(CUA_SO_MAC_DINH);
    expect(docCuaSo('abc')).toBe(CUA_SO_MAC_DINH);
    expect(docCuaSo('0')).toBe(CUA_SO_MAC_DINH);
    expect(docCuaSo('-7')).toBe(CUA_SO_MAC_DINH);
  });

  it('số hợp lệ thì dùng, và chặn trên ở 365 ngày', () => {
    expect(docCuaSo('7')).toBe(7);
    expect(docCuaSo('28.9')).toBe(28);
    // Không để một tham số query quét cả CSDL.
    expect(docCuaSo('99999')).toBe(365);
  });
});

describe('chiSoQuanTri', () => {
  it('chưa có người dùng thật thì trả bộ số rỗng, không chạy thêm truy vấn nào', async () => {
    const db = new FakeDb([[]]);
    const cs = await chiSoQuanTri(db, 28);

    expect(cs.nguoi_dung_that).toBe(0);
    expect(cs.du_lieu_mong).toBe(true);
    expect(cs.theo_ngay).toEqual([]);
    // Một truy vấn duy nhất: danh sách người dùng thật. Không đi hỏi tiếp cho vui.
    expect(db.calls).toHaveLength(1);
  });

  it('bỏ tài khoản mẫu, và cờ mẫu nhỏ tắt khi đủ người', async () => {
    const ids = Array.from({ length: 12 }, (_, i) => ({ id: `u${i}` }));
    const db = new FakeDb([
      ids,
      [{ user_id: 'u0', so_ngay: '20' }, { user_id: 'u1', so_ngay: '1' }],
      [{ source: 'rules', n: '8' }, { source: 'luat', n: '2' }, { source: 'unparsed', n: '3' }, { source: 'chiu', n: '1' }],
      [{ tru: 'thoi_gian', nguoi: '2', muc: '9' }],
      [{ n: '5' }],
      [{ google: '7', rieng: '5' }],
      [{ ngay: '2026-12-03', nguoi: '2', muc: '9' }],
    ]);

    const cs = await chiSoQuanTri(db, 28);

    expect(cs.nguoi_dung_that).toBe(12);
    expect(cs.du_lieu_mong).toBe(false);
    // Tài khoản mẫu đi vào truy vấn đầu dưới dạng tham số, chứ không ghép vào chuỗi SQL.
    expect(db.calls[0]?.params[0]).toEqual(['danhthu', 'demo', 'thunghiem']);
    expect(cs.nhip_ghi).toEqual({
      co_ghi: 2,
      im_lang: 10,
      chi_ghi_mot_ngay: 1,
      dat_moc_cach_ngay: 1,
      trung_binh_ngay: 10.5,
    });
    // Hai đời từ vựng của cột `source` phải gộp đúng: rules+luat, unparsed+chiu.
    expect(cs.bo_doc_cau).toEqual({ tong: 14, luat: 10, ai: 0, chiu: 4 });
    expect(cs.moc_cach_ngay).toBe(14);
  });

  it('chỉ SELECT — không có câu nào ghi vào CSDL', async () => {
    const db = new FakeDb([[{ id: 'u1' }], [], [], [], [{ n: '0' }], [{ google: '0', rieng: '1' }], []]);
    await chiSoQuanTri(db, 28);

    for (const c of db.calls) {
      expect(c.sql.trim().toUpperCase().startsWith('SELECT') || c.sql.trim().toUpperCase().startsWith('WITH')).toBe(true);
      expect(c.sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|TRUNCATE)\b/i);
    }
  });

  it('không trả chữ tự do nào — chỉ số, cờ, ngày và khoá trụ', async () => {
    const db = new FakeDb([
      [{ id: 'u1' }],
      [],
      [],
      [{ tru: 'thoi_gian', nguoi: '1', muc: '2' }],
      [{ n: '0' }],
      [{ google: '0', rieng: '1' }],
      [{ ngay: '2026-12-03', nguoi: '1', muc: '2' }],
    ]);
    const cs = await chiSoQuanTri(db, 28);

    // Luật số một của service: chỉ số tổng hợp. Kiểm bằng cách bắt MỌI lá của cây kết
    // quả phải là số, cờ, một ngày, hoặc một khoá trụ — không có chỗ nào cho tên, email
    // hay một câu người dùng viết. Kiểm theo hình dạng mạnh hơn kiểm theo danh sách từ
    // cấm: trường mới thêm sau này cũng phải qua cửa này.
    const NGAY = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/;
    const TRU = ['thoi_gian', 'tien', 'hu', 'thoi_quen', 'muc_tieu'];

    const soi = (v: unknown, duong: string): void => {
      if (Array.isArray(v)) {
        v.forEach((x, i) => soi(x, `${duong}[${i}]`));
        return;
      }
      if (typeof v === 'object' && v !== null) {
        for (const [k, x] of Object.entries(v)) soi(x, `${duong}.${k}`);
        return;
      }
      if (typeof v === 'number' || typeof v === 'boolean') return;
      if (typeof v === 'string' && (NGAY.test(v) || TRU.includes(v))) return;
      throw new Error(`${duong} là chữ tự do: ${JSON.stringify(v)}`);
    };

    expect(() => soi(cs, 'cs')).not.toThrow();
  });
});
