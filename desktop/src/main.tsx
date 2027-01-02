import { restoreCatalog } from "./registry";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

if (location.search === "?scenery") {
  void import("./Scenery").then(({ Scenery }) =>
    ReactDOM.createRoot(document.getElementById("root")!).render(<Scenery />),
  );
} else
  restoreCatalog()
    .catch(console.error)
    .finally(() =>
      ReactDOM.createRoot(
        document.getElementById("root") as HTMLElement,
      ).render(
        <React.StrictMode>
          <App />
        </React.StrictMode>,
      ),
    );
