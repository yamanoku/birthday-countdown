import { computed, effect, signal } from "hono/jsx/signal";
import {
  type BirthdayStatus,
  formatRemainingTime,
  getBirthdayStatus,
  getCountdownAnnouncement
} from "../utils";

const GIFT_LINKS = [
  { href: "https://amzn.asia/cti4d0v", label: "欲しいものを送ってやる" },
  { href: "https://amzn.asia/8Kh4dGA", label: "酒を送ってやる" }
] as const;

const TIMELINE_LINK = {
  href: "https://scrapbox.io/yamanoku-timeline/",
  label: "これまでの歴史を見る"
} as const;

const COUNTDOWN_HEADING_ID = "countdown-heading";

export default function Counter(props: BirthdayStatus) {
  const status = signal(props);
  const announcement = signal("");

  effect(() => {
    const updateCountdown = (shouldAnnounce: boolean) => {
      const prev = status.peek();
      const next = getBirthdayStatus();
      status.value = next;

      if (!shouldAnnounce) {
        return;
      }

      const message = getCountdownAnnouncement(prev, next);
      if (message !== null) {
        announcement.value = message;
      }
    };

    updateCountdown(false);
    const intervalId = setInterval(() => {
      updateCountdown(true);
    }, 1000);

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
  const remainingTime = computed(() => formatRemainingTime(status.value));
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
            <h1 id={COUNTDOWN_HEADING_ID} class="display">
              やまのくの誕生日まで
            </h1>
            <div
              role="timer"
              aria-live="off"
              aria-labelledby={COUNTDOWN_HEADING_ID}
            >
              <span class="visually-hidden">{remainingTime}</span>
              <ul class="counts" aria-hidden="true">
                {counts.map(({ unit, value }) => (
                  <li key={unit}>
                    <span class="count-number">{value}</span>
                    <span class="count-unit">{unit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
      <div
        class="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </main>
  );
}
