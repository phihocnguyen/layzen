import { describeElement } from '../editor/describeElement';
import type { VideoState } from '../shared/messaging';
import { playerHost, waitForPlayer } from '../video/detect';

// Long enough for a player that is still loading, short enough for the popup.
const WAIT_MS = 1500;

function label(element: Element): string {
  const host = element instanceof HTMLIFrameElement ? playerHost(element) : null;
  return host ? `${describeElement(element)} (${host})` : describeElement(element);
}

export async function videoState(): Promise<VideoState> {
  const player = await waitForPlayer(WAIT_MS);
  return { found: !!player, label: player ? label(player.element) : '' };
}
