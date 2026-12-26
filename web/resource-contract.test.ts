import { readFileSync, readdirSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";

const directory = new URL("../contracts/v1/fixtures/", import.meta.url);
const schema = JSON.parse(
  readFileSync(
    new URL("../contracts/v1/resource.schema.json", import.meta.url),
    "utf8",
  ),
);

// Assert the UTC calendar profile rather than treating format as annotation.
const ajv = new Ajv2020({
  strict: true,
  allowUnionTypes: true,
  validateFormats: true,
});
ajv.addFormat("date-time", {
  type: "string",
  validate(value: string) {
    const match =
      /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/.exec(
        value,
      );
    if (!match || match[0] !== value) {
      return false;
    }
    const [, y, m, d, h, min, s] = match;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return (
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= days[month - 1] &&
      Number(h) < 24 &&
      Number(min) < 60 &&
      Number(s) < 60
    );
  },
});
const validate = ajv.compile(schema);
const fixtures = readdirSync(directory).filter((name) =>
  name.endsWith(".json"),
);

// Node 24 exposes the original primitive token through the JSON reviver context.
function validRevisionToken(source: string): boolean {
  const match = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(source);
  if (!match) {
    return false;
  }
  const [, whole, fraction = "", exponent = "0"] = match;
  let digits = (whole + fraction).replace(/^0+/, "");
  const exp = Number(exponent);
  if (
    !digits ||
    !Number.isSafeInteger(exp) ||
    Math.abs(exp) > source.length + 16
  ) {
    return false;
  }
  const scale = exp - fraction.length;
  if (scale < 0) {
    const cut = digits.length + scale;
    if (cut <= 0 || /[^0]/.test(digits.slice(cut))) {
      return false;
    }
    digits = digits.slice(0, cut);
  } else {
    if (digits.length + scale > 16) {
      return false;
    }
    digits += "0".repeat(scale);
  }
  return (
    digits.length < 16 || (digits.length === 16 && digits <= "9007199254740991")
  );
}

// JSON.parse validates syntax first; scan tokens iteratively to retain object keys
// that the parser would otherwise silently overwrite.
function hasUniqueObjectKeys(raw: string): boolean {
  const stack: Array<Set<string> | null> = [];
  const tokens = /"(?:[^"\\]|\\[\s\S])*"|[{}[\]:,]|[^\s{}[\]:,"]+/g;
  let match: RegExpExecArray | null;
  while ((match = tokens.exec(raw)) !== null) {
    const token = match[0];
    if (token === "{") {
      stack.push(new Set<string>());
    } else if (token === "[") {
      stack.push(null);
    } else if (token === "}" || token === "]") {
      stack.pop();
    } else if (token.startsWith('"')) {
      const decoded: string = JSON.parse(token);
      if (/[\uD800-\uDFFF]/u.test(decoded)) {
        return false;
      }
      const keys = stack[stack.length - 1];
      if (keys && /^\s*:/.test(raw.slice(tokens.lastIndex))) {
        const key = decoded;
        if (keys.has(key)) {
          return false;
        }
        keys.add(key);
      }
    }
  }
  return true;
}

function validateWire(raw: string): boolean {
  if (Buffer.byteLength(raw, "utf8") > 1024 * 1024) {
    return false;
  }
  const tokens = new WeakMap<object, string>();
  let value: unknown;
  try {
    value = JSON.parse(
      raw,
      function (
        this: object,
        key: string,
        value: unknown,
        context?: { source?: string },
      ) {
        if (key === "revision" && typeof value === "number") {
          tokens.set(this, context?.source ?? "");
        }
        return value;
      },
    );
  } catch {
    return false;
  }
  return (
    hasUniqueObjectKeys(raw) &&
    typeof value === "object" &&
    value !== null &&
    validRevisionToken(tokens.get(value) ?? "") &&
    validate(value)
  );
}

describe("resource schema fixture parity", () => {
  it("asserts timestamp formats independently of fixture discovery", () => {
    const raw = readFileSync(
      new URL("malformed-timestamp.invalid.json", directory),
      "utf8",
    );
    const resource = JSON.parse(raw);
    expect(validate(resource)).toBe(false);
    expect(validate.errors?.some((error) => error.keyword === "format")).toBe(
      true,
    );
    resource.provenance.discoveredAt = "2024-02-29T23:59:59Z";
    expect(validate(resource)).toBe(true);
    resource.provenance.discoveredAt = "2024-02-29T23:59:59Z\n";
    expect(validate(resource)).toBe(false);
  });

  it("rejects malformed JSON without throwing", () => {
    for (const raw of ["", "{", "{}{}", '{"revision":}']) {
      expect(validateWire(raw)).toBe(false);
    }
  });

  it("rejects oversized wire payloads even with valid JSON whitespace", () => {
    const name = fixtures.find((entry) => entry.endsWith(".valid.json"))!;
    const raw = readFileSync(new URL(name, directory), "utf8");
    expect(validateWire(raw)).toBe(true);
    const padding = 1024 * 1024 - Buffer.byteLength(raw, "utf8");
    expect(validateWire(raw + " ".repeat(padding))).toBe(true);
    expect(validateWire(raw + " ".repeat(padding + 1))).toBe(false);
  });

  it("rejects duplicate object keys including escaped equivalents", () => {
    expect(hasUniqueObjectKeys('{"a":1,"a":2}')).toBe(false);
    expect(hasUniqueObjectKeys('{"outer":{"a":1,"a":2}}')).toBe(false);
    expect(hasUniqueObjectKeys('{"a":1,"\\u0061":2}')).toBe(false);
    expect(hasUniqueObjectKeys('[{"a":1},{"a":2}]')).toBe(true);
    expect(hasUniqueObjectKeys('{"a":"a","b":"a"}')).toBe(true);
    const name = fixtures.find((entry) => entry.endsWith(".valid.json"))!;
    const raw = readFileSync(new URL(name, directory), "utf8");
    expect(validateWire(raw.replace(/\{/, '{"revision":1,'))).toBe(false);
  });

  it("includes positive and negative fixtures", () => {
    expect(fixtures.some((name) => name.endsWith(".valid.json"))).toBe(true);
    expect(fixtures.some((name) => name.endsWith(".invalid.json"))).toBe(true);
  });

  it.each(fixtures)("%s", (name) => {
    const valid = name.endsWith(".valid.json");
    expect(valid || name.endsWith(".invalid.json")).toBe(true);
    expect(validateWire(readFileSync(new URL(name, directory), "utf8"))).toBe(
      valid,
    );
  });
});
