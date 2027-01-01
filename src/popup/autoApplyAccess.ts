import { originFor } from '../shared/origins';

/** Reads and changes whether Layzen may access a site without being clicked. */
export interface SiteAccess {
  isAllowed: (hostname: string) => Promise<boolean>;
  /** Must be called directly from a click, or Chrome will not ask. */
  allow: (hostname: string) => Promise<boolean>;
  revoke: (hostname: string) => Promise<boolean>;
}

export const siteAccess: SiteAccess = {
  isAllowed: (hostname) => chrome.permissions.contains({ origins: [originFor(hostname)] }),
  allow: (hostname) => chrome.permissions.request({ origins: [originFor(hostname)] }),
  revoke: (hostname) => chrome.permissions.remove({ origins: [originFor(hostname)] }),
};
