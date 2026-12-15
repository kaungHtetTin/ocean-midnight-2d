import { useRemote } from "../lib/useRemote";
import { DATA_REFRESH_SECONDS } from "../lib/config";
import type { Day } from "../lib/types";
import { formatDate } from "../lib/date";
import {
  ResultHero,
  DailyGrid,
  useMarketTicker,
} from "../components/Results";
import { Icon } from "../components/Icon";
import { HomeSavePhoto } from "../components/HomeSavePhoto";
import { useHomeBoard } from "../lib/useHomeBoard";
import { ErrorNotice, Loading, Empty } from "../components/States";

export function TodayPage() {
  const remote = useRemote<Day>("results", DATA_REFRESH_SECONDS);
  const { data: day, loading, error, refresh } = remote;
  const board = useHomeBoard(day, remote.updatedAt);
  const marketValues = useMarketTicker(board.result?.number, board.mode === "random");
  if (loading) return <Loading />;
  if (!day) return <ErrorNotice message={error} retry={() => void refresh()} />;
  return (
    <>
      <div className="today-dateline">
        <span>
          <Icon name="calendar" size={15} />
          {formatDate(day.date)}
        </span>
        <span>Myanmar Time</span>
      </div>
      {error && (
        <ErrorNotice
          message={`Update မရသေးပါ။ ${error}`}
          retry={() => void refresh()}
        />
      )}
      <ResultHero
        result={board.result}
        date={day.date}
        nextTime={board.nextTime}
        marketValues={board.mode === "waiting" ? undefined : marketValues}
      />
      <div className="section-heading">
        <h2>
          <Icon name="clock" size={19} />
          Daily Results
        </h2>
        <span>
          {day.results.length} / {day.schedules.length} ကြိမ်
        </span>
      </div>
      {day.schedules.length ? (
        <DailyGrid day={day} />
      ) : (
        <Empty
          title="အချိန်ဇယား မရှိသေးပါ"
          description="အချိန်ဇယား ထည့်ပြီးလျှင် ဒီနေရာမှာ ပြပေးပါမည်။"
          icon="clock"
        />
      )}
      <HomeSavePhoto date={day.date} disabled={!day.results.length} />
    </>
  );
}
