import { useSearchParams } from "react-router-dom";
import { useRemote } from "../lib/useRemote";
import { DATA_REFRESH_SECONDS } from "../lib/config";
import type { History } from "../lib/types";
import { HistoryCard } from "../components/Results";
import { Empty, ErrorNotice, Loading } from "../components/States";
import { Icon } from "../components/Icon";

export function HistoryPage() {
  const [params, setParams] = useSearchParams();
  const before = params.get("before") || "";
  const remote = useRemote<History>(
    `history${before ? `?before=${encodeURIComponent(before)}` : ""}`,
    DATA_REFRESH_SECONDS,
  );
  const { data, loading, error, refresh } = remote;
  return (
    <>
      <div className="section-heading page-intro">
        <div>
          <h2>ထွက်ဂဏန်း မှတ်တမ်း</h2>
          <p>ရက်အလိုက် ထွက်ဂဏန်းများ ပြန်ကြည့်နိုင်ပါသည်</p>
        </div>
        <span className="soft-icon">
          <Icon name="history" size={22} />
        </span>
      </div>
      {loading ? (
        <Loading />
      ) : !data ? (
        <ErrorNotice message={error} retry={() => void refresh()} />
      ) : (
        <>
          {error && (
            <ErrorNotice message={error} retry={() => void refresh()} />
          )}
          <div className="history-list">
            {data.days.map((day) => (
              <HistoryCard day={day} today={data.today} key={day.date} />
            ))}
          </div>
          {!data.days.length && (
            <Empty
              title="မှတ်တမ်း မရှိသေးပါ"
              description="ထွက်ဂဏန်းများ ထုတ်ပြန်ပြီးလျှင် ဒီနေရာမှာ ရက်အလိုက် ပြပေးပါမည်။"
              icon="history"
            />
          )}
          <div className="pagination">
            {before && (
              <button
                className="button button-secondary"
                onClick={() => setParams({})}
              >
                <Icon name="refresh" size={17} />
                နောက်ဆုံးမှတ်တမ်း
              </button>
            )}
            {data.nextCursor && (
              <button
                className="button button-primary"
                onClick={() => setParams({ before: data.nextCursor! })}
              >
                ယခင်ရက်များ
                <Icon name="next" size={17} />
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
