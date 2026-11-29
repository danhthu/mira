/**
 * Câu mẫu mà app đưa cho người dùng bấm (màn làm quen `web/src/lib/onboarding.ts`, màn
 * chào, trang store) phải được bộ đọc hiểu đúng ở chính tiếng đó (29/11/2026).
 *
 * Câu mẫu đọc sai là lỗi nặng nhất có thể có ở bước làm quen: người dùng bấm đúng câu
 * Mira gợi ý mà Mira ghi sai chỗ. Sửa câu mẫu bên web thì sửa luôn danh sách ở đây.
 */
import { describe, expect, it } from 'vitest';
import { parseByRules } from '../parseSentence';
import type { Lang } from '../../shared/i18n';

type Want = readonly [kind: string, where: string, value?: number];

const CASES: Record<'en' | 'id', ReadonlyArray<readonly [string, Want]>> = {
  en: [
    ['salary this month $4000', ['money', 'netIncome', 4000]],
    ['salary this month 4k', ['money', 'netIncome', 4000]],
    ['still owe the bank $20k', ['money', 'debtBalance', 20000]],
    ['mortgage left $200k', ['money', 'debtBalance', 200000]],
    ['credit card debt $1500', ['money', 'debtBalance', 1500]],
    ['mortgage payment $1200', ['money', 'debtPayment', 1200]],
    ['car payment $400', ['money', 'debtPayment', 400]],
    ['net worth $50k', ['money', 'netWorth', 50000]],
    ['net worth 1m', ['money', 'netWorth', 1000000]],
    ['coffee $4', ['money', 'monthlyExpense', 4]],
    ['lunch $12', ['money', 'monthlyExpense', 12]],
    ['uber $15', ['money', 'monthlyExpense', 15]],
    ['gas $40', ['money', 'monthlyExpense', 40]],
    ['groceries $80', ['money', 'monthlyExpense', 80]],
    ['work 8 hours', ['time', 'work', 480]],
    ['meeting 2 hours', ['time', 'work', 120]],
    ['commute 1 hour', ['time', 'work', 60]],
    ['scrolling phone 30 minutes', ['time', 'waste', 30]],
    ['tiktok 1 hour', ['time', 'waste', 60]],
    ['watched movies 2 hours', ['time', 'waste', 120]],
    ['gaming 1 hour', ['time', 'waste', 60]],
    ['family 30 minutes', ['time', 'family', 30]],
    ['played with my kid 1 hour', ['time', 'family', 60]],
    ['played with my kid for 2 hours', ['time', 'family', 120]],
    ['cooking 1h', ['time', 'family', 60]],
    ['family dinner 1 hour', ['time', 'family', 60]],
    ['called mom 20 minutes', ['time', 'family', 20]],
    ['good day, my daughter finished her whole bowl', ['grain', 'candy']],
    ['my boss praised me', ['grain', 'candy']],
    ['nice weather, walked home', ['grain', 'candy']],
    ['so tired', ['grain', 'salt']],
    ['argued with my wife', ['grain', 'salt']],
    // Câu mẫu trong khung chat (web/src/i18n/dict/chat.ts)
    ['ran 30 minutes', ['time', 'personal', 30]],
    ['coffee $5', ['money', 'monthlyExpense', 5]],
    ['salary this month $4,000', ['money', 'netIncome', 4000]],
    ['happy today, my kid finished his whole bowl by himself', ['grain', 'candy']],
    ['remind me to drink water at 3pm', ['reminder', '']],
    ['meeting 3 hours this morning', ['time', 'work', 180]],
    ['scrolled my phone 45 minutes', ['time', 'waste', 45]],
    // Chữ ghép trước + câu trả lời cụt (prefix của onboarding.ts)
    ['salary this month $4000', ['money', 'netIncome', 4000]],
    ['still owe 20k', ['money', 'debtBalance', 20000]],
    ['net worth $100k', ['money', 'netWorth', 100000]],
    ['work 9 hours', ['time', 'work', 540]],
    ['scrolling phone 1 hour', ['time', 'waste', 60]],
    ['family 1 hour', ['time', 'family', 60]],
  ],
  id: [
    ['gaji bulan ini 8 juta', ['money', 'netIncome', 8000000]],
    ['gaji bulan ini 8jt', ['money', 'netIncome', 8000000]],
    ['masih utang bank 240 juta', ['money', 'debtBalance', 240000000]],
    ['utang rumah 1 miliar', ['money', 'debtBalance', 1000000000]],
    ['utang kartu kredit 15 juta', ['money', 'debtBalance', 15000000]],
    ['cicilan rumah 7jt', ['money', 'debtPayment', 7000000]],
    ['cicilan motor 1,5jt', ['money', 'debtPayment', 1500000]],
    ['kekayaan bersih 100 juta', ['money', 'netWorth', 100000000]],
    ['kekayaan bersih 1 miliar', ['money', 'netWorth', 1000000000]],
    ['sarapan 20rb', ['money', 'monthlyExpense', 20000]],
    ['kopi 25rb', ['money', 'monthlyExpense', 25000]],
    ['makan siang 45rb', ['money', 'monthlyExpense', 45000]],
    ['makan siang 60rb', ['money', 'monthlyExpense', 60000]],
    ['gojek 30rb', ['money', 'monthlyExpense', 30000]],
    ['isi bensin 50rb', ['money', 'monthlyExpense', 50000]],
    ['belanja pasar 200rb', ['money', 'monthlyExpense', 200000]],
    ['kerja 8 jam', ['time', 'work', 480]],
    ['rapat 2 jam', ['time', 'work', 120]],
    ['perjalanan ke kantor 1 jam', ['time', 'work', 60]],
    ['main hp 30 menit', ['time', 'waste', 30]],
    ['tiktok 1 jam', ['time', 'waste', 60]],
    ['nonton film 2 jam', ['time', 'waste', 120]],
    ['main game 1 jam', ['time', 'waste', 60]],
    ['keluarga 30 menit', ['time', 'family', 30]],
    ['main sama anak 1 jam', ['time', 'family', 60]],
    ['masak 1 jam', ['time', 'family', 60]],
    ['makan malam keluarga 1 jam', ['time', 'family', 60]],
    ['telepon ibu 20 menit', ['time', 'family', 20]],
    ['hari ini senang, anakku habiskan makannya sendiri', ['grain', 'candy']],
    ['dipuji bos', ['grain', 'candy']],
    ['cuaca cerah, jalan kaki pulang', ['grain', 'candy']],
    ['capek banget', ['grain', 'salt']],
    ['bertengkar dengan istri', ['grain', 'salt']],
    ['gaji bulan ini 12 juta', ['money', 'netIncome', 12000000]],
    ['lari 30 menit', ['time', 'personal', 30]],
    ['hari ini senang, anak habiskan nasinya sendiri', ['grain', 'candy']],
    ['ingatkan saya minum air jam 3 sore', ['reminder', '']],
    ['rapat 3 jam tadi pagi', ['time', 'work', 180]],
    ['main HP 45 menit', ['time', 'waste', 45]],
    ['masih utang 20jt', ['money', 'debtBalance', 20000000]],
    ['kekayaan bersih 300 juta', ['money', 'netWorth', 300000000]],
    ['belanja 50rb', ['money', 'monthlyExpense', 50000]],
    ['kerja 9 jam', ['time', 'work', 540]],
    ['main hp 1 jam', ['time', 'waste', 60]],
    ['keluarga 1 jam', ['time', 'family', 60]],
  ],
};

for (const lang of ['en', 'id'] as const) {
  describe(`câu mẫu ${lang}`, () => {
    it.each(CASES[lang])('%s', (cau, [kind, where, value]) => {
      const r = parseByRules(cau, { today: '2026-11-25', categories: [] }, lang as Lang);
      const y = r.yChi[0] as unknown as Record<string, unknown>;
      expect(y?.['kind']).toBe(kind);
      if (where !== '') expect(y['bucket'] ?? y['cell'] ?? y['grain']).toBe(where);
      if (value !== undefined) expect(y['minutes'] ?? y['vnd']).toBe(value);
    });
  });
}
