import { Link } from "react-router-dom";
import { Brand, Mascot } from "../components/Brand";
import { Icon } from "../components/Icon";
import { useSession } from "../components/Session";
import { appRole } from "../lib/config";

export function SettingsPage() {
  const { admin } = useSession();
  return (
    <>
      <div className="app-profile">
        <Mascot />
        <div>
          <h2>Ocean Midnight</h2>
          <p>Simple · Fast · Reliable</p>
        </div>
      </div>
      <div className="settings-list">
        <div>
          <span className="soft-icon">
            <Icon name="clock" />
          </span>
          <span>
            အချိန်ဇုန်<small>Myanmar Time · UTC +06:30</small>
          </span>
        </div>
        <div>
          <span className="soft-icon">
            <Icon name="download" />
          </span>
          <span>
            ထွက်စဉ်ပုံ သိမ်းဆည်းခြင်း
            <small>ထွက်ပြီးသား ဂဏန်းအားလုံးပါတဲ့ PNG ပုံ ရရှိပါမည်</small>
          </span>
        </div>
        {appRole !== "user" && (
          <Link to={admin ? "/admin" : "/admin/login"}>
            <span className="soft-icon">
              <Icon name="shield" />
            </span>
            <span>
              Admin Panel<small>စီမံခန့်ခွဲသူအတွက်သာ</small>
            </span>
            <Icon name="next" size={18} />
          </Link>
        )}
      </div>
      <div className="about-brand">
        <Brand compact />
        <p>Version 1.0.4</p>
        <span>နေ့စဉ် 2D ထွက်ဂဏန်းများကို အလွယ်တကူ ကြည့်ရှုပါ။</span>
      </div>
    </>
  );
}
