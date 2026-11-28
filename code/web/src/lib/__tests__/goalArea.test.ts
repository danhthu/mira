import { describe, expect, it } from 'vitest';
import { areaOf, guessArea } from '../goalArea';

describe('guessArea', () => {
  it('đoán theo chữ trong tên', () => {
    expect(guessArea('IELTS 7.0')).toBe('growth');
    expect(guessArea('Chạy bộ 3 buổi')).toBe('health');
    expect(guessArea('Đọc sách mỗi tối')).toBe('growth');
    expect(guessArea('Chơi với con')).toBe('family');
    expect(guessArea('Tiết kiệm 20% thu nhập')).toBe('finance');
    expect(guessArea('Ra mắt dự án Mira')).toBe('career');
  });

  it('mảng hẹp trước: du lịch thắng tiền', () => {
    expect(guessArea('Để dành tiền đi du lịch Nhật')).toBe('experience');
  });

  it('"con" không khớp "công việc"', () => {
    expect(guessArea('Công việc mới')).toBe('career');
  });

  it('không khớp thì không đoán bừa', () => {
    expect(guessArea('Làm điều gì đó')).toBeNull();
  });

  it('mảng đã chọn thắng mảng đoán', () => {
    expect(areaOf({ area: 'career', title: 'Học tiếng Anh' })).toBe('career');
    expect(areaOf({ area: null, title: 'Học tiếng Anh' })).toBe('growth');
  });
});
