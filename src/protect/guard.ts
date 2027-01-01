// Runs in the page's own world, so it can stand in front of window.open and see
// navigations the page starts by itself. It has no extension APIs: the content
// script speaks to it through attributes on the root element, and it answers
// with events. This deters ordinary pop-up scripts; it is not a sandbox.
import { isPermitted } from './sameSite';

interface NavigateEvent extends Event {
  userInitiated: boolean;
  formData: FormData | null;
  destination: { url: string };
}

declare global {
  interface Window {
    layzenGuard?: boolean;
  }
}

function install(): void {
  const root = () => document.documentElement;
  const active = () => root().getAttribute('data-layzen-guard') !== 'off';
  const blocks = (url: string) =>
    active() &&
    !isPermitted(url, new URL(location.href), root().getAttribute('data-layzen-allow')?.split(',') ?? []);
  const report = (url: string) => {
    window.dispatchEvent(new CustomEvent('layzen-blocked', { detail: url.slice(0, 2000) }));
  };

  const open = window.open.bind(window);
  window.open = (url, target, features) => {
    const address = String(url ?? 'about:blank');
    // Reusing this window is a navigation, which is judged below.
    if (target === '_self' || target === '_top' || target === '_parent' || !blocks(address)) {
      return open(url, target, features);
    }
    report(address);
    return null;
  };

  // Links that a script clicks for the user.
  const follows = (link: HTMLAnchorElement) => link.target === '_blank' && blocks(link.href);
  const click = (link: HTMLAnchorElement) => {
    HTMLElement.prototype.click.call(link);
  };
  HTMLAnchorElement.prototype.click = function () {
    if (follows(this)) report(this.href);
    else click(this);
  };
  window.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (event.isTrusted || !link || !follows(link)) return;
      event.preventDefault();
      report(link.href);
    },
    true,
  );

  // Redirects and other navigations the user did not ask for. Posted forms are
  // left alone, as sign-in and payment pages submit them from script.
  const { navigation } = window as unknown as { navigation?: EventTarget };
  navigation?.addEventListener('navigate', (event) => {
    const { userInitiated, formData, destination, cancelable } = event as NavigateEvent;
    if (userInitiated || formData || !cancelable || !blocks(destination.url)) return;
    event.preventDefault();
    report(destination.url);
  });
}

if (!window.layzenGuard) {
  window.layzenGuard = true;
  install();
}
