/**
 * Cài Mira lên màn hình chính.
 *
 * Chrome và Edge (Android, máy tính) bắn sự kiện `beforeinstallprompt` khi trang đủ điều
 * kiện PWA. Giữ lại sự kiện đó, để nút "Cài Mira" ở màn Tôi gọi đúng hộp cài của trình
 * duyệt. Sự kiện bắn rất sớm, trước khi màn Tôi kịp mở, nên phải bắt từ `main.tsx`.
 *
 * iPhone không có sự kiện này: chỉ hướng dẫn bằng chữ (Chia sẻ → Thêm vào MH chính).
 */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();

export function captureInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Chặn thanh cài tự bật của trình duyệt: Mira tự hỏi ở màn Tôi, lúc người ta đang
    // chỉnh cài đặt, chứ không chen vào lần mở đầu.
    e.preventDefault();
    deferred = e as InstallPrompt;
    listeners.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((f) => f());
  });
}

export const canPromptInstall = (): boolean => deferred !== null;

export function onInstallChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export async function promptInstall(): Promise<boolean> {
  if (deferred === null) return false;
  const e = deferred;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  listeners.forEach((f) => f());
  return outcome === 'accepted';
}
