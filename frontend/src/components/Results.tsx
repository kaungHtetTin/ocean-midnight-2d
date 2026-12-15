import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Day, DrawResult, HistoryDay } from "../lib/types";
import { formatDate, formatTime } from "../lib/date";
import { sortByScheduleTime } from "../lib/scheduleOrder";
import { Icon } from "./Icon";

type MarketValues = {
  set: string;
  value: string;
  linkedNumber: string;
};

function randomMarketValue(min: number, max: number): {
  display: string;
  fraction: string;
  whole: number;
} {
  const whole = Math.floor(min + Math.random() * (max - min + 1));
  const fraction = Math.floor(Math.random() * 100)
    .toString()
    .padStart(2, "0");
  return {
    display: `${whole.toLocaleString("en-US")}.${fraction}`,
    fraction,
    whole,
  };
}

function randomMarketValues(): MarketValues {
  const set = randomMarketValue(30_000, 30_999);
  const value = randomMarketValue(54_000, 54_999);
  return {
    set: set.display,
    value: value.display,
    linkedNumber: `${set.fraction[1]}${value.whole % 10}`,
  };
}

function matchPublishedNumber(values: MarketValues, number?: string): MarketValues {
  if (!number || !/^\d{2}$/.test(number)) return values;

  // These are simulated market figures; align their linking digits with the
  // published result without changing the other displayed digits.
  return {
    set: values.set.replace(/\d$/, number[0]),
    value: values.value.replace(/\d(?=\.)/, number[1]),
    linkedNumber: number,
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMarketTicker(publishedNumber?: string, randomEnabled = true): MarketValues {
  const [values, setValues] = useState(randomMarketValues);

  useEffect(() => {
    if (publishedNumber || !randomEnabled) return;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let timer: number | undefined;
    const updateTicker = () => {
      if (motionPreference.matches) {
        if (timer !== undefined) window.clearInterval(timer);
        timer = undefined;
        return;
      }
      if (timer === undefined) {
        timer = window.setInterval(() => {
          setValues(randomMarketValues());
        }, 3000);
      }
    };

    motionPreference.addEventListener("change", updateTicker);
    updateTicker();
    return () => {
      motionPreference.removeEventListener("change", updateTicker);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [publishedNumber, randomEnabled]);

  return matchPublishedNumber(values, publishedNumber);
}

function MarketTicker({ values }: { values: MarketValues }) {
  return (
    <section
      className="market-ticker"
      aria-label="SET, VALUE, and linked 2D animation"
    >
      <div className="market-ticker-values">
        <div>
          <span>SET</span>
          <strong key={values.set}>{values.set}</strong>
        </div>
        <div>
          <span>VALUE</span>
          <strong key={values.value}>{values.value}</strong>
        </div>
      </div>
      <span className="market-ticker-connector" />
      <div className="market-ticker-linked">
        <span>2D LINK</span>
        <strong key={values.linkedNumber}>{values.linkedNumber}</strong>
      </div>
    </section>
  );
}

export function ResultHero({
  result,
  date,
  nextTime,
  marketValues,
}: {
  result: DrawResult | null;
  date: string;
  nextTime?: string;
  marketValues?: MarketValues;
}) {
  return (
    <section
      className={`result-hero ${!result ? "result-waiting" : ""}`}
      aria-label={marketValues ? "Current 2D value" : "နောက်ဆုံးထွက်ဂဏန်း"}
    >
      <div className="result-hero-top">
        {!marketValues && (
          <span>
            <Icon name="clock" size={16} />
            {result ? formatTime(result.time) : "နောက်ဆုံးထွက်ဂဏန်း"}
          </span>
        )}
        <span className="result-badge">
          {result ? "ထွက်ပြီး" : "စောင့်ဆိုင်းဆဲ"}
        </span>
      </div>
      {marketValues && <MarketTicker values={marketValues} />}
      <div className="big-result-wrap">
        <span className="result-spark spark-left" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <strong className="big-result">
          {result?.number ?? marketValues?.linkedNumber ?? "— —"}
        </strong>
        <span className="result-spark spark-right" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      {result ? (
        <div className="updated-line">
          <span className="check-circle">
            <Icon name="check" size={14} />
          </span>
          <div>
            <strong>Updated : {formatTime(result.time)}</strong>
            <span>{formatDate(date)}</span>
          </div>
        </div>
      ) : (
        <p className="waiting-copy">
          {nextTime
            ? `${formatTime(nextTime)} ထွက်ဂဏန်းကို စောင့်မျှော်ပါ`
            : "ထွက်ဂဏန်း မထုတ်ပြန်ရသေးပါ"}
        </p>
      )}
    </section>
  );
}
export function DailyGrid({ day }: { day: Day }) {
  return (
    <div className="daily-grid">
      {sortByScheduleTime(day.schedules).map((schedule) => {
        const result = day.results.find(
          (item) => item.scheduleId === schedule.id,
        );
        const content = (
          <>
            <span className="draw-time">{formatTime(schedule.time)}</span>
            <span className="draw-label">
              {schedule.label || (result ? "ထွက်ပြီး" : "မထွက်သေးပါ")}
            </span>
            <strong className="draw-number">{result?.number ?? "—"}</strong>
            {result && result.id === day.latest?.id && (
              <span className="latest-dot" aria-label="နောက်ဆုံးထွက်ဂဏန်း" />
            )}
          </>
        );
        return result ? (
          <Link
            className={`draw-card ${result.id === day.latest?.id ? "draw-latest" : ""}`}
            key={schedule.id}
            to={`/results/${result.id}`}
          >
            {content}
          </Link>
        ) : (
          <div className="draw-card draw-pending" key={schedule.id}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
export function HistoryCard({
  day,
  today,
}: {
  day: HistoryDay;
  today?: string;
}) {
  return (
    <Link className="history-card" to={`/calendar?date=${day.date}`}>
      <div className="history-card-heading">
        <span>
          <Icon name="calendar" size={15} />
          {formatDate(day.date)}
          {today === day.date && <em>ယနေ့</em>}
        </span>
        <Icon name="next" size={17} />
      </div>
      <div className="history-numbers">
        {sortByScheduleTime(day.results).map((result) => (
          <div key={result.id}>
            <strong>{result.number}</strong>
            <span>{formatTime(result.time).replace(":00", "")}</span>
          </div>
        ))}
      </div>
    </Link>
  );
}
