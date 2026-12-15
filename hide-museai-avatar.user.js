// ==UserScript==
// @name         Hide museAI avatar
// @namespace    https://github.com/meaninglessAI-dev/hide-museai-avatar
// @version      1.2.0
// @author       meaninglessAI
// @description  Hides the Muse avatar icon at the top of Muse on the web, keeping the name/status pill visible.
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

  console.info('[hide-museai-avatar] v1.2.0 running on', location.hostname);

  // Traced from the real Muse web HTML: the avatar lives in a
  // <div data-hatch-avatar-stage="chat-nav"> element whose inner avatar
  // circle and name span are wrapped in opacity-0 (a layout placeholder),
  // with the visible avatar overlaid on that stage. Adding the hidden
  // attribute to the stage tag hides the avatar (verified in DevTools).
  const style = document.createElement('style');
  style.textContent = enabled
    ? '[data-hatch-avatar-stage] .rounded-full { display: none !important; }'
    : '';
  document.documentElement.appendChild(style);

  // The assistant's name is whatever the user chose, so never hard-code
  // it: read it from the stage's name span (title attribute / text).
  function assistantName(stage) {
    const span = stage?.querySelector('span[title], span');
    return (span?.getAttribute('title') || span?.textContent || '')
      .replace(/\s+/g, ' ').trim();
  }

  // Search through open shadow roots too, where querySelector on the
  // main document cannot reach.
  function deepQueryAll(selector) {
    const roots = [document];
    for (let i = 0; i < roots.length; i += 1) {
      roots[i].querySelectorAll('*').forEach((element) => {
        if (element.shadowRoot) roots.push(element.shadowRoot);
      });
    }
    return roots.flatMap((root) => [...root.querySelectorAll(selector)]);
  }

  function hideElement(element) {
    if (!element) return;
    // Add the hidden attribute and Tailwind's hidden class directly to
    // the tag, plus inline display:none. Re-apply on every scan: the
    // app can strip these when it re-renders.
    if (!element.hidden) element.hidden = true;
    if (!element.classList.contains('hidden')) element.classList.add('hidden');
    if (element.style.display !== 'none') {
      element.style.setProperty('display', 'none', 'important');
    }
    element.dataset.museaiAvatarHidden = '1';
  }

  function isHidden(element) {
    return element.hidden || element.style.display === 'none';
  }

  function restore() {
    deepQueryAll('[data-museai-avatar-hidden]').forEach((element) => {
      element.hidden = false;
      element.classList.remove('hidden');
      element.style.removeProperty('display');
      delete element.dataset.museaiAvatarHidden;
    });
  }

  // Hide the stage, plus any avatar-sized overlay or name-pill element
  // centred on it (the visible avatar is overlaid on the stage).
  let lastStageRect = null;

  function hideStagesAndOverlays() {
    deepQueryAll('[data-hatch-avatar-stage]').forEach((stage) => {
      const name = assistantName(stage);
      // Hide the placeholder avatar circle inside the stage.
      stage.querySelectorAll('.rounded-full').forEach(hideElement);

      let rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lastStageRect = rect;
      } else if (lastStageRect) {
        rect = lastStageRect;
      } else {
        return;
      }
      const centerX = rect.left + rect.width / 2;

      deepQueryAll(
        'img, video, canvas, picture, svg, div, span, button, a, [role="img"]',
      ).forEach((element) => {
        if (stage.contains(element) || isHidden(element)) return;
        const r = element.getBoundingClientRect();
        if (r.width < 36 || r.width > 220) return;
        if (r.height < 16 || r.height > 220) return;
        if (Math.abs((r.left + r.width / 2) - centerX) > 110) return;
        if (r.top < rect.top - 60 || r.top > rect.top + 90) return;

        const attrs = [...element.attributes]
          .map((a) => `${a.name}=${a.value}`).join(' ').toLowerCase();
        const hatchAvatar = attrs.includes('hatch') && attrs.includes('avatar');
        const text = (element.textContent || '').replace(/\s+/g, ' ').trim();
        // Keep the name/status pill visible: never hide an element that
        // carries the assistant's name or any other text.
        if (text) return;
        const aspect = r.width / r.height;
        const avatarSized = r.height >= 36 && aspect >= 0.45 && aspect <= 2.2;
        const media = ['IMG', 'VIDEO', 'CANVAS', 'PICTURE', 'SVG']
          .includes(element.tagName);
        if (avatarSized && (hatchAvatar || media ||
            getComputedStyle(element).position !== 'static')) {
          hideElement(element);
        }
      });
    });

    deepQueryAll('[data-hatch-avatar]').forEach((element) => {
      if (element.getBoundingClientRect().top < 420) hideElement(element);
    });
  }

  // Fallback if the stage attribute ever changes: find the name pill
  // (exact assistant name, top-centre) and hide the avatar-sized
  // element directly above it, plus the pill itself.
  function hideByNamePill() {
    const stage = deepQueryAll('[data-hatch-avatar-stage]')[0];
    const name = assistantName(stage);
    if (!name) return;
    const pills = [];
    deepQueryAll('button, a, div, span, p').forEach((element) => {
      if (isHidden(element)) return;
      const text = (element.textContent || '').replace(/\s+/g, ' ').trim();
      if (text !== name) return;
      const rect = element.getBoundingClientRect();
      if (rect.width < 36 || rect.width > 220) return;
      if (rect.height < 16 || rect.height > 72) return;
      if (rect.top < -20 || rect.top > 320) return;
      const centerX = rect.left + rect.width / 2;
      if (Math.abs(centerX - window.innerWidth / 2) > window.innerWidth * 0.2) {
        return;
      }
      pills.push({ element, rect, centerX });
    });

    pills.forEach((pill) => {
      const sampled = new Set();
      [30, 50, 70].forEach((offset) => {
        document
          .elementsFromPoint(pill.centerX, pill.rect.top - offset)
          .forEach((element) => sampled.add(element));
      });
      const qualifying = [...sampled]
        .concat(deepQueryAll('img, video, canvas, picture, div, span, button'))
        .filter((element) => {
          if (element === pill.element || element.contains(pill.element)) {
            return false;
          }
          const r = element.getBoundingClientRect();
          if (r.width < 36 || r.width > 190) return false;
          if (r.height < 36 || r.height > 190) return false;
          const aspect = r.width / r.height;
          if (aspect < 0.5 || aspect > 2) return false;
          if (Math.abs((r.left + r.width / 2) - pill.centerX) > 90) return false;
          if (r.bottom < pill.rect.top - 90) return false;
          if (r.bottom > pill.rect.bottom + 16) return false;
          return r.top <= pill.rect.top + 24;
        })
        .sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return ra.width * ra.height - rb.width * rb.height;
        });

      // Icon only: the name/status pill itself stays visible.
      if (qualifying.length > 0) hideElement(qualifying[0]);
    });
  }

  function scan() {
    if (!enabled) {
      restore();
      return;
    }
    hideStagesAndOverlays();
    hideByNamePill();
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
    attributes: true,
    attributeFilter: ['hidden', 'class', 'style'],
  });

  window.addEventListener('resize', scheduleScan, { passive: true });
  window.setInterval(scan, 2000);
  scan();

  try {
    GM_registerMenuCommand(
      enabled ? 'Show avatar icon' : 'Hide avatar icon',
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
