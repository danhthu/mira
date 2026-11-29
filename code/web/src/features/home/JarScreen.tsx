import { useState } from 'react';
import type { Moment, MomentKind, MomentTag } from '@mira/contract';
import { grainDot, GRAIN_KINDS, MOMENT_TAGS, storyTitle, tagLabel } from '../../lib/grain';
import { store } from '../../lib/store';
import { useAsync } from '../../lib/useAsync';
import { addDays, labelDay, monthName, shortDate, today } from '../../lib/date';
import { t } from '../../i18n';
import { Grain, Jar } from '../../ui/Grain';
import { Sheet } from '../../ui/Sheet';
import { AddButton } from '../../ui/AddButton';
import { oldGrainCaption, oldGrainRange, pickOldGrain } from '../../lib/oldGrain';
import { DueSalt } from './DueSalt';
import { RowActions } from '../../ui/RowActions';

/**
 * Chi tiết hũ. Trang chủ chỉ hiện cái hũ và hai con số; chỗ đọc lại từng hạt là đây.
 *
 * Xếp mới nhất lên trên, gom theo tháng.
 *
 * ──────────────── SỬA VÀ XOÁ ĐƯỢC — ĐẢO LẠI LUẬT CŨ, CÓ LÝ DO ────────────────
 *
 * File này từng ghi: *"Không có nút xoá: hạt đã bỏ vào hũ thì ở đó, vì một cuốn nhật ký
 * sửa được là một cuốn nhật ký không tin được."* Luật ấy đúng khi hạt chỉ do **người
 * dùng tự bấm** mà có.
 *
 * Từ 25/11/2026 **chat tự ghi hạt**. Một câu đọc nhầm cảm xúc bỏ hạt vào sai hũ, và hai
 * con số trên trang chủ là đếm theo hũ. Giữ nguyên luật cũ thì cái sai của MÁY trở thành
 * lịch sử không gỡ được của NGƯỜI — đó mới là thứ làm cuốn sổ hết đáng tin.
 *
 * Nên còn đúng một chỗ khoá: **hạt muối đã trả lời câu hỏi lại sau 42 ngày**. Lúc đó
 * người dùng đã tự nói một câu về quá khứ của mình, và máy chủ từ chối ghi đè.
 */
const DAY_COUNT = 365;

