import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./App.css";

const root = ReactDOM.createRoot(document.getElementById("root")!);
if (import.meta.env.DEV && location.search === "?play") {
  void import("./Playroom").then(({ Playroom }) => root.render(<Playroom />));
} else if (location.search === "?scenery") {
  // Speech alone should never load a second copy of the pet or the 3D engine.
  void import("./Scenery").then(({ Scenery }) => root.render(<Scenery />));
} else {
  void Promise.all([import("./App"), import("./registry")]).then(
    async ([{ default: App }, { restoreCatalog }]) => {
      await restoreCatalog().catch(console.error);
      root.render(
        <React.StrictMode>
          <App />
        </React.StrictMode>,
      );
    },
  );
}
