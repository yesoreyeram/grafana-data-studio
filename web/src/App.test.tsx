import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { App, nextStep, previousStep } from "./App";

describe("fixture navigation", () => {
  it("advances through all seven stages and restarts", () => {
    let step = 0;
    for (let expected = 1; expected < 7; expected++) {
      step = nextStep(step);
      expect(step).toBe(expected);
    }
    expect(nextStep(step)).toBe(0);
  });

  it("moves backward without leaving the first stage", () => {
    let step = 6;
    for (let expected = 5; expected >= 0; expected--) {
      step = previousStep(step);
      expect(step).toBe(expected);
    }
    expect(previousStep(step)).toBe(0);
  });
});

describe("App", () => {
  it("renders the shell without enabling protected routes", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('<h1 id="page-title">Grafana Data Studio</h1>');
    expect(markup).toContain('class="data-studio-app shell"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain("Protected routes are disabled");
  });

  it("starts at Connect with backward navigation disabled and explicit simulation boundaries", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain("Step 1 of 7: Connect");
    expect(markup).toContain("Example orders API");
    expect(markup).toContain('<button type="button" disabled="">Back</button>');
    expect(markup).toContain('<button type="button">Next</button>');
    expect(markup).toContain("No network requests");
    expect(markup).toContain(
      "Management and execution permissions are not granted",
    );
  });

  it("provides named landmarks and a live workflow status", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('aria-labelledby="page-title"');
    expect(markup).toContain('aria-labelledby="workflow-title"');
    expect(markup).toContain('<h2 id="workflow-title">Connect</h2>');
    expect(markup).toContain('role="status"');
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
      // Media queries group rules; their nested selectors are checked separately.
      if (/^@media\s+\([^{}]+\)$/.test(selectorGroup)) {
        continue;
      }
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
