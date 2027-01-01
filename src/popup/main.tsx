import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { connectActiveTab } from './connectActiveTab';
import { Popup } from './Popup';
import '../ui/tailwind.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Popup root element is missing.');
}

createRoot(container).render(
  <StrictMode>
    <Popup
      version={chrome.runtime.getManifest().version}
      connect={connectActiveTab}
      onOpenDashboard={() => {
        void chrome.runtime.openOptionsPage();
      }}
    />
  </StrictMode>,
);
