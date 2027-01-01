// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { createTemplateFile, readTemplateFile } from '../src/storage/templateFile';

const rule = { selector: 'p', declarations: { color: 'red' } };
const file = (templates: unknown) =>
  JSON.stringify({ format: 'layzen-templates', version: 1, templates });

describe('template files', () => {
  it('round-trips, with fresh ids and unknown fields dropped', () => {
    const text = createTemplateFile([{ id: 'x', name: 'Mine', rules: [rule] }]);
    const [read] = readTemplateFile(text);

    expect(read).toEqual({ id: expect.any(String) as string, name: 'Mine', rules: [rule] });
    expect(read?.id).not.toBe('x');
    const extra = file([{ name: 'A', script: 'alert(1)', rules: [{ ...rule, onclick: 'x' }] }]);
    expect(readTemplateFile(extra)[0]).toEqual({
      id: expect.any(String) as string,
      name: 'A',
      rules: [rule],
    });
  });

  it.each([
    ['text that is not JSON', 'nope'],
    ['another format', '{"format":"other"}'],
    ['null', 'null'],
    ['a template without a name', file([{ rules: [] }])],
    ['a null template', file([null])],
    ['too many templates', file(Array(101).fill({ name: 'a', rules: [] }))],
    ['a bad selector', file([{ name: 'a', rules: [{ ...rule, selector: 'p {' }] }])],
    ['a forbidden property', file([{ name: 'a', rules: [{ selector: 'p', declarations: { position: 'fixed' } }] }])],
    ['a loading value', file([{ name: 'a', rules: [{ selector: 'p', declarations: { color: 'url(x)' } }] }])],
    ['a prototype key', '{"format":"layzen-templates","version":1,"templates":[{"name":"a","rules":[{"selector":"p","declarations":{"__proto__":"x"}}]}]}'],
  ])('refuses %s', (_name, text) => {
    expect(() => readTemplateFile(text)).toThrow();
  });
});
