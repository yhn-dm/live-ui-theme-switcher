# Live UI Theme Switcher

A Chrome extension (Manifest V3) that lets you **preview a color palette** on any webpage. Apply the palette temporarily and revert everything with one click (Reset). Nothing is sent to a server.

## Install (development)

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `live-ui-theme-switcher` folder

The extension appears in the toolbar. For the Chrome Web Store you’ll need to add icons.

## How to use

1. Open any normal web page (http or https).
2. Click the extension icon to open the popup.
3. Pick a palette (default “Test” if you haven’t added any yet).
4. Click **Apply** — page colors are temporarily replaced by the palette.
5. Click **Reset** to restore the original look.

Some elements may not change if the site’s CSS is very specific. All changes are temporary and local to your session.

## Project structure

| Path | Role |
|------|------|
| `manifest.json` | MV3 config and permissions (storage, activeTab, scripting) |
| `service-worker.js` | Manages palettes and “applied” state per tab |
| `content/` | Injected scripts: color mapping, CSS injection, apply/reset |
| `popup/` | UI: palette list, Apply and Reset buttons |
| `shared/` | Color helpers (normalization, matching) |

## Permissions

- **storage** — Saves your palettes and which tab has a theme applied (local only).
- **activeTab** — Access to the active tab only when you open the popup and click Apply or Reset.
- **scripting** — Injects the script that applies the theme on the page.

No site-specific host permissions; no data collection. For a full test procedure and Chrome Web Store / GitHub checklists, see the verification and deliverables guide in this project.
