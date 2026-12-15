import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { NativeEvents } from "./components/NativeEvents";
import App from "./App";
import { appBase, appRole } from "./lib/config";
import "@fontsource/noto-sans-myanmar/400.css";
import "@fontsource/noto-sans-myanmar/500.css";
import "@fontsource/noto-sans-myanmar/600.css";
import "@fontsource/noto-sans-myanmar/700.css";
import "./styles.css";
import "./ocean-theme.css";
// This entry point deliberately selects the router for the installed platform.
// eslint-disable-next-line react-refresh/only-export-components
const Router = appRole === "web" ? BrowserRouter : HashRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router basename={appBase}>
      <NativeEvents />
      <App />
    </Router>
  </StrictMode>,
);
