import { readFileSync, readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020';
import { describe, expect, it } from 'vitest';

const directory = new URL('../contracts/v1/fixtures/', import.meta.url);
const schema = JSON.parse(
  readFileSync(new URL('../contracts/v1/resource.schema.json', import.meta.url), 'utf8')
);

// Assert the UTC calendar profile rather than treating format as annotation.
const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, validateFormats: true });
ajv.addFormat('date-time', {
  type: 'string',
  validate(value: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/.exec(value);
    if (!match) {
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
const fixtures = readdirSync(directory).filter((name) => name.endsWith('.json'));

describe('resource schema fixture parity', () => {
  it('includes positive and negative fixtures', () => {
    expect(fixtures.some((name) => name.endsWith('.valid.json'))).toBe(true);
    expect(fixtures.some((name) => name.endsWith('.invalid.json'))).toBe(true);
  });

  it.each(fixtures)('%s', (name) => {
    const valid = name.endsWith('.valid.json');
    expect(valid || name.endsWith('.invalid.json')).toBe(true);
    const value: unknown = JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
    expect(validate(value), JSON.stringify(validate.errors)).toBe(valid);
  });
});
