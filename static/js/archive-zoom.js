// static/js/archive-zoom.js
//
// Links a wheel card to its entry page with one continuous zoom, using the
// browser's cross-document view transitions. The entry page's side is plain
// CSS (archive-zoom.css); this file names the matching card on the archive's
// side, both when leaving and when coming back.
//
// Browsers without that feature get a short zoom on the card, then the page
// changes normally.

const canZoomBetweenPages = 'onpagereveal' in window && 'CSSViewTransitionRule' in window;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function nameCard(card, on) {
  const title = card.querySelector('h2');
  card.style.viewTransitionName = on ? 'archive-entry' : '';
  // A title scrolled out of a long card would fly in from nowhere.
  title.style.viewTransitionName = on && card.scrollTop < title.offsetTop ? 'archive-entry-title' : '';
}

/**
 * @param {HTMLElement[]} cards
 * @param {(index: number) => void} showCard - puts a card at the front at once
 * @returns {(card: HTMLElement) => void} opens a card's entry page
 */
export function initArchiveZoom(cards, showCard) {
  const link = (card) => card.querySelector('[data-entry-link]');
  const indexOfUrl = (url) => {
    if (!url) return -1;
    const { origin, pathname } = new URL(url);
    return cards.findIndex((card) => {
      const entry = new URL(link(card).href);
      return entry.origin === origin && entry.pathname === pathname;
    });
  };

  function zoomCard(index, transition) {
    showCard(index);
    if (!transition) return;
    nameCard(cards[index], true);
    const clear = () => nameCard(cards[index], false);
    transition.finished.then(clear, clear);
    transition.ready.catch(() => {}); // skipped zooms (a very slow page) are fine
  }

  window.addEventListener('pageswap', (event) => {
    const index = indexOfUrl(event.activation?.entry?.url);
    if (index > -1) zoomCard(index, event.viewTransition);
  });

  window.addEventListener('pagereveal', (event) => {
    cards.forEach((card) => nameCard(card, false));
    const index = indexOfUrl(window.navigation?.activation?.from?.url);
    if (index > -1 && event.viewTransition) zoomCard(index, event.viewTransition);
  });

  let fallback = null;
  window.addEventListener('pageshow', () => fallback?.cancel());

  return function openEntry(card) {
    const { href } = link(card);
    // So Back returns to this card even when the browser reloads the page.
    window.history.replaceState(window.history.state, '', `#${card.dataset.entry}`);
    window.dispatchEvent(new Event('page-leaving')); // see page-loader.js
    if (canZoomBetweenPages || prefersReducedMotion.matches) {
      window.location.href = href;
      return;
    }
    fallback = card.closest('main').animate(
      { opacity: [1, 0], transform: ['none', 'scale(1.35)'] },
      { duration: 280, easing: 'ease-in', fill: 'forwards' }
    );
    const box = card.getBoundingClientRect();
    const main = card.closest('main');
    const mainBox = main.getBoundingClientRect();
    main.style.transformOrigin =
      `${box.left + box.width / 2 - mainBox.left}px ${box.top + box.height / 2 - mainBox.top}px`;
    fallback.finished.then(() => { window.location.href = href; }, () => {});
  };
}
