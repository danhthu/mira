import type { MoneyMonth } from '@mira/contract';
import { Link } from 'react-router-dom';
import { finScore, totalAssets, totalDebt } from '../../lib/finScore';
import { freeMonths as fmtFree, vnd } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { t } from '../../i18n';

/**
 * Dải đầu màn Tài chính (29/11/2026): hai dòng, cùng khuôn dải "Cho mình và gia đình"
 * bên Thời gian. Dòng một là tên và điểm sức khoẻ, dòng hai là tài sản ròng và tỉ lệ nợ.
 * Cả dải là một nút, mở trang Tổng quan tài chính.
 */
export function FinHeader({
  row,
  month,
  freeMonths,
}: {
  readonly row: MoneyMonth | null;
  readonly month: string;
  /** Vốn tự do: tài sản ròng chia chi tiêu tháng, máy chủ tính sẵn. */
  readonly freeMonths: number | null;
}) {
  const s = finScore(row);
  const ts = totalAssets(row);
  const no = totalDebt(row);
  // Không còn thước năm nấc (29/11/2026): nhường chỗ cho ba con số ở dòng hai, điểm đã
  // đứng ngay bên phải.
  const thap = s.score !== null && s.score < 40;

  // Dòng hai (29/11/2026, theo ý Founder): ba con số in đậm, chữ đệm tối thiểu.
  // "6 tháng tự do · TS 10 tỷ · Nợ 600tr". Thiếu số nào thì bỏ mẩu đó.
  const tuDo =
    freeMonths === null
      ? null
      : freeMonths >= 120
        ? t('lib.tenYearsPlus')
        : t('money.freeMonthsN', { n: fmtFree(freeMonths) ?? '' });
  const taiSan = ts ?? (row?.netWorth != null && no !== null ? row.netWorth + no : null);
  const mau: {
    readonly key: string;
    readonly so: string;
    readonly chu: string;
    readonly truoc?: boolean;
  }[] = [];
  if (tuDo !== null) mau.push({ key: 'td', so: tuDo, chu: t('money.freeLabel') });
  if (taiSan !== null)
    mau.push({ key: 'ts', so: vnd(taiSan), chu: t('money.assetsShort'), truoc: true });
  if (no !== null) mau.push({ key: 'no', so: vnd(no), chu: t('money.debtShort'), truoc: true });

  return (
    <Link
      to={`/tai-chinh/tong-quan?thang=${month}`}
      className={`cm cm--link${thap ? ' cm--am' : ''}`}
    >
      <span className="cm__icon" aria-hidden="true">
        <Icon name="coins" size={16} />
      </span>
      <div className="cm__giua">
        <b className="cm__ten">{t('money.finOverview')}</b>
        <span className="cm__chu">
          {mau.length === 0
            ? t('money.noAssetsDebt')
            : mau.map((m, i) => (
                <span key={m.key}>
                  {i > 0 && ' · '}
                  {m.truoc === true ? (
                    <>
                      {m.chu} <b>{m.so}</b>
                    </>
                  ) : (
                    <>
                      <b>{m.so}</b> {m.chu}
                    </>
                  )}
                </span>
              ))}
        </span>
      </div>
      <b className="cm__so">
        {s.score ?? '—'}
        <small>{t('money.points')}</small>
      </b>
    </Link>
  );
}
