// static/js/archive-wheel.js
//
// Rotary index-card file (Rolodex) for the archive page. Cards rotate
// around a horizontal axis (rotateX) - the "top" card is whichever one is
// currently facing the viewer. Drag is single-axis (vertical only).
//
// The cards and the timeline beside them are both rendered by Hugo from
// content/archive/, in the same order. Everything lives inside one shell
// element, and all the lookups below are scoped to that shell.
//
// The wheel's state is a single number, `position`, measured in cards:
// 0 = first (newest) entry facing front, 1.5 = halfway between the 2nd and 3rd. It is
// allowed to run past either end; wrap() brings it back round.
//
// Clicking a card's title or text opens that entry's own page. Turning the
// wheel takes a deliberate drag, the arrows, or the timeline.
//
// On phones and tablets every card turns with the same finger drag. Long ones
// don't scroll there: they fade out, and a tap anywhere on the card opens them.

import { animate, spring } from 'animejs';
import { initArchiveZoom } from './archive-zoom.js?v=2';

const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

// How far the pointer has to travel before a press counts as a drag.
// Fingers wobble more than a mouse does.
const DRAG_THRESHOLD = 6;
const TOUCH_DRAG_THRESHOLD = 12;

const DEG_PER_PIXEL = 0.5; // drag sensitivity - bigger number = lighter drag
const TOUCH_PIXELS_PER_CARD = 170; // the same thing for a finger on a phone

// Holding a finger still this long before letting go means "no flick".
const FLICK_TIMEOUT = 80; // ms

// Phones and tablets. style.css uses the same test.
const touchScreen = window.matchMedia('(hover: none) and (pointer: coarse)');

// Smallest angle between neighbouring cards. At 90deg the neighbours are
// edge-on, so only the front card shows at rest however many entries exist.
const MIN_CARD_ANGLE = 90;

// Wrap a distance in cards to the shortest way round: [-count/2, count/2)
export function wrap(distance, count) {
  const half = count / 2;
  return ((((distance + half) % count) + count) % count) - half;
}

