import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { appRole } from "../lib/config";

export function NativeEvents() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const foreground = App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) window.dispatchEvent(new Event("focus"));
    });
    const back = App.addListener("backButton", () => {
      const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
      if (dialog) {
        dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
        return;
      }
      const home = appRole === "admin" ? "/admin" : "/";
      if (pathname === home || pathname === "/admin/login") void App.exitApp();
      else if (window.history.state?.idx > 0) navigate(-1);
      else navigate(home, { replace: true });
    });
    return () => {
      void foreground.then((listener) => listener.remove());
      void back.then((listener) => listener.remove());
    };
  }, [navigate, pathname]);
  return null;
}
