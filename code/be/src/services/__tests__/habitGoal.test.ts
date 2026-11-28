/**
 * Gắn thói quen với mục tiêu (migration 015). Mục tiêu gắn vào phải là của chính người
 * này và còn chạy: gắn nhầm id của người khác là để lộ rằng id đó tồn tại.
 */
import { describe, expect, it } from 'vitest';
import { createHabit, setHabitGoal, type HabitDeps } from '../habit';
import { DomainError } from '../../shared/errors';

function deps(goals: Record<string, { endedOn: string | null }>) {
  const calls: unknown[][] = [];
  const d = {
    habits: {
      countActive: async () => 0,
      create: async (...a: unknown[]) => {
        calls.push(['create', ...a]);
        return { id: 'h1', goalId: a[3] ?? null };
      },
      setGoal: async (...a: unknown[]) => {
        calls.push(['setGoal', ...a]);
        return a[1] === 'khong-co' ? null : { id: a[1], goalId: a[2] };
      },
    },
    goals: {
      findById: async (_u: string, id: string) => goals[id] ?? null,
    },
  } as unknown as HabitDeps;
  return { d, calls };
}

describe('thói quen gắn mục tiêu', () => {
  it('tạo kèm mục tiêu đang chạy', async () => {
    const { d, calls } = deps({ G1: { endedOn: null } });
    await createHabit(d, 'u1', 'Học', 4, 'G1');
    expect(calls[0]).toEqual(['create', 'u1', 'Học', 4, 'G1']);
  });

  it('không gắn thì goalId là null', async () => {
    const { d, calls } = deps({});
    await createHabit(d, 'u1', 'Đi bộ', 3);
    expect(calls[0]).toEqual(['create', 'u1', 'Đi bộ', 3, null]);
  });

  it('⚑ mục tiêu của người khác (không thấy) hoặc đã dừng thì từ chối', async () => {
    const { d } = deps({ G2: { endedOn: '2026-11-01' } });
    await expect(createHabit(d, 'u1', 'Học', 4, 'cua-nguoi-khac')).rejects.toBeInstanceOf(
      DomainError,
    );
    await expect(setHabitGoal(d, 'u1', 'h1', 'G2')).rejects.toBeInstanceOf(DomainError);
  });

  it('bỏ gắn bằng null; thói quen không có thì 404', async () => {
    const { d, calls } = deps({});
    await setHabitGoal(d, 'u1', 'h1', null);
    expect(calls[0]).toEqual(['setGoal', 'u1', 'h1', null]);
    await expect(setHabitGoal(d, 'u1', 'khong-co', null)).rejects.toBeInstanceOf(DomainError);
  });
});
