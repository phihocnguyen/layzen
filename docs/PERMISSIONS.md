# Permissions

| Permission | Used for |
| --- | --- |
| `activeTab` | Working on the current tab after you click the Layzen icon or press its shortcut |
| `declarativeNetRequest` | Blocking requests for adverts with the rules shipped in Layzen, when advert blocking is on |
| `offscreen` | Running speech recognition for Live Caption in a hidden page of the extension |
| `tabCapture` | Listening to the tab you turn Live Caption on for. The sound stays on your computer |
| `scripting` | Adding Layzen's scripts to that tab, and to sites you allowed |
| `storage` | Saving your layouts and settings in the browser |
| Site access (optional, `*://*/*`) | Asked for one site at a time, so your changes, dark mode and protection apply when that site loads; banner removal asks for all sites at once; YouTube ad blocking asks for YouTube |

Layzen has no required host permissions: installing it gives it access to no
website. Chrome shows a prompt for each site you allow, and you can take access
back from the popup or from `chrome://extensions`.

## Justifications for the Chrome Web Store

- **Single purpose:** customize how websites look and behave for the person using them.
- **activeTab:** needed to change the page the user chose by clicking the icon.
- **declarativeNetRequest:** needed to block advert requests. The rules are part of the package.
- **offscreen:** needed to hold the tab’s audio stream and run recognition, which a service worker cannot do.
- **tabCapture:** needed to hear the video for Live Caption, only after the user turns it on.
- **scripting:** needed to add the editor, Cinema Mode, dark mode and protection to that page.
- **storage:** needed to keep layouts and settings locally.
- **Optional host permission:** requested per site, only when the user turns on
  automatic layouts, dark mode or protection for it. The broad pattern is declared because
  the user may choose any website.
- **Remote code:** none. All code ships in the package.
