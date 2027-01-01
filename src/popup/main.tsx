import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { sendToBackground } from '../shared/messaging';
import '../ui/tailwind.css';
import { allSitesAccess, siteAccess, youtubeAccess } from './autoApplyAccess';
import { connectActiveTab, removeBanners, setCinema, setEditing } from './connectActiveTab';
import { Popup } from './Popup';
import { videoControls } from './videoControls';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Popup root element is missing.');
}

createRoot(container).render(
  <StrictMode>
    <Popup
      version={chrome.runtime.getManifest().version}
      connect={connectActiveTab}
      setEditing={setEditing}
      videoControls={videoControls}
      siteAccess={siteAccess}
      allSites={allSitesAccess}
      youtubeAccess={youtubeAccess}
      setCaption={(tabId, on, language) =>
        sendToBackground('caption/set', { tabId, on, language })
      }
      setRemoval={(tabId, hostname, scope, on) =>
        sendToBackground('adblock/set', { tabId, hostname, scope, on })
      }
      removeBanners={removeBanners}
      setCinema={setCinema}
      onPageChanged={() => {
        window.close();
      }}
      onOpenDashboard={() => {
        void chrome.runtime.openOptionsPage();
      }}
    />
  </StrictMode>,
);
