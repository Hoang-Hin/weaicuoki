/* TasteVerse — Global Continuity Layer (Part 1.1)
 * One shared scroll rhythm for the whole page:
 *  - Lenis inertia on the window, driven by a single requestAnimationFrame loop.
 *  - Every programmatic scroll (header anchors, hero cue, menu/builder jumps,
 *    Story Film chapter seeks, Field Notes tabs & deep links) is routed through
 *    lenis.scrollTo() so native smooth-scroll never fights the inertia.
 *  - Lenis pauses while any modal <dialog> is open (cart, Field Notes detail).
 *  - Native scroll events keep firing, so every existing scroll listener and
 *    every position:sticky stage (hero, Taste Lab, Story Film 520vh) is untouched.
 *  - prefers-reduced-motion: Lenis is never created; native scrolling only.
 */
(() => {
  'use strict';
  if (window.TasteVerseMotion) return;
  if (new URLSearchParams(location.search).get('view') === 'explorer') return;
  const Lenis = globalThis.Lenis;
  if (typeof Lenis !== 'function') return;

  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeScrollTo = window.scrollTo.bind(window);
  const nativeIntoView = Element.prototype.scrollIntoView;

  // Expo-out curve matching --ease-cinematic: cubic-bezier(0.22, 1, 0.36, 1).
  const easeCinematic = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const durationFor = distance => Math.min(1.6, Math.max(0.6, 0.55 + Math.abs(distance) / 3200));

  let lenis = null, frame = 0, writing = false;

  function loop(time) {
    frame = requestAnimationFrame(loop);
    lenis?.raf(time);
  }

  function create() {
    if (lenis || reduce.matches) return;
    lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,          // touch keeps native momentum (drag & drop safe)
      allowNestedScroll: true,   // cart list, dialogs, horizontal rails keep their own scroll
      autoResize: true,
      prevent: node => node.nodeType === 1 && (node.matches('dialog, .tv-cart-items, input, textarea, select') || node.hasAttribute('data-lenis-prevent'))
    });
    // Lenis moves the window through window.scrollTo; let those calls through untouched.
    const setScroll = lenis.setScroll.bind(lenis);
    lenis.setScroll = value => { writing = true; try { setScroll(value); } finally { writing = false; } };
    if (!frame) frame = requestAnimationFrame(loop);
    syncDialogs();
  }

  function destroy() {
    if (!lenis) return;
    lenis.destroy();
    lenis = null;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  /* ---------- Shared smooth scroll API ---------- */
  function scrollTo(target, { immediate = false, offset = 0, onComplete } = {}) {
    if (!lenis) {
      const behavior = immediate || reduce.matches ? 'auto' : 'smooth';
      if (typeof target === 'number') nativeScrollTo({ top: target + offset, behavior });
      else {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        el && nativeIntoView.call(el, { behavior, block: 'start' });
      }
      onComplete?.();
      return;
    }
    if (immediate) {
      lenis.scrollTo(target, { offset, immediate: true, force: true, onComplete });
      return;
    }
    const from = lenis.animatedScroll;
    let to = target;
    if (typeof target !== 'number') {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      to = el ? el.getBoundingClientRect().top + from : from;
    }
    lenis.scrollTo(target, { offset, duration: durationFor(to - from), easing: easeCinematic, force: true, onComplete });
  }

  /* ---------- Route existing programmatic scrolls through Lenis ---------- */
  function patchedWindowScroll(...args) {
    if (!lenis || writing) return nativeScrollTo(...args);
    const [a, b] = args;
    let top, behavior, left;
    if (a && typeof a === 'object') { top = a.top; left = a.left; behavior = a.behavior; }
    else { left = a; top = b; }
    if (left && Math.abs(left - window.scrollX) > 1) return nativeScrollTo(...args); // horizontal: leave native
    if (typeof top !== 'number' || !Number.isFinite(top)) return nativeScrollTo(...args);
    scrollTo(top, { immediate: behavior !== 'smooth' });
  }
  window.scrollTo = patchedWindowScroll;
  window.scroll = patchedWindowScroll;

  function inNestedScroller(el) {
    for (let n = el.parentElement; n && n !== document.body && n !== html; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX) || n.tagName === 'DIALOG') return true;
    }
    return false;
  }
  Element.prototype.scrollIntoView = function (arg) {
    if (!lenis || !this.isConnected) return nativeIntoView.call(this, arg);
    const opts = arg && typeof arg === 'object' ? arg : { block: arg === false ? 'end' : 'start' };
    if ((opts.block && opts.block !== 'start') || inNestedScroller(this)) return nativeIntoView.call(this, arg);
    scrollTo(this, { immediate: opts.behavior !== 'smooth' });
  };

  /* ---------- Same-page anchors (header nav, brand, Field Notes links) ---------- */
  document.addEventListener('click', e => {
    if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute('href');
    if (hash.length < 2 || hash === '#cart') return; // #cart is opened by the app's hashchange handler
    let target;
    try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return; }
    if (!target) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    // One frame lets React commit state set by the same click (e.g. menu → detail mode).
    requestAnimationFrame(() => scrollTo(target));
  });

  /* ---------- Modal scroll lock (cart dialog, Field Notes detail) ---------- */
  function syncDialogs() {
    if (!lenis) return;
    const open = document.querySelector('dialog[open]');
    if (open) lenis.stop(); else lenis.start();
  }
  new MutationObserver(syncDialogs).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'], childList: true });
  document.addEventListener('close', syncDialogs, true);

  /* ---------- Reduced motion & lifecycle ---------- */
  const onReduce = () => (reduce.matches ? destroy() : create());
  reduce.addEventListener ? reduce.addEventListener('change', onReduce) : reduce.addListener(onReduce);
  window.addEventListener('pagehide', e => { if (!e.persisted) destroy(); });

  create();

  window.TasteVerseMotion = {
    get lenis() { return lenis; },
    scrollTo,
    stop: () => lenis?.stop(),
    start: () => { if (!document.querySelector('dialog[open]')) lenis?.start(); },
    ease: { cinematic: easeCinematic }
  };
  window.dispatchEvent(new CustomEvent('tasteverse:motion-ready'));
})();
