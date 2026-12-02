/**
 * Kiểm tầng đọc câu cho TIẾNG ANH và TIẾNG INDONESIA (29/11/2026), cộng cách viết tiền rút
 * gọn k/m/b chung cho cả ba tiếng.
 *
 * Cùng luật cứng với tiếng Việt: tiền trước giờ, nhắc trước tất cả, hạt chỉ khi không đọc
 * được giờ hay tiền, không đoán ô tiền, và câu không hiểu thì nói thật là không hiểu.
 */
import { describe, it, expect } from 'vitest';
import { parseByRules, type CategoryBrief } from '../parseSentence';
import type { Lang } from '../../shared/i18n';

/** 25/11/2026 là thứ 4. */
const TODAY = '2026-11-25';

const doc = (lang: Lang, cau: string, categories: readonly CategoryBrief[] = []) =>
  parseByRules(cau, { today: TODAY, categories }, lang);
const en = (cau: string) => doc('en', cau);
const id = (cau: string) => doc('id', cau);
const first = (r: ReturnType<typeof doc>) => r.yChi[0];

describe('English — time', () => {
  it.each([
    ['meeting 2 hours', 'work', 120],
    ['worked 8 hours', 'work', 480],
    ['30 min email', 'work', 30],
    ['played with the kids 1.5h', 'family', 90],
    ['dinner with my wife 1h30', 'family', 90],
    ['cooking 45 minutes', 'family', 45],
    ['scrolling tiktok 40 mins', 'waste', 40],
    ['watched netflix for 2 hrs', 'waste', 120],
    ['gym 1 hour', 'personal', 60],
    ['worked out 45m', 'personal', 45],
    ['read a book half an hour', 'personal', 30],
    ['slept 7 hours', 'personal', 420],
    ['an hour and a half of yoga', 'personal', 90],
    ['two hours on the project', 'work', 120],
    ['stuck in traffic 1 hour 15 min', 'work', 75],
  ] as const)('"%s" → %s, %i phút', (cau, bucket, minutes) => {
    expect(first(en(cau))).toMatchObject({ kind: 'time', bucket, minutes, bucketGuessed: false });
  });

  it('cắt thời lượng và đại từ khỏi tên việc', () => {
    expect(first(en('I played with the kids for 2 hours'))).toMatchObject({ name: 'Played with the kids' });
    expect(first(en('meeting 1h30'))).toMatchObject({ name: 'Meeting' });
  });

  it('không từ khoá nào khớp thì vẫn ghi, ô Cá nhân, có cờ đoán', () => {
    expect(first(en('painted the fence 2 hours'))).toMatchObject({
      kind: 'time',
      bucket: 'personal',
      minutes: 120,
      bucketGuessed: true,
    });
  });

  it('ngày: yesterday, 3 days ago, last friday, nov 3', () => {
    expect(first(en('yesterday meeting 2 hours'))).toMatchObject({ date: '2026-11-24', minutes: 120 });
    expect(first(en('3 days ago gym 1 hour'))).toMatchObject({ date: '2026-11-22', minutes: 60 });
    expect(first(en('last friday worked 6 hours'))).toMatchObject({ date: '2026-11-20' });
    expect(first(en('nov 3 meeting 2 hours'))).toMatchObject({ date: '2026-11-03', minutes: 120 });
  });

  it('⚑ "3/11" CỐ Ý không đoán (tháng/ngày hay ngày/tháng?), không thử bộ tiếng Việt', () => {
    expect(en('3/11 meeting 2 hours')).toEqual({ yChi: [], source: 'unparsed' });
  });

  it('⚑ "9am" trong câu kể việc không phải 9 phút', () => {
    expect(first(en('meeting at 9am for 2 hours'))).toMatchObject({ minutes: 120 });
  });

  it('câu nhiều việc tách ở dấu phẩy và "then"', () => {
    const r = en('meeting 2 hours, then gym 1 hour');
    expect(r.yChi).toHaveLength(2);
    expect(r.yChi[1]).toMatchObject({ bucket: 'personal', minutes: 60 });
  });
});

