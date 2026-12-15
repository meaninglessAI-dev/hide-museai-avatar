// ==UserScript==
// @name         Hide museAI avatar
// @namespace    https://github.com/meaninglessAI-dev/hide-museai-avatar
// @version      1.1.0
// @author       meaninglessAI
// @description  Hides the museAI avatar stage at the top of Muse on the web.
// @homepageURL  https://github.com/meaninglessAI-dev/hide-museai-avatar
// @supportURL   https://github.com/meaninglessAI-dev/hide-museai-avatar/issues
// @downloadURL  https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @updateURL    https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // Traced from the real Muse web HTML: the avatar lives in a
  // <div data-hatch-avatar-stage="chat-nav"> element, and adding the
  // hidden attribute to that tag hides the avatar (verified in DevTools).
  // This script does exactly that, and nothing else. It matches every
  // page so domain/frame differences cannot stop it running, but it only
  // ever touches elements with the data-hatch-avatar-stage attribute,
  // which only Muse pages have.
  const SELECTOR = '[data-hatch-avatar-stage]';

  console.info('[hide-museai-avatar] v1.1.0 running on', location.hostname);

  // CSS first: hides the stage even before/without the JS below, and
  // keeps it hidden if the app re-renders and strips attributes.
  const style = document.createElement('style');
  style.textContent = `${SELECTOR} { display: none !important; }`;
  (document.head || document.documentElement).appendChild(style);

  function hideStages() {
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

  // Belt and braces, in case mutations are missed.
  window.setInterval(hideStages, 1000);
})();
