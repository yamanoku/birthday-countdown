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

export default function Counter(props: BirthdayStatus) {
  const status = signal(props);

  effect(() => {
    const updateCountdown = () => {
      status.value = getBirthdayStatus();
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
            <ul
              class="counts"
              role="timer"
              aria-live="off"
              aria-atomic="true"
              aria-label="やまのくの誕生日までの残り時間"
            >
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
