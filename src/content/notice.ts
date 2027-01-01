// A short message in the corner of the page, drawn apart from the page's styles.
const HOST_TAG = 'layzen-notice';
const SHOWN_MS = 5000;

const STYLE = `
  div { display: flex; align-items: center; gap: 10px; max-width: 360px; padding: 10px 12px;
    border-radius: 12px; border: 1px solid rgb(255 255 255 / 16%); background: #0f172a;
    color: #e2e8f0; font: 13px/18px system-ui, sans-serif; overflow-wrap: anywhere;
    box-shadow: 0 10px 30px rgb(0 0 0 / 45%); }
  button { cursor: pointer; flex: none; border: 0; border-radius: 8px; padding: 5px 10px;
    background: #2563eb; color: #fff; font: inherit; }
  button:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
`;

let timer: ReturnType<typeof setTimeout> | undefined;

export function hideNotice(): void {
  clearTimeout(timer);
  document.querySelector(HOST_TAG)?.remove();
}

export function showNotice(message: string, action?: { label: string; run: () => void }): void {
  hideNotice();
  const host = document.createElement(HOST_TAG);
  host.style.cssText =
    'all: initial !important; position: fixed !important; inset: auto 16px 16px auto !important; z-index: 2147483647 !important;';
  const style = document.createElement('style');
  style.textContent = STYLE;
  const box = document.createElement('div');
  box.setAttribute('role', 'status');
  box.append(message);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.addEventListener('click', (event) => {
      // A script on the page must not be able to press it.
      if (!event.isTrusted) return;
      hideNotice();
      action.run();
    });
    box.append(button);
  }
  host.attachShadow({ mode: 'open' }).append(style, box);
  document.documentElement.append(host);
  timer = setTimeout(hideNotice, SHOWN_MS);
}