describe('English — money', () => {
  it.each([
    ['lunch $12', 'monthlyExpense', 12],
    ['coffee 5 dollars', 'monthlyExpense', 5],
    ['grab $4.50', 'monthlyExpense', 5],
    ['salary $3,500', 'netIncome', 3500],
    ['got paid 1.5k', 'netIncome', 1500],
    ['rent 1,200 usd', 'monthlyExpense', 1200],
    ['invested $500 in stocks', 'investment', 500],
    ['paid off loan $300', 'debtPayment', 300],
    ['wasted $40 on junk', 'wastedMoney', 40],
  ] as const)('"%s" → %s %i', (cau, cell, vnd) => {
    expect(first(en(cau))).toMatchObject({ kind: 'money', cell, vnd });
  });

  it('⚑ ô mức thì đặt lại, không cộng', () => {
    expect(first(en('net worth $50k'))).toMatchObject({ cell: 'netWorth', vnd: 50_000, adds: false });
    expect(first(en('debt 2m'))).toMatchObject({ cell: 'debtBalance', vnd: 2_000_000, adds: false });
  });

  it('⚑ "lunch 30m" là BA MƯƠI PHÚT, "lunch 12" không phải tiền', () => {
    expect(first(en('lunch 30m'))).toMatchObject({ kind: 'time', minutes: 30, bucket: 'family' });
    expect(en('lunch 12').source).toBe('unparsed');
  });

  it('chuyển tiền giữa tài khoản thì không ghi', () => {
    expect(first(en('transferred $500 to savings'))).toMatchObject({ kind: 'notRecorded' });
  });

  it('có tiền mà không rõ ô thì nói bảy ô, bằng tiếng Anh', () => {
    const y = first(en('random thing $30'));
    expect(y).toMatchObject({ kind: 'notRecorded' });
    expect((y as { why: string }).why).toContain('seven money cells');
  });
});

describe('English — grains, questions, reminders, unclear', () => {
  it.each([
    ['so happy today, my son ate all his rice', 'candy'],
    ['had a great day with friends', 'candy'],
    ['feeling stressed about work', 'salt'],
    ['so tired', 'salt'],
    ['I am sad', 'salt'],
    ['not happy at all', 'salt'],
    ['someday I want to take the whole family to the beach', 'seed'],
  ] as const)('"%s" → %s', (cau, grain) => {
    expect(first(en(cau))).toMatchObject({ kind: 'grain', grain });
  });

  it('câu hỏi', () => {
    expect(first(en('how do I log time?'))).toMatchObject({ kind: 'question', topic: 'howToLog' });
    expect(first(en('where is the jar'))).toMatchObject({ kind: 'question', topic: 'whereIsIt' });
    expect(first(en('how much did I spend this week'))).toMatchObject({ kind: 'question', topic: 'money' });
    // "what a great day" không phải câu hỏi: dấu hiệu hỏi là cụm, không phải chữ trần.
    expect(first(en('what a great day'))).toMatchObject({ kind: 'grain', grain: 'candy' });
  });

  it('đặt lời nhắc', () => {
    expect(first(en('remind me to take medicine at 9pm every day'))).toEqual({
      kind: 'reminder',
      at: '21:00',
      days: '1234567',
      text: 'Take medicine',
    });
    expect(first(en('set a reminder 7:30 on weekdays'))).toMatchObject({ at: '07:30', days: '12345' });
    expect(first(en('reminder at 8 tonight on monday and friday'))).toMatchObject({ at: '20:00', days: '15' });
  });

  it('⚑ "remind" mà không có giờ đồng hồ thì không phải lời nhắc', () => {
    expect(first(en('remind me about the meeting 2 hours'))).toMatchObject({ kind: 'time', minutes: 120 });
  });

  it('việc chưa làm được thì nói thẳng', () => {
    expect((first(en('turn off reminder 9pm')) as { why: string }).why).toContain('Me tab');
  });

  it('⚑ câu không hiểu thì nói thật', () => {
    expect(en('blue')).toEqual({ yChi: [], source: 'unparsed' });
    // "am" là từ khoá vui tiếng Việt (ấm): câu không dấu không được thành viên kẹo.
    expect(en('I am home').source).toBe('unparsed');
  });
});

