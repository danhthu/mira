/**
 * Chép toàn bộ dữ liệu từ Postgres trên máy (schema public, đọc từ `.env`) sang Supabase
 * (schema mira, đọc từ `.env.supabase`) (29/11/2026, khi chuyển lên Fly).
 *
 *   npx ts-node --transpile-only src/cli/copyToSupabase.ts           # thử: chỉ đếm
 *   npx ts-node --transpile-only src/cli/copyToSupabase.ts --apply   # xoá sạch bên đích rồi chép
 *
 * - Bảng đích phải đã có (chạy migration trước). Bảng `migrations` không chép.
 * - Chép theo thứ tự khoá ngoại (bảng cha trước), trong MỘT transaction bên đích: hỏng giữa
 *   chừng thì bên đích giữ nguyên như trước.
 * - Không in dữ liệu nào ra màn hình, chỉ in tên bảng và số dòng. chat_log là dữ liệu riêng
 *   tư nhất: chỉ chép, không đọc ra.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from 'pg';

function readEnv(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m !== null) out[m[1] as string] = (m[2] as string).replace(/^["']|["']$/g, '');
  }
  return out;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const root = resolve(__dirname, '..', '..');
  const local = readEnv(resolve(root, '.env'));
  const remote = readEnv(resolve(root, '.env.supabase'));
  const schema = remote['DB_SCHEMA'] ?? 'mira';

  const src = new Client({
    host: local['DB_HOST'] ?? '127.0.0.1',
    port: Number(local['DB_PORT'] ?? 5432),
    user: local['DB_USER'] ?? 'postgres',
    password: local['DB_PASS'],
    database: local['DB_NAME'] ?? 'mira_dev',
  });
  const dst = new Client({ connectionString: remote['DATABASE_URL'], ssl: { rejectUnauthorized: false } });
  await src.connect();
  await dst.connect();

  try {
    const tables = (
      await src.query<{ t: string }>(
        "select table_name t from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> 'migrations'",
      )
    ).rows.map((r) => r.t);

    // Thứ tự khoá ngoại: bảng cha trước bảng con.
    const deps = (
      await src.query<{ child: string; parent: string }>(
        `select tc.table_name child, ccu.table_name parent
           from information_schema.table_constraints tc
           join information_schema.constraint_column_usage ccu on ccu.constraint_name = tc.constraint_name
          where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`,
      )
    ).rows;
    const order: string[] = [];
    const seen = new Set<string>();
    const visit = (t: string, path: Set<string>): void => {
      if (seen.has(t) || path.has(t)) return;
      path.add(t);
      for (const d of deps) if (d.child === t && d.parent !== t) visit(d.parent, path);
      seen.add(t);
      order.push(t);
    };
    for (const t of tables) visit(t, new Set());

    if (apply) await dst.query('begin');
    if (apply) {
      await dst.query(`truncate ${order.map((t) => `${schema}."${t}"`).join(', ')} cascade`);
    }
    let total = 0;
    for (const t of order) {
      const cols = (
        await src.query<{ c: string }>(
          "select column_name c from information_schema.columns where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER' order by ordinal_position",
          [t],
        )
      ).rows.map((r) => r.c);
      const rows = (await src.query(`select ${cols.map((c) => `"${c}"`).join(', ')} from public."${t}"`)).rows;
      total += rows.length;
      if (apply && rows.length > 0) {
        const BATCH = 500;
        for (let i = 0; i < rows.length; i += BATCH) {
          const chunk = rows.slice(i, i + BATCH);
          const params: unknown[] = [];
          const values = chunk.map((row: Record<string, unknown>) => {
            const ph = cols.map((c) => {
              const v = row[c];
              params.push(v !== null && typeof v === 'object' && !(v instanceof Date) && !Buffer.isBuffer(v) ? JSON.stringify(v) : v);
              return `$${params.length}`;
            });
            return `(${ph.join(', ')})`;
          });
          await dst.query(
            `insert into ${schema}."${t}" (${cols.map((c) => `"${c}"`).join(', ')}) values ${values.join(', ')}`,
            params,
          );
        }
      }
      console.log(`${apply ? '[chép]' : '[đếm]'} ${t}: ${rows.length}`);
    }
    if (apply) {
      // Đặt lại sequence cho cột serial theo giá trị lớn nhất vừa chép.
      const seqs = (
        await dst.query<{ t: string; c: string; s: string }>(
          `select table_name t, column_name c, pg_get_serial_sequence(format('%I.%I', table_schema, table_name), column_name) s
             from information_schema.columns where table_schema = $1 and column_default like 'nextval%'`,
          [schema],
        )
      ).rows;
      for (const q of seqs) {
        if (q.s === null || q.t === 'migrations') continue;
        await dst.query(
          `select setval($1, greatest(coalesce((select max("${q.c}") from ${schema}."${q.t}"), 0), 1))`,
          [q.s],
        );
      }
      await dst.query('commit');
    }
    console.log(`${apply ? 'Đã chép' : 'Sẽ chép'} ${total} dòng từ ${order.length} bảng.`);
  } catch (e) {
    if (apply) await dst.query('rollback').catch(() => undefined);
    throw e;
  } finally {
    await src.end();
    await dst.end();
  }
}

main().catch((e: unknown) => {
  console.error('[copy] lỗi:', e instanceof Error ? e.message : e);
  process.exit(1);
});
