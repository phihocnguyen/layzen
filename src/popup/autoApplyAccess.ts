import { originFor } from '../shared/origins';
import { YOUTUBE_ORIGINS } from '../storage/adblock';

/** Reads and changes whether Layzen may access a site without being clicked. */
export interface SiteAccess {
  isAllowed: (hostname: string) => Promise<boolean>;
  /** Must be called directly from a click, or Chrome will not ask. */
  allow: (hostname: string) => Promise<boolean>;
}

/** Access to every website, which hiding adverts needs. */
export interface AllSitesAccess {
  has: () => Promise<boolean>;
  /** Must be called directly from a click, or Chrome will not ask. */
  request: () => Promise<boolean>;
}

const ALL_SITES = { origins: ['*://*/*'] };

export const allSitesAccess: AllSitesAccess = {
  has: () => chrome.permissions.contains(ALL_SITES),
  request: () => chrome.permissions.request(ALL_SITES),
};

export const youtubeAccess: AllSitesAccess = {
  has: () => chrome.permissions.contains({ origins: YOUTUBE_ORIGINS }),
  request: () => chrome.permissions.request({ origins: YOUTUBE_ORIGINS }),
};

export const siteAccess: SiteAccess = {
  isAllowed: (hostname) => chrome.permissions.contains({ origins: [originFor(hostname)] }),
  allow: (hostname) => chrome.permissions.request({ origins: [originFor(hostname)] }),
};