describe('Bahasa Indonesia — waktu', () => {
  it.each([
    ['rapat 2 jam', 'work', 120],
    ['kerja 8 jam', 'work', 480],
    ['main sama anak 1 jam', 'family', 60],
    ['masak 45 menit', 'family', 45],
    ['main hp 1,5 jam', 'waste', 90],
    ['scroll tiktok 30 menit', 'waste', 30],
    ['nonton netflix 2 jam', 'waste', 120],
    ['olahraga 1 jam 30 menit', 'personal', 90],
    ['baca buku setengah jam', 'personal', 30],
    ['tidur 7 jam', 'personal', 420],
    ['lari 1.5 jam', 'personal', 90],
    ['kena macet sejam', 'work', 60],
  ] as const)('"%s" → %s, %i menit', (cau, bucket, minutes) => {
    expect(first(id(cau))).toMatchObject({ kind: 'time', bucket, minutes, bucketGuessed: false });
  });

  it('⚑ "jam 8" adalah jam dinding, "2 jam" adalah durasi', () => {
    expect(first(id('rapat jam 8 selama 2 jam'))).toMatchObject({ minutes: 120, name: 'Rapat' });
  });

  it('tanggal: kemarin, 3 hari lalu, tgl 3/11, hari senin', () => {
    expect(first(id('kemarin rapat 2 jam'))).toMatchObject({ date: '2026-11-24' });
    expect(first(id('3 hari lalu olahraga 1 jam'))).toMatchObject({ date: '2026-11-22' });
    expect(first(id('tgl 3/11 rapat 2 jam'))).toMatchObject({ date: '2026-11-03' });
    expect(first(id('hari senin kerja 8 jam'))).toMatchObject({ date: '2026-11-23' });
  });

  it('⚑ "minggu ini" adalah pekan, bukan hari Minggu', () => {
    expect(first(id('minggu ini rapat 2 jam'))).toMatchObject({ date: TODAY });
  });
});

describe('Bahasa Indonesia — uang', () => {
  it.each([
    ['makan siang 45rb', 'monthlyExpense', 45_000],
    ['ngopi 25 ribu', 'monthlyExpense', 25_000],
    ['bensin Rp 50.000', 'monthlyExpense', 50_000],
    ['gajian 8,5jt', 'netIncome', 8_500_000],
    ['gaji 1.5 juta', 'netIncome', 1_500_000],
    ['nabung 1jt', 'investment', 1_000_000],
    ['bayar cicilan 2jt', 'debtPayment', 2_000_000],
    ['belanja 350k', 'monthlyExpense', 350_000],
  ] as const)('"%s" → %s %i', (cau, cell, vnd) => {
    expect(first(id(cau))).toMatchObject({ kind: 'money', cell, vnd });
  });

  it('⚑ "bayar utang" adalah cicilan, "sisa utang" adalah saldo (direset, bukan ditambah)', () => {
    expect(first(id('bayar utang 500rb'))).toMatchObject({ cell: 'debtPayment', adds: true });
    expect(first(id('sisa utang 20jt'))).toMatchObject({ cell: 'debtBalance', adds: false, vnd: 20_000_000 });
  });

  it('⚑ "makan siang 30 menit" tetap waktu', () => {
    expect(first(id('makan siang 30 menit'))).toMatchObject({ kind: 'time', minutes: 30 });
  });

  it('top up tidak dicatat, uang tanpa kolom dijelaskan dalam bahasa Indonesia', () => {
    expect(first(id('top up gopay 100rb'))).toMatchObject({ kind: 'notRecorded' });
    expect((first(id('modal sendiri 3jt')) as { why: string }).why).toContain('tujuh kolom');
  });
});

