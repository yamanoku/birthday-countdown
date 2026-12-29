import { computed, effect, signal } from "hono/jsx/signal";
import { type BirthdayStatus, getBirthdayStatus } from "../utils";

const GIFT_LINKS = [
  { href: "https://amzn.asia/cti4d0v", label: "欲しいものを送ってやる" },
  { href: "https://amzn.asia/8Kh4dGA", label: "酒を送ってやる" }
] as const;

const TIMELINE_LINK = {
  href: "https://scrapbox.io/yamanoku-timeline/",
  label: "これまでの歴史を見る"
} as const;

/**
 * スクリーンリーダーに読み上げさせる残り時間の文。
 * 1秒ごとに変わる数字をそのまま読み上げさせないよう、分単位の値だけを使う。
 * 誕生日当日はカウントダウンを出さないので空文字を返す。
 */
export function countdownAnnouncement(status: BirthdayStatus): string {
  if (status.isBirthday) {
    return "";
  }
  return `誕生日まであと${status.days}日${status.hours}時間${status.minutes}分`;
}

export default function Counter(props: BirthdayStatus) {
  const status = signal(props);
  const announcement = signal(countdownAnnouncement(props));
  // effect の中で signal を読むと依存に追加されてしまうため、lastAnnounced は
  // signal ではなく素の変数で持つ。分が変わったときだけライブリージョンを更新する。
  let lastAnnounced = countdownAnnouncement(props);

  effect(() => {
    const updateCountdown = () => {
      const next = getBirthdayStatus();
      status.value = next;

      const nextAnnouncement = countdownAnnouncement(next);
      if (nextAnnouncement !== lastAnnounced) {
        lastAnnounced = nextAnnouncement;
        announcement.value = nextAnnouncement;
      }
    };

    updateCountdown();
    const intervalId = setInterval(updateCountdown, 1000);

    return () => {
      clearInterval(intervalId);
    };
  });

  const isBirthday = computed(() => status.value.isBirthday);
  const age = computed(() => status.value.age);
  const days = computed(() => String(status.value.days));
  const hours = computed(() => String(status.value.hours).padStart(2, "0"));
  const minutes = computed(() => String(status.value.minutes).padStart(2, "0"));
  const seconds = computed(() => String(status.value.seconds).padStart(2, "0"));
  const counts = [
    { unit: "day", value: days },
    { unit: "hour", value: hours },
    { unit: "min", value: minutes },
    { unit: "sec", value: seconds }
  ];

  return (
    <main>
      <svg
        class="logo"
        width="180"
        height="180"
        viewBox="0 0 246 242"
        role="img"
        aria-label="yamanoku"
      >
        <path
          fill-rule="evenodd"
          d="M64,67v54l82,82-46,46v60h56L310,155V96H230l-21,20L160,67H64ZM176,203l-45,46h25L293,113H230l-39,39-31-31H94Z"
        />
      </svg>
      <div class="panel">
        {isBirthday.value ? (
          <>
            <h1 class="display">
              今日はやまのくの誕生日です
              <br />
              今年で{age}歳になりました！
            </h1>
            {[...GIFT_LINKS].map(({ href, label }) => (
              <a
                key={href}
                class="gift"
                href={href}
                target="_blank"
                rel="noreferrer"
              >
                {label}
              </a>
            ))}
            <p class="timeline">
              <a href={TIMELINE_LINK.href} target="_blank" rel="noreferrer">
                {TIMELINE_LINK.label}
              </a>
            </p>
          </>
        ) : (
          <>
            <noscript>
              JavaScriptを許可するとカウントダウンタイマーが動きます
            </noscript>
            <h1 class="display">やまのくの誕生日まで</h1>
            <p
              class="sr-only"
              role="status"
              aria-live="polite"
              aria-atomic="true"
            >
              {announcement}
            </p>
            <ul class="counts" aria-hidden="true">
              {counts.map(({ unit, value }) => (
                <li key={unit}>
                  <span class="count-number">{value}</span>
                  <span class="count-unit">{unit}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
