import { generateSelector } from '../customization/selector';
import { describeElement } from '../editor/describeElement';
import type { VideoState } from '../shared/messaging';
import { forgetVideoChoice, getVideoChoice, saveVideoChoice } from '../storage/videoChoice';
import { playerHost, waitForPlayer } from '../video/detect';
import { pickPlayer } from '../video/pickPlayer';

// Long enough for a player that is still loading, short enough for the popup.
const WAIT_MS = 1500;

let cancelPick: (() => void) | null = null;

async function chosenElement(): Promise<Element | null> {
  const selector = location.hostname ? await getVideoChoice(location.hostname) : null;
  if (!selector) return null;
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

/** The player to act on: the one the user picked, or else the detected one. */
export async function findPlayer(waitMs = WAIT_MS): Promise<{ element: Element; manual: boolean } | null> {
  const chosen = await chosenElement();
  if (chosen) return { element: chosen, manual: true };
  const detected = await waitForPlayer(waitMs);
  return detected && { element: detected.element, manual: false };
}

function label(element: Element): string {
  const host = element instanceof HTMLIFrameElement ? playerHost(element) : null;
  return host ? `${describeElement(element)} (${host})` : describeElement(element);
}

export async function videoState(): Promise<VideoState> {
  const player = await findPlayer();
  return {
    found: !!player,
    label: player ? label(player.element) : '',
    manual: player?.manual ?? false,
  };
}

export function startManualPick(): null {
  cancelPick?.();
  cancelPick = pickPlayer((element) => {
    const selector = generateSelector(element);
    if (selector && location.hostname) void saveVideoChoice(location.hostname, selector);
  });
  return null;
}

export async function forgetManualPick(): Promise<VideoState> {
  await forgetVideoChoice(location.hostname);
  return videoState();
}

export function stopVideo(): void {
  cancelPick?.();
}
