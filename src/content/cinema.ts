import { findChat } from '../cinema/chat';
import { createCinema, DEFAULT_DIM, playerContainer } from '../cinema/cinema';
import { findPlayer } from './video';

const cinema = createCinema();

export const isCinemaActive = cinema.isActive;
export const exitCinema = cinema.exit;

export async function enterCinema(): Promise<void> {
  const player = await findPlayer();
  if (!player) throw new Error('No video found on this page.');
  // A hand-picked element is used exactly as chosen.
  const target =
    !player.manual && player.element instanceof HTMLVideoElement
      ? playerContainer(player.element)
      : player.element;
  if (!cinema.enter(target, DEFAULT_DIM, findChat(target))) throw new Error('This player cannot be shown in Cinema Mode.');
}