export function JarScreen() {
  const day = today();
  const [cuTu, cuDen] = oldGrainRange(day);
  const state = useAsync(async () => store.listMoments(addDays(day, -DAY_COUNT), day), [day]);

  const hat = [...(state.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  // Hai thứ kéo người ta quay lại, tải riêng để một cái hỏng không kéo sập cả hũ.
  const due = useAsync(() => store.momentsDue(day), [day]);
  const hatCu = pickOldGrain(hat.filter((m) => m.date >= cuTu && m.date <= cuDen));
  const giong = hat.filter((m) => m.kind === 'seed').length;
  const thangNay = day.slice(0, 7);
  const [themMo, setThemMo] = useState(false);

  return (
    <div className="screen-body">
      {/* Hũ thành tab riêng (29/11/2026, theo ý Founder). */}
      <div className="title">{t('common.tabJar')}</div>

      {/* Dòng thời gian tháng này (29/11/2026, theo bản thiết kế Founder gửi). */}
      {!state.loading && (
        <Timeline month={thangNay} hat={hat.filter((m) => m.date.startsWith(thangNay))} />
      )}

      <DueSalt
        due={due.data ?? []}
        onAnswered={() => {
          due.reload();
          state.reload();
        }}
      />

      {hatCu !== null && (
        <div className="cu">
          <div className="cu__k">{oldGrainCaption(hatCu.date, day)}</div>
          <p className="cu__t">“{hatCu.text}”</p>
        </div>
      )}

      {/* Không đếm số (28/11/2026, theo ý Founder): nhìn hũ là thấy tương quan kẹo, muối,
          giống. Chú giải chỉ nói hạt nào là hạt nào. */}
      <div className="card">
        <b style={{ fontSize: 'var(--fs-lg)' }}>{t('home.oneYear')}</b>
        {hat.length > 0 && <Jar kinds={hat.slice(0, 60).map((m) => m.kind)} />}
        <div className="song__giai">
          <span>
            <i style={grainDot('candy')} />
            {t('home.legendSugar')}
          </span>
          <span>
            <i style={grainDot('salt')} />
            {t('home.legendSalt')}
          </span>
          {giong > 0 && (
            <span>
              <i style={grainDot('seed')} />
              {t('home.legendSeed')}
            </span>
          )}
        </div>
      </div>

      {state.loading && <p className="empty">{t('home.opening')}</p>}

      {!state.loading && hat.length === 0 && <p className="empty">{t('home.empty')}</p>}

      {Object.entries(groupByMonth(hat)).map(([thang, inMonth]) => (
        <div key={thang}>
          <div className="label" style={{ marginTop: 14, marginBottom: 10 }}>
            {monthLabel(thang)}
          </div>
          {/* Mỗi tháng một khung, không phải cả hũ một khung: nhãn tháng nằm giữa hai
              khung thì nó mới ngắt được danh sách, còn nằm trong khung thì nó chìm. */}
          <div className="list">
            {inMonth.map((m) => (
              <GrainRow key={m.id} m={m} onChanged={state.reload} />
            ))}
          </div>
        </div>
      ))}

      {/* Thêm hạt bằng tay (29/11/2026, theo ý Founder). Trước đây hạt chỉ vào hũ qua chat. */}
      <AddButton label={t('home.addGrain')} onPress={() => setThemMo(true)} />
      <Sheet open={themMo} headline={t('home.addGrain')} onClose={() => setThemMo(false)}>
        <AddGrain
          day={day}
          onDone={() => {
            setThemMo(false);
            state.reload();
            due.reload();
          }}
        />
      </Sheet>
    </div>
  );
}

/**
 * Bỏ một hạt vào hũ: chọn loại, loại con nếu có, một dòng chữ và ngày.
 *
 * Ngày mặc định là hôm nay, lùi được: chuyện vui tuần trước nhớ ra hôm nay vẫn là chuyện
 * tuần trước. Không cho chọn ngày tương lai.
 */
function AddGrain({ day, onDone }: { readonly day: string; readonly onDone: () => void }) {
  const [kind, setKind] = useState<MomentKind>('candy');
  const [tag, setTag] = useState<MomentTag | null>(null);
  const [text, setText] = useState('');
  const [date, setDate] = useState(day);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const tagHop = tag !== null && MOMENT_TAGS[kind].includes(tag) ? tag : null;
  const dateHop = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= day;

  async function save(): Promise<void> {
    setBusy(true);
    setLoi(null);
    try {
      await store.createMoment({
        date,
        kind,
        tag: tagHop,
        text: text.trim() === '' ? null : text.trim(),
      });
      setText('');
      setTag(null);
      setBusy(false);
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="pills pills--wrap">
        {GRAIN_KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
            <i
              style={{
                ...grainDot(k),
                display: 'inline-block',
                width: 10,
                height: 10,
                marginRight: 6,
                verticalAlign: 'middle',
              }}
              aria-hidden="true"
            />
            {grainName(k)}
          </button>
        ))}
      </div>

      {MOMENT_TAGS[kind].length > 0 && (
        <div className="pills pills--wrap" style={{ marginTop: 8 }}>
          {MOMENT_TAGS[kind].map((tg) => (
            <button
              key={tg}
              type="button"
              aria-pressed={tagHop === tg}
              onClick={() => setTag(tagHop === tg ? null : tg)}
            >
              {tagLabel(tg)}
            </button>
          ))}
        </div>
      )}

      <input
        className="edit__text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && dateHop && !busy) void save();
        }}
        placeholder={kind === 'seed' ? t('home.seedPlaceholder') : t('home.textPlaceholder')}
        aria-label={t('home.grainText')}
      />

      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          type="date"
          value={date}
          max={day}
          onChange={(event) => setDate(event.target.value)}
          aria-label={t('common.date')}
          style={{ width: 'auto' }}
        />
        <button
          type="button"
          className="edit__save"
          disabled={!dateHop || busy}
          onClick={() => void save()}
        >
          {busy ? t('common.saving') : t('home.putIn')}
        </button>
      </div>

      {kind === 'salt' && (
        <p className="sm" style={{ marginTop: 8, lineHeight: 1.5 }}>
          {t('home.saltNote')}
        </p>
      )}

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {loi}
        </p>
      )}
    </div>
  );
}

