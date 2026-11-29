/**
 * Sinh câu SQL tạo role `mira_app` + schema `mira` để dán vào SQL Editor của Supabase,
 * khi không có (và không muốn đặt lại) mật khẩu quản trị của project (29/11/2026, project
 * JoyBit `nbgokiqzvunobyheznqs`, dùng chung với Vessel360).
 *
 *   npx ts-node --transpile-only src/cli/supabaseSql.ts <project-ref> <pooler-host>
 *
 * - Mật khẩu sinh trên máy; câu SQL chỉ mang bản băm SCRAM-SHA-256, không mang mật khẩu.
 * - Chuỗi kết nối của mira_app ghi vào `code/be/.env.supabase` (gitignore). Không in mật khẩu.
 * - Câu SQL ghi ra file in ở dòng cuối; chạy lại thì sinh mật khẩu mới.
 */
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROLE = 'mira_app';
const SCHEMA = 'mira';
const [ref, host] = process.argv.slice(2);
if (ref === undefined || host === undefined) throw new Error('Cần <project-ref> <pooler-host>');

function scram(password: string): string {
  const salt = randomBytes(16);
  const iter = 4096;
  const salted = pbkdf2Sync(password, salt, iter, 32, 'sha256');
  const clientKey = createHmac('sha256', salted).update('Client Key').digest();
  const storedKey = createHash('sha256').update(clientKey).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();
  return `SCRAM-SHA-256$${iter}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

const password = randomBytes(24).toString('base64url');
const v = scram(password);
const sql = [
  `do $$ begin if exists (select 1 from pg_roles where rolname = '${ROLE}') then alter role ${ROLE} with login password '${v}'; else create role ${ROLE} with login password '${v}' connection limit 10; end if; end $$;`,
  `alter role ${ROLE} set search_path = ${SCHEMA};`,
  `create schema if not exists ${SCHEMA};`,
  `grant usage, create on schema ${SCHEMA} to ${ROLE};`,
  `grant create on database postgres to ${ROLE};`,
  `select rolname, rolconnlimit from pg_roles where rolname = '${ROLE}';`,
].join('\n');

const dir = resolve(__dirname, '..', '..');
const url = `postgresql://${ROLE}.${ref}:${password}@${host}:5432/postgres`;
writeFileSync(
  resolve(dir, '.env.supabase'),
  `# Supabase JoyBit (project ${ref}); role ${ROLE}, schema ${SCHEMA}. Sinh bởi src/cli/supabaseSql.ts. KHÔNG commit.\nDATABASE_URL=${url}\nDB_SCHEMA=${SCHEMA}\n`,
);
const sqlFile = resolve(process.env['SQL_OUT'] ?? dir, 'supabase-setup.sql');
writeFileSync(sqlFile, sql + '\n');
console.log('[sql] đã ghi .env.supabase và', sqlFile);
