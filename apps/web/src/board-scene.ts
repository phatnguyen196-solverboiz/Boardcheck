import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ComponentObservation, ConnectionObservation } from '../../../packages/core/src/index';

export interface EstimatedBoardScene {
  setData(components: ComponentObservation[], connections: ConnectionObservation[], aspect: number): void;
  select(id: string | null): void;
  dispose(): void;
}

/** This scene displays normalized photo observations, not mechanically accurate CAD. */
export function createBoardScene(container: HTMLElement, onSelect: (id: string) => void): EstimatedBoardScene {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
  camera.position.set(76, 90, 95);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x132d34);
  renderer.domElement.setAttribute('aria-label', 'Approximate 3D board showing component positions from the photo. Select a component in the adjacent list.');
  renderer.domElement.setAttribute('role', 'img');
  container.append(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.maxPolarAngle = Math.PI / 2.06;
  controls.minDistance = 25;
  controls.maxDistance = 300;
  const content = new THREE.Group();
  scene.add(content);
  scene.add(new THREE.AmbientLight(0xffffff, 2.3));
  const keyLight = new THREE.DirectionalLight(0xd9f4eb, 3);
  keyLight.position.set(-40, 100, 40);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x78abbf, 1.7);
  fillLight.position.set(60, 20, -50);
  scene.add(fillLight);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const selectable: THREE.Mesh[] = [];
  let selectedId: string | null = null;
  let animation = 0;
  let disposed = false;
  let pointerStart = { x: 0, y: 0 };

  function clearContent(): void {
    content.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      }
    });
    content.clear();
    selectable.length = 0;
  }

  function resize(): void {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  function refreshSelection(): void {
    for (const mesh of selectable) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.emissive.setHex(mesh.userData.componentId === selectedId ? 0x6d5715 : 0x000000);
      material.emissiveIntensity = mesh.userData.componentId === selectedId ? 0.8 : 0;
    }
  }

  function setData(components: ComponentObservation[], connections: ConnectionObservation[], aspect: number): void {
    clearContent();
    const width = 90;
    const depth = width / Math.max(0.3, Math.min(aspect, 3));
    const board = new THREE.Mesh(new THREE.BoxGeometry(width, 1.5, depth), new THREE.MeshStandardMaterial({ color: 0x247963, roughness: 0.85 }));
    board.position.y = -1;
    content.add(board);
    const centers = new Map<string, THREE.Vector3>();
    for (const component of components) {
      const box = component.bounds;
      const x = (box.x + box.width / 2 - 0.5) * width;
      const z = (box.y + box.height / 2 - 0.5) * depth;
      const w = Math.max(box.width * width, 1.5);
      const d = Math.max(box.height * depth, 1.5);
      const height = component.kind === 'capacitor' ? Math.min(Math.max(w, d) * 0.8, 12) : component.kind === 'connector' ? 5 : component.kind === 'ic' ? 2.4 : 1.6;
      const componentColor = component.kind === 'resistor' ? 0xc9b694 : component.kind === 'capacitor' ? 0x41565e : component.kind === 'connector' ? 0xd5b970 : component.kind === 'unknown' ? 0x91a49c : 0x26373c;
      const geometry = component.kind === 'capacitor' && Math.abs(w - d) < Math.max(w, d) * 0.45
        ? new THREE.CylinderGeometry(Math.min(w, d) / 2, Math.min(w, d) / 2, height, 20)
        : new THREE.BoxGeometry(w, height, d);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: componentColor, roughness: 0.62, metalness: 0.12 }));
      mesh.position.set(x, height / 2, z);
      mesh.userData.componentId = component.id;
      content.add(mesh);
      selectable.push(mesh);
      centers.set(component.id, new THREE.Vector3(x, 0.08, z));
    }
    for (const connection of connections) {
      const from = centers.get(connection.fromComponentId);
      const to = centers.get(connection.toComponentId);
      if (!from || !to) continue;
      const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
      const material = connection.status === 'observed'
        ? new THREE.LineBasicMaterial({ color: 0xade9ce, transparent: true, opacity: 0.8 })
        : new THREE.LineDashedMaterial({ color: connection.status === 'inferred' ? 0xe2bb70 : 0x8ea8ac, dashSize: 1, gapSize: 0.7, transparent: true, opacity: 0.8 });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      content.add(line);
    }
    refreshSelection();
    controls.target.set(0, 0, 0);
    const distance = Math.max(width, depth) * 1.25;
    camera.position.set(distance * 0.63, distance * 0.9, distance * 0.75);
    controls.update();
    resize();
  }

  const onPointerDown = (event: PointerEvent): void => { pointerStart = { x: event.clientX, y: event.clientY }; };
  const onPointerUp = (event: PointerEvent): void => {
    if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(selectable, false)[0];
    if (hit) onSelect(String(hit.object.userData.componentId));
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  function frame(): void {
    if (disposed) return;
    controls.update();
    renderer.render(scene, camera);
    animation = requestAnimationFrame(frame);
  }
  frame();
  return {
    setData,
    select(id) { selectedId = id; refreshSelection(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(animation);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      clearContent();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
