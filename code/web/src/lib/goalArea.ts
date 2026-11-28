import { GOAL_AREAS, GOAL_AREA_LABEL_VI, type Goal, type GoalArea } from '@mira/contract';
import type { IconName } from '../ui/Icon';

/**
 * Sáu mảng đời của mục tiêu (29/11/2026, theo bản thiết kế "My Life Journey" Founder gửi).
 *
 * Mục tiêu cũ chưa có mảng (cột `area` NULL). Thay vì bắt người ta quay lại chọn từng cái,
 * Mira đoán theo chữ trong tên, và đoán theo thứ tự cố định bên dưới — mảng hẹp trước,
 * mảng rộng sau: "đi du lịch Nhật" là trải nghiệm chứ không phải tài chính dù có chữ "tiền".
 * Không khớp chữ nào thì để "Chưa xếp mảng", không đoán bừa.
 */
export interface AreaMeta {
  readonly label: string;
  readonly sub: string;
  readonly icon: IconName;
  /** Nền nhạt và màu chữ đậm, cặp token đã qua check-colors. */
  readonly soft: string;
  readonly ink: string;
}

export const AREA: Record<GoalArea, AreaMeta> = {
  career: {
    label: GOAL_AREA_LABEL_VI.career,
    sub: 'Xây dựng sự nghiệp có ý nghĩa',
    icon: 'briefcase',
    soft: 'var(--area-career-soft)',
    ink: 'var(--area-career-ink)',
  },
  finance: {
    label: GOAL_AREA_LABEL_VI.finance,
    sub: 'Không phụ thuộc vào lương',
    icon: 'wallet',
    soft: 'var(--area-finance-soft)',
    ink: 'var(--area-finance-ink)',
  },
  health: {
    label: GOAL_AREA_LABEL_VI.health,
    sub: 'Khoẻ mạnh, năng động lâu dài',
    icon: 'heart',
    soft: 'var(--area-health-soft)',
    ink: 'var(--area-health-ink)',
  },
  family: {
    label: GOAL_AREA_LABEL_VI.family,
    sub: 'Thời gian và kết nối chất lượng',
    icon: 'home',
    soft: 'var(--area-family-soft)',
    ink: 'var(--area-family-ink)',
  },
  experience: {
    label: GOAL_AREA_LABEL_VI.experience,
    sub: 'Khám phá, du lịch, tận hưởng',
    icon: 'plane',
    soft: 'var(--area-experience-soft)',
    ink: 'var(--area-experience-ink)',
  },
  growth: {
    label: GOAL_AREA_LABEL_VI.growth,
    sub: 'Học hỏi, sáng tạo, trưởng thành',
    icon: 'book',
    soft: 'var(--area-growth-soft)',
    ink: 'var(--area-growth-ink)',
  },
};

export { GOAL_AREAS };

function chuan(s: string): string {
  return ` ${s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()} `;
}

/** Thứ tự đoán: mảng hẹp trước. Mỗi mẫu bọc khoảng trắng để "con" không khớp "cong viec". */
const DOAN: readonly (readonly [GoalArea, RegExp])[] = [
  ['experience', /du lich|di choi|kham pha|phuot|trai nghiem|nuoc ngoai|leo nui|cam trai/],
  [
    'health',
    /suc khoe|chay bo|\schay\s|gym|tap the|the duc|yoga|\sboi\s|giac ngu|ngu som|giam can|can nang|bo thuoc|thien|an lanh manh/,
  ],
  ['family', /gia dinh|\scon\s|\svo\s|\schong\s|bo me|cha me|ong ba|nguoi than|ban be|\snha\s/],
  [
    'finance',
    /tai chinh|tiet kiem|dau tu|tra no|het no|thu nhap|chung khoan|\stien\s|\squy\s|tu do tai chinh/,
  ],
  ['career', /su nghiep|cong viec|thang tien|kinh doanh|du an|startup|khach hang|lam app|san pham/],
  [
    'growth',
    /\shoc\s|doc sach|ielts|toeic|tieng anh|ngoai ngu|ky nang|viet|sang tao|\sdan\s|\sve\s|khoa hoc/,
  ],
];

export function guessArea(title: string): GoalArea | null {
  const t = chuan(title);
  for (const [area, re] of DOAN) if (re.test(t)) return area;
  return null;
}

/** Mảng người dùng đã chọn; chưa chọn thì đoán. */
export function areaOf(goal: Pick<Goal, 'area' | 'title'>): GoalArea | null {
  return goal.area ?? guessArea(goal.title);
}
