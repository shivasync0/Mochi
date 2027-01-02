import { restoreCatalog } from "./registry";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

restoreCatalog()
  .catch(console.error)
  .finally(() =>
    ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    ),
  );
