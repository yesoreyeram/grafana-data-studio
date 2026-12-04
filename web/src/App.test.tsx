import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("App", () => {
  it("renders the shell without enabling protected routes", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('<h1 id="page-title">Grafana Data Studio</h1>');
    expect(markup).toContain('class="data-studio-app shell"');
    expect(markup).toContain('class="status"');
    expect(markup).toContain("Protected routes are disabled");
  });

  it("scopes every stylesheet selector to the app root", () => {
    const stylesheet = readFileSync(
      new URL("./App.css", import.meta.url),
      "utf8",
    );
    const selectors = Array.from(
      stylesheet.matchAll(/([^{}]+)\s*\{/g),
      ([, selector]) => selector.trim(),
    );

    expect(selectors.length).toBeGreaterThan(0);
    for (const selectorGroup of selectors) {
      expect(
        selectorGroup.split(",").every((selector) => {
          const trimmed = selector.trim();
          return (
            trimmed === ".data-studio-app" ||
            trimmed.startsWith(".data-studio-app ") ||
            trimmed === "body.theme-dark .data-studio-app"
          );
        }),
      ).toBe(true);
    }
  });
});
