import { useEffect, useRef, useState } from 'react';
import type { MomentKind } from '@mira/contract';
import { grainDot } from '../../lib/grain';
import { minutes } from '../../lib/format';
import { t } from '../../i18n';
import { LangSwitch } from './LangSwitch';
import { track } from '../../lib/track';
import './WelcomeScreen.css';

/**
 * Màn chào trước khi đăng nhập. Khuôn lấy từ PUKATO
 * (`Vessel360/code/web/src/features/owner/pages/WelcomePage.tsx`): các trang vuốt ngang,
 * chấm chỉ vị trí, nút chính dưới cùng, và một đường tắt sang đăng nhập.
 *
 * KHÁC PUKATO MỘT CHỖ CÓ CHỦ Ý: PUKATO chỉ chào trong app Android/iOS, web thì vào thẳng
 * /login, và nó nhớ "đã xem" trong localStorage. Mira hiện **chỉ có web**, nên làm vậy
 * thì màn chào không bao giờ xuất hiện. Ở đây nó là trang mặc định cho người chưa đăng
 * nhập, và **không nhớ gì cả** — người đã có tài khoản bấm "Đăng nhập" là qua ngay.
 */
/**
 * ─────────────────────── NỘI DUNG (dựng lại 28/11/2026) ───────────────────────
 *
 * Theo tầm nhìn năm trụ (`docs/00-vision.md`) và tên tab mới: Hôm nay, Hành trình.
 * Năm trang: một chỗ cho cả cuộc sống → gõ một câu ở Hôm nay → hũ hạt → thấy mình đổi
 * → Hành trình tới mục tiêu.
 *
 * SỐ TRÊN THẺ: bản cũ dùng số thật của Founder. Bản này dùng số của tài khoản demo
 * (`code/be/ra/demo.cjs`), và **ghi rõ trên thẻ là ví dụ**. Số ví dụ có ghi nhãn thì
 * không nói dối; số bịa không nhãn mới là nói dối. Đổi số trong demo.cjs thì phải đổi
 * ở đây.
 *
 * GIỌNG (sửa 28/11/2026, theo ý Founder): tự nhiên, gần gũi, chuyên nghiệp. Nói thẳng
 * Mira làm gì cho người dùng; không kể chuyện về nhân vật, không câu khẩu hiệu. Không
 * hứa "mỗi ngày một hạt": ghi bao nhiêu hạt cũng được.
 */
const PAGE_COUNT = 5;

