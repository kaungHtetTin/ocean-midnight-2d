import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Brand } from "./Brand";
import { LiveMoon } from "./LiveMoon";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";
import { Modal } from "./Modal";
import { useSession } from "./Session";
import { appBase, appRole } from "../lib/config";
import { AnnouncementBanner } from "./AnnouncementBanner";

const publicTabs: { to: string; name: string; icon: IconName }[] = [
  { to: "/", name: "Home", icon: "home" },
  { to: "/calendar", name: "Calendar", icon: "calendar" },
  { to: "/history", name: "History", icon: "history" },
  { to: "/settings", name: "Settings", icon: "settings" },
];
const adminTabs: { to: string; name: string; icon: IconName }[] = [
  { to: "/admin", name: "Results", icon: "edit" },
  { to: "/admin/schedules", name: "Schedules", icon: "clock" },
  { to: "/admin/settings", name: "Settings", icon: "settings" },
];

export function Layout() {
  const location = useLocation();
  const { admin } = useSession();
  const [menu, setMenu] = useState(false);
  const home = location.pathname === "/";
  const isAdmin = location.pathname.startsWith("/admin");
  const login = location.pathname === "/admin/login";
  const title =
    location.pathname === "/calendar"
      ? "Calendar"
      : location.pathname === "/history"
        ? "History"
        : location.pathname === "/settings"
          ? "Settings"
          : location.pathname.startsWith("/results/")
            ? "2D Result"
            : location.pathname === "/admin/schedules"
              ? "အချိန်ဇယားများ"
              : location.pathname === "/admin/settings"
                ? "Admin Settings"
                : login
                  ? "Admin Login"
                  : "Admin Panel";
  const tabs = isAdmin && !login ? adminTabs : publicTabs;

  return (
    <div
      className={`app-shell ${home ? "is-home" : ""} ${isAdmin ? "is-admin" : ""}`}
    >
      <a
        className="skip-link"
        href={`${appBase.replace(/\/$/, "")}${location.pathname}${location.search}#main`}
      >
        အကြောင်းအရာသို့ ကျော်ရန်
      </a>
      <header className={`app-header ${home ? "home-header" : ""}`}>
        <div className="topbar">
          {home ? (
            <button
              className="icon-button"
              aria-label="Menu ဖွင့်ရန်"
              onClick={() => setMenu(true)}
            >
              <Icon name="menu" size={23} />
            </button>
          ) : appRole === "admin" &&
            (location.pathname === "/admin" || login) ? (
            <span className="icon-button" aria-hidden="true">
              <Icon name="shield" />
            </span>
          ) : (
            <Link
              className="icon-button"
              to={
                isAdmin
                  ? location.pathname === "/admin" || login
                    ? "/"
                    : "/admin"
                  : "/"
              }
              aria-label="ပင်မစာမျက်နှာသို့"
            >
              <Icon name="back" size={23} />
            </Link>
          )}
          {home ? (
            <span className="topbar-subtitle">နေ့စဉ် 2D ထွက်ဂဏန်းများ</span>
          ) : (
            <h1>{title}</h1>
          )}
          {home ? (
            <span className="live-indicator">
              <i />
              LIVE
            </span>
          ) : appRole === "admin" ? (
            <span className="icon-button" aria-hidden="true" />
          ) : (
            <Link
              className="icon-button"
              to={isAdmin ? "/" : "/calendar"}
              aria-label={isAdmin ? "User app ကြည့်ရန်" : "Calendar ကြည့်ရန်"}
            >
              <Icon name={isAdmin ? "eye" : "calendar"} size={22} />
            </Link>
          )}
        </div>
        {home && <AnnouncementBanner />}
        {home && (
          <div className="home-brand">
            <div>
              <Brand name="Ocean Midnight" tagline="2D RESULT" />
              <p>အဆက်မပြတ် စောင့်ကြည့်လိုက်ပါ…</p>
            </div>
            <LiveMoon />
          </div>
        )}
        <div className="header-wave" aria-hidden="true" />
      </header>
      <main id="main" className={`main-content ${login ? "login-main" : ""}`}>
        <Outlet />
      </main>
      {!login && (
        <nav
          className="bottom-nav"
          aria-label={isAdmin ? "Admin navigation" : "Main navigation"}
        >
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === "/" || tab.to === "/admin"}
            >
              <span className="nav-icon">
                <Icon name={tab.icon} size={23} />
              </span>
              <span>{tab.name}</span>
            </NavLink>
          ))}
        </nav>
      )}
      {menu && (
        <Modal title="Ocean Midnight" onClose={() => setMenu(false)}>
          <div className="menu-links">
            {publicTabs.map((tab) => (
              <Link key={tab.to} to={tab.to} onClick={() => setMenu(false)}>
                <Icon name={tab.icon} />
                {tab.name}
                <Icon name="next" size={16} />
              </Link>
            ))}
            {appRole !== "user" && (
              <Link
                to={admin ? "/admin" : "/admin/login"}
                onClick={() => setMenu(false)}
              >
                <Icon name="shield" />
                Admin Panel
                <Icon name="next" size={16} />
              </Link>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
