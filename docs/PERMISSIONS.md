# Permissions

| Permission | Used for |
| --- | --- |
| `activeTab` | Working on the current tab after you click the Layzen icon or press its shortcut |
| `declarativeNetRequest` | Blocking requests for adverts with the rules shipped in Layzen, when advert blocking is on |
| `scripting` | Adding Layzen's scripts to that tab, and to sites you allowed |
| `storage` | Saving your layouts and settings in the browser |
| Site access (optional, `*://*/*`) | Asked for one site at a time, so your changes, dark mode and protection apply when that site loads; advert removal asks for all sites at once, and on YouTube removes the advert list from the player’s data |

Layzen has no required host permissions: installing it gives it access to no
website. Chrome shows a prompt for each site you allow, and you can take access
back from the popup or from `chrome://extensions`.

## Justifications for the Chrome Web Store

- **Single purpose:** customize how websites look and behave for the person using them.
- **activeTab:** needed to change the page the user chose by clicking the icon.
- **declarativeNetRequest:** needed to block advert requests. The rules are part of the package.
- **scripting:** needed to add the editor, Cinema Mode, dark mode and protection to that page.
- **storage:** needed to keep layouts and settings locally.
- **Optional host permission:** requested per site, only when the user turns on
  automatic layouts, dark mode or protection for it. The broad pattern is declared because
  the user may choose any website.
- **Remote code:** none. All code ships in the package.
