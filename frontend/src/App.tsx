import { Route, Routes, Link, Navigate } from "react-router-dom";
import { appRole } from "./lib/config";
import { Layout } from "./components/Layout";
import { SessionProvider, RequireAdmin } from "./components/Session";
import { TodayPage } from "./pages/TodayPage";
import { CalendarPage } from "./pages/CalendarPage";
import { HistoryPage } from "./pages/HistoryPage";
import { ResultPage } from "./pages/ResultPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminResultsPage } from "./pages/AdminResultsPage";
import { AdminSchedulesPage } from "./pages/AdminSchedulesPage";
import { AdminSettingsPage } from "./pages/AdminSettingsPage";

export default function App() {
  return (
    <SessionProvider>
      <Routes>
        <Route element={<Layout />}>
          {appRole !== "admin" && (
            <>
              <Route index element={<TodayPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="results/:id" element={<ResultPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </>
          )}
          {appRole !== "user" && (
            <>
              <Route path="admin/login" element={<AdminLoginPage />} />
              <Route element={<RequireAdmin />}>
                <Route path="admin" element={<AdminResultsPage />} />
                <Route
                  path="admin/schedules"
                  element={<AdminSchedulesPage />}
                />
                <Route path="admin/settings" element={<AdminSettingsPage />} />
              </Route>
            </>
          )}
          {appRole !== "web" && (
            <Route
              path="*"
              element={
                <Navigate to={appRole === "admin" ? "/admin" : "/"} replace />
              }
            />
          )}
          {appRole === "web" && (
            <Route
              path="*"
              element={
                <div className="empty-state">
                  <h2>စာမျက်နှာ မတွေ့ပါ။</h2>
                  <Link className="button button-primary" to="/">
                    ပင်မစာမျက်နှာသို့
                  </Link>
                </div>
              }
            />
          )}
        </Route>
      </Routes>
    </SessionProvider>
  );
}
