import { sendToTab, type VideoState } from '../shared/messaging';
import type { VideoControls } from './VideoStatus';

export function videoControls(tabId: number): VideoControls {
  const ask = async (type: 'video/detect' | 'video/forget'): Promise<VideoState | null> => {
    const result = await sendToTab(tabId, type, null);
    return result.ok ? result.data : null;
  };
  return {
    detect: () => ask('video/detect'),
    forget: () => ask('video/forget'),
    pick: () => {
      void sendToTab(tabId, 'video/pick', null).then(() => {
        window.close();
      });
    },
  };
}
