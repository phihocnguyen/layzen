import { createListener } from '../shared/messaging';
import { connectPage } from './connectPage';
import { handleInstalled } from './lifecycle';

// Listeners must be registered synchronously so Chrome can wake the worker for them.
chrome.runtime.onInstalled.addListener(handleInstalled);
chrome.runtime.onMessage.addListener(createListener('page/connect', connectPage));
