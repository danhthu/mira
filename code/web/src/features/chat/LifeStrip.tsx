import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { MomentKind } from '@mira/contract';
import { GRAIN_COLOR, GRAIN_EDGE } from '../../lib/grain';

/** Kẹo chiếm từ ngần này phần trăm trở lên thì % ngọt tô xanh lá: tháng đang tốt. */
const NGOT_TOT = 65;
import { freeMonths, UNKNOWN } from '../../lib/format';
import { Icon, type IconName } from '../../ui/Icon';
import { t } from '../../i18n';

/**
 * Đầu tab Nhật ký (29/11/2026, theo bản thiết kế "mira-life-overview" Founder gửi).
 *
 * Thẻ Cuộc sống: cái hũ bên trái (những hạt tháng này), bên phải là phần ngọt — hạt
 * đường trên tổng số hạt đường và muối — một thanh, và chú giải hai loại hạt. Hạt giống
 * nằm trong hũ nhưng không tính vào phần ngọt: mong ước không vui không nặng.
 *
 * Màu: hạt đường vàng mật ong, như bản thiết kế (28/11/2026). % ngọt tô xanh lá khi kẹo
 * nhiều hơn hẳn (từ NGOT_TOT), còn lại giữ màu chữ thường. Phần hũ mở Hũ.
 */
export function LifeStrip({
  hat,
  children,
}: {
  readonly hat: readonly MomentKind[] | null;
  /** Ba ô số, nằm TRONG thẻ (30/11/2026, theo ý Founder). */
  readonly children?: ReactNode;
}) {
  const keo = (hat ?? []).filter((k) => k === 'candy').length;
  const muoi = (hat ?? []).filter((k) => k === 'salt').length;
  const giong = (hat ?? []).filter((k) => k === 'seed').length;
  const tong = keo + muoi;
  const ngot = tong === 0 ? null : Math.round((keo * 100) / tong);

  return (
    // Thẻ là một khối; phần hũ là một link, mỗi ô số là một link riêng (không lồng <a>).
    <section className="song">
      <Link to="/hu" className="song__tren">
        <JarArt hat={hat ?? []} />
        <div className="song__giua">
          {/* Gọn một dòng (29/11/2026): tên bên trái, phần ngọt và mũi tên bên phải. */}
          <div className="song__dau">
            <b>{t('chat.life')}</b>
            <span
              className={`song__so${ngot !== null && ngot >= NGOT_TOT ? ' song__so--tot' : ''}`}
            >
              {/* Chưa có hạt nào thì KHÔNG viết "— ngọt" (2/12/2026, theo ý Thu): một dấu
                  gạch kèm một chữ không nói được gì, mà còn trông như con số bị hỏng. Để
                  trống, chỉ còn mũi tên. */}
              {hat === null ? (
                '…'
              ) : ngot === null ? null : (
                <>
                  {`${ngot}%`}
                  <small>{t('chat.sweet')}</small>
                </>
              )}
              <em aria-hidden="true">›</em>
            </span>
          </div>
          {/* Thanh rỗng cũng bỏ: một cái máng không có gì trong đó chỉ là trang trí. */}
          {ngot !== null && (
            <div className="song__thanh" aria-hidden="true">
              <i style={{ width: `${ngot}%` }} />
            </div>
          )}
          {/*
            Bỏ hẳn hàng chú giải "đường · muối · giống" (2/12/2026, theo bản gọn Thu gửi).

            Hàng đó là ba chấm màu kèm ba chữ, nằm ngay dưới một cái hũ đã vẽ đúng ba loại
            hạt ấy và một thanh đã cho thấy tương quan — nói lần thứ ba cùng một điều. Tên
            từng loại hạt nằm ở màn Hũ, chỗ người ta thật sự cần biết tên.

            Còn lại đúng một dòng, và chỉ khi tháng này chưa có gì.
          */}
          {hat !== null && tong === 0 && giong === 0 && (
            <p className="song__trong">{t('chat.noGrainsMonth')}</p>
          )}
        </div>
      </Link>
      {children !== undefined && <div className="song__so3">{children}</div>}
    </section>
  );
}

