import * as THREE from 'three';
import {ToyPieceData, ToyShape} from '../types/puzzle';

export interface ToyRuntimeHandle {
  index: number;
  data: ToyPieceData;
  rootGroup: THREE.Group;
  toyGroup: THREE.Group;
  selectRing: THREE.Mesh;
  selectRingMat: THREE.MeshStandardMaterial;
  hitboxMesh: THREE.Mesh;
  errorShakeTimer: number;
  isHinted: boolean;
  isSelected: boolean;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

function buildToyMeshGroup(
  shape: ToyShape,
  colorMat: THREE.Material,
  creamMat: THREE.Material,
  metalMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();

  if (shape === 'cube') {
    const profile = createRoundedSquareShape(0.76, 0.14);
    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    bodyGeo.center();
    geometries.push(bodyGeo);

    const body = new THREE.Mesh(bodyGeo, colorMat);
    body.position.y = 0.44;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const bandGeo = new THREE.BoxGeometry(0.95, 0.14, 0.88);
    geometries.push(bandGeo);
    const band = new THREE.Mesh(bandGeo, creamMat);
    band.position.y = 0.44;
    group.add(band);

    const capGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.1, 24);
    geometries.push(capGeo);
    const cap = new THREE.Mesh(capGeo, metalMat);
    cap.position.y = 0.9;
    cap.castShadow = true;
    group.add(cap);
  } else if (shape === 'planet') {
    const sphereGeo = new THREE.SphereGeometry(0.45, 28, 24);
    geometries.push(sphereGeo);
    const sphere = new THREE.Mesh(sphereGeo, colorMat);
    sphere.position.y = 0.5;
    sphere.castShadow = true;
    sphere.receiveShadow = true;
    group.add(sphere);

    const ringGeo = new THREE.TorusGeometry(0.66, 0.075, 16, 40);
    geometries.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, creamMat);
    ring.position.y = 0.5;
    ring.rotation.x = Math.PI * 0.36;
    ring.rotation.y = Math.PI * 0.12;
    ring.castShadow = true;
    group.add(ring);

    const pinGeo = new THREE.SphereGeometry(0.11, 16, 16);
    geometries.push(pinGeo);
    const pin = new THREE.Mesh(pinGeo, metalMat);
    pin.position.y = 0.96;
    group.add(pin);
  } else if (shape === 'pyramid') {
    const pyrGeo = new THREE.CylinderGeometry(0.08, 0.6, 0.86, 4);
    geometries.push(pyrGeo);
    const pyr = new THREE.Mesh(pyrGeo, colorMat);
    pyr.position.y = 0.5;
    pyr.rotation.y = Math.PI / 4;
    pyr.castShadow = true;
    pyr.receiveShadow = true;
    group.add(pyr);

    const trimGeo = new THREE.BoxGeometry(0.9, 0.1, 0.9);
    geometries.push(trimGeo);
    const trim = new THREE.Mesh(trimGeo, creamMat);
    trim.position.y = 0.08;
    trim.castShadow = true;
    group.add(trim);

    const finialGeo = new THREE.SphereGeometry(0.13, 18, 18);
    geometries.push(finialGeo);
    const finial = new THREE.Mesh(finialGeo, metalMat);
    finial.position.y = 0.96;
    finial.castShadow = true;
    group.add(finial);
  } else if (shape === 'donut') {
    const torusGeo = new THREE.TorusGeometry(0.38, 0.19, 20, 40);
    geometries.push(torusGeo);
    const torus = new THREE.Mesh(torusGeo, colorMat);
    torus.position.y = 0.56;
    torus.castShadow = true;
    torus.receiveShadow = true;
    group.add(torus);

    const pearlGeo = new THREE.SphereGeometry(0.15, 20, 20);
    geometries.push(pearlGeo);
    const pearl = new THREE.Mesh(pearlGeo, creamMat);
    pearl.position.y = 0.56;
    pearl.castShadow = true;
    group.add(pearl);

    const standGeo = new THREE.CylinderGeometry(0.34, 0.42, 0.12, 24);
    geometries.push(standGeo);
    const stand = new THREE.Mesh(standGeo, metalMat);
    stand.position.y = 0.06;
    stand.castShadow = true;
    group.add(stand);
  } else if (shape === 'totem') {
    const lowerGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.42, 28);
    geometries.push(lowerGeo);
    const lower = new THREE.Mesh(lowerGeo, colorMat);
    lower.position.y = 0.24;
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    const collarGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.1, 28);
    geometries.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, creamMat);
    collar.position.y = 0.49;
    collar.castShadow = true;
    group.add(collar);

    const upperGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.36, 28);
    geometries.push(upperGeo);
    const upper = new THREE.Mesh(upperGeo, colorMat);
    upper.position.y = 0.72;
    upper.castShadow = true;
    group.add(upper);

    const domeGeo = new THREE.SphereGeometry(0.26, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    geometries.push(domeGeo);
    const dome = new THREE.Mesh(domeGeo, metalMat);
    dome.position.y = 0.9;
    group.add(dome);
  } else {
    // 'crystal'
    const octGeo = new THREE.OctahedronGeometry(0.48, 0);
    geometries.push(octGeo);
    const oct = new THREE.Mesh(octGeo, colorMat);
    oct.position.y = 0.58;
    oct.scale.set(0.9, 1.15, 0.9);
    oct.castShadow = true;
    oct.receiveShadow = true;
    group.add(oct);

    const ringGeo = new THREE.TorusGeometry(0.48, 0.05, 14, 32);
    geometries.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, metalMat);
    ring.position.y = 0.58;
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const baseGeo = new THREE.CylinderGeometry(0.32, 0.4, 0.14, 8);
    geometries.push(baseGeo);
    const base = new THREE.Mesh(baseGeo, creamMat);
    base.position.y = 0.08;
    group.add(base);
  }

  return group;
}

