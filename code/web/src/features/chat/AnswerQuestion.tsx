/**
 * Mira trả lời câu hỏi.
 *
 * Founder gõ "xem ở đâu" vào khung chat và nhận về "Mira chưa hiểu câu này" — đúng về
 * mặt kỹ thuật, vô dụng về mặt con người. Khung chat mời người ta gõ một câu như nói với
 * người quen, rồi im lặng khi họ hỏi một câu như nói với người quen.
 *
 * **Máy chủ chỉ phân loại, client soạn câu trả lời.** Số liệu đã tải sẵn ở màn Nhật ký,
 * và đường dẫn sang đúng tab cũng nằm ở đây. Bắt máy chủ soạn thì phải tải lại hết một
 * lần nữa rồi trả về một cục chữ không bấm được.
 *
 * KHÔNG CÓ LLM Ở ĐÂY. Mira trả lời bằng chính con số nó đang giữ, hoặc nói thẳng là nó
 * không trả lời được. Bịa ra một câu nghe trơn tru là thứ tệ nhất một cuốn nhật ký có
 * thể làm.
 */
import { Link } from 'react-router-dom';
import type {
  QuestionTopic,
  TimeEntry,
  WeekSummary,
  MoneyMonth,
  MoneyDerived,
} from '@mira/contract';
import { freeMonths, minutes as fmtMinutes, vnd as fmtVnd } from '../../lib/format';
import { t } from '../../i18n';
import { bucketLabel, cellLabel, rich } from './labels';

export interface AnswerSource {
  readonly summary: WeekSummary | null;
  readonly money: MoneyMonth | null;
  readonly derived: MoneyDerived | null;
  readonly homNayDs: readonly TimeEntry[];
  readonly keo: number;
  readonly muoi: number;
}

/** Câu gợi ý gõ, dùng ở hai chỗ nên để một chỗ. */
const EXAMPLES = (): readonly string[] => [
  t('chat.example1'),
  t('chat.example2'),
  t('chat.example3'),
  t('chat.example4'),
  t('chat.example5'),
];