export function WelcomeScreen({ onSignIn }: { readonly onSignIn: () => void }) {
  const [idx, setIdx] = useState(0);
  const ray = useRef<HTMLDivElement>(null);
  /** Trang đang cuộn tới, hoặc null khi đang đứng yên. Xem `khiCuon` để biết tại sao cần. */
  const dich = useRef<number | null>(null);

  // Một lần mỗi lần dựng màn. Đây là đỉnh phễu: ai mở app mà chưa có tài khoản.
  useEffect(() => {
    track('welcome_viewed');
  }, []);

  const den = (i: number) => {
    const k = Math.max(0, Math.min(PAGE_COUNT - 1, i));
    setIdx(k);
    const el = ray.current;
    if (el === null) return;
    const trai = k * el.clientWidth;
    dich.current = k;
    el.scrollTo({ left: trai, behavior: 'smooth' });

    // Có WebView bỏ qua cuộn mượt khi bật scroll-snap. Không nhích thì nhảy thẳng.
    const tu = el.scrollLeft;
    window.setTimeout(() => {
      if (Math.abs(el.scrollLeft - trai) > 2 && Math.abs(el.scrollLeft - tu) < 2) {
        el.scrollLeft = trai;
        dich.current = null;
      }
    }, 350);
  };

  /**
   * Cuộn tay thì cập nhật chấm theo vị trí. Nhưng cuộn **mượt** cũng bắn sự kiện này suốt
   * dọc đường, nên nếu nhận bừa thì bấm "Tiếp" hai lần liên tiếp sẽ cho `idx` một giá trị
   * nằm giữa đường, và chấm chạy lệch khỏi nội dung. Đang có đích thì im lặng cho tới khi
   * tới nơi.
   */
  const khiCuon = () => {
    const el = ray.current;
    if (el === null) return;
    const k = Math.round(el.scrollLeft / el.clientWidth);

    if (dich.current !== null) {
      if (Math.abs(el.scrollLeft - dich.current * el.clientWidth) <= 2) dich.current = null;
      return;
    }
    if (k !== idx) setIdx(k);
  };

  const last = idx === PAGE_COUNT - 1;

  return (
    <div className="wel">
      <div className="wel__top">
        <span className="wel__logo">Mira</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <LangSwitch />
          <button
            type="button"
            className="wel__skip"
            style={{ visibility: last ? 'hidden' : 'visible' }}
            onClick={onSignIn}
          >
            {t('auth.skip')}
          </button>
        </span>
      </div>

      <div className="wel__track" ref={ray} onScroll={khiCuon}>
        <Trang k={t('auth.s1Kicker')} h={t('auth.s1Title')} p={t('auth.s1Body')}>
          <Dau />
          <div className="wel__pills">
            <span>{t('auth.pillLife')}</span>
            <span>{t('auth.pillTime')}</span>
            <span>{t('auth.pillMoney')}</span>
            <span>{t('auth.pillGoals')}</span>
            <span>{t('auth.pillHabits')}</span>
          </div>
        </Trang>

        <Trang k={t('auth.s2Kicker')} h={t('auth.s2Title')} p={t('auth.s2Body')}>
          <div className="wel__card wel__chat">
            <Cau chu={t('auth.sayWork')} ket={t('auth.chatWork')} />
            <Cau chu={t('auth.saySpend')} ket={t('auth.chatSpend')} />
            <Cau chu={t('auth.sayGrain')} ket={t('common.grainCandy')} hat="candy" />
          </div>
        </Trang>

        <Trang k={t('auth.s3Kicker')} h={t('auth.s3Title')} p={t('auth.s3Body')}>
          <div className="wel__card wel__list">
            <Hat loai="candy" chu={t('auth.jarCandy')} ngay={t('auth.jarCandyDay')} />
            <Hat loai="salt" chu={t('auth.jarSalt')} ngay={t('auth.jarSaltDay')} />
            <Hat loai="seed" chu={t('auth.jarSeed')} ngay={t('common.grainSeed')} />
          </div>
          <div className="wel__card wel__ask">
            <span className="wel__k">{t('auth.askKicker')}</span>
            <p>{t('auth.askQuote')}</p>
            <div className="wel__chips">
              <span>{t('auth.chipSame')}</span>
              <span>{t('auth.chipLighter')}</span>
              <span>{t('auth.chipPast')}</span>
            </div>
          </div>
        </Trang>

        <Trang k={t('auth.s4Kicker')} h={t('auth.s4Title')} p={t('auth.s4Body')}>
          <div className="wel__card wel__doi">
            <div className="wel__row">
              <b>{t('auth.afterThreeMonths')}</b>
              <span className="wel__tag">{t('auth.example')}</span>
            </div>
            <Doi ten={t('auth.rowWaste')} truoc={minutes(21 * 60)} sau={minutes(10 * 60)} tot />
            <Doi ten={t('auth.rowFamily')} truoc={minutes(13 * 60)} sau={minutes(20 * 60)} tot />
            <Doi
              ten={t('auth.rowMonthEnd')}
              truoc={t('auth.monthEndBefore')}
              sau={t('auth.monthEndAfter')}
              tot
            />
            <Doi ten={t('auth.rowCandy')} truoc="2" sau="8" tot />
          </div>
        </Trang>

        <Trang k={t('auth.s5Kicker')} h={t('auth.s5Title')} p={t('auth.s5Body')}>
          <div className="wel__card wel__feats">
            <Muc a={t('auth.goal1')} b={t('auth.goal1Habit')} />
            <Muc a={t('auth.goal2')} b={t('auth.goal2Habit')} />
          </div>
          <div className="wel__pills">
            <span>{t('auth.pillNoAds')}</span>
            <span>{t('auth.pillPrivate')}</span>
          </div>
        </Trang>
      </div>

      <div className="wel__dots" role="tablist">
        {Array.from({ length: PAGE_COUNT }, (_, k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === idx}
            aria-label={t('auth.page', { n: k + 1 })}
            className={k === idx ? 'is-on' : undefined}
            onClick={() => den(k)}
          />
        ))}
      </div>

      <div className="wel__cta">
        <button
          type="button"
          className="wel__go"
          onClick={() => {
            if (last) {
              track('welcome_done');
              onSignIn();
            } else {
              den(idx + 1);
            }
          }}
        >
          {last ? t('auth.start') : t('auth.next')}
        </button>
        <button
          type="button"
          className="wel__link"
          onClick={() => {
            // Bấm thẳng "đã có tài khoản" là BỎ QUA lời chào, không phải xem hết.
            // Hai cái gộp làm một thì không bao giờ biết lời chào có ai đọc không.
            track('welcome_skipped', { n: idx + 1 });
            onSignIn();
          }}
        >
          {t('auth.haveAccount')} <b>{t('auth.signIn')}</b>
        </button>
        <p
          style={{ fontSize: 12.5, color: 'var(--fg-dim)', textAlign: 'center', margin: '6px 0 0' }}
        >
          <a href="/privacy">{t('auth.privacyPolicy')}</a> · <a href="/terms">{t('auth.terms')}</a>
        </p>
      </div>
    </div>
  );
}

