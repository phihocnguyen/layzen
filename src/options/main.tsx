import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '../ui/tailwind.css';
import { Options } from './Options';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Dashboard root element is missing.');
}

createRoot(container).render(
  <StrictMode>
    <Options version={chrome.runtime.getManifest().version} />
  </StrictMode>,
);
