// static/js/page-loader.js
//
// Loading feedback for the whole site; the looks are in static/loading.css.
//
// - Changing page: a bar along the top at once, plus the heptagon icon when the
//   next page is slow. Links are also fetched early, on hover or first touch,
//   so most pages are ready by the time they are asked for.
// - Pictures and embeds show a loading state until they arrive.

const ICON_AFTER = 250; // ms of waiting before the big icon appears
const GIVE_UP_AFTER = 15000; // the visitor probably pressed Stop
const EMBED_GIVE_UP_AFTER = 6000; // some embeds are usable long before they report "loaded"

// ---- Changing page
const loader = document.querySelector('[data-page-loader]');
const progress = document.querySelector('[data-page-progress]');
let timers = [];

function hide() {
  timers.forEach(clearTimeout);
  timers = [];
  loader.hidden = true;
  progress.hidden = true;
}

if (loader && progress) {
  const show = () => {
    hide();
    progress.hidden = false;
    timers = [
      setTimeout(() => { loader.hidden = false; }, ICON_AFTER),
      setTimeout(hide, GIVE_UP_AFTER),
    ];
  };
  window.addEventListener('beforeunload', show);

  // iPhones don't announce "beforeunload", so links there are watched directly.
  if (!('onbeforeunload' in window) || /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) {
    window.addEventListener('page-leaving', show);
    window.addEventListener('click', (event) => {
      const link = event.target.closest?.('a[href]');
      if (!link || event.defaultPrevented || link.target === '_blank' || link.download) return;
      if (link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
      show();
    });
  }
  // Coming back with the Back button can restore this page as it was left.
  window.addEventListener('pageshow', hide);
}

// The phone menu must not still be open when Back returns to this page.
window.addEventListener('pagehide', () => {
  const menu = document.getElementById('site-menu');
  if (menu?.hidePopover && menu.matches(':popover-open')) menu.hidePopover();
});

// ---- Fetching the next page early. Chrome and Edge do this from the
// speculation rules in partials/loading-head.html; this covers the others.
if (!HTMLScriptElement.supports?.('speculationrules') && !navigator.connection?.saveData) {
  const fetched = new Set([window.location.pathname]);
  const fetchEarly = (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link || link.origin !== window.location.origin) return;
    if (link.pathname.includes('.') && !link.pathname.endsWith('/')) return; // files
    if (fetched.has(link.pathname)) return;
    fetched.add(link.pathname);
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.href = link.pathname;
    document.head.append(hint);
  };
  document.addEventListener('pointerover', fetchEarly, { passive: true });
  document.addEventListener('touchstart', fetchEarly, { passive: true });
}

// ---- Pictures
document.querySelectorAll('main img').forEach((image) => {
  if (image.complete) return;
  image.classList.add('is-loading');
  const done = (event) => {
    image.classList.remove('is-loading');
    if (event.type === 'load') image.classList.add('has-loaded');
  };
  image.addEventListener('load', done, { once: true });
  image.addEventListener('error', done, { once: true });
});

// ---- Embeds
document.querySelectorAll('[data-frame-loader]').forEach((cover) => {
  const frame = cover.parentElement.querySelector('iframe');
  if (!frame) return;
  // The address is held back in the markup until here, so "load" can't be missed.
  const reveal = () => { cover.hidden = true; };
  frame.addEventListener('load', reveal, { once: true });
  cover.hidden = false;
  frame.src = frame.dataset.src;
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    setTimeout(reveal, EMBED_GIVE_UP_AFTER);
  }).observe(frame);
});
