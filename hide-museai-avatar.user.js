// ==UserScript==
// @name         Hide museAI avatar
// @namespace    https://github.com/meaninglessAI-dev/hide-museai-avatar
// @version      1.2.1
// @author       meaninglessAI
// @description  Hides the Muse avatar at the top of Muse on the web.
// @homepageURL  https://github.com/meaninglessAI-dev/hide-museai-avatar
// @supportURL   https://github.com/meaninglessAI-dev/hide-museai-avatar/issues
// @downloadURL  https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @updateURL    https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @match        *://*/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(() => {
  'use strict';

  const STORAGE_KEY = 'hideMuseAiAvatar';

  let enabled = true;
  try {
    enabled = GM_getValue(STORAGE_KEY, true);
  } catch {
    enabled = localStorage.getItem(STORAGE_KEY) !== 'false';
  }

  console.info('[hide-museai-avatar] v1.2.1 running on', location.hostname);

  // Traced from the real Muse web HTML and verified in DevTools: the
  // avatar is rendered over a <div data-hatch-avatar-stage="chat-nav">
  // placeholder, and adding the hidden attribute to that tag hides the
  // avatar. Hiding only the icon element does not work -- the visible
  // avatar is tied to the stage -- so this hides the stage itself.
  // The script matches every page so domain/frame differences cannot
  // stop it running, but it only ever touches the avatar stage, which
  // only Muse pages have. No assistant name is hard-coded.
  const SELECTOR = '[data-hatch-avatar-stage]';

  if (enabled) {
    const style = document.createElement('style');
    style.textContent = `${SELECTOR} { display: none !important; }`;
    (document.head || document.documentElement).appendChild(style);
  }

  function hideStages() {
    if (!enabled) return;
    document.querySelectorAll(SELECTOR).forEach((element) => {
      if (!element.hidden) element.hidden = true;
      if (!element.classList.contains('hidden')) {
        element.classList.add('hidden');
      }
      if (element.style.display !== 'none') {
        element.style.setProperty('display', 'none', 'important');
      }
    });
  }

  hideStages();

  // The stage may be added later (SPA navigation) or have its hidden
  // attribute stripped by a re-render; watch for both.
  const observer = new MutationObserver(hideStages);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'class', 'style'],
  });

  window.setInterval(hideStages, 1000);

  try {
    GM_registerMenuCommand(
      enabled ? 'Show avatar' : 'Hide avatar',
      () => {
        enabled = !enabled;
        try {
          GM_setValue(STORAGE_KEY, enabled);
        } catch {
          localStorage.setItem(STORAGE_KEY, String(enabled));
        }
        window.location.reload();
      },
    );
  } catch {
    // The menu command is optional; hiding still works without it.
  }
})();
