import { LANGS, LANG_NAME, lang, setLang, t } from '../../i18n';

/**
 * Nút đổi ngôn ngữ trước khi đăng nhập. Người dùng chọn tiếng trước khi có tài khoản,
 * nên nút nằm ở màn chào và màn đăng nhập. Bấm là sang tiếng kế tiếp: vi → en → id → vi.
 */
export function LangSwitch() {
  const cur = lang();
  const next = LANGS[(LANGS.indexOf(cur) + 1) % LANGS.length] ?? 'vi';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={t('auth.switchLang', { lang: LANG_NAME[cur], next: LANG_NAME[next] })}
      title={LANG_NAME[next]}
      style={{
        fontSize: 'var(--fs-sm)',
        fontWeight: 600,
        letterSpacing: '0.04em',
        color: 'var(--fg-dim)',
        border: '1.5px solid var(--line)',
        borderRadius: 14,
        padding: '4px 10px',
      }}
    >
      {cur.toUpperCase()}
    </button>
  );
}
