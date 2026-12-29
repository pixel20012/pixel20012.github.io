// static/js/page-loader.js
//
// Shows the heptagon loading icon when the next page is slow to arrive. Quick
// page changes never show it, so it doesn't flicker.

const SHOW_AFTER = 250; // ms of waiting before the icon appears
const GIVE_UP_AFTER = 15000; // the visitor probably pressed Stop

const loader = document.querySelector('[data-page-loader]');
let timers = [];

function hide() {
  timers.forEach(clearTimeout);
  timers = [];
  loader.hidden = true;
}

if (loader) {
  window.addEventListener('beforeunload', () => {
    hide();
    timers = [
      setTimeout(() => { loader.hidden = false; }, SHOW_AFTER),
      setTimeout(hide, GIVE_UP_AFTER),
    ];
  });
  // Coming back with the Back button can restore this page as it was left.
  window.addEventListener('pageshow', hide);
}
