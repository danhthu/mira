import { useState } from 'react';

/**
 * Hàng cột chọn được: cột đang chọn tô đậm kèm nhãn nổi, các cột khác nhạt. Giá trị
 * `null` là ô chưa tới (ngày mai, tuần sau): không vẽ cột, nhãn mờ, không chạm được.
 * Dùng chung cho bảy ngày bên Thời gian và các tuần trong tháng bên Tài chính.
 */
export function Columns({
  labels,
  values,
  initial,
  fmt,
  ariaLabel,
  floor = 1,
  color = 'var(--work)',
}: {
  readonly labels: readonly string[];
  readonly values: readonly (number | null)[];
  readonly initial: number;
  readonly fmt: (n: number) => string;
  readonly ariaLabel: string;
  /** Mốc đỉnh nhỏ nhất, để một ngày 5 phút không vọt lên kín khung. */
  readonly floor?: number;
  /** Màu cột. Cột đang chọn tô đặc, cột khác cùng màu mà nhạt. */
  readonly color?: string;
}) {
  const [pick, setPick] = useState(initial);

  const W = 336;
  const H = 128;
  const base = 100;
  const top = 30;
  const slot = W / labels.length;
  const bw = Math.min(slot * 0.64, 44);
  const max = Math.max(floor, ...values.map((v) => v ?? 0));
  const h = (v: number) => ((base - top) * v) / max;
  const x = (i: number) => i * slot + (slot - bw) / 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ngay-cot" role="img" aria-label={ariaLabel}>
      <line x1={0} x2={W} y1={base} y2={base} stroke="var(--line)" strokeWidth={1} />
      {labels.map((lb, i) => {
        const v = values[i] ?? null;
        const chuaToi = v === null;
        const hh = v === null ? 0 : Math.max(v > 0 ? 3 : 0, h(v));
        const chon = i === pick;
        const cx = x(i) + bw / 2;
        const nhan = v === null ? '' : fmt(v);
        const rong = Math.max(44, nhan.length * 7 + 14);
        return (
          <g key={lb} onClick={() => !chuaToi && setPick(i)} style={{ cursor: 'pointer' }}>
            <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
            {v !== null && v > 0 && (
              <rect
                x={x(i)}
                y={base - hh}
                width={bw}
                height={hh}
                rx={5}
                fill={color}
                opacity={chon ? 1 : 0.28}
              />
            )}
            {v !== null &&
              (chon ? (
                <g>
                  <rect
                    x={cx - rong / 2}
                    y={base - hh - 26}
                    width={rong}
                    height={20}
                    rx={10}
                    fill="var(--navy)"
                  />
                  <text
                    x={cx}
                    y={base - hh - 12}
                    textAnchor="middle"
                    fontSize={11.5}
                    fontWeight={700}
                    fill="#fff"
                  >
                    {nhan}
                  </text>
                </g>
              ) : (
                <text
                  x={cx}
                  y={base - hh - 6}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="var(--fg-dim)"
                >
                  {v > 0 ? nhan : ''}
                </text>
              ))}
            <text
              x={cx}
              y={H - 8}
              textAnchor="middle"
              fontSize={11}
              fontWeight={chon ? 700 : 400}
              fill={chuaToi ? 'var(--fg-faint)' : chon ? 'var(--fg)' : 'var(--fg-dim)'}
            >
              {lb}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
