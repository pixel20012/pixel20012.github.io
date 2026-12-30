// static/js/vpm-seal.js
//
// The scrolling heptagons on /vpm/. The scrolling itself is in vpm-page.css;
// this eases it faster while the pointer is on the card, and rests the seals
// that are off screen.

const FAST = 5;
const EASE = 0.09; // share of the remaining difference covered each frame

const scrolling = (seal) => seal.getAnimations({ subtree: true })
  .filter((animation) => animation.animationName === 'vpm-seal-scroll');

const watcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    for (const animation of target.getAnimations({ subtree: true })) {
      if (isIntersecting) animation.play();
      else animation.pause();
    }
  }
});

for (const seal of document.querySelectorAll('.vpm-seal')) {
  const area = seal.closest('.vpm-package') ?? seal;
  let rate = 1;
  let goal = 1;
  let frame = 0;

  const step = () => {
    rate += (goal - rate) * EASE;
    if (Math.abs(goal - rate) < 0.02) rate = goal;
    for (const animation of scrolling(seal)) animation.playbackRate = rate;
    frame = rate === goal ? 0 : requestAnimationFrame(step);
  };
  const aim = (next) => {
    goal = next;
    if (!frame) frame = requestAnimationFrame(step);
  };

  area.addEventListener('pointerenter', () => aim(FAST));
  area.addEventListener('pointerleave', () => aim(1));
  watcher.observe(seal);
}
