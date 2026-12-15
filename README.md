# Hide museAI Avatar

A small Tampermonkey userscript that hides the Muse avatar icon at the top of
Muse on the web, keeping the name/status pill visible.

It targets the avatar stage element traced from the real page HTML,
`[data-hatch-avatar-stage]`, and hides it three ways at once: a CSS
`display: none !important` rule, the `hidden` attribute, and Tailwind's
`hidden` class. A MutationObserver re-applies this if the app re-renders.

This is a local browser tweak only. It does not change your Muse account,
the mobile app, or how the assistant works.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
   On newer Chrome versions, also enable **Allow user scripts** under
   `chrome://extensions` → Tampermonkey → Details, or no userscript runs.
2. Open the
   [raw userscript](https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js).
3. Tampermonkey should show an install prompt. Confirm the installation.
4. Refresh Muse.

## Notes

- The script matches every page, but only ever touches the Muse avatar
  stage (`[data-hatch-avatar-stage]`) and the avatar icon overlaid on it.
- The assistant's name is read from the page, never hard-coded, and the
  name/status pill is left visible; only the icon is hidden.
- To bring the icon back, use the Tampermonkey menu command
  **Show avatar icon**, or disable the script and refresh.
- A future Muse UI update may rename the stage attribute.