export function AnswerQuestion({
  topic,
  n,
}: {
  readonly topic: QuestionTopic;
  readonly n: AnswerSource;
}) {
  if (topic === 'howToLog') {
    return (
      <div className="dap">
        <p>{t('chat.howToLog')}</p>
        <ul className="dap__vd">
          {EXAMPLES().map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
        <p className="dap__chu">
          {rich(t('chat.howToLogFoot'), {
            link: <Link to="/thoi-gian">{t('chat.routineWord')}</Link>,
          })}
        </p>
      </div>
    );
  }

  if (topic === 'whereIsIt') {
    return (
      <div className="dap">
        <p>{t('chat.whereIntro')}</p>
        <ul className="dap__ds">
          <li>
            {rich(t('chat.whereTime'), {
              link: <Link to="/thoi-gian">{t('common.tabTime')}</Link>,
            })}
          </li>
          <li>
            {rich(t('chat.whereMoney'), {
              link: <Link to="/tai-chinh">{t('common.tabMoney')}</Link>,
            })}
          </li>
          <li>
            {rich(t('chat.whereGoal'), {
              link: <Link to="/muc-tieu">{t('chat.goalTab')}</Link>,
            })}
          </li>
          <li>{rich(t('chat.whereJar'), { link: <Link to="/hu">{t('common.tabJar')}</Link> })}</li>
        </ul>
      </div>
    );
  }

  if (topic === 'today') {
    if (n.homNayDs.length === 0) {
      return (
        <div className="dap">
          <p>{t('chat.todayEmpty')}</p>
        </div>
      );
    }
    const total = n.homNayDs.reduce((t, e) => t + e.minutes, 0);
    return (
      <div className="dap">
        <p>
          {rich(t('chat.todayLogged', { n: n.homNayDs.length }), {
            total: <b>{fmtMinutes(total)}</b>,
          })}
        </p>
        <ul className="dap__ds">
          {n.homNayDs.map((e) => (
            <li key={e.id}>
              {e.note ?? bucketLabel(e.bucket)} · {fmtMinutes(e.minutes)} · {bucketLabel(e.bucket)}
            </li>
          ))}
        </ul>
        <p className="dap__chu">
          {rich(t('chat.editAt'), { link: <Link to="/thoi-gian">{t('common.tabTime')}</Link> })}
        </p>
      </div>
    );
  }

  if (topic === 'thisWeek') {
    const s = n.summary;
    if (s === null || s.loggedMinutes === 0) {
      return (
        <div className="dap">
          <p>{t('chat.weekEmpty')}</p>
        </div>
      );
    }
    return (
      <div className="dap">
        <p>
          {rich(t('chat.weekLogged', { n: s.recordedDays }), {
            total: <b>{fmtMinutes(s.loggedMinutes)}</b>,
          })}
        </p>
        <ul className="dap__ds">
          {[...s.slices]
            .filter((x) => x.minutes > 0)
            .sort((a, b) => b.minutes - a.minutes)
            .map((x) => (
              <li key={x.bucket}>
                {bucketLabel(x.bucket)} · {fmtMinutes(x.minutes)}
              </li>
            ))}
        </ul>
        <p className="dap__chu">
          {rich(t('chat.detailsAt'), { link: <Link to="/thoi-gian">{t('common.tabTime')}</Link> })}
        </p>
      </div>
    );
  }

  if (topic === 'money') {
    const m = n.money;
    const hasNumbers = m !== null && Object.values(m).some((v) => typeof v === 'number' && v > 0);
    if (!hasNumbers) {
      return (
        <div className="dap">
          <p>
            {rich(t('chat.moneyEmpty'), {
              link: <Link to="/tai-chinh">{t('common.tabMoney')}</Link>,
            })}
          </p>
        </div>
      );
    }
    const o = [
      'netIncome',
      'monthlyExpense',
      'investment',
      'wastedMoney',
      'debtPayment',
      'shortTermLoan',
      'loanRepayment',
      'debtBalance',
      'netWorth',
    ] as const;
    return (
      <div className="dap">
        <p>{t('chat.thisMonthColon')}</p>
        <ul className="dap__ds">
          {o
            .filter((k) => (m?.[k] ?? 0) > 0)
            .map((k) => (
              <li key={k}>
                {cellLabel(k)} · {fmtVnd(m?.[k] ?? 0)}
              </li>
            ))}
        </ul>
        {n.derived?.freeCapitalMonths != null && (
          <p className="dap__chu">
            {rich(
              n.derived.freeCapitalMonths >= 120
                ? t('chat.freeCapitalLong')
                : t('chat.freeCapitalMonths'),
              {
                months: <b>{freeMonths(n.derived.freeCapitalMonths)}</b>,
                link: <Link to="/tai-chinh">{t('common.tabMoney')}</Link>,
              },
            )}
          </p>
        )}
      </div>
    );
  }

  if (topic === 'jar') {
    if (n.keo === 0 && n.muoi === 0) {
      return (
        <div className="dap">
          <p>{t('chat.jarEmpty')}</p>
        </div>
      );
    }
    return (
      <div className="dap">
        <p>
          {rich(t('chat.jarHas'), {
            candy: <b>{t('chat.candyCount', { n: n.keo })}</b>,
            salt: <b>{t('chat.saltCount', { n: n.muoi })}</b>,
          })}
        </p>
        <p className="dap__chu">
          {rich(t('chat.jarFoot'), { link: <Link to="/hu">{t('common.tabJar')}</Link> })}
        </p>
      </div>
    );
  }

  // khongRo — biết là câu hỏi, không biết hỏi gì.
  return (
    <div className="dap">
      <p>{t('chat.unknownIntro')}</p>
      <ul className="dap__ds">
        <li>{t('chat.know1')}</li>
        <li>{t('chat.know2')}</li>
        <li>{t('chat.know3')}</li>
        <li>{t('chat.know4')}</li>
      </ul>
      <p className="dap__chu">{t('chat.askHow')}</p>
    </div>
  );
}
