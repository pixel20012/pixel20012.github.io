import * as THREE from 'three';
import { createStage, supportsWebGL } from '/js/three-stage.js';
 
const container = document.getElementById('three-test-stage');
 
if (container && supportsWebGL()) {
  const stage = createStage(container);
 
  // Wireframe icosahedron in the same green as the archive-rail readout
  // (rgba(140, 255, 155, ...) in style.css) so it doesn't look out of place.
  const geometry = new THREE.IcosahedronGeometry(110, 0);
  const material = new THREE.MeshBasicMaterial({
    color: 0x8cff9b,
    wireframe: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  stage.scene.add(mesh);
 
  stage.onUpdate((delta) => {
    mesh.rotation.x += delta * 0.3;
    mesh.rotation.y += delta * 0.45;
  });
 
  stage.start();
} else if (container) {
  // No WebGL — leave a quiet note instead of an empty box.
  container.textContent = '[ 3D preview unavailable in this browser ]';
}
 