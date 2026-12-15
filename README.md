# Hide museAI Avatar

A small Tampermonkey userscript that hides the Muse avatar at the top of
Muse on the web.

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
  stage (`[data-hatch-avatar-stage]`), which only Muse pages have.
- Hiding only the icon element does not work: the visible avatar is
  rendered over the stage, so the stage itself is hidden (CSS rule,
  `hidden` attribute, and `hidden` class). The name/status pill goes
  with it. No assistant name is hard-coded.
- To bring the avatar back, use the Tampermonkey menu command
  **Show avatar**, or disable the script and refresh.
- A future Muse UI update may rename the stage attribute.