export function buildToyPiece(
  data: ToyPieceData,
  contactShadowTexture: THREE.Texture,
): ToyRuntimeHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rootGroup = new THREE.Group();
  rootGroup.position.set(data.gridX, 0, data.gridZ);

  const colorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(data.color.hex),
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfaf8f3,
    roughness: 0.48,
    metalness: 0.04,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd4b26f,
    roughness: 0.22,
    metalness: 0.85,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.65,
    metalness: 0.05,
  });
  const selectRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(data.color.hex),
    roughness: 0.3,
    metalness: 0.2,
    emissive: new THREE.Color(data.color.hex),
    emissiveIntensity: 0.6,
  });

  materials.push(colorMat, creamMat, metalMat, padMat, selectRingMat);

  // Soft contact shadow
  const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  geometries.push(shadowGeo);
  materials.push(shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  rootGroup.add(shadowMesh);

  // Clean coaster pad
  const padGeo = new THREE.CylinderGeometry(0.72, 0.76, 0.08, 32);
  geometries.push(padGeo);
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.y = 0.04;
  padMesh.receiveShadow = true;
  rootGroup.add(padMesh);

  // Selection / Hint halo ring
  const ringGeo = new THREE.TorusGeometry(0.78, 0.048, 12, 36);
  geometries.push(ringGeo);
  const selectRing = new THREE.Mesh(ringGeo, selectRingMat);
  selectRing.rotation.x = Math.PI / 2;
  selectRing.position.y = 0.045;
  selectRing.visible = false;
  rootGroup.add(selectRing);

  // Main composite 3D toy group
  const toyGroup = buildToyMeshGroup(
    data.shape,
    colorMat,
    creamMat,
    metalMat,
    geometries,
  );
  toyGroup.position.y = 0.08;
  rootGroup.add(toyGroup);

  // Simplified invisible hitbox for instant raycasting on layer 1
  const hitboxGeo = new THREE.CylinderGeometry(0.82, 0.82, 1.35, 12);
  const hitboxMat = new THREE.MeshBasicMaterial({visible: false});
  geometries.push(hitboxGeo);
  materials.push(hitboxMat);
  const hitboxMesh = new THREE.Mesh(hitboxGeo, hitboxMat);
  hitboxMesh.position.y = 0.68;
  hitboxMesh.layers.set(1);
  hitboxMesh.userData = {pieceIndex: data.index};
  rootGroup.add(hitboxMesh);

  return {
    index: data.index,
    data,
    rootGroup,
    toyGroup,
    selectRing,
    selectRingMat,
    hitboxMesh,
    errorShakeTimer: 0,
    isHinted: false,
    isSelected: false,
    disposables: {
      geometries,
      materials,
    },
  };
}
