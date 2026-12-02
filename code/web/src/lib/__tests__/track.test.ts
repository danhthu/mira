import { describe, expect, it } from 'vitest';
import { PARAMS, lenBand, screenName, trackParams } from '../track';

describe('trackParams', () => {
  it('đổi mọi giá trị thành chuỗi', () => {
    // Đây là bài kiểm giữ chỗ cho bẫy đắt nhất: plugin đổi số nguyên JS thành
    // `Bundle.putInt`, Firebase bỏ kiểu int, GA4 hiện "(not set)". Ant Zigzag mất một bản
    // phát hành mới tìm ra. Ai đó "dọn dẹp" hàm này cho giữ kiểu số thì bài kiểm sẽ kêu.
    const ra = trackParams({ n: 3, ok: true, no: false, s: 'rules' });
    expect(ra).toEqual({ n: '3', ok: '1', no: '0', s: 'rules' });
    for (const v of Object.values(ra)) expect(typeof v).toBe('string');
  });

  it('bỏ hẳn undefined thay vì gửi chuỗi "undefined"', () => {
    expect(trackParams({ a: undefined, b: 1 })).toEqual({ b: '1' });
  });

  it('cắt chuỗi quá dài ở 100 ký tự — GA4 cũng cắt, cắt sẵn thì biết trước', () => {
    expect(trackParams({ a: 'x'.repeat(250) }).a).toHaveLength(100);
  });
});

describe('screenName', () => {
  it('giữ nguyên màn không có tham số', () => {
    expect(screenName('/')).toBe('/');
    expect(screenName('/toi')).toBe('/toi');
    expect(screenName('/thoi-gian')).toBe('/thoi-gian');
  });

  it('đổi đoạn động thành mẫu route, không bao giờ để lọt giá trị thật', () => {
    expect(screenName('/thoi-gian/ngu')).toBe('/thoi-gian/:bucket');
    expect(screenName('/tai-chinh/an-uong')).toBe('/tai-chinh/:cell');
  });

  it('ưu tiên đường dẫn cố định trước đoạn động', () => {
    // `/thoi-gian/tung-tuan` cũng khớp `/thoi-gian/:bucket`. Sai thứ tự là mất hẳn một màn.
    expect(screenName('/thoi-gian/tung-tuan')).toBe('/thoi-gian/tung-tuan');
    expect(screenName('/tai-chinh/tung-thang')).toBe('/tai-chinh/tung-thang');
    expect(screenName('/tai-chinh/tong-quan')).toBe('/tai-chinh/tong-quan');
    expect(screenName('/muc-tieu/hanh-trinh')).toBe('/muc-tieu/hanh-trinh');
  });

  it('đường dẫn lạ thành /unknown, không thành chính nó', () => {
    // Quan trọng: không được trả lại đường dẫn thật, vì đường dẫn lạ có thể mang theo
    // thứ người dùng gõ. `/unknown` tăng trên GA4 nghĩa là danh sách ROUTES lạc hậu.
    expect(screenName('/khong-co-that')).toBe('/unknown');
    expect(screenName('/toi/abc')).toBe('/unknown');
  });
});

describe('lenBand', () => {
  it('chia ba nhóm theo độ dài, không giữ lại chữ nào', () => {
    expect(lenBand('ngủ 7 tiếng')).toBe('short');
    expect(lenBand('x'.repeat(40))).toBe('medium');
    expect(lenBand('x'.repeat(120))).toBe('long');
  });
});

describe('PARAMS', () => {
  it('không trùng tên — mỗi custom dimension khai một lần trên GA4', () => {
    expect(new Set(PARAMS).size).toBe(PARAMS.length);
  });
});
