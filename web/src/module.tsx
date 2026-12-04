import { AppPlugin } from "@grafana/data";

import { App } from "./App";
import appCss from "./App.css?inline";

if (!document.getElementById("data-studio-app-style")) {
  const styles = document.createElement("style");
  styles.id = "data-studio-app-style";
  styles.textContent = appCss;
  document.head.append(styles);
}

export const plugin = new AppPlugin().setRootPage(App);
