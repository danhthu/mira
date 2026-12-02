import type { Moment } from '@mira/contract';
import { store } from '../../lib/store';
import { track } from '../../lib/track';
import { labelDay } from '../../lib/date';
import { t } from '../../i18n';

/**
 * Hạt muối tới hạn: 42 ngày sau một ngày nặng, Mira hỏi lại đúng một lần.
 *
 * Trước 26/11/2026 khối này nằm trong màn Tôi, cạnh nút Thoát và phần nhập xuất dữ liệu.
 * Người ta vào Tôi để chỉnh cài đặt, không phải để nhìn lại một ngày tệ — nên câu hỏi
 * gần như không ai thấy. Nó thuộc về Hũ, nơi các hạt nằm.
 */
const ANSWERS = [
  ['same', () => t('home.answerSame')],
  ['lighter', () => t('home.answerLighter')],
  ['gone', () => t('home.answerGone')],
] as const;

export function DueSalt({
  due,
  onAnswered,
}: {
  readonly due: readonly Moment[];
  readonly onAnswered: () => void;
}) {
  if (due.length === 0) return null;

  async function answer(id: string, value: (typeof ANSWERS)[number][0]): Promise<void> {
    await store.answerRevisit(id, value);
    // `value` là một trong các đáp án cố định của Mira, không phải chữ người ta viết.
    track('revisit_answered', { kind: value });
    onAnswered();
  }

  return (
    <>
      <div className="label" style={{ marginTop: 6 }}>
        {t('home.saltDue', { count: due.length })}
      </div>
      {due.map((moment) => (
        <div className="card" key={moment.id}>
          <div className="sm">{labelDay(moment.date)}</div>
          <div style={{ fontSize: 'var(--fs-xl)', marginTop: 6, fontStyle: 'italic' }}>
            {moment.text ?? t('home.heavyNoText')}
          </div>
          <div className="sm" style={{ marginTop: 12 }}>
            {t('home.lookBack')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {ANSWERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => void answer(moment.id, value)}
                style={{
                  textAlign: 'left',
                  border: '1.5px solid var(--line)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  fontSize: 'var(--fs-base)',
                }}
              >
                {label()}
              </button>
            ))}
          </div>
          <p className="empty" style={{ marginTop: 10 }}>
            {t('home.skipOk')}
          </p>
        </div>
      ))}
    </>
  );
}