describe('Bahasa Indonesia — butir, pertanyaan, pengingat, tidak paham', () => {
  it.each([
    ['hari ini senang, anak makan sendiri sampai habis', 'candy'],
    ['alhamdulillah lancar', 'candy'],
    ['capek banget', 'salt'],
    ['sedih hari ini', 'salt'],
    ['stres kerjaan numpuk', 'salt'],
    ['nggak senang hari ini', 'salt'],
    ['semoga suatu hari bisa ajak keluarga ke Bali', 'seed'],
  ] as const)('"%s" → %s', (cau, grain) => {
    expect(first(id(cau))).toMatchObject({ kind: 'grain', grain });
  });

  it('pertanyaan', () => {
    expect(first(id('gimana cara mencatat?'))).toMatchObject({ kind: 'question', topic: 'howToLog' });
    expect(first(id('berapa pengeluaran bulan ini'))).toMatchObject({ kind: 'question', topic: 'money' });
  });

  it('pengingat', () => {
    expect(first(id('ingatkan aku minum obat jam 9 malam setiap hari'))).toEqual({
      kind: 'reminder',
      at: '21:00',
      days: '1234567',
      text: 'Minum obat',
    });
    expect(first(id('pasang alarm pukul 06.30 hari kerja'))).toMatchObject({ at: '06:30', days: '12345' });
  });

  it('⚑ kalimat yang tidak dipahami dijawab jujur', () => {
    expect(id('biru').source).toBe('unparsed');
  });
});

describe('"and" / "dan": chỉ tách khi mọi mảnh đều có số', () => {
  it('⚑ tách được hai việc, không lặng lẽ mất mảnh sau', () => {
    expect(en('worked 8 hours and gym 1 hour').yChi).toMatchObject([
      { bucket: 'work', minutes: 480 },
      { bucket: 'personal', minutes: 60 },
    ]);
    expect(id('ngopi 25rb dan makan siang 40rb').yChi).toMatchObject([{ vnd: 25_000 }, { vnd: 40_000 }]);
  });

  it('⚑ mảnh không có số thì KHÔNG tách', () => {
    expect(en('played with the kids and my wife 1 hour').yChi).toHaveLength(1);
    expect(id('main sama anak dan istri 1 jam').yChi).toMatchObject([{ bucket: 'family', minutes: 60 }]);
  });

  it('⚑ "7 juta 500 ribu" là 7,5 juta, không mất 500 ribu', () => {
    expect(first(id('gaji 7 juta 500 ribu'))).toMatchObject({ vnd: 7_500_000 });
  });
});

describe('thử bộ tiếng Việt khi tiếng Anh / Indonesia không đọc được', () => {
  it('người Việt ở nước ngoài để app tiếng Anh vẫn gõ tiếng Việt', () => {
    expect(first(en('họp 2 tiếng'))).toMatchObject({ kind: 'time', bucket: 'work', minutes: 120 });
    expect(first(id('ăn trưa 45k'))).toMatchObject({ kind: 'money', cell: 'monthlyExpense', vnd: 45_000 });
    expect(first(en('hôm nay vui quá'))).toMatchObject({ kind: 'grain', grain: 'candy' });
  });

  it('câu trả lời của bộ vi được đổi sang tiếng của người dùng', () => {
    const y = first(en('vốn tự có 3tr'));
    expect(y).toMatchObject({ kind: 'notRecorded' });
    expect((y as { why: string }).why).toContain('seven money cells');
    expect((first(id('sửa mục họp thành 3 tiếng')) as { why: string }).why).toContain('tab Waktu');
  });
});

