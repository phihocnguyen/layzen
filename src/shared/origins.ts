/** The permission and content script match pattern for one site. */
export const originFor = (hostname: string): string => `*://${hostname}/*`;
