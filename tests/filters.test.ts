import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { convertList } from '../scripts/convert-filters.mjs';

const conditions = (text: string) => convertList(text).map((rule) => rule.condition);

describe('convertList', () => {
  it('merges rules that block whole domains under the same conditions', () => {
    expect(conditions('||a.com^\n||b.com^\n||c.com^$third-party')).toEqual([
      { requestDomains: ['a.com', 'b.com'] },
      { requestDomains: ['c.com'], domainType: 'thirdParty' },
    ]);
  });

  it('reads types and the sites a rule is for', () => {
    expect(conditions('/ads/*$script,domain=a.com|~b.a.com')).toEqual([
      {
        urlFilter: '/ads/*',
        isUrlFilterCaseSensitive: false,
        resourceTypes: ['script'],
        initiatorDomains: ['a.com'],
        excludedInitiatorDomains: ['b.a.com'],
      },
    ]);
  });

  it('ranks exceptions above blocks', () => {
    const [allow, page] = convertList('@@||a.com/ok.js$script\n@@||b.com^$document');
    expect(allow).toMatchObject({ priority: 2, action: { type: 'allow' } });
    expect(page).toMatchObject({ priority: 2, action: { type: 'allowAllRequests' } });
  });

  it.each([
    ['a comment', '! ||a.com^'],
    ['element hiding', 'a.com##.banner'],
    ['a regular expression', '/banner[0-9]+/'],
    ['a pop-up rule', '||a.com^$popup'],
    ['an unknown option', '||a.com^$csp=script-src'],
    ['only sites that cannot be written', '/ads/*$domain=google.*'],
    ['a very short pattern', '|a*'],
  ])('leaves out %s', (_name, line) => {
    expect(convertList(line)).toEqual([]);
  });

  it('stays within the rules Chrome guarantees an extension', () => {
    const total = ['easylist', 'abpvn']
      .map((name) => convertList(readFileSync(`filters/${name}.txt`, 'utf8')).length)
      .reduce((sum, count) => sum + count);
    expect(total).toBeGreaterThan(1000);
    expect(total).toBeLessThanOrEqual(30_000);
  });
});
