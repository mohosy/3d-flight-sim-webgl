import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

const canvas = document.getElementById("scene");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start-btn");

const hudSpeed = document.getElementById("hud-speed");
const hudAltitude = document.getElementById("hud-altitude");
const hudHeading = document.getElementById("hud-heading");
const hudThrottle = document.getElementById("hud-throttle");

const state = {
  speed: 32,
  throttle: 0.5,
  pitch: 0,
  roll: 0,
  yaw: 0,
  position: new THREE.Vector3(0, 35, 0),
  velocity: new THREE.Vector3(0, 0, -1),
  controls: {
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttle: 0,
    autolevel: false
  }
};

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0b1020, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);

const ambient = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 1.1);
sun.position.set(40, 120, 50);
scene.add(sun);

const world = buildWorld();
scene.add(world.group);

const plane = buildPlane();
scene.add(plane.group);

const clock = new THREE.Clock();

function buildWorld() {
  const group = new THREE.Group();

  const skyGeo = new THREE.SphereGeometry(900, 32, 32);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    side: THREE.BackSide
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  group.add(sky);

  const terrainGeo = new THREE.PlaneGeometry(800, 800, 120, 120);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const height = getHeight(x, z);
    pos.setY(i, height);
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x0b5d3f,
    roughness: 0.9,
    metalness: 0.05
  });

  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  group.add(terrain);

  const grid = new THREE.GridHelper(800, 40, 0x1e293b, 0x1e293b);
  grid.material.transparent = true;
  grid.material.opacity = 0.3;
  group.add(grid);

  return { group, terrain };
}

function buildPlane() {
  const group = new THREE.Group();

  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.9, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.4, roughness: 0.3 })
  );
  fuselage.rotation.z = Math.PI / 2;

  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(7, 0.2, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.2, roughness: 0.6 })
  );

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.2, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.2, roughness: 0.6 })
  );
  tail.position.set(-2.6, 0.2, 0);

  const fin = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 1.1, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.2, roughness: 0.5 })
  );
  fin.position.set(-2.9, 0.7, 0);

  group.add(fuselage, wing, tail, fin);
  group.position.copy(state.position);

  return { group };
}

function getHeight(x, z) {
  const ridge = Math.sin(x * 0.01) * 6 + Math.cos(z * 0.01) * 6;
  const noise = Math.sin((x + z) * 0.02) * 2;
  return ridge + noise;
}

function update(delta) {
  const { controls } = state;

  const throttleChange = controls.throttle * delta * 0.3;
  state.throttle = clamp(state.throttle + throttleChange, 0, 1);

  const targetPitch = controls.pitch * 0.8;
  const targetRoll = controls.roll * 1.2;
  const targetYaw = controls.yaw * 0.6;

  state.pitch = lerp(state.pitch, targetPitch, 0.05);
  state.roll = lerp(state.roll, targetRoll, 0.05);
  state.yaw = lerp(state.yaw, targetYaw, 0.05);

  if (controls.autolevel) {
    state.roll = lerp(state.roll, 0, 0.08);
    state.pitch = lerp(state.pitch, 0, 0.05);
  }

  state.speed = lerp(state.speed, 20 + state.throttle * 80, 0.03);

  const forward = new THREE.Vector3(0, 0, -1)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), state.pitch)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw)
    .applyAxisAngle(new THREE.Vector3(0, 0, 1), state.roll);

  state.velocity.copy(forward).multiplyScalar(state.speed * delta);
  state.position.add(state.velocity);
  state.position.y = Math.max(6, state.position.y + Math.sin(state.pitch) * state.speed * delta);

  plane.group.position.copy(state.position);
  plane.group.rotation.set(state.pitch, state.yaw, state.roll, "XYZ");

  const chaseOffset = new THREE.Vector3(0, 8, 18).applyEuler(new THREE.Euler(state.pitch, state.yaw, state.roll, "XYZ"));
  const cameraTarget = state.position.clone();
  camera.position.copy(state.position.clone().add(chaseOffset));
  camera.lookAt(cameraTarget);

  updateHud();
}

function updateHud() {
  hudSpeed.textContent = state.speed.toFixed(1) + " m/s";
  hudAltitude.textContent = state.position.y.toFixed(1) + " m";
  const heading = ((state.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  hudHeading.textContent = (heading * 180 / Math.PI).toFixed(0) + "°";
  hudThrottle.textContent = Math.round(state.throttle * 100) + "%";
}

function animate() {
  const delta = Math.min(clock.getDelta(), 0.033);
  update(delta);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function setupControls() {
  const pressed = new Set();

  function updateControls() {
    state.controls.pitch = pressed.has("KeyW") ? -1 : pressed.has("KeyS") ? 1 : 0;
    state.controls.roll = pressed.has("KeyA") ? -1 : pressed.has("KeyD") ? 1 : 0;
    state.controls.yaw = pressed.has("KeyQ") ? -1 : pressed.has("KeyE") ? 1 : 0;
    state.controls.throttle = pressed.has("ShiftLeft") ? 1 : pressed.has("ControlLeft") ? -1 : 0;
    state.controls.autolevel = pressed.has("Space");
  }

  window.addEventListener("keydown", (event) => {
    pressed.add(event.code);
    updateControls();
  });

  window.addEventListener("keyup", (event) => {
    pressed.delete(event.code);
    updateControls();
  });
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

startBtn.addEventListener("click", () => {
  overlay.style.display = "none";
  setupControls();
  animate();
});

window.addEventListener("resize", resize);

camera.position.set(0, 10, 20);
camera.lookAt(0, 0, 0);