/** Cái hũ: tối đa mười hai hạt gần nhất tháng này, xếp từ đáy lên. */
function JarArt({ hat }: { readonly hat: readonly MomentKind[] }) {
  const hien = hat.slice(0, 12);
  // Lưới 4 cột từ đáy lên, hàng lẻ lệch nửa ô cho giống hạt nằm đè nhau.
  const vi = hien.map((k, i) => {
    const hang = Math.floor(i / 4);
    const cot = i % 4;
    return { k, x: 17 + cot * 15 + (hang % 2 === 1 ? 7 : 0), y: 104 - hang * 13 };
  });
  return (
    <svg className="song__hu" viewBox="0 0 84 124" aria-hidden="true">
      <rect x="20" y="2" width="44" height="12" rx="4" fill="var(--line)" />
      <rect x="26" y="13" width="32" height="8" fill="var(--line)" opacity="0.6" />
      <rect
        x="4"
        y="20"
        width="76"
        height="100"
        rx="18"
        fill="var(--surface)"
        stroke="var(--fg-faint)"
        strokeOpacity="0.45"
        strokeWidth="2.5"
      />
      <rect x="12" y="32" width="4" height="26" rx="2" fill="var(--line)" />
      {/* Cùng cỡ 14: kẹo tròn, muối vuông bo nhẹ, giống hình giọt nước. */}
      {vi.map((v, i) => {
        const p = { fill: GRAIN_COLOR[v.k], stroke: GRAIN_EDGE[v.k] ?? 'none', strokeWidth: 1.5 };
        if (v.k === 'salt')
          return <rect key={i} x={v.x - 6.5} y={v.y - 6.5} width="13" height="13" rx="3" {...p} />;
        if (v.k === 'seed')
          return (
            <path
              key={i}
              d={`M${v.x} ${v.y - 7.5}C${v.x + 2} ${v.y - 3.5} ${v.x + 6} ${v.y - 1} ${v.x + 6} ${v.y + 1.5}A6 6 0 0 1 ${v.x - 6} ${v.y + 1.5}C${v.x - 6} ${v.y - 1} ${v.x - 2} ${v.y - 3.5} ${v.x} ${v.y - 7.5}Z`}
              {...p}
            />
          );
        return <circle key={i} cx={v.x} cy={v.y} r="7" {...p} />;
      })}
    </svg>
  );
}

export interface Trend {
  /** Chữ đã định dạng, kèm dấu: "+1h 20m". */
  readonly text: string;
  readonly up: boolean;
  /** Tăng là tốt (bản thân, tháng tự do) hay là đáng để ý (lãng phí). */
  readonly goodWhenUp: boolean;
}

/** Một ô số dưới thẻ Cuộc sống: biểu tượng, nhãn, con số, và xu hướng so kỳ trước. */
export function DiaryTile({
  to,
  tone,
  icon,
  label,
  value,
  trend,
}: {
  readonly to: string;
  readonly tone: 'tudo' | 'banthan' | 'phi';
  readonly icon: IconName;
  readonly label: string;
  readonly value: string | null;
  readonly trend: Trend | null;
}) {
  // Tăng mà tốt: xanh lá. Tăng mà đáng để ý (lãng phí): hổ phách — màu cảnh báo, không
  // phải đỏ (đỏ chỉ ở thẻ Dòng tiền). Giảm: ngược lại.
  const tot = trend === null ? null : trend.up === trend.goodWhenUp;
  return (
    // Ba hàng: biểu tượng, số, nhãn (30/11/2026, theo ý Founder). Không viền, không nền.
    // Xu hướng thu thành một mũi tên nhỏ cạnh số; chữ đầy đủ nằm trong title và aria-label.
    <Link
      to={to}
      className={`o3 o3--${tone}`}
      aria-label={
        trend === null
          ? t('chat.tileAria', { label, value: value ?? t('chat.notYet') })
          : t('chat.tileAriaTrend', { label, value: value ?? t('chat.notYet'), trend: trend.text })
      }
    >
      <Icon name={icon} size={18} />
      <b className="o3__so">
        {value ?? UNKNOWN}
        {trend !== null && (
          <i className={`o3__xu${tot ? ' o3__xu--tot' : ' o3__xu--de-y'}`}>
            {trend.up ? '▲' : '▼'}
            {trend.text}
          </i>
        )}
      </b>
      <span className="o3__nhan">{label}</span>
    </Link>
  );
}

/**
 * Phần trăm so kỳ trước (28/11/2026, theo ý Founder): "12%". Không có số kỳ trước, hoặc kỳ
 * trước bằng 0 (không có mẫu số), thì VẮNG — không viết "chưa so được". Lệch dưới 1% coi
 * như không đổi.
 */
export function pctTrend(
  now: number | null,
  before: number | null,
  goodWhenUp: boolean,
): Trend | null {
  if (now === null || before === null || before <= 0) return null;
  const p = Math.round((Math.abs(now - before) * 100) / before);
  if (p < 1) return null;
  return { text: `${p > 999 ? '999+' : p}%`, up: now > before, goodWhenUp };
}

/** Xu hướng phút so tuần trước, theo phần trăm. Chênh dưới 5 phút coi như không đổi. */
export function minuteTrend(
  now: number | null,
  before: number | null,
  goodWhenUp: boolean,
): Trend | null {
  if (now === null || before === null || Math.abs(now - before) < 5) return null;
  return pctTrend(now, before, goodWhenUp);
}

/** Số tháng tự do: cùng cách ghi với Tài chính và Chỉ số (lib/format.freeMonths). */
export const freeMonthsText = freeMonths;

export function monthTrend(now: number | null, before: number | null): Trend | null {
  return pctTrend(now, before, true);
}

/**
 * Giờ tròn cho ba ô số (28/11/2026, theo ý Founder): "14h", không kèm phút. Dưới nửa giờ
 * thì "<1h", không ghi "0h" cho một tuần có ghi.
 */
export function wholeHours(minutes: number): string {
  const h = Math.round(minutes / 60);
  return h === 0 ? t('chat.underHour') : t('chat.wholeHours', { h });
}
