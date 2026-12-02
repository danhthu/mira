import { useRef, useState } from 'react';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { today } from '../../lib/date';
import { t } from '../../i18n';

/**
 * Mang dữ liệu vào và ra khỏi tài khoản.
 *
 * Nhập **thay toàn bộ** dữ liệu đang có của tài khoản này. Máy chủ làm việc đó trong một
 * transaction, nên hoặc cả bộ vào được, hoặc không có gì đổi — không có trạng thái nửa vời.
 *
 * File nhập vào có thể mang id cũ; máy chủ bỏ hết và cấp id mới, vì id trong file không
 * quyết định được dữ liệu thuộc về ai.
 */
interface Dem {
  gio: number;
  hat: number;
  thang: number;
  mucTieu: number;
  thoiQuen: number;
}

const describe = (d: Dem) =>
  t('me.counts', {
    gio: d.gio,
    hat: d.hat,
    thang: d.thang,
    mucTieu: d.mucTieu,
    thoiQuen: d.thoiQuen,
  });

function dem(raw: unknown): Dem | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const s = raw as Record<string, unknown>;
  const co =
    Array.isArray(s.timeEntries) || Array.isArray(s.moments) || typeof s.money === 'object';
  if (!co) return null;
  const n = (k: string) => (Array.isArray(s[k]) ? (s[k] as unknown[]).length : 0);
  return {
    gio: n('timeEntries'),
    hat: n('moments'),
    thang: typeof s.money === 'object' && s.money !== null ? Object.keys(s.money).length : 0,
    mucTieu: n('goals'),
    thoiQuen: n('habits'),
  };
}

export function ImportExport() {
  const [awaitingAnswer, setChoNhan] = useState<{ raw: unknown; dem: Dem; ten: string } | null>(
    null,
  );
  const [loi, setLoi] = useState<string | null>(null);
  const [done, setXong] = useState<string | null>(null);
  const [busy, setDangChay] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function doc(text: string, ten: string): void {
    setXong(null);
    try {
      const raw: unknown = JSON.parse(text);
      const d = dem(raw);
      if (d === null) {
        setLoi(t('me.notMiraFile'));
        setChoNhan(null);
        return;
      }
      setLoi(null);
      setChoNhan({ raw, dem: d, ten });
    } catch {
      setLoi(t('me.notJson'));
      setChoNhan(null);
    }
  }

  async function label(): Promise<void> {
    if (awaitingAnswer === null) return;
    setDangChay(true);
    setLoi(null);
    try {
      const k = await store.importAll(awaitingAnswer.raw);
      track('data_moved', { way: 'import', ok: true });
      setChoNhan(null);
      setXong(
        t('me.imported', {
          gio: k.gio,
          hat: k.hat,
          thang: k.thang,
          mucTieu: k.mucTieu,
          thoiQuen: k.thoiQuen,
          lan: k.lanDanhDau,
        }),
      );
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('me.importFailed'));
    } finally {
      setDangChay(false);
    }
  }

  /**
   * Tải bản sao lưu. Máy chủ gom, không phải trình duyệt.
   *
   * Bản cũ gom ở đây và **làm mất lịch sử thói quen**: nó hỏi `habitWeek`, mà hàm đó chỉ
   * trả thói quen đang chạy và đúng bảy ngày của tuần này. Nó còn gọi `getMoney` 36 lần
   * tuần tự. Giờ là một lần gọi `/export`.
   */
  async function xuat(): Promise<void> {
    setDangChay(true);
    setLoi(null);
    try {
      const bo = await store.exportAll();
      track('data_moved', { way: 'export', ok: true });
      const url = URL.createObjectURL(new Blob([JSON.stringify(bo)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `mira-${today()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setXong(
        t('me.downloaded', {
          what: describe(dem(bo) ?? { gio: 0, hat: 0, thang: 0, mucTieu: 0, thoiQuen: 0 }),
        }),
      );
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('me.exportFailed'));
    } finally {
      setDangChay(false);
    }
  }

  const nut = {
    flex: 1,
    borderRadius: 12,
    padding: '11px 14px',
    fontWeight: 600,
    opacity: busy ? 0.6 : 1,
  } as const;

  return (
    <>
      <div className="label" style={{ marginTop: 6 }}>
        {t('me.dataInOut')}
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            style={{ ...nut, background: 'var(--navy)', color: '#fff' }}
          >
            {t('me.importFile')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void xuat()}
            style={{ ...nut, background: 'var(--surface)', border: '1.5px solid #E2E8F0' }}
          >
            {t('me.exportFile')}
          </button>
        </div>

        <input
          ref={inputRef}
          id="nhap-file"
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file === undefined) return;
            void file.text().then((text) => doc(text, file.name));
            event.target.value = '';
          }}
        />

        <p className="empty" style={{ marginTop: 12 }}>
          {t('me.importWarnBefore')} <b>{t('me.importWarnBold')}</b> {t('me.importWarnAfter')}
        </p>
      </div>

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)' }}>
          {loi}
        </p>
      )}
      {done !== null && <p className="empty">{done}</p>}

      {awaitingAnswer !== null && (
        <div className="card" style={{ border: '1.5px solid var(--amber)' }}>
          <div className="label" style={{ color: 'var(--amber)' }}>
            {t('me.confirmReplace')}
          </div>
          <div className="sm" style={{ marginTop: 8 }}>
            {awaitingAnswer.ten}
          </div>
          <div style={{ fontSize: 'var(--fs-base)', marginTop: 6, lineHeight: 1.5 }}>
            {describe(awaitingAnswer.dem)}
          </div>
          <p className="empty" style={{ marginTop: 10 }}>
            {t('me.replaceWarn')}
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button
              type="button"
              disabled={busy}
              onClick={() => void label()}
              style={{ ...nut, background: 'var(--navy)', color: '#fff' }}
            >
              {busy ? t('me.importing') : t('me.replaceOpen')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setChoNhan(null)}
              style={{ ...nut, background: 'var(--surface)', border: '1.5px solid #E2E8F0' }}
            >
              {t('me.never')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
