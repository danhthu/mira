import { useState } from 'react';
import { TIME_BUCKETS, type Category, type TimeBucket, type TimeEntry } from '@mira/contract';
import { t } from '../../i18n';
import { bucketLabel } from './bucketLabel';
import { labelDay } from '../../lib/date';
import { minutes as fmtMinutes } from '../../lib/format';
import { cadenceOf, type EntryGroup } from '../../lib/group';
import { store } from '../../lib/store';
import { RowActions } from '../../ui/RowActions';
import { Icon } from '../../ui/Icon';
import { BUCKET_ICON } from '../../lib/bucketColors';
import { timeStyle } from '../../lib/categoryStyle';
import { CategoryPicker } from './CategoryPicker';

/**
 * Một mục lẻ, không thuộc nếp nào.
 *
 * Có nút **Sửa** và **Xoá** hiện ra ở cuối dòng. Trước đây hai việc ấy nấp sau một cú
 * chạm vào thân dòng, không có dấu hiệu gì — nên gõ `15` thay vì `1.5` là con số sai đó
 * nằm trong donut vĩnh viễn. `PATCH` và `DELETE` đã có trên máy chủ, api-client đã có
 * hàm gọi, và không màn nào gọi tới. Đường ống thông cả, chỉ thiếu nút.
 */
