import { readFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";

const source = readFileSync(
  new URL("../../dist/module.js", import.meta.url),
  "utf8",
);
const dependencyList = source.match(/define\(\s*\[([^\]]*)\]/)?.[1];
const dependencies = dependencyList
  ? Array.from(dependencyList.matchAll(/["'`]([^"'`]+)["'`]/g), ([, id]) => id)
  : [];
const expectedDependencies = [
  "exports",
  "@grafana/data",
  "react",
  "react/jsx-runtime",
].sort();

if (
  JSON.stringify([...dependencies].sort()) !==
  JSON.stringify(expectedDependencies)
) {
  process.stderr.write(
    `Unexpected Grafana AMD dependencies: ${JSON.stringify(dependencies)}\n`,
  );
  process.exitCode = 1;
}
