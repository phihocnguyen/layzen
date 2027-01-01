import { findChat } from '../cinema/chat';
import { createCinema, playerContainer } from '../cinema/cinema';
import { getCinemaSettings } from '../storage/cinemaSettings';
import { findPlayer } from './video';

// Players on slow sites can take a while to appear.
const AUTO_WAIT_MS = 10000;

const cinema = createCinema();

export const isCinemaActive = cinema.isActive;
export const exitCinema = cinema.exit;

export async function enterCinema(waitMs?: number): Promise<void> {
  const player = await findPlayer(waitMs);
  if (!player) throw new Error('No video found on this page.');
  // A hand-picked element is used exactly as chosen.
  const target =
    !player.manual && player.element instanceof HTMLVideoElement
      ? playerContainer(player.element)
      : player.element;
  if (!cinema.enter(target, findChat(target))) {
    throw new Error('This player cannot be shown in Cinema Mode.');
  }
}

/**
 * Starts Cinema Mode if the site is set to. Only for a script that ran before the
 * page loaded: opening the popup must not start it.
 */
export async function autoStartCinema(mayStart: () => boolean): Promise<void> {
  if (document.readyState !== 'loading' || !location.hostname) return;
  // Listened for before reading storage, as a quick page can finish loading meanwhile.
  const loaded = new Promise((done) => {
    window.addEventListener('load', done, { once: true });
  });
  if (!(await getCinemaSettings(location.hostname)).autoStart) return;
  await loaded;
  if (!mayStart()) return;
  // A page without a video is normal here.
  await enterCinema(AUTO_WAIT_MS).catch(() => undefined);
}
