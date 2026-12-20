import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
import "./v3.css";
import "./v4.css";
import { pagesBuild } from "./environment";
if (pagesBuild && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
    .catch(() => console.info("Offline shell unavailable"));
}
import "./v5.css";