describe('tiền rút gọn k / m / b — chung cả ba tiếng (Founder chốt 29/11/2026)', () => {
  const tien = (lang: Lang, cau: string) => first(doc(lang, cau));
  it.each([
    ['vi', 'lương 18,5m', 18_500_000],
    ['vi', 'lương 1.5m', 1_500_000],
    ['vi', 'lương 2m', 2_000_000],
    ['vi', 'lương 1m2', 1_200_000],
    ['vi', 'ăn trưa 1k5', 1_500],
    ['vi', 'tài sản ròng 2b', 2_000_000_000],
    ['vi', 'tài sản ròng 1,2b', 1_200_000_000],
    ['vi', 'cà phê 45k', 45_000],
    ['en', 'salary 1,5m', 1_500_000],
    ['en', 'salary 1.5m', 1_500_000],
    ['en', 'salary 2m', 2_000_000],
    ['en', 'salary 1m2', 1_200_000],
    ['en', 'coffee 1k5', 1_500],
    ['en', 'net worth 2b', 2_000_000_000],
    ['en', 'net worth 1,2b', 1_200_000_000],
    ['id', 'gaji 1,5m', 1_500_000],
    ['id', 'gaji 1.5m', 1_500_000],
    ['id', 'gaji 2m', 2_000_000],
    ['id', 'gaji 1m2', 1_200_000],
    ['id', 'kopi 1k5', 1_500],
    ['id', 'kekayaan 2b', 2_000_000_000],
    ['id', 'kekayaan 1,2b', 1_200_000_000],
    ['id', 'kekayaan 3 miliar', 3_000_000_000],
    ['id', 'kekayaan 3mlr', 3_000_000_000],
  ] as const)('%s "%s" → %i', (lang, cau, vnd) => {
    expect(tien(lang, cau)).toMatchObject({ kind: 'money', vnd });
  });

  it('⚑ "m" có phần thập phân luôn là tiền, cả ở nhóm nước đôi', () => {
    expect(tien('vi', 'ăn trưa 1,5m')).toMatchObject({ kind: 'money', vnd: 1_500_000 });
    expect(tien('en', 'lunch 1.5m')).toMatchObject({ kind: 'money', vnd: 1_500_000 });
  });

  it('⚑ "m" trần sau số nguyên ở nhóm nước đôi VẪN là phút (luật cũ giữ nguyên)', () => {
    expect(tien('vi', 'cà phê 45m')).toMatchObject({ kind: 'time', minutes: 45 });
    expect(tien('en', 'coffee 45m')).toMatchObject({ kind: 'time', minutes: 45 });
    expect(tien('id', 'ngopi 45m')).toMatchObject({ kind: 'time', minutes: 45 });
  });

  it('⚑ "m" là triệu, KHÔNG phải miliar (tiếng Indonesia)', () => {
    expect(tien('id', 'sisa utang 5m')).toMatchObject({ vnd: 5_000_000 });
  });

  it('câu trả lời in số tiền rút gọn theo k/m/b', () => {
    expect((tien('vi', 'vốn tự có 3tr') as { why: string }).why).toContain('tài sản ròng 3m');
  });
});

describe('tự nhận tiếng: app một tiếng, câu gõ tiếng khác (1/12/2026)', () => {
  const kind = (lang: Lang, cau: string) => {
    const r = doc(lang, cau);
    const y = r.yChi[0] as unknown as Record<string, unknown> | undefined;
    return r.source === 'unparsed' ? 'unparsed' : `${String(y?.['kind'])}:${String(y?.['bucket'] ?? y?.['cell'] ?? y?.['grain'] ?? '')}`;
  };
  it.each([
    ['en', 'makan siang 35rb', 'money:monthlyExpense'],
    ['en', 'rapat 2 jam', 'time:work'],
    ['id', 'lunch $12', 'money:monthlyExpense'],
    ['id', 'meeting 2 hours', 'time:work'],
    ['vi', 'meeting 2 hours', 'time:work'],
    ['vi', 'makan siang 35rb', 'money:monthlyExpense'],
    ['vi', 'played with my kid 1 hour', 'time:family'],
    ['en', 'ăn trưa 60k', 'money:monthlyExpense'],
    ['id', 'chơi với con 1 tiếng', 'time:family'],
    ['vi', 'so happy today', 'grain:candy'],
    ['en', 'hari ini sedih banget', 'grain:salt'],
  ] as const)('[%s] %s → %s', (lang, cau, want) => {
    expect(kind(lang, cau)).toBe(want);
  });

  it('không nhận hạt từ bộ lạ khi câu không có dấu hiệu tiếng đó', () => {
    expect(doc('en', 'I am home').yChi.some((y) => y.kind === 'grain')).toBe(false);
  });
});
