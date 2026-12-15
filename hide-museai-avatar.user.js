// ==UserScript==
// @name         Hide museAI avatar
// @namespace    https://github.com/meaninglessAI-dev/hide-museai-avatar
// @version      1.0.6
// @author       meaninglessAI
// @description  Cosmetically hides the museAI avatar and name pill at the top of Muse on the web.
// @homepageURL  https://github.com/meaninglessAI-dev/hide-museai-avatar
// @supportURL   https://github.com/meaninglessAI-dev/hide-museai-avatar/issues
// @downloadURL  https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @updateURL    https://raw.githubusercontent.com/meaninglessAI-dev/hide-museai-avatar/main/hide-museai-avatar.user.js
// @match        https://muse.ai/*
// @match        https://*.muse.ai/*
// @match        https://agent.meta.ai/*
// @match        https://meta.ai/*
// @match        https://*.meta.ai/*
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
  style.textContent = `
    .${HIDDEN_CLASS} { display: none !important; }
    ${enabled ? '[data-hatch-avatar-stage] { display: none !important; }' : ''}
  `;
  document.documentElement.appendChild(style);

  console.info('[hide-museai-avatar] v1.0.6 running on', location.hostname);

  // The avatar may live inside a shadow root, where a stylesheet injected
  // into the main document has no effect and querySelector cannot reach.
  // So: search through open shadow roots, and hide with an inline style.
  function allRoots() {
    const roots = [document];
    for (let i = 0; i < roots.length; i += 1) {
      roots[i].querySelectorAll('*').forEach((element) => {
        if (element.shadowRoot) roots.push(element.shadowRoot);
      });
    }
    return roots;
  }

  function deepQueryAll(selector) {
    return allRoots().flatMap((root) => [...root.querySelectorAll(selector)]);
  }

  function hideElement(element) {
    if (!element) return;
    if (!element.dataset.museaiAvatarHidden) {
      element.dataset.museaiAvatarHidden = '1';
    }
    // Add the hidden attribute and Tailwind's hidden class directly to the
    // tag, plus an inline display:none so no app style can override it.
    // Re-apply on every scan: the app can strip these on re-render.
    if (!element.hidden) element.hidden = true;
    if (!element.classList.contains('hidden')) element.classList.add('hidden');
    if (!element.classList.contains(HIDDEN_CLASS)) {
      element.classList.add(HIDDEN_CLASS);
    }
    if (element.style.display !== 'none') {
      element.style.setProperty('display', 'none', 'important');
    }
  }

  function isHidden(element) {
    return Boolean(element.dataset.museaiAvatarHidden) ||
      element.classList.contains(HIDDEN_CLASS);
  }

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
    if (isHidden(element)) return false;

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
    // The header avatar is a fairly large, square-ish element sitting
    // almost exactly in the horizontal centre of the chat column.
    if (Math.abs(centerX - window.innerWidth / 2) < window.innerWidth * 0.12) {
      score += 2;
    }
    if (rect.width >= 44 && rect.width <= 150 &&
        rect.height >= 44 && rect.height <= 150) {
      score += 1;
    }

    return score >= 5;
  }

  function targetToHide(element) {
    // If a matched container also contains the name pill, hiding the whole
    // container removes the avatar and the pill together.
    const text = (element.textContent || '').trim();
    if (text.includes(ASSISTANT_NAME) && text.length <= 100) {
      return element;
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

  // The name pill under the avatar: an element whose entire text is the
  // assistant's name, near the top and horizontally centred. The avatar
  // sits directly above it, so the pill is a reliable anchor even when the
  // avatar element itself carries no useful attributes.
  function findNamePills() {
    const pills = [];
    deepQueryAll('button, a, div, span, p')
      .forEach((element) => {
        if (isHidden(element)) return;
        const text = (element.textContent || '').replace(/\s+/g, ' ').trim();
        if (text !== ASSISTANT_NAME) return;
        const rect = element.getBoundingClientRect();
        if (rect.width < 36 || rect.width > 220) return;
        if (rect.height < 16 || rect.height > 72) return;
        if (rect.top < -20 || rect.top > 320) return;
        const centerX = rect.left + rect.width / 2;
        if (Math.abs(centerX - window.innerWidth / 2) > window.innerWidth * 0.2) {
          return;
        }
        // Climb to the visual pill itself (the matched node may be just
        // the text span inside it), stopping before any larger container.
        let visual = element;
        let visualRect = rect;
        while (visual.parentElement) {
          const parent = visual.parentElement;
          const parentText = (parent.textContent || '')
            .replace(/\s+/g, ' ').trim();
          if (parentText !== ASSISTANT_NAME) break;
          const parentRect = parent.getBoundingClientRect();
          if (parentRect.width > 240 || parentRect.height > 80) break;
          if (parentRect.top < -20 || parentRect.top > 320) break;
          visual = parent;
          visualRect = parentRect;
        }
        pills.push({
          element: visual,
          rect: visualRect,
          centerX: visualRect.left + visualRect.width / 2,
        });
      });
    // Keep only the smallest match at each spot (nested wrappers duplicate).
    return pills.filter((pill) => !pills.some((other) =>
      other !== pill &&
      other.element.contains(pill.element) === false &&
      pill.element.contains(other.element)));
  }

  function isAvatarAbovePill(element, pill) {
    const rect = element.getBoundingClientRect();
    if (rect.width < 36 || rect.width > 190) return false;
    if (rect.height < 36 || rect.height > 190) return false;
    const aspect = rect.width / rect.height;
    if (aspect < 0.5 || aspect > 2) return false;
    const centerX = rect.left + rect.width / 2;
    if (Math.abs(centerX - pill.centerX) > 90) return false;
    // Avatar bottom should be just above, touching, or slightly
    // overlapping the top of the name pill.
    if (rect.bottom < pill.rect.top - 90) return false;
    if (rect.bottom > pill.rect.bottom + 16) return false;
    if (rect.top > pill.rect.top + 24) return false;
    return true;
  }

  // Traced from the real page HTML: the chat column contains a
  // [data-hatch-avatar-stage="chat-nav"] element whose inner avatar circle
  // and name span are wrapped in opacity-0 -- it is only a layout
  // placeholder. The avatar you actually see is a separate overlay element
  // positioned over that stage, which is why hiding elements above the
  // name pill in the DOM did nothing visible. So: hide the stage, and hide
  // avatar-sized overlay/media elements centred on the stage.
  let lastStageRect = null;

  function hideAvatarStagesAndOverlays() {
    const stages = deepQueryAll('[data-hatch-avatar-stage]');
    stages.forEach((stage) => {
      hideElement(stage);
      let rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lastStageRect = rect;
      } else if (lastStageRect) {
        rect = lastStageRect;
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
        if (r.top < rect.top - 60 || r.top > rect.top + 130) return;

        const attrs = [...element.attributes]
          .map((a) => `${a.name}=${a.value}`).join(' ').toLowerCase();
        const hatchAvatar = attrs.includes('hatch') && attrs.includes('avatar');
        const text = (element.textContent || '').replace(/\s+/g, ' ').trim();
        const isNamePill = text === ASSISTANT_NAME && r.height <= 72;
        const aspect = r.width / r.height;
        const avatarSized = r.height >= 36 && aspect >= 0.45 && aspect <= 2.2;
        if (!hatchAvatar && !isNamePill && !avatarSized) return;

        hideElement(element);
      });

      hideElement(stage);
    });

    // Any other hatch-avatar attributed element near the top of the page.
    deepQueryAll('[data-hatch-avatar]').forEach((element) => {
      if (element.getBoundingClientRect().top < 420) hideElement(element);
    });
  }

  function restore() {
    deepQueryAll(`.${HIDDEN_CLASS}, [data-museai-avatar-hidden]`)
      .forEach((element) => {
        element.hidden = false;
        element.classList.remove('hidden');
        element.classList.remove(HIDDEN_CLASS);
        delete element.dataset.museaiAvatarHidden;
        element.style.removeProperty('display');
      });
  }

  function scan() {
    if (!enabled) {
      restore();
      return;
    }

    hideAvatarStagesAndOverlays();

    const candidates = deepQueryAll([
      'img',
      'video',
      'canvas',
      'picture',
      'svg',
      '[role="img"]',
      '[data-testid*="avatar" i]',
      '[aria-label*="avatar" i]',
      '[class*="avatar" i]',
      '[style*="background-image"]',
    ].join(','));

    const pills = findNamePills();

    // Whatever element type the avatar is rendered as, it occupies the
    // point directly above the name pill. Sample that point and hide the
    // smallest avatar-sized element in the stack there.
    pills.forEach((pill) => {
      const sampled = new Set();
      [30, 50, 70].forEach((offset) => {
        document
          .elementsFromPoint(pill.centerX, pill.rect.top - offset)
          .forEach((element) => sampled.add(element));
      });
      const qualifying = [...sampled]
        .filter((element) => isAvatarAbovePill(element, pill))
        .sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return ra.width * ra.height - rb.width * rb.height;
        });
      if (qualifying.length === 0) {
        // Fallback: any element of avatar size sitting above the pill,
        // whatever tag or styling it uses.
        qualifying.push(...deepQueryAll('div, span, button, a')
          .filter((element) =>
            element !== pill.element &&
            !element.contains(pill.element) &&
            isAvatarAbovePill(element, pill))
          .sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            return ra.width * ra.height - rb.width * rb.height;
          }));
      }
      if (qualifying.length > 0) {
        hideElement(targetToHide(qualifying[0]));
        hideElement(pill.element);
      }
    });

    candidates.forEach((candidate) => {
      const pill = pills.find((p) => isAvatarAbovePill(candidate, p));
      if (pill || looksLikeHeaderAvatar(candidate)) {
        hideElement(targetToHide(candidate));
        // Remove the name pill too, so it does not float on its own.
        if (pill) hideElement(pill.element);
      }
    });

    // If the avatar was already hidden but the pill re-rendered, the pill
    // alone still marks the header unit.
    if (pills.length > 0 &&
        deepQueryAll(`.${HIDDEN_CLASS}`).length > 0) {
      pills.forEach((pill) => hideElement(pill.element));
    }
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
