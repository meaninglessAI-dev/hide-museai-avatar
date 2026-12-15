// ==UserScript==
// @name         Hide museAI avatar
// @namespace    https://github.com/meaninglessAI-dev/hide-museai-avatar
// @version      1.0.0
// @description  Cosmetically hides the large museAI avatar at the top of Muse on the web.
// @homepageURL  https://github.com/meaninglessAI-dev/hide-museai-avatar
// @supportURL   https://github.com/meaninglessAI-dev/hide-museai-avatar/issues
// @downloadURL  https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @updateURL    https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @match        https://muse.ai/*
// @match        https://*.muse.ai/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(() => {
  'use strict';

  const ASSISTANT_NAME = 'museAI';
  const HIDDEN_CLASS = 'museai-avatar-hidden-by-userscript';
  const STORAGE_KEY = 'hideMuseAiAvatar';

  let enabled = true;
  try {
    enabled = GM_getValue(STORAGE_KEY, true);
  } catch {
    enabled = localStorage.getItem(STORAGE_KEY) !== 'false';
  }

  const style = document.createElement('style');
  style.textContent = `.${HIDDEN_CLASS} { display: none !important; }`;
  document.documentElement.appendChild(style);

  function metadataFor(element) {
    return [
      element.getAttribute?.('alt'),
      element.getAttribute?.('aria-label'),
      element.getAttribute?.('title'),
      element.getAttribute?.('data-testid'),
      element.getAttribute?.('src'),
      element.getAttribute?.('poster'),
      element.currentSrc,
      typeof element.className === 'string' ? element.className : '',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }

  function hasNearbyAssistantName(element) {
    let node = element;
    for (let depth = 0; node && depth < 6; depth += 1) {
      const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.includes(ASSISTANT_NAME) && text.length <= 100) return true;
      node = node.parentElement;
    }
    return false;
  }

  function looksLikeHeaderAvatar(element) {
    if (!(element instanceof Element)) return false;
    if (element.classList.contains(HIDDEN_CLASS)) return false;

    const rect = element.getBoundingClientRect();
    if (rect.width < 20 || rect.width > 190) return false;
    if (rect.height < 20 || rect.height > 190) return false;
    if (rect.top < -30 || rect.top > 250) return false;

    const aspect = rect.width / rect.height;
    if (aspect < 0.45 || aspect > 2.2) return false;

    const centerX = rect.left + rect.width / 2;
    const inMiddle = centerX > window.innerWidth * 0.22 &&
      centerX < window.innerWidth * 0.78;
    if (!inMiddle) return false;

    const metadata = metadataFor(element);
    const nearbyName = hasNearbyAssistantName(element);

    let score = 0;
    if (metadata.includes('avatar')) score += 5;
    if (metadata.includes('hatch')) score += 3;
    if (metadata.includes(ASSISTANT_NAME.toLowerCase())) score += 3;
    if (nearbyName) score += 4;
    if (aspect > 0.75 && aspect < 1.35) score += 1;
    if (rect.top < 170) score += 1;

    return score >= 5;
  }

  function targetToHide(element) {
    // If a matched container also contains the name, hide only its media.
    const text = (element.textContent || '').trim();
    if (text.includes(ASSISTANT_NAME)) {
      const media = element.querySelector('img, video, canvas, picture');
      if (media) return media;
    }

    // Collapse an empty wrapper that exists only to size/position the avatar.
    let target = element;
    for (let depth = 0; depth < 3; depth += 1) {
      const parent = target.parentElement;
      if (!parent || parent === document.body) break;

      const targetRect = target.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const parentText = (parent.textContent || '').trim();
      const similarSize =
        parentRect.width <= targetRect.width * 1.35 + 10 &&
        parentRect.height <= targetRect.height * 1.35 + 10;

      if (!similarSize || parentText.length > 2) break;
      target = parent;
    }
    return target;
  }

  function restore() {
    document
      .querySelectorAll(`.${HIDDEN_CLASS}`)
      .forEach((element) => element.classList.remove(HIDDEN_CLASS));
  }

  function scan() {
    if (!enabled) {
      restore();
      return;
    }

    const candidates = document.querySelectorAll([
      'img',
      'video',
      'canvas',
      'picture',
      '[role="img"]',
      '[data-testid*="avatar" i]',
      '[aria-label*="avatar" i]',
      '[class*="avatar" i]',
    ].join(','));

    candidates.forEach((candidate) => {
      if (looksLikeHeaderAvatar(candidate)) {
        targetToHide(candidate).classList.add(HIDDEN_CLASS);
      }
    });
  }

  let scanTimer;
  function scheduleScan() {
    window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(scan, 80);
  }

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  window.addEventListener('resize', scheduleScan, { passive: true });
  window.setInterval(scan, 2000);
  scan();

  try {
    GM_registerMenuCommand(
      enabled ? 'Show museAI avatar' : 'Hide museAI avatar',
      () => {
        enabled = !enabled;
        try {
          GM_setValue(STORAGE_KEY, enabled);
        } catch {
          localStorage.setItem(STORAGE_KEY, String(enabled));
        }
        if (enabled) scan();
        else restore();
        window.location.reload();
      },
    );
  } catch {
    // The menu command is optional; hiding still works without it.
  }
})();
