// static/js/archive-background.js
//
// Faint rotating torus knot behind the archive page content. Built on the
// createStage() bootstrap from three-stage.js - if that file isn't at
// static/js/three-stage.js in your repo, this import fails and the page
// just has no background decoration (the wheel itself is unaffected,
// since this is a separate module).
//
// Three.js is by far the heaviest thing on the site, so it is only fetched
// once the page itself is done, and not at all when the visitor's phone is set
// to save data.

const container = document.getElementById('archive-bg-stage');

async function init() {
  const [THREE, { createStage }] = await Promise.all([
    import('three'),
    import('/js/three-stage.js?v=2'),
  ]);

  // How far right of centre the knot sits, as a fraction of the visible
  // width, so it peeks out past the end of the hero title.
  const OFFSET_X = 0.23;

  const stage = createStage(container, { fov: 60, onResize: placeKnot });
  if (!stage) return; // no WebGL
  stage.camera.position.z = 700;

  // Sized to roughly match the 700-unit camera distance above - the
  // earlier (10, 3, 23, 7) version was about 13 units across, basically
  // invisible from that far away. (radius, tube, tubularSegments, radialSegments)
  const geometry = new THREE.TorusKnotGeometry(140, 38, 120, 16);
  const material = new THREE.MeshBasicMaterial({
    color: 0x8cff9b, // same green as archive-rail / webring accents
    wireframe: true,
    transparent: true,
    opacity: 0.12, // washed out, not a focal point
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'knot';
  stage.scene.add(mesh);
  placeKnot(stage.scene, stage.camera);

  // createStage() also calls this once before the knot exists.
  function placeKnot(scene, camera) {
    const knot = scene.getObjectByName('knot');
    if (!knot) return;
    const halfFov = (camera.fov * Math.PI) / 360;
    const visibleWidth = 2 * camera.position.z * Math.tan(halfFov) * camera.aspect;
    knot.position.x = visibleWidth * OFFSET_X;
  }

  stage.onUpdate((delta) => {
    mesh.rotation.x += delta * 0.05;
    mesh.rotation.y += delta * 0.08;
  });

  stage.start();
}

if (container && !navigator.connection?.saveData) {
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, { once: true });
}
