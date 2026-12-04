import { readFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";
import Ajv from "ajv";

const root = new URL("../../", import.meta.url);
const schema = JSON.parse(
  readFileSync(
    new URL("schemas/grafana-plugin.schema.13.3.2.json", root),
    "utf8",
  ),
);
const manifest = JSON.parse(readFileSync(new URL("plugin.json", root), "utf8"));
const ajv = new Ajv({
  allErrors: true,
  strict: false,
  unicodeRegExp: false,
  validateFormats: false,
});
const validate = ajv.compile(schema);

if (!validate(manifest)) {
  process.stderr.write(`${ajv.errorsText(validate.errors)}\n`);
  process.exitCode = 1;
}

const invalidIdManifest = { ...manifest, id: "yesoreyeram-data-studio-app" };
if (validate(invalidIdManifest)) {
  process.stderr.write(
    "The Grafana plugin ID schema accepted an invalid ID.\n",
  );
  process.exitCode = 1;
}

const invalidVersionManifest = {
  ...manifest,
  info: { ...manifest.info, version: "0.1.0invalid" },
};
if (validate(invalidVersionManifest)) {
  process.stderr.write(
    "The Grafana plugin version schema accepted an invalid version.\n",
  );
  process.exitCode = 1;
}