function initArchiveWheel() {
  const shell = document.querySelector('[data-archive-wheel-shell]');
  if (!shell) return;

  const wheel = shell.querySelector('[data-archive-wheel]');
  const cards = Array.from(shell.querySelectorAll('[data-wheel-card]'));
  const counter = shell.querySelector('[data-wheel-counter]');
  const prevButton = shell.querySelector('[data-wheel-prev]');
  const nextButton = shell.querySelector('[data-wheel-next]');
  const timeline = shell.querySelector('[data-wheel-timeline]');
  const ticks = Array.from(shell.querySelectorAll('[data-wheel-tick]'));

  if (!wheel || cards.length === 0) return;

  const count = cards.length;
  const cardAngle = Math.max(360 / count, MIN_CARD_ANGLE);

  let position = 0;
  let target = 0; // where the wheel is resting or heading
  let activeIndex = -1;
  let pressed = false; // pointer is down, but might still be a click
  let dragging = false;
  let pointerId = null;
  let pressType = ''; // 'mouse', 'touch' or 'pen'
  let startY = 0;
  let startPosition = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocity = 0; // cards per ms
  let activeSpring = null;

  function render() {
    cards.forEach((card, index) => {
      const angle = wrap(position - index, count) * cardAngle;
      const frontness = (Math.cos((angle * Math.PI) / 180) + 1) / 2;

      card.style.setProperty('--angle', `${angle}deg`);
      card.style.setProperty('--frontness', frontness.toFixed(3));
      card.style.visibility = Math.abs(angle) < 90 ? 'visible' : 'hidden';
    });

    const newIndex = ((Math.round(position) % count) + count) % count;
    if (newIndex !== activeIndex) {
      activeIndex = newIndex;
      onActiveChange();
    }
  }

  function onActiveChange() {
    cards.forEach((card, index) => {
      card.inert = index !== activeIndex;
    });
    ticks.forEach((tick, index) => {
      tick.setAttribute('aria-current', String(index === activeIndex));
    });
    if (counter) {
      counter.textContent = `Entry ${activeIndex + 1} of ${count}`;
    }
    keepTickVisible();
    updateScrollable();
  }

  // Scrolls only the timeline itself, never the page.
  function keepTickVisible() {
    const tick = ticks[activeIndex];
    if (!timeline || !tick) return;
    const box = timeline.getBoundingClientRect();
    const tickBox = tick.getBoundingClientRect();
    if (tickBox.top < box.top) {
      timeline.scrollTop -= box.top - tickBox.top;
    } else if (tickBox.bottom > box.bottom) {
      timeline.scrollTop += tickBox.bottom - box.bottom;
    }
  }

  function updateScrollable() {
    const card = cards[activeIndex];
    wheel.dataset.scrollable = String(card.scrollHeight > card.clientHeight + 1);
    cards.forEach((each) => {
      const body = each.querySelector('[data-entry-body]');
      each.dataset.clipped = String(body.offsetTop + body.offsetHeight > each.clientHeight);
    });
  }

  function settleTo(newTarget) {
    activeSpring?.pause();
    target = newTarget;

    if (prefersReducedMotion) {
      position = target;
      render();
      return;
    }

    const proxy = { value: position };
    activeSpring = animate(proxy, {
      value: target,
      ease: spring({ bounce: 0.2, duration: 500 }),
      onUpdate: () => {
        position = proxy.value;
        render();
      },
    });
  }

  function step(direction) {
    settleTo(target + direction);
  }

  function goToIndex(index) {
    settleTo(target + wrap(index - target, count));
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    if (!event.isPrimary) return; // a second finger

    dragging = false;
    pressType = event.pointerType;

    // Links, scrollbars and finger-scrolling long entries aren't drags. The
    // title is a link too, but it can still be dragged.
    // On a touch screen there's nothing to scroll or select, so all of the card
    // can be dragged.
    if (!touchScreen.matches) {
      if (event.target.closest('a:not([data-entry-link]), button')) return;
      const card = cards[activeIndex];
      if (event.clientX > card.getBoundingClientRect().left + card.clientWidth) return;
      if (event.pointerType === 'touch' && wheel.dataset.scrollable === 'true') return;
    }

    activeSpring?.pause();
    pressed = true;
    pointerId = event.pointerId;

    startY = event.clientY;
    startPosition = position;
    lastY = startY;
    lastTime = performance.now();
    velocity = 0;
  }

  function onPointerMove(event) {
    if (!pressed || event.pointerId !== pointerId) return;

    if (!dragging) {
      if (event.buttons === 0) {
        // Released outside the wheel before the drag began.
        pressed = false;
        settleTo(target);
        return;
      }
      const threshold = pressType === 'touch' ? TOUCH_DRAG_THRESHOLD : DRAG_THRESHOLD;
      if (Math.abs(event.clientY - startY) < threshold) return;
      dragging = true;
      startY = event.clientY; // start turning from here, without a jump
      wheel.setPointerCapture(pointerId);
      window.getSelection()?.removeAllRanges();
      if (pressType === 'touch') {
        // The wobble before the drag isn't part of a flick.
        lastY = startY;
        lastTime = performance.now();
        return;
      }
    }

    const cardsPerPixel = touchScreen.matches
      ? 1 / TOUCH_PIXELS_PER_CARD
      : DEG_PER_PIXEL / cardAngle;
    const currentY = event.clientY;
    position = startPosition - (currentY - startY) * cardsPerPixel;
    render();

    const now = performance.now();
    const dt = now - lastTime;
    if (dt > 0) {
      velocity = (-(currentY - lastY) * cardsPerPixel) / dt;
    }
    lastY = currentY;
    lastTime = now;
  }

  function onPointerUp(event) {
    if (!pressed || event.pointerId !== pointerId) return;
    pressed = false;

    if (!dragging) {
      settleTo(target); // carry on if the press caught the wheel mid-turn
      return;
    }

    // `dragging` stays set until the next press, so onClick can tell that
    // the click which follows this release isn't a real one.
    const heldStill = pressType === 'touch' && performance.now() - lastTime > FLICK_TIMEOUT;
    const flick = event.type === 'pointercancel' || heldStill ? 0 : velocity * 120;
    settleTo(Math.round(position + flick));
  }

  // Puts a card at the front with no animation.
  function showCard(index) {
    activeSpring?.pause();
    position = target = index;
    render();
  }

  const openEntry = initArchiveZoom(cards, showCard);

  function onClick(event) {
    // detail is 0 for the keyboard's Enter, which never follows a drag.
    if (dragging && event.detail > 0) {
      event.preventDefault();
      dragging = false;
      return;
    }

    const anchor = event.target.closest('a');
    if (anchor && !anchor.matches('[data-entry-link]')) return;
    // Leave "open in new tab" clicks on the title to the browser.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const card = event.target.closest('[data-wheel-card]');
    if (!card) return;
    if (!touchScreen.matches && !event.target.closest('[data-entry-link], [data-entry-body]')) return;

    event.preventDefault();
    openEntry(card);
  }

  wheel.addEventListener('pointerdown', onPointerDown);
  wheel.addEventListener('pointermove', onPointerMove);
  wheel.addEventListener('pointerup', onPointerUp);
  wheel.addEventListener('pointercancel', onPointerUp);
  wheel.addEventListener('click', onClick);

  wheel.tabIndex = 0;
  wheel.setAttribute('role', 'group');
  wheel.setAttribute('aria-label', 'Archive entries, drag or use arrow keys to rotate');
  wheel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
  });

  prevButton?.addEventListener('click', () => step(-1));
  nextButton?.addEventListener('click', () => step(1));
  ticks.forEach((tick, index) => {
    tick.addEventListener('click', () => goToIndex(index));
  });

  // Entries also change height when their pictures or the fonts arrive.
  const sizes = new ResizeObserver(updateScrollable);
  sizes.observe(wheel);
  cards.forEach((card) => sizes.observe(card.querySelector('[data-entry-body]')));

  // /archive/#2026-05-23-first-post opens on that entry.
  const slug = decodeURIComponent(window.location.hash.slice(1));
  const linkedIndex = cards.findIndex((card) => card.dataset.entry === slug);
  if (linkedIndex > -1) {
    position = target = linkedIndex;
    shell.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  render();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initArchiveWheel, { once: true });
} else {
  initArchiveWheel();
}
