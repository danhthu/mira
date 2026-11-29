/**
 * Tạo role `mira_app` và schema `mira` trong CSDL Supabase Trady v2 (29/11/2026). Chạy một
 * lần bằng chuỗi kết nối quản trị; chạy lại thì chỉ đổi mật khẩu.
 *
 *   ADMIN_DATABASE_URL_FILE=<file .env có DATABASE_URL quản trị> npx ts-node src/cli/supabaseSetup.ts
 *
 * Theo khuôn `Vessel360/code/server/scripts/supabase-setup.mts`:
 * - Mật khẩu sinh trên máy, gửi lên dạng băm SCRAM-SHA-256: log Postgres không thấy bản gốc.
 * - Ghi chuỗi kết nối của mira_app vào `code/be/.env.supabase` (gitignore). Không in mật khẩu.
 * - mira_app chỉ có quyền trên schema `mira`: không đọc được bảng của Trady hay Vessel360.
 */
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from 'pg';

const ROLE = 'mira_app';
const SCHEMA = 'mira';

function scram(password: string): string {
  const salt = randomBytes(16);
  const iter = 4096;
  const salted = pbkdf2Sync(password, salt, iter, 32, 'sha256');
  const clientKey = createHmac('sha256', salted).update('Client Key').digest();
  const storedKey = createHash('sha256').update(clientKey).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$${iter}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

async function main(): Promise<void> {
  const file = process.env['ADMIN_DATABASE_URL_FILE'];
  if (file === undefined) throw new Error('Thiếu ADMIN_DATABASE_URL_FILE');
  const line = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith('DATABASE_URL='));
  if (line === undefined) throw new Error('File không có DATABASE_URL');
  const rawUrl = line
    .slice('DATABASE_URL='.length)
    .trim()
    .replace(/^["']|["']$/g, '');
  // Supabase dời pooler của một số project sang máy khác (aws-0 → aws-1): đặt ADMIN_HOST để thử.
  const hostOverride = process.env['ADMIN_HOST'];
  const adminUrl = hostOverride === undefined ? rawUrl : rawUrl.replace(new URL(rawUrl).host, `${hostOverride}:5432`);

  const password = randomBytes(24).toString('base64url');
  const verifier = scram(password);
  const db = new Client({ connectionString: adminUrl, ssl: { rejectUnauthorized: false } });
  await db.connect();
  try {
    const exists = (await db.query('select 1 from pg_roles where rolname = $1', [ROLE])).rowCount;
    if (exists) await db.query(`alter role ${ROLE} with login password '${verifier}'`);
    else await db.query(`create role ${ROLE} with login password '${verifier}' connection limit 10`);
    await db.query(`alter role ${ROLE} set search_path = ${SCHEMA}`);
    await db.query(`create schema if not exists ${SCHEMA}`);
    await db.query(`grant usage, create on schema ${SCHEMA} to ${ROLE}`);
    const dbName = new URL(adminUrl).pathname.slice(1) || 'postgres';
    // Runner migration chạy `CREATE SCHEMA IF NOT EXISTS`; Postgres kiểm quyền CREATE trên
    // database trước khi xét IF NOT EXISTS. Quyền này không cho đụng schema của dự án khác.
    await db.query(`grant create on database ${dbName} to ${ROLE}`);
    console.log(`[setup] role ${ROLE} ${exists ? 'đã có, đổi mật khẩu' : 'đã tạo'}; schema ${SCHEMA} sẵn sàng`);
  } finally {
    await db.end();
  }

  const u = new URL(adminUrl);
  const ref = decodeURIComponent(u.username).split('.')[1] ?? '';
  u.username = ref !== '' ? `${ROLE}.${ref}` : ROLE;
  u.password = password;
  // Session pooler: search_path đặt bằng SET khi mở kết nối chỉ giữ được ở cổng 5432.
  u.port = '5432';
  const out = resolve(__dirname, '..', '..', '.env.supabase');
  writeFileSync(
    out,
    `# Supabase Trady v2 (project ${ref}); role ${ROLE}, schema ${SCHEMA}. Sinh bởi src/cli/supabaseSetup.ts. KHÔNG commit.\nDATABASE_URL=${u.toString()}\nDB_SCHEMA=${SCHEMA}\n`,
  );
  console.log('[setup] đã ghi code/be/.env.supabase');
}

main().catch((e: unknown) => {
  console.error('[setup] lỗi:', e instanceof Error ? e.message : e);
  process.exit(1);
});
