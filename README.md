# Hide museAI Avatar

A small Tampermonkey userscript that cosmetically hides the museAI avatar
and its name pill at the top of Muse on the web.

This is a local browser tweak only. It does not change your Muse account,
the mobile app, or how the assistant works.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
2. Open the
   [raw userscript](https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js).
3. Tampermonkey should show an install prompt. Confirm the installation.
4. Refresh Muse.

## Toggle

Use the Tampermonkey menu command **Show museAI avatar** or
**Hide museAI avatar**, then let the page reload.

## Notes

- The script runs only on `muse.ai`, its subdomains, and `agent.meta.ai`.
- It identifies the header avatar by its position directly above the
  assistant name pill, plus size and avatar-related attributes, rather
  than relying on one CSS class.
- A future Muse UI update may require the detection logic to be adjusted.
