/**
 * Kiểm nhanh API đã deploy (29/11/2026): ký một token 10 phút cho một tài khoản có sẵn bằng
 * chính JWT_SECRET của máy chủ, rồi gọi vài route CHỈ ĐỌC như app thật. Không gõ mật khẩu,
 * không ghi gì, không in dữ liệu: chỉ in mã trả về và số lượng.
 *
 *   npx ts-node --transpile-only src/cli/smokeRemote.ts <base-url> <username>
 *
 * Đọc JWT_SECRET từ `.env`, tìm id người dùng trong Supabase qua `.env.supabase`.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SignJWT } from 'jose';
import { Client } from 'pg';

function readEnv(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m !== null) out[m[1] as string] = (m[2] as string).replace(/^["']|["']$/g, '');
  }
  return out;
}

async function main(): Promise<void> {
  const [base, username] = process.argv.slice(2);
  if (base === undefined || username === undefined) throw new Error('Cần <base-url> <username>');
  const root = resolve(__dirname, '..', '..');
  const secret = readEnv(resolve(root, '.env'))['JWT_SECRET'] ?? '';
  const remote = readEnv(resolve(root, '.env.supabase'));

  const db = new Client({ connectionString: remote['DATABASE_URL'], ssl: { rejectUnauthorized: false } });
  await db.connect();
  const row = (await db.query<{ id: string }>('select id from mira.app_user where username = $1', [username])).rows[0];
  await db.end();
  if (row === undefined) throw new Error(`Không có tài khoản ${username} trên Supabase`);

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(row.id)
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(new TextEncoder().encode(secret));

  const month = new Date().toISOString().slice(0, 7);
  const today = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const checks: Array<[string, string]> = [
    ['me', '/auth/me'],
    ['time 30 ngày', `/time-entries?from=${from}&to=${today}`],
    ['hạt 30 ngày', `/moments?from=${from}&to=${today}`],
    ['tiền tháng này', `/money/${month}`],
  ];
  for (const [ten, path] of checks) {
    const t0 = Date.now();
    const r = await fetch(base.replace(/\/$/, '') + path, {
      headers: { authorization: `Bearer ${token}`, 'accept-language': 'vi' },
    });
    const body: unknown = await r.json().catch(() => null);
    const n = Array.isArray(body) ? `${body.length} mục` : body !== null && typeof body === 'object' ? `${Object.keys(body).length} trường` : '';
    console.log(`${ten}: ${r.status} · ${Date.now() - t0} ms · ${n}`);
  }
}

main().catch((e: unknown) => {
  console.error('[smoke] lỗi:', e instanceof Error ? e.message : e);
  process.exit(1);
});
