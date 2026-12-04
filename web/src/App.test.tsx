import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("App", () => {
  it("renders the shell without enabling protected routes", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('<h1 id="page-title">Grafana Data Studio</h1>');
    expect(markup).toContain('class="status"');
    expect(markup).toContain("Protected routes are disabled");
  });
});
