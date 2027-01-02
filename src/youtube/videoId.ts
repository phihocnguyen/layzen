/** The video a YouTube address shows, or an empty string. */
export function videoId(address: string): string {
  try {
    const url = new URL(address);
    if (url.origin !== 'https://www.youtube.com') return '';
    const id =
      url.pathname === '/watch' ? url.searchParams.get('v') : /^\/shorts\/([^/]+)/.exec(url.pathname)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? id : '';
  } catch {
    return '';
  }
}
