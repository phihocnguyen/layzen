import { describe, expect, it } from 'vitest';

import { isPermitted, siteOf } from '../src/protect/sameSite';

const page = new URL('https://www.films.co.uk/watch');

describe('siteOf', () => {
  it('keeps the registrable part', () => {
    expect(siteOf('a.b.example.com')).toBe('example.com');
    expect(siteOf('www.films.co.uk')).toBe('films.co.uk');
    expect(siteOf('127.0.0.1')).toBe('127.0.0.1');
  });
});

describe('isPermitted', () => {
  it.each(['/next', 'https://cdn.films.co.uk/x', 'https://accounts.login.test/in'])(
    'permits %s',
    (url) => {
      expect(isPermitted(url, page, ['login.test'])).toBe(true);
    },
  );

  it.each([
    'https://ads.test/',
    'https://other.co.uk/',
    'about:blank',
    'javascript:void(0)',
    'data:text/html,x',
    'http://[bad',
  ])('refuses %s', (url) => {
    expect(isPermitted(url, page, [])).toBe(false);
  });
});
