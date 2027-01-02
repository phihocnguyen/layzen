import { createListener } from '../shared/messaging';
import { DARK_PREFIX } from '../storage/darkMode';
import { PROTECT_PREFIX } from '../storage/protection';
import { PROFILE_PREFIX } from '../storage/profiles';
import { ADBLOCK_KEY } from '../storage/adblock';
import { setRemoval, syncAdblock } from './adblock';
import { syncRegistration } from './autoApply';
import {
  captionEvent,
  captionMoved,
  captionTabClosed,
  captionTabLoaded,
  resetCaption,
  setCaption,
} from './caption';
import { handleCommand } from './commands';
import { defineWord } from './dictionary';
import { connectPage } from './connectPage';
import { hideAdverts } from './hiding';
import { injectEditor, injectGuard } from './inject';
import { handleInstalled } from './lifecycle';
import { listSets, saveWord } from './vocabulary';
import { translateLine } from './youtube';

const sync = () => void syncRegistration();

// Listeners must be registered synchronously so Chrome can wake the worker for them.
chrome.runtime.onInstalled.addListener(handleInstalled);
chrome.runtime.onStartup.addListener(sync);
chrome.runtime.onStartup.addListener(() => void syncAdblock());
chrome.runtime.onMessage.addListener(createListener('page/connect', connectPage));
chrome.runtime.onMessage.addListener(createListener('protect/guard', injectGuard));
chrome.runtime.onMessage.addListener(createListener('editor/load', injectEditor));
chrome.runtime.onMessage.addListener(createListener('adblock/hide', hideAdverts));
chrome.runtime.onMessage.addListener(createListener('adblock/set', setRemoval));
chrome.runtime.onMessage.addListener(createListener('caption/set', setCaption));
chrome.runtime.onMessage.addListener(createListener('caption/event', captionEvent));
chrome.runtime.onMessage.addListener(createListener('dictionary/lookup', defineWord));
chrome.runtime.onMessage.addListener(createListener('caption/moved', captionMoved));
chrome.runtime.onMessage.addListener(createListener('caption/translate', translateLine));
chrome.runtime.onMessage.addListener(createListener('vocabulary/sets', listSets));
chrome.runtime.onMessage.addListener(createListener('vocabulary/add', saveWord));
chrome.tabs.onRemoved.addListener((tabId) => void captionTabClosed(tabId));
chrome.tabs.onUpdated.addListener((tabId, { status }) => {
  if (status === 'complete') void captionTabLoaded(tabId);
});
chrome.runtime.onStartup.addListener(() => void resetCaption());
chrome.runtime.onInstalled.addListener(() => void resetCaption());
chrome.commands.onCommand.addListener((command, tab) => void handleCommand(command, tab));
// The popup may close while Chrome asks for access, so the grant is handled here.
chrome.permissions.onAdded.addListener(sync);
chrome.permissions.onRemoved.addListener(sync);
chrome.storage.local.onChanged.addListener((changes) => {
  if (ADBLOCK_KEY in changes) {
    void syncAdblock();
    sync();
  }
  const relevant = [PROFILE_PREFIX, PROTECT_PREFIX, DARK_PREFIX];
  if (Object.keys(changes).some((key) => relevant.some((prefix) => key.startsWith(prefix)))) sync();
});
