// static/js/three-stage.js
//
// Shared Three.js bootstrap for pixel20012.github.io.
// Both archive-background.js and anything else you point at a container
// build on this.
//
// A stage is scoped to ONE container element, never to window. That's
// what makes it behave on a phone (orientation changes, mobile browser
// chrome resizing the viewport) and what keeps it from ever reaching
// outside its own box.
//
// Uses THREE.Timer, not THREE.Clock - Clock was deprecated in three.js
// r183. Timer needs an explicit .update(timestamp) call each frame before
// reading .getDelta(), which is why tick() below takes the rAF timestamp
// argument and passes it straight through.

import * as THREE from 'three';

const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

// Phones and tablets draw less, to spare the battery: slightly softer, and 30
// frames a second instead of up to 120.
const touchScreen = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const MAX_PIXEL_RATIO = touchScreen ? 1.5 : 2;
const MIN_FRAME_TIME = touchScreen ? 1000 / 34 : 0; // ms

export function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Create a Three.js stage scoped to `container`.
 *
 * Returns null if WebGL isn't available - callers should leave whatever
 * plain HTML fallback was already in the DOM untouched in that case.
 *
 * @param {HTMLElement} container - element the canvas mounts into. Needs
 *   an explicit height in CSS or the canvas will collapse to 0px.
 * @param {object} [options]
 * @param {number} [options.fov=50] - camera field of view in degrees
 * @param {(scene, camera, size: {width, height}) => void} [options.onResize]
 * @returns {{
 *   scene: THREE.Scene,
 *   camera: THREE.PerspectiveCamera,
 *   renderer: THREE.WebGLRenderer,
 *   container: HTMLElement,
 *   onUpdate: (cb: (deltaSeconds: number) => void) => void,
 *   start: () => void,
 *   stop: () => void,
 *   destroy: () => void,
 * } | null}
 */
export function createStage(container, options = {}) {
  if (!container) return null;
  if (!supportsWebGL()) return null;

  const { fov = 50 } = options;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 2000);
  camera.position.z = 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  container.appendChild(renderer.domElement);

  const timer = new THREE.Timer();
  timer.connect(document); // avoids a huge delta spike after a hidden tab

  const updateCallbacks = [];
  let frameId = null;

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (width === 0 || height === 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);

    options.onResize?.(scene, camera, { width, height });
    renderer.render(scene, camera); // resizing wipes the canvas
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  let lastFrame = 0;

  function tick(timestamp) {
    frameId = requestAnimationFrame(tick);
    if (timestamp - lastFrame < MIN_FRAME_TIME) return;
    lastFrame = timestamp;
    timer.update(timestamp);
    const delta = timer.getDelta();
    updateCallbacks.forEach((cb) => cb(delta));
    renderer.render(scene, camera);
  }

  function start() {
    if (frameId !== null) return; // already running

    if (prefersReducedMotion) {
      renderer.render(scene, camera); // one static frame, no animation loop
      return;
    }

    frameId = requestAnimationFrame(tick);
  }

  function stop() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
  }

  function destroy() {
    stop();
    timer.dispose();
    resizeObserver.disconnect();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    scene,
    camera,
    renderer,
    container,
    onUpdate: (cb) => updateCallbacks.push(cb),
    start,
    stop,
    destroy,
  };
}
