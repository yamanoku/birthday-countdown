import { Temporal } from "temporal-polyfill-lite";

export type BirthdayStatus = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** 日付だけの残り日数。時刻が途中でも、その日のうちは変わらない。 */
  dateDays: number;
  isBirthday: boolean;
  /** 日本時間で誕生日の前日。 */
  isEve: boolean;
  age: number;
};

const TIME_ZONE = "Asia/Tokyo";

const BIRTHDAY = { month: 10, day: 30 };
const BIRTH_YEAR = 1989;

/**
 * 次の誕生日(日本時間10月30日 0時)までの残り時間と、誕生日当日かどうか・年齢を
 * 同一時刻のサンプルから計算する関数
 * @returns 日、時間、分、秒、誕生日当日フラグ、年齢のオブジェクト
 */
export const getBirthdayStatus = (): BirthdayStatus => {
  const now = Temporal.Now.zonedDateTimeISO(TIME_ZONE);
  let nextBirthday = now.with(BIRTHDAY).startOfDay();

  if (Temporal.ZonedDateTime.compare(now, nextBirthday) > 0) {
    nextBirthday = nextBirthday.add({ years: 1 });
  }

  const { days, hours, minutes, seconds } = now.until(nextBirthday, {
    largestUnit: "day",
    smallestUnit: "second"
  });

  const isBirthday = now.month === BIRTHDAY.month && now.day === BIRTHDAY.day;
  const dateDays = isBirthday
    ? 0
    : hours === 0 && minutes === 0 && seconds === 0
      ? days
      : days + 1;

  return {
    days,
    hours,
    minutes,
    seconds,
    dateDays,
    isBirthday,
    isEve: dateDays === 1,
    age: now.year - BIRTH_YEAR
  };
};

type RemainingTime = Pick<
  BirthdayStatus,
  "days" | "hours" | "minutes" | "seconds"
>;

const SUB_MINUTE_REPORT_THRESHOLDS = [30, 10] as const;

const toTotalSeconds = (status: RemainingTime): number => {
  return (
    ((status.days * 24 + status.hours) * 60 + status.minutes) * 60 +
    status.seconds
  );
};

/**
 * 残り時間をスクリーンリーダー向けの自然な日本語表記に整形する。
 */
export const formatRemainingTime = (status: RemainingTime): string => {
  const parts: string[] = [];

  if (status.days > 0) {
    parts.push(`${status.days}日`);
  }
  if (status.hours > 0) {
    parts.push(`${status.hours}時間`);
  }
  if (status.minutes > 0) {
    parts.push(`${status.minutes}分`);
  }
  if (status.seconds > 0 || parts.length === 0) {
    parts.push(`${status.seconds}秒`);
  }

  return `あと${parts.join("")}`;
};

/**
 * 毎秒読み上げを避け、時報のように節目（毎分・残り30秒/10秒・誕生日到達）だけ
 * ライブリージョン向けの通知文を返す。
 */
export const getCountdownAnnouncement = (
  prev: BirthdayStatus,
  next: BirthdayStatus
): string | null => {
  if (!prev.isBirthday && next.isBirthday) {
    return `今日はやまのくの誕生日です。今年で${next.age}歳になりました！`;
  }

  if (prev.isBirthday || next.isBirthday) {
    return null;
  }

  const prevTotal = toTotalSeconds(prev);
  const nextTotal = toTotalSeconds(next);

  if (nextTotal >= prevTotal || nextTotal <= 0) {
    return null;
  }

  const crossedMinuteBoundary =
    Math.ceil(prevTotal / 60) > Math.ceil(nextTotal / 60);
  const crossedSubMinuteThreshold = SUB_MINUTE_REPORT_THRESHOLDS.some(
    (threshold) => prevTotal > threshold && nextTotal <= threshold
  );

  if (crossedMinuteBoundary || crossedSubMinuteThreshold) {
    return `やまのくの誕生日まで、${formatRemainingTime(next)}です`;
  }

  return null;
};

