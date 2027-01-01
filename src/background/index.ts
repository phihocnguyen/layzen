import { handleInstalled } from './lifecycle';

// Listeners must be registered synchronously so Chrome can wake the worker for them.
chrome.runtime.onInstalled.addListener(handleInstalled);
