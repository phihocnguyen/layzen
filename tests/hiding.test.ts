import { describe, expect, it } from 'vitest';

import { convertHiding } from '../scripts/convert-filters.mjs';
import { hidingCss } from '../src/protect/hiding';

const css = (list: string, hostname: string) => hidingCss(convertHiding([list]), hostname);
const hide = (selector: string) => `${selector}{display:none!important}`;

describe('element hiding', () => {
  it('uses general rules everywhere and site rules on that site and below', () => {
    const list = '##.ad\na.test##.banner';
    expect(css(list, 'b.test')).toBe(hide('.ad'));
    expect(css(list, 'www.a.test')).toBe(`${hide('.ad')}\n${hide('.banner')}`);
  });

  it('spares the sites a rule excludes', () => {
    for (const list of ['~a.test##.ad', '##.ad\na.test#@#.ad']) {
      expect(css(list, 'a.test')).toBe('');
      expect(css(list, 'b.test')).toBe(hide('.ad'));
    }
  });

  it('keeps general rules off sites exempted from them', () => {
    const list = '##.ad\na.test##.banner\n@@||a.test^$generichide';
    expect(css(list, 'a.test')).toBe(hide('.banner'));
  });

  it.each([
    '##.a{color:red}',
    'a.test##+js(noop)',
    '##div:has-text(Ad)',
    'google.*##.ad',
    '~google.*##.ad',
    '! ##.ad',
  ])('leaves out %s', (line) => {
    expect(css(line, 'a.test')).toBe('');
  });
});
