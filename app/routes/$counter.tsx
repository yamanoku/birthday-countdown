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

  // 構造が変わるのは誕生日フラグだけ。数値は signal のまま渡してテキストだけ更新する。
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
    <>
      <div class="mt-60">
        <svg
          width="180"
          height="180"
          viewBox="0 0 246 242"
          role="img"
          aria-label="yamanoku"
        >
          <path
            style="transform: translate(-64px, -67px); fill: #fff"
            fill-rule="evenodd"
            d="M64,67v54l82,82-46,46v60h56L310,155V96H230l-21,20L160,67H64ZM176,203l-45,46h25L293,113H230l-39,39-31-31H94Z"
          />
        </svg>
      </div>
      <div class="mt-20">
        {isBirthday.value ? (
          <>
            <p class="text-display leading-[1.4]">
              今日はやまのくの誕生日です
              <br />
              今年で{age}歳になりました！
            </p>
            {[...GIFT_LINKS].map(({ href, label }) => (
              <a
                key={href}
                class="border border-blue-violet bg-blue-light rounded-button inset-shadow-button text-white block text-button-label mt-32 mx-auto max-w-360 py-15 no-underline"
                href={href}
                target="_blank"
                rel="noreferrer"
              >
                {label}
              </a>
            ))}
            <div class="mt-24">
              <a
                key={TIMELINE_LINK.href}
                class="text-white text-link hover:no-underline"
                href={TIMELINE_LINK.href}
                target="_blank"
                rel="noreferrer"
              >
                {TIMELINE_LINK.label}
              </a>
            </div>
          </>
        ) : (
          <>
            <noscript>
              JavaScriptを許可するとカウントダウンタイマーが動きます
            </noscript>
            <div class="text-display">やまのくの誕生日まで</div>
            <div class="flex items-center justify-center mt-25">
              {counts.map(({ unit, value }) => (
                <p key={unit}>
                  <span class="block text-count-number mx-10 tracking-number">
                    {value}
                  </span>
                  <span class="block text-count-value text-gray">{unit}</span>
                </p>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
