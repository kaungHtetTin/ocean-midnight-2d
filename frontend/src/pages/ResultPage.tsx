import { Link, useParams } from "react-router-dom";
import { useRemote } from "../lib/useRemote";
import { DATA_REFRESH_SECONDS } from "../lib/config";
import type { Day, DrawResult } from "../lib/types";
import { formatTime } from "../lib/date";
import { Icon } from "../components/Icon";
import { ResultHero } from "../components/Results";
import { SavePhoto } from "../components/SavePhoto";
import { ErrorNotice, Loading } from "../components/States";
import { Mascot } from "../components/Brand";

export function ResultPage() {
  const { id } = useParams();
  const remote = useRemote<{
    result: DrawResult;
    day: Day;
  }>(`results/${id}`, DATA_REFRESH_SECONDS);
  const { data, error, loading, refresh } = remote;
  if (loading) return <Loading />;
  if (!data)
    return <ErrorNotice message={error} retry={() => void refresh()} />;
  return (
    <>
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}
      <div className="result-time-banner">
        <Icon name="clock" size={37} />
        <div>
          <h2>{formatTime(data.result.time)}</h2>
          <p>{data.result.label || "2D ထွက်ဂဏန်း"}</p>
        </div>
        <span className="result-badge">ထွက်ပြီး</span>
      </div>
      <ResultHero result={data.result} date={data.result.date} />
      <SavePhoto date={data.result.date} />
      <Link
        className="button button-secondary button-full"
        to={`/calendar?date=${data.result.date}`}
      >
        <Icon name="calendar" size={18} />
        ဒီရက် ထွက်ဂဏန်းအားလုံး
      </Link>
      <div className="detail-mascot">
        <Mascot />
        <div className="blue-wave" />
      </div>
    </>
  );
}