export function Dong({
  e,
  color,
  dungNhat,
  onChanged,
  categoryOf,
  categories,
  hideDate = false,
}: {
  /** Mọi danh mục, để khay sửa gán lại được danh mục (29/11/2026). */
  readonly categories: readonly Category[];
  readonly e: TimeEntry;
  readonly color: string;
  readonly dungNhat: number;
  readonly onChanged: () => void;
  /**
   * Tra cả BẢN GHI danh mục, không chỉ cái tên.
   *
   * Trước đây prop này là `categoryName: (id) => string | null`. Giờ dòng còn cần hình và
   * màu riêng của danh mục, mà thêm một prop thứ hai cạnh nó là mời hai prop lệch nhau —
   * một màn truyền tên của bản ghi này và hình của bản ghi kia.
   */
  readonly categoryOf: (id: string | null) => Category | null;
  /** Danh sách đã có đầu ngày ở trên thì dòng thôi nhắc ngày. */
  readonly hideDate?: boolean;
}) {
  const [open, setMo] = useState(false);
  const dm = categoryOf(e.categoryId);
  // Danh mục là thứ người dùng đã khai là "việc gì"; ghi chú chỉ là lời riêng cho một
  // ngày. Có danh mục thì nó làm tiêu đề, ghi chú xuống dòng dưới.
  // Không danh mục thì ghi chú lên làm tên, kèm "Chưa xếp:" — cùng cách dải Lãng phí gọi,
  // để một ghi chú "Gia đình, …" không bị đọc thành tên danh mục. Hàng nếp sinh thì ghi
  // chú CHÍNH LÀ tên nếp, để nguyên.
  const ten =
    dm?.name ??
    (e.note === null || e.note.trim() === ''
      ? t('time.handLogged')
      : e.routineId !== null
        ? e.note
        : t('time.unsorted', { note: e.note }));
  const sub = dm != null && e.note !== null && e.note.trim() !== '' ? e.note : null;
  const kieu = timeStyle(dm, e.bucket, BUCKET_ICON[e.bucket]);

  return (
    <div className="list-row" style={{ alignItems: 'flex-start' }}>
      <div className="list-icon" style={{ background: '#edeff3', color: kieu.color }}>
        <Icon name={e.golden ? 'flame' : kieu.icon} size={19} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Chạm vào tên cũng mở khay sửa (29/11/2026): nút Sửa nhỏ ở chân dòng, còn tên
            là chỗ người ta chạm trước tiên khi muốn xem hay gán lại một mục. */}
        <button
          type="button"
          className="row group-button"
          style={{ display: 'flex', alignItems: 'baseline' }}
          aria-expanded={open}
          onClick={() => setMo(!open)}
        >
          <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600 }}>{ten}</div>
          <div style={{ fontWeight: 700, color: color, marginLeft: 'auto' }}>
            {fmtMinutes(e.minutes)}
          </div>
        </button>

        {/* Thanh tỉ lệ so với mục dài nhất. Lấy từ Focus Tracker (N-219): đọc một danh
            sách toàn số thì mắt so chiều dài nhanh hơn so chữ số. */}
        <div className="bar" style={{ marginTop: 6 }}>
          <i style={{ width: `${Math.round((e.minutes * 100) / dungNhat)}%`, background: color }} />
        </div>

        <div className="row-foot">
          <div className="sm" style={{ minWidth: 0 }}>
            {hideDate ? '' : labelDay(e.date)}
            {sub === null ? '' : `${hideDate ? '' : ' · '}${sub}`}
          </div>
          <RowActions
            onEdit={() => setMo(!open)}
            editing={open}
            onDelete={async () => {
              await store.deleteTimeEntry(e.id);
              onChanged();
            }}
            question={t('time.deleteEntryQuestion')}
          />
        </div>

        {open && (
          <EditEntry
            e={e}
            categories={categories}
            onCategoryCreated={onChanged}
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
 * Sửa một mục giờ: số giờ, thuộc ô nào, và ghi chú.
 *
 * Sửa được **cả ba**, không chỉ số giờ. Ô là thứ dễ sai nhất khi ghi bằng chat — bộ đọc
 * câu không nhận ra việc gì thì nó đoán "Cá nhân" và đánh dấu là đoán. Chỉ cho sửa số
 * giờ thì mục bị đoán nhầm ô nằm sai trong donut vĩnh viễn, mà donut là cả màn hình.
 *
 * Không có ngày: đổi ngày của một mục đã ghi gần như luôn là muốn ghi một mục khác.
 */
function EditEntry({
  e,
  categories,
  onCategoryCreated,
  onDone,
}: {
  readonly e: TimeEntry;
  readonly categories: readonly Category[];
  readonly onCategoryCreated: () => void;
  readonly onDone: () => void;
}) {
  const [gio, setGio] = useState((e.minutes / 60).toFixed(2).replace(/\.?0+$/, ''));
  const [bucket, setBucket] = useState<TimeBucket>(e.bucket);
  const [pick, setPick] = useState<string | null>(e.categoryId);
  const [note, setNote] = useState(e.note ?? '');
  const [busy, setDangChay] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const newMinutes = Math.round(Number(gio.replace(',', '.')) * 60);
  const hopLe = Number.isInteger(newMinutes) && newMinutes > 0 && newMinutes <= 1440;
  const newNote = note.trim() === '' ? null : note.trim();
  const changed =
    newMinutes !== e.minutes || bucket !== e.bucket || pick !== e.categoryId || newNote !== e.note;

  async function save(): Promise<void> {
    setDangChay(true);
    setLoi(null);
    try {
      await store.updateTimeEntry(e.id, {
        minutes: newMinutes,
        bucket,
        categoryId: pick,
        note: newNote,
      });
      onDone();
    } catch (cause: unknown) {
      setLoi(cause instanceof Error ? cause.message : t('common.saveFailed'));
      setDangChay(false);
    }
  }

  return (
    <div className="edit">
      {/* Gán lại nhóm rồi danh mục (29/11/2026, theo ý Founder): cùng thứ tự với khay sửa
          bên tiền. Danh mục thuộc đúng một nhóm, nên đổi nhóm thì bỏ chọn danh mục. */}
      <div className="edit__k">{t('common.group')}</div>
      <div className="pills pills--small" style={{ flexWrap: 'wrap' }}>
        {TIME_BUCKETS.map((b) => (
          <button
            key={b}
            type="button"
            aria-pressed={bucket === b}
            onClick={() => {
              if (b !== bucket) setPick(null);
              setBucket(b);
            }}
          >
            {bucketLabel(b)}
          </button>
        ))}
      </div>

      <div className="edit__k">{t('common.category')}</div>
      <CategoryPicker
        categories={categories}
        bucket={bucket}
        pick={pick}
        onPick={setPick}
        onCreated={(dm) => {
          setPick(dm.id);
          onCategoryCreated();
        }}
      />

      <input
        className="edit__text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t('time.notePlaceholder')}
        aria-label={t('common.note')}
      />

      <div className="edit__row" style={{ marginTop: 10 }}>
        <input
          value={gio}
          onChange={(event) => setGio(event.target.value)}
          inputMode="decimal"
          aria-label={t('common.hours')}
        />
        <span className="sm">{t('time.hoursUnit')}</span>
        <button
          type="button"
          className="edit__save"
          disabled={!hopLe || busy || !changed}
          onClick={() => void save()}
        >
          {busy ? t('common.saving') : t('common.save')}
        </button>
      </div>

      {!hopLe && (
        <p className="empty" style={{ marginTop: 8 }}>
          {t('time.hoursInvalid')}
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

/**
 * Một nếp lặp, gom thành một dòng.
 *
 * Dòng này nói ba điều mà hai mươi tám dòng rời không nói được: nhịp, tổng giờ, và **mấy
 * ngày không theo nếp**. Ngày lệch hiện thẳng ra chứ không nằm sau nút mở, vì trong một
 * nếp đều thì đó là phần duy nhất còn tin.
 *
 * Biểu tượng ↻ thay cho dấu chấm: nhìn một cái là biết dòng này gom nhiều ngày, không
 * phải một ngày.
 */
export function GroupRow({
  group,
  color,
  dungNhat,
  onChanged,
  categoryOf,
  categories,
}: {
  readonly categories: readonly Category[];
  readonly group: EntryGroup;
  readonly color: string;
  readonly dungNhat: number;
  readonly onChanged: () => void;
  readonly categoryOf: (id: string | null) => Category | null;
}) {
  const [open, setMo] = useState(false);
  const dm = categoryOf(group.categoryId);
  const ten = dm?.name ?? (group.note === '' ? t('time.handLogged') : group.note);
  const kieu = timeStyle(dm, group.bucket, BUCKET_ICON[group.bucket]);

  return (
    <div className="list-row" style={{ alignItems: 'flex-start' }}>
      {/* Vòng lặp: dòng này gộp nhiều ngày giống nhau. Trước đây là ký tự ↻, mảnh
          đến mức nhìn như một hạt bụi. */}
      <div className="list-icon" style={{ background: '#edeff3', color: kieu.color }}>
        {/* Nhóm vẫn giữ dấu vòng lặp: "gộp nhiều ngày" là thông tin mà hình của danh
            mục không nói được, còn màu thì vẫn lấy của danh mục. */}
        <Icon name={group.golden ? 'flame' : 'repeat'} size={19} />
      </div>
      {/* Cột nội dung. `.list-row` xếp ngang, nên nút và danh sách từng ngày phải nằm
          chung một cột, không thì mở ra là danh sách nhảy sang cạnh nút. */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Cả thân dòng là nút mở. Một nhóm KHÔNG sửa và xoá cả cụm được — nó là 28 mục
            riêng, và "xoá cả nếp" là một câu hỏi khác hẳn "xoá mục hôm thứ ba". Mở ra
            rồi sửa từng ngày. */}
        <button
          type="button"
          className="group-button"
          aria-expanded={open}
          onClick={() => setMo(!open)}
        >
          <div className="row" style={{ alignItems: 'baseline' }}>
            <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600 }}>
              {ten}
              <span className={open ? 'group-arrow is-mo' : 'group-arrow'} aria-hidden>
                ›
              </span>
            </div>
            <div
              style={{ fontWeight: 700, color: color, marginLeft: 'auto', whiteSpace: 'nowrap' }}
            >
              {group.deu
                ? fmtMinutes(group.usualMinutes)
                : `${fmtMinutes(group.minMinutes)} – ${fmtMinutes(group.maxMinutes)}`}
            </div>
          </div>

          {/* Nếp cứng vẽ một thanh ở mức thường gặp. Nếp mềm vẽ cả dải: một thanh đơn ở
              đây sẽ ngụ ý một con số chuẩn mà dữ liệu không có. */}
          <div className="bar" style={{ marginTop: 6 }}>
            {group.deu ? (
              <i
                style={{
                  width: `${Math.round((group.usualMinutes * 100) / dungNhat)}%`,
                  background: color,
                }}
              />
            ) : (
              <i
                style={{
                  marginLeft: `${Math.round((group.minMinutes * 100) / dungNhat)}%`,
                  width: `${Math.max(2, Math.round(((group.maxMinutes - group.minMinutes) * 100) / dungNhat))}%`,
                  background: color,
                  opacity: 0.55,
                }}
              />
            )}
          </div>

          <div className="sm" style={{ marginTop: 5 }}>
            {group.deu
              ? t('time.groupStats', {
                  cadence: cadenceOf(group),
                  n: group.times,
                  total: fmtMinutes(group.totalMinutes),
                })
              : t('time.groupStatsAvg', {
                  cadence: cadenceOf(group),
                  n: group.times,
                  avg: fmtMinutes(group.avgMinutes),
                  total: fmtMinutes(group.totalMinutes),
                })}
          </div>

          {/* Chỉ gọi là "không theo nếp" khi nếp có thật. Nếp mềm thì mọi ngày đều khác
              nhau, và kể tên 17 trên 24 ngày là nói sai. */}
          {group.deu && group.offDays.length > 0 && (
            <div className="off-pattern">
              {t('time.offDays', {
                n: group.offDays.length,
                list:
                  group.offDays
                    .slice(0, 3)
                    .map((e) => `${labelDay(e.date)} ${fmtMinutes(e.minutes)}`)
                    .join(' · ') + (group.offDays.length > 3 ? ' …' : ''),
              })}
            </div>
          )}

          {!open && (
            <div className="expand-hint">{t('time.tapToEditDays', { n: group.times })}</div>
          )}
        </button>

        {open && (
          <div style={{ marginTop: 6 }}>
            {group.muc.map((e) => (
              <DayInGroup
                key={e.id}
                e={e}
                color={color}
                group={group}
                categories={categories}
                onChanged={onChanged}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Một ngày bên trong nhóm. Sửa và xoá được như mọi mục khác — nó LÀ một mục như thế. */
function DayInGroup({
  e,
  color,
  group,
  categories,
  onChanged,
}: {
  readonly e: TimeEntry;
  readonly color: string;
  readonly group: EntryGroup;
  readonly categories: readonly Category[];
  readonly onChanged: () => void;
}) {
  const [open, setMo] = useState(false);

  return (
    <div>
      <div className="day-row">
        <span>{labelDay(e.date)}</span>
        <b style={{ color: e.minutes === group.usualMinutes ? 'inherit' : color }}>
          {fmtMinutes(e.minutes)}
        </b>
        <RowActions
          onEdit={() => setMo(!open)}
          editing={open}
          onDelete={async () => {
            await store.deleteTimeEntry(e.id);
            onChanged();
          }}
          question={t('time.deleteDayQuestion', { day: labelDay(e.date) })}
        />
      </div>
      {open && (
        <EditEntry
          e={e}
          categories={categories}
          onCategoryCreated={onChanged}
          onDone={() => {
            setMo(false);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