/** Một hạt trong hũ. Sửa chữ, đổi kẹo ↔ muối, hoặc xoá hẳn. */
function GrainRow({ m, onChanged }: { readonly m: Moment; readonly onChanged: () => void }) {
  const [open, setMo] = useState(false);
  // Hạt muối đã trả lời thì khoá: máy chủ từ chối PATCH, nên đừng mời người ta bấm Sửa
  // rồi nhận một lỗi. Vẫn xoá được — xoá là bỏ cả hạt lẫn câu trả lời, không phải ghi đè.
  const khoa = m.revisitAnswer !== null && m.revisitAnswer !== undefined;

  return (
    <div className="list-row" style={{ alignItems: 'flex-start' }}>
      <div className="list-icon" style={{ background: '#edeff3' }}>
        <Grain kind={m.kind} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--fs-base)', lineHeight: 1.45 }}>
          {m.text === null || m.text.trim() === '' ? (
            <span className="sm">{t('home.noText')}</span>
          ) : (
            m.text
          )}
        </div>
        <div className="row-foot" style={{ marginTop: 3 }}>
          <div className="sm" style={{ minWidth: 0 }}>
            {m.tag !== null ? `${tagLabel(m.tag)} · ` : ''}
            {labelDay(m.date)}
            {khoa ? ` · ${revisitLabel(m.revisitAnswer as string)}` : ''}
          </div>
          <RowActions
            onEdit={khoa ? undefined : () => setMo(!open)}
            editing={open}
            onDelete={async () => {
              await store.deleteMoment(m.id);
              onChanged();
            }}
            question={t('home.deleteQuestion')}
          />
        </div>

        {open && (
          <EditGrain
            m={m}
            onDone={() => {
              setMo(false);
              onChanged();
            }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Dòng thời gian một tháng: mỗi hạt một viên, theo thứ tự ngày, số dưới viên là ngày.
 * Bên dưới là "Một vài câu chuyện": ba hạt có chữ gần nhất, gọi bằng loại con của nó.
 */
function Timeline({ month, hat }: { readonly month: string; readonly hat: readonly Moment[] }) {
  const [chon, setChon] = useState<string | null>(null);
  const xuoi = [...hat].sort((a, b) => a.date.localeCompare(b.date));
  const chuyen = hat.filter((m) => m.text !== null && m.text.trim() !== '').slice(0, 3);
  const thang = Number(month.slice(5, 7));
  return (
    <section className="card dtg">
      <div className="dtg__ten">{t('home.timeline', { month: monthName(thang) })}</div>
      {xuoi.length === 0 ? (
        <p className="empty">{t('home.noGrainsMonth')}</p>
      ) : (
        <div className="dtg__hang">
          {/* Cùng hình với hạt ở mọi chỗ khác, không ghi ngày (28/11/2026, theo ý Founder):
              nhìn là thấy tương quan, không cần đếm. Chạm vào một hạt thì ngày và câu
              chuyện của nó hiện ngay dưới dải; chạm lần nữa thì ẩn. */}
          {xuoi.map((m) => (
            <button
              key={m.id}
              type="button"
              className="dtg__hat"
              style={grainDot(m.kind)}
              aria-pressed={chon === m.id}
              aria-label={`${grainName(m.kind)} · ${shortDate(m.date)}`}
              onClick={() => setChon(chon === m.id ? null : m.id)}
            />
          ))}
        </div>
      )}
      {(() => {
        const m = xuoi.find((x) => x.id === chon);
        if (m === undefined) return null;
        return (
          <p className="dtg__chon" aria-live="polite">
            <b>
              {shortDate(m.date)} · {storyTitle(m)}
            </b>
            {m.text !== null && m.text.trim() !== '' && <span>{m.text}</span>}
          </p>
        );
      })()}
      {chuyen.length > 0 && (
        <>
          <div className="dtg__chuyen-ten">{t('home.stories')}</div>
          <ul className="dtg__chuyen">
            {chuyen.map((m) => (
              <li key={m.id}>
                <i style={grainDot(m.kind)} aria-hidden="true" />
                <div>
                  <b>
                    {shortDate(m.date)} · {storyTitle(m)}
                  </b>
                  <span>{m.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Sửa chữ của một hạt, và đổi nó sang hũ kia. */
function EditGrain({ m, onDone }: { readonly m: Moment; readonly onDone: () => void }) {
  const [text, setText] = useState(m.text ?? '');
  const [kind, setKind] = useState<MomentKind>(m.kind);
  const [tag, setTag] = useState<MomentTag | null>(m.tag);
  const [busy, setDangChay] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  // Loại con phải hợp với loại hạt: đổi kẹo → muối thì "một niềm vui" bỏ đi.
  const tagHop = tag !== null && MOMENT_TAGS[kind].includes(tag) ? tag : null;
  const newText = text.trim() === '' ? null : text.trim();
  const changed = newText !== m.text || kind !== m.kind || tagHop !== m.tag;

  async function save(): Promise<void> {
    setDangChay(true);
    setLoi(null);
    try {
      await store.updateMoment(m.id, { text: newText, kind, tag: tagHop });
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setDangChay(false);
    }
  }

  return (
    <div className="edit">
      <div className="pills pills--wrap">
        {GRAIN_KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
            {grainName(k)}
          </button>
        ))}
      </div>

      {/* Loại con: chạm lần nữa để bỏ chọn. Hạt giống không có loại con. */}
      {MOMENT_TAGS[kind].length > 0 && (
        <div className="pills pills--wrap" style={{ marginTop: 8 }}>
          {MOMENT_TAGS[kind].map((tg) => (
            <button
              key={tg}
              type="button"
              aria-pressed={tagHop === tg}
              onClick={() => setTag(tagHop === tg ? null : tg)}
            >
              {tagLabel(tg)}
            </button>
          ))}
        </div>
      )}

      <input
        className="edit__text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('home.editPlaceholder')}
        aria-label={t('home.grainText')}
      />

      {/* Đổi kẹo → muối là đặt một cái hẹn hỏi lại sau 42 ngày, tính từ ngày của hạt.
          Nói ra, vì đó là một việc app sẽ làm trong tương lai mà người bấm không thấy. */}
      {kind !== m.kind && (
        <p className="sm" style={{ marginTop: 8, lineHeight: 1.5 }}>
          {kind === 'salt'
            ? t('home.toSalt')
            : m.kind === 'salt'
              ? t('home.fromSalt', { grain: grainName(kind).toLowerCase() })
              : t('home.becomes', { grain: grainName(kind).toLowerCase() })}
        </p>
      )}

      <div className="edit__row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="edit__save"
          style={{ marginLeft: 0 }}
          disabled={busy || !changed}
          onClick={() => void save()}
        >
          {busy ? t('common.saving') : t('common.save')}
        </button>
      </div>

      {loi !== null && (
        <p className="empty" style={{ color: 'var(--amber)', marginTop: 8 }}>
          {loi}
        </p>
      )}
    </div>
  );
}

function revisitLabel(a: string): string {
  if (a === 'same') return t('home.revisitSame');
  if (a === 'lighter') return t('home.revisitLighter');
  if (a === 'gone') return t('home.revisitGone');
  return '';
}

/** Tên loại hạt theo ngôn ngữ đang dùng (common.grain*). */
function grainName(k: MomentKind): string {
  if (k === 'candy') return t('common.grainCandy');
  if (k === 'salt') return t('common.grainSalt');
  return t('common.grainSeed');
}

function groupByMonth(hat: readonly Moment[]): Record<string, Moment[]> {
  const ra: Record<string, Moment[]> = {};
  for (const m of hat) {
    const thang = m.date.slice(0, 7);
    (ra[thang] ??= []).push(m);
  }
  return ra;
}

function monthLabel(thang: string): string {
  const [nam, thg] = thang.split('-');
  return t('lib.monthYear', { m: monthName(Number(thg)), y: nam ?? '' });
}
