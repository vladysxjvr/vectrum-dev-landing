import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/RoomEnvironment.js';
import { FontLoader } from './vendor/addons/FontLoader.js';

export async function loadFont() {
  const json = await (await fetch(new URL('./vendor/helvetiker_bold.typeface.json', import.meta.url))).json();
  return new FontLoader().parse(json);
}

export function createStage(canvas, { preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;

  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a2140, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
  key.shadow.radius = 6; key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fa8fa, 1.6); rim.position.set(-4, 3, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-4, 2, 5); scene.add(fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.28 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const stage = { renderer, scene, camera, ground, rigs: [] };

  stage.frame = (width = 1, centerY = 1.45) => {
    const dist = 4.2 * Math.max(1, width * 0.8);
    camera.position.set(0, centerY + 0.45, dist + 2.6);
    camera.lookAt(0, centerY, 0);
  };
  stage.setRigs = (rigs) => {
    stage.rigs.forEach(r => scene.remove(r.root));
    stage.rigs = rigs; rigs.forEach(r => scene.add(r.root));
  };
  stage.resize = (w, h, dpr = 1) => {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  stage.render = () => renderer.render(scene, camera);
  stage.frame();
  return stage;
}