if (import.meta.vitest) {
  const { it, describe, beforeEach, afterEach, expect, vi } = import.meta
    .vitest;

  const makeStatus = (
    overrides: Partial<BirthdayStatus> = {}
  ): BirthdayStatus => ({
    days: 10,
    hours: 4,
    minutes: 3,
    seconds: 2,
    dateDays: 11,
    isBirthday: false,
    isEve: false,
    age: 36,
    ...overrides
  });

  describe("getBirthdayStatus", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("誕生日前の場合、正しい残り時間を計算する", () => {
      // 日本時間 2024年4月1日 12:00:00 に設定 (誕生日10月30日の前)
      const mockDate = new Date("2024-04-01T12:00:00+09:00");

      vi.setSystemTime(mockDate);

      const result = getBirthdayStatus();

      // 4月1日から10月30日までの日数など
      expect(result.days).toBe(211);
      expect(result.hours).toBe(12);
      expect(result.minutes).toBe(0);
      expect(result.seconds).toBe(0);
      expect(result.dateDays).toBe(212);
      expect(result.isBirthday).toBe(false);
      expect(result.isEve).toBe(false);
    });

    it("日本時間の0時〜9時の間でも、正しい残り時間を計算する", () => {
      // 日本時間 2024年4月1日 06:00:00 に設定 (UTCでは前日の21時)
      const mockDate = new Date("2024-04-01T06:00:00+09:00");
      vi.setSystemTime(mockDate);

      const result = getBirthdayStatus();

      // 4月1日6時から10月30日0時までは211日と18時間
      expect(result.days).toBe(211);
      expect(result.hours).toBe(18);
      expect(result.minutes).toBe(0);
      expect(result.seconds).toBe(0);
    });

    it("誕生日当日の場合、正しい残り時間を計算する", () => {
      // 日本時間 2024年10月30日 00:00:00 に設定 (誕生日当日の朝)
      const mockDate = new Date("2024-10-30T00:00:00+09:00");
      vi.setSystemTime(mockDate);

      const result = getBirthdayStatus();

      // 同じ日なので日数や時間は0にする
      expect(result.days).toBe(0);
      expect(result.hours).toBe(0);
      expect(result.minutes).toBe(0);
      expect(result.seconds).toBe(0);
      expect(result.dateDays).toBe(0);
      expect(result.isBirthday).toBe(true);
      expect(result.isEve).toBe(false);
      expect(result.age).toBe(2024 - 1989);
    });

    it("誕生日の前日は、時刻にかかわらず前日になる", () => {
      vi.setSystemTime(new Date("2024-10-29T00:00:00+09:00"));
      expect(getBirthdayStatus().isEve).toBe(true);
      expect(getBirthdayStatus().dateDays).toBe(1);

      vi.setSystemTime(new Date("2024-10-29T23:30:00+09:00"));
      expect(getBirthdayStatus().isEve).toBe(true);
      expect(getBirthdayStatus().isBirthday).toBe(false);
    });

    it("前々日はあと2日で、前日ではない", () => {
      vi.setSystemTime(new Date("2024-10-28T15:00:00+09:00"));

      const result = getBirthdayStatus();
      expect(result.dateDays).toBe(2);
      expect(result.isEve).toBe(false);
    });

    it("誕生日後の場合、翌年の誕生日までの時間を計算する", () => {
      // 日本時間 2024年10月31日 12:00:00 に設定 (誕生日10月30日の後)
      const mockDate = new Date("2024-10-31T12:00:00+09:00");
      vi.setSystemTime(mockDate);

      const result = getBirthdayStatus();

      // 10月31日から翌年10月30日までの日数
      expect(result.days).toBe(363);
      expect(result.hours).toBe(12);
      expect(result.minutes).toBe(0);
      expect(result.seconds).toBe(0);
      expect(result.isBirthday).toBe(false);
    });
  });

  describe("formatRemainingTime", () => {
    it("日・時間・分・秒をゼロ埋めなしの自然な日本語に整形する", () => {
      expect(
        formatRemainingTime({ days: 10, hours: 4, minutes: 3, seconds: 2 })
      ).toBe("あと10日4時間3分2秒");
    });

    it("0の単位を省略して読みやすく整形する", () => {
      expect(
        formatRemainingTime({ days: 0, hours: 8, minutes: 0, seconds: 0 })
      ).toBe("あと8時間");
      expect(
        formatRemainingTime({ days: 0, hours: 0, minutes: 1, seconds: 0 })
      ).toBe("あと1分");
      expect(
        formatRemainingTime({ days: 0, hours: 0, minutes: 0, seconds: 30 })
      ).toBe("あと30秒");
      expect(
        formatRemainingTime({ days: 1, hours: 0, minutes: 0, seconds: 0 })
      ).toBe("あと1日");
    });

    it("すべて0のときはあと0秒を返す", () => {
      expect(
        formatRemainingTime({ days: 0, hours: 0, minutes: 0, seconds: 0 })
      ).toBe("あと0秒");
    });
  });

  describe("getCountdownAnnouncement", () => {
    it("通常の毎秒カウントでは通知を返さない", () => {
      const prev = makeStatus({ seconds: 42 });
      const next = makeStatus({ seconds: 41 });

      expect(getCountdownAnnouncement(prev, next)).toBeNull();
    });

    it("分の切り替わり（00秒）で時報を返す", () => {
      const prev = makeStatus({ days: 10, hours: 4, minutes: 3, seconds: 1 });
      const next = makeStatus({ days: 10, hours: 4, minutes: 3, seconds: 0 });

      expect(getCountdownAnnouncement(prev, next)).toBe(
        "やまのくの誕生日まで、あと10日4時間3分です"
      );
      expect(
        getCountdownAnnouncement(
          next,
          makeStatus({ days: 10, hours: 4, minutes: 2, seconds: 59 })
        )
      ).toBeNull();
    });

    it("タイマー遅延で00秒をまたいだ場合も時報を落とさない", () => {
      const prev = makeStatus({ days: 0, hours: 0, minutes: 1, seconds: 1 });
      const next = makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 59 });

      expect(getCountdownAnnouncement(prev, next)).toBe(
        "やまのくの誕生日まで、あと59秒です"
      );
    });

    it("残り1分未満では30秒と10秒の節目だけ通知し、毎秒は通知しない", () => {
      expect(
        getCountdownAnnouncement(
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 31 }),
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 30 })
        )
      ).toBe("やまのくの誕生日まで、あと30秒です");

      expect(
        getCountdownAnnouncement(
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 30 }),
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 29 })
        )
      ).toBeNull();

      expect(
        getCountdownAnnouncement(
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 11 }),
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 10 })
        )
      ).toBe("やまのくの誕生日まで、あと10秒です");

      expect(
        getCountdownAnnouncement(
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 2 }),
          makeStatus({ days: 0, hours: 0, minutes: 0, seconds: 1 })
        )
      ).toBeNull();
    });

    it("誕生日へ切り替わった瞬間に祝辞を返す", () => {
      const prev = makeStatus({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 1,
        dateDays: 1,
        isBirthday: false,
        isEve: true,
        age: 36
      });
      const next = makeStatus({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        dateDays: 0,
        isBirthday: true,
        isEve: false,
        age: 37
      });

      expect(getCountdownAnnouncement(prev, next)).toBe(
        "今日はやまのくの誕生日です。今年で37歳になりました！"
      );
    });

    it("すでに誕生日当日であれば午後でも通知を返さない", () => {
      const prev = makeStatus({
        days: 364,
        hours: 9,
        minutes: 0,
        seconds: 1,
        dateDays: 0,
        isBirthday: true,
        age: 37
      });
      const next = makeStatus({
        days: 364,
        hours: 9,
        minutes: 0,
        seconds: 0,
        dateDays: 0,
        isBirthday: true,
        age: 37
      });

      expect(getCountdownAnnouncement(prev, next)).toBeNull();
    });

    it("同一時刻や逆行、誕生日終了時の切り替わりでは通知を返さない", () => {
      const base = makeStatus({ seconds: 0 });
      expect(getCountdownAnnouncement(base, base)).toBeNull();
      expect(
        getCountdownAnnouncement(
          makeStatus({ seconds: 59 }),
          makeStatus({ minutes: 4, seconds: 0 })
        )
      ).toBeNull();
      expect(
        getCountdownAnnouncement(
          makeStatus({
            isBirthday: true,
            days: 364,
            hours: 0,
            minutes: 0,
            seconds: 1
          }),
          makeStatus({
            isBirthday: false,
            days: 364,
            hours: 0,
            minutes: 0,
            seconds: 0
          })
        )
      ).toBeNull();
    });
  });
}