/**
 * Một bước.
 *
 * Thứ tự **chữ trước, hình sau** — theo mockup, và đổi so với bản cũ (hình trước, chữ
 * sau). Người ta đọc lời hứa rồi mới nhìn bằng chứng; nhìn bằng chứng trước thì chưa biết
 * đang nhìn cái gì.
 */
function Trang({
  k,
  h,
  p,
  children,
}: {
  readonly k: string;
  readonly h: string;
  readonly p: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="wel__slide">
      <div className="wel__kicker">{k}</div>
      <h1 className="wel__h">{h}</h1>
      <p className="wel__p">{p}</p>
      <div className="wel__art" aria-hidden>
        {children}
      </div>
    </section>
  );
}

/**
 * Dấu của Mira: mấy vòng đồng tâm, chữ `m` ở giữa.
 *
 * Bước đầu và bước cuối không có số nào để khoe, nên chúng mang dấu thay vì một cái thẻ.
 * Đây là chỗ duy nhất trong màn này không phải dữ liệu — và nó cũng không giả vờ là dữ
 * liệu, nên không phạm luật "số trên thẻ là số thật".
 */
function Dau({ khep = false }: { readonly khep?: boolean }) {
  return (
    <div className={khep ? 'wel__dau wel__dau--khep' : 'wel__dau'}>
      <i />
      <i />
      <span>m</span>
    </div>
  );
}

/** Một câu gõ và chỗ Mira xếp nó vào. */
function Cau({
  chu,
  ket,
  hat,
}: {
  readonly chu: string;
  readonly ket: string;
  readonly hat?: MomentKind;
}) {
  return (
    <div className="wel__cau">
      <span className="wel__bub">{chu}</span>
      <span className="wel__ket">
        {hat !== undefined && <i className="wel__dot" style={grainDot(hat)} />}
        {ket}
      </span>
    </div>
  );
}

/** Một hạt trong hũ. Hình hạt dùng chung `grainDot` với cả app. */
function Hat({
  loai,
  chu,
  ngay,
}: {
  readonly loai: MomentKind;
  readonly chu: string;
  readonly ngay: string;
}) {
  return (
    <div className="wel__hat">
      <i className="wel__dot" style={grainDot(loai)} />
      <span className="wel__two">
        <span>{chu}</span>
        <span className="wel__muted">{ngay}</span>
      </span>
    </div>
  );
}

/** Một dòng trước → sau. Màu xanh lá khi đổi theo hướng tốt; không có màu đỏ ở đây. */
function Doi({
  ten,
  truoc,
  sau,
  tot = false,
}: {
  readonly ten: string;
  readonly truoc: string;
  readonly sau: string;
  readonly tot?: boolean;
}) {
  return (
    <div className="wel__doi-dong">
      <span className="wel__muted">{ten}</span>
      <span className="wel__doi-so">
        <s>{truoc}</s>
        <span aria-hidden="true">→</span>
        <b className={tot ? 'wel__tot' : undefined}>{sau}</b>
      </span>
    </div>
  );
}

function Muc({ a, b }: { readonly a: string; readonly b: string }) {
  return (
    <div className="wel__feat">
      <span className="wel__two">
        <b>{a}</b>
        <span className="wel__muted">{b}</span>
      </span>
    </div>
  );
}
