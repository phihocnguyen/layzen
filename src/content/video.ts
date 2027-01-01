import { describeElement } from '../editor/describeElement';
import type { VideoState } from '../shared/messaging';
import { detectPlayer } from '../video/detect';

export function videoState(): VideoState {
  const player = detectPlayer();
  return { found: !!player, label: player ? describeElement(player.element) : '' };
}
