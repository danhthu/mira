/**
 * Thử bộ đọc câu trên API đã deploy (1/12/2026): gửi từng câu tới POST /parse bằng một
 * token 10 phút của tài khoản thử, in Mira hiểu ra gì. Không ghi mục nào (chỉ đọc câu,
 * không xác nhận), nhưng /parse ghi mỗi lượt vào chat_log, nên cuối script XOÁ đúng những
 * dòng chat_log vừa tạo (theo user_id và thời điểm bắt đầu).
 *
 *   npx ts-node --transpile-only src/cli/parseRemote.ts <base-url> <username> <file-cau.json>
 *
 * File câu: [{ "cau": "...", "lang": "en" }, ...]. Không in token, không in mật khẩu.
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

type Intent = Record<string, unknown>;

function tomTat(y: Intent): string {
  const k = String(y['kind']);
  if (k === 'time') return `giờ · ${String(y['bucket'])} · ${String(y['minutes'])} phút`;
  if (k === 'money') return `tiền · ${String(y['cell'])} · ${String(y['vnd'])}`;
  if (k === 'grain') return `hạt · ${String(y['grain'])}`;
  if (k === 'reminder') return 'nhắc';
  if (k === 'question') return `hỏi · ${String(y['topic'])}`;
  if (k === 'unclear') return 'chưa rõ';
  if (k === 'notRecorded') return 'không ghi';
  return k;
}

async function main(): Promise<void> {
  const [base, username, file] = process.argv.slice(2);
  if (base === undefined || username === undefined || file === undefined) {
    throw new Error('Cần <base-url> <username> <file-cau.json>');
  }
  const cases = JSON.parse(readFileSync(file, 'utf8')) as Array<{ cau: string; lang: string }>;
  const root = resolve(__dirname, '..', '..');
  const secret = readEnv(resolve(root, '.env'))['JWT_SECRET'] ?? '';
  const remote = readEnv(resolve(root, '.env.supabase'));
  const db = new Client({
    connectionString: remote['DATABASE_URL'],
    ssl: { rejectUnauthorized: false },
  });
  await db.connect();
  const id = (
    await db.query<{ id: string }>('select id from mira.app_user where username = $1', [username])
  ).rows[0]?.id;
  if (id === undefined) throw new Error(`Không có tài khoản ${username}`);
  const batDau = (await db.query<{ now: Date }>('select now()')).rows[0]?.now;

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(new TextEncoder().encode(secret));

  const today = new Date().toISOString().slice(0, 10);
  try {
    for (const c of cases) {
      const t0 = Date.now();
      const r = await fetch(base.replace(/\/$/, '') + '/parse', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          'accept-language': c.lang,
        },
        body: JSON.stringify({ cau: c.cau, ngay: today }),
      });
      const body = (await r.json().catch(() => null)) as {
        yChi?: Intent[];
        source?: string;
      } | null;
      const y = (body?.yChi ?? []).map(tomTat).join(' | ') || '—';
      console.log(
        `[${c.lang}] ${c.cau}\n      → ${r.status} ${body?.source ?? ''} · ${y} · ${Date.now() - t0} ms`,
      );
    }
  } finally {
    const del = await db.query(
      'delete from mira.chat_log where user_id = $1 and created_at >= $2',
      [id, batDau],
    );
    console.log(`Đã xoá ${del.rowCount} dòng chat_log do lần thử này tạo.`);
    await db.end();
  }
}

main().catch((e: unknown) => {
  console.error('[parse] lỗi:', e instanceof Error ? e.message : e);
  process.exit(1);
});
