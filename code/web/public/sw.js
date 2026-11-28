/**
 * Service worker của Mira — CỐ TÌNH KHÔNG CACHE GÌ CẢ.
 *
 * ──────────────────────────── VÌ SAO KHÔNG CACHE ────────────────────────────
 *
 * Ngày 25/11/2026, bản web chết trắng màn hình: biên Cloudflare ghim một file HTML
 * 404-fallback dưới một URL .js, kèm `immutable` một năm. Phải đổi cách đặt tên file
 * theo mã build mới thoát ra được, vì đẩy lại đúng mã nguồn cũ không xoá nổi bản ghim.
 *
 * Service worker mà cache sai thì còn tệ hơn nhiều: cache biên thì còn `Cache-Control`
 * trị được, chứ cache của service worker nằm TRONG máy người dùng, sống qua mọi lần tải
 * lại, và cách duy nhất để xoá là chính service worker tự xoá. Nếu nó đã hỏng thì nó
 * không tự xoá được nữa. Người dùng cầm một cái app chết trắng và không ai với tới.
 *
 * Mira cũng chẳng dùng được khi mất mạng — mọi con số đều nằm ở máy chủ. Cache để đổi
 * lấy cái gì? Không gì cả. Nên: không cache.
 *
 * ──────────────────────────── VẬY NÓ ĐỂ LÀM GÌ ────────────────────────────
 *
 * Ba việc, không việc nào cần cache:
 *
 *   1. Đủ điều kiện để trình duyệt coi đây là một PWA cài được. iPhone cần thế để
 *      "Thêm vào màn hình chính" ra một app thật, không phải một lối tắt Safari.
 *   2. Nhận thông báo đẩy cho lời nhắc (27/11/2026), và mở đúng màn khi bấm vào.
 *   3. Mất mạng thì hiện một trang báo mất mạng dựng tại chỗ, thay vì trang lỗi của
 *      trình duyệt. Trang đó viết ngay trong file này, KHÔNG lấy từ cache nào.
 *
 * Đổi `PHIEN_BAN` để ép mọi máy nạp lại bản mới.
 */
const PHIEN_BAN = '2026-11-27.1';

self.addEventListener('install', () => {
  // Không chờ bản cũ đóng: bản mới lên ngay. An toàn vì không có cache nào để lỡ dở.
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      // Dọn SẠCH mọi cache, kể cả cache do một bản service worker cũ nào đó để lại.
      // Đây là van an toàn: nếu có ai từng thêm cache rồi gỡ đi, máy người dùng vẫn còn
      // giữ, và chỉ dòng này mới xoá được.
      const ten = await caches.keys();
      await Promise.all(ten.map((t) => caches.delete(t)));
      await self.clients.claim();
    })(),
  );
});

const MAT_MANG = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Mira · mất mạng</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;background:#f3f6fc;color:#16203a;padding:24px;box-sizing:border-box}
@media (prefers-color-scheme:dark){body{background:#0f1424;color:#e8ecf6}}
main{max-width:340px;text-align:center}h1{font-size:22px;margin:0 0 8px}p{margin:0 0 18px;opacity:.85}
button{font:inherit;font-weight:600;border:0;border-radius:12px;padding:12px 22px;background:#4f46e5;color:#fff}
</style></head><body><main><h1>Chưa kết nối được</h1>
<p>Mira cần mạng để đọc số của bạn. Có mạng lại thì bấm thử lại.</p>
<button id="lai">Thử lại</button></main>
<script>document.getElementById('lai').onclick=function(){location.reload()}</script></body></html>`;

/**
 * Chỉ chạm vào lần mở TRANG (navigate). Mọi thứ khác (JS, CSS, API) đi mạng y như không
 * có service worker. Trang tải được thì trả nguyên; mạng hỏng thì trả trang mất mạng ở
 * trên. Không có `caches.put` nào, đúng như phần đầu file.
 *
 * CSP của trang (`_headers`) không áp vào Response dựng ở đây, nên script nhỏ của nút
 * "Thử lại" chạy được.
 */
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(
    fetch(e.request).catch(
      () => new Response(MAT_MANG, { headers: { 'content-type': 'text/html; charset=utf-8' } }),
    ),
  );
});

/** Máy chủ gửi { title, body, url, tag }. Thiếu gì thì dùng mặc định, không im lặng. */
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Mira', {
      body: d.body || 'Hôm nay chưa ghi gì. Một câu thôi cũng được.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag || 'mira',
      lang: 'vi',
      data: { url: d.url || '/' },
    }),
  );
});

/** Bấm vào thông báo: có cửa sổ Mira đang mở thì đưa lên và chuyển trang; không thì mở mới. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const dich = (e.notification.data && e.notification.data.url) || '/';
  const url = new URL(dich, self.location.origin).href;
  e.waitUntil(
    (async () => {
      const ds = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of ds) {
        if (new URL(c.url).origin === self.location.origin) {
          await c.focus();
          if ('navigate' in c) await c.navigate(url).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});

// eslint-disable-next-line no-console
console.info(`[mira] service worker ${PHIEN_BAN}: không cache, có đẩy, có trang mất mạng`);
