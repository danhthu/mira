/**
 * Cấu hình kết nối Postgres, dùng chung cho máy chủ, migration và seed (29/11/2026, khi
 * chuyển lên Fly.io + Supabase).
 *
 * Hai cách cấu hình:
 *   - Trên máy: DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME như trước.
 *   - Trên Fly: DATABASE_URL (chuỗi kết nối Supabase, session pooler cổng 5432) và
 *     DB_SCHEMA=mira. Bảng của Mira nằm trong schema riêng `mira` của CSDL Trady v2, không
 *     đụng `public` của Trady. Xem `code/deploy/README.md`.
 *
 * VÌ SAO search_path ĐẶT BẰNG `SET` KHI MỞ KẾT NỐI, KHÔNG ĐẶT TRONG CHUỖI KẾT NỐI
 * Pooler của Supabase (Supavisor) bỏ qua tham số khởi động `options`. Lệnh `SET` chạy ngay
 * khi kết nối mở thì giữ được suốt kết nối ở chế độ session (cổng 5432). Chế độ transaction
 * (cổng 6543) KHÔNG giữ được, nên đừng dùng cổng đó.
 */
import type { Pool, PoolConfig } from 'pg';

export function poolConfig(): PoolConfig {
  const url = process.env['DATABASE_URL'] ?? '';
  if (url !== '') {
    return {
      connectionString: url,
      // Supabase bắt TLS. Chứng chỉ pooler ký bởi CA riêng của Supabase, nên không kiểm
      // chuỗi CA ở đây; đường truyền vẫn mã hoá.
      ssl: { rejectUnauthorized: false },
      max: Number(process.env['DB_POOL_MAX'] ?? 5),
    };
  }
  return {
    host: process.env['DB_HOST'] ?? '127.0.0.1',
    port: parseInt(process.env['DB_PORT'] ?? '5432', 10),
    user: process.env['DB_USER'] ?? 'postgres',
    password: process.env['DB_PASS'],
    database: process.env['DB_NAME'] ?? 'mira_dev',
  };
}

/** Tên schema của Mira, hoặc null nếu dùng mặc định (`public` trên máy). */
export function dbSchema(): string | null {
  const s = process.env['DB_SCHEMA'] ?? '';
  if (s === '') return null;
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error('DB_SCHEMA không hợp lệ');
  return s;
}

/** Mỗi kết nối mới đều trỏ search_path vào schema của Mira. */
export function attachSchema(pool: Pool): void {
  const s = dbSchema();
  if (s === null) return;
  pool.on('connect', (client) => {
    void client.query(`SET search_path TO ${s}`);
  });
}
