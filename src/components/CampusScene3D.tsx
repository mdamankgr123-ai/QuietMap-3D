import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ComputedSpotMetrics, StudySpot } from '../types';
import { getStatusColors } from '../utils/scoring';
import { Wifi, Users } from 'lucide-react';

interface CampusScene3DProps {
  spots: StudySpot[];
  metricsById: Record<string, ComputedSpotMetrics>;
  matchingIds: Set<string>;
  selectedSpotId: string | null;
  onSelectSpot: (id: string | null) => void;
  theme: 'night' | 'day';
  cameraResetSignal: number;
}

interface SpotRig {
  spot: StudySpot;
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  beacon: THREE.Mesh;
  beam: THREE.Mesh;
  pulseRing: THREE.Mesh;
  selectRing: THREE.Mesh;
  windowMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshStandardMaterial;
  labelAnchor: THREE.Vector3;
  baseBeaconY: number;
}

const DEFAULT_CAM_POS = new THREE.Vector3(26, 23, 30);
const DEFAULT_TARGET = new THREE.Vector3(0, 1.5, 0);

function createBuildingGeometry(
  spot: StudySpot,
  bodyMat: THREE.MeshStandardMaterial,
  roofMat: THREE.MeshStandardMaterial,
  windowMat: THREE.MeshStandardMaterial
): { group: THREE.Group; height: number } {
  const group = new THREE.Group();
  const [w, h, d] = spot.size;

  // Base architectural plinth
  const plinthGeo = new THREE.BoxGeometry(w + 0.8, 0.35, d + 0.8);
  const plinth = new THREE.Mesh(plinthGeo, roofMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const addWindowBand = (bw: number, bh: number, bd: number, yPos: number) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, bh, bd + 0.08), windowMat);
    band.position.y = yPos;
    group.add(band);
  };

  if (spot.style === 'library-tower') {
    const baseH = h * 0.62;
    const topH = h * 0.38;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), bodyMat);
    base.position.y = 0.35 + baseH / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, topH, d * 0.72), bodyMat);
    top.position.y = 0.35 + baseH + topH / 2;
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);

    addWindowBand(w, 0.55, d, 0.35 + baseH * 0.38);
    addWindowBand(w, 0.55, d, 0.35 + baseH * 0.72);
    addWindowBand(w * 0.72, 0.65, d * 0.72, 0.35 + baseH + topH * 0.55);

    const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 0.35, d * 0.44), windowMat);
    skylight.position.y = 0.35 + h + 0.15;
    group.add(skylight);
  } else if (spot.style === 'rotunda-cafe') {
    const radius = w * 0.48;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.05, h, 28), bodyMat);
    cyl.position.y = 0.35 + h / 2;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    group.add(cyl);

    const glassBand = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.06, radius + 0.06, h * 0.45, 28),
      windowMat
    );
    glassBand.position.y = 0.35 + h * 0.45;
    group.add(glassBand);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.85, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      roofMat
    );
    dome.position.y = 0.35 + h;
    dome.castShadow = true;
    group.add(dome);
  } else if (spot.style === 'glass-atrium') {
    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    main.position.y = 0.35 + h / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    const atriumCore = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.55, h + 0.6, d * 0.82),
      windowMat
    );
    atriumCore.position.y = 0.35 + (h + 0.6) / 2;
    group.add(atriumCore);

    const overhang = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.25, d + 0.6), roofMat);
    overhang.position.y = 0.35 + h + 0.12;
    overhang.castShadow = true;
    group.add(overhang);
  } else if (spot.style === 'pavilion') {
    // Open airy pavilion with pillars and pitched canopy
    const pillarGeo = new THREE.CylinderGeometry(0.16, 0.18, h, 10);
    const offsets = [
      [-w / 2 + 0.4, -d / 2 + 0.4],
      [w / 2 - 0.4, -d / 2 + 0.4],
      [-w / 2 + 0.4, d / 2 - 0.4],
      [w / 2 - 0.4, d / 2 - 0.4],
    ];
    for (const [px, pz] of offsets) {
      const p = new THREE.Mesh(pillarGeo, roofMat);
      p.position.set(px, 0.35 + h / 2, pz);
      p.castShadow = true;
      group.add(p);
    }

    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.42, d * 0.62), windowMat);
    core.position.y = 0.35 + h * 0.25;
    group.add(core);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.32, d + 0.5), bodyMat);
    canopy.position.y = 0.35 + h + 0.15;
    canopy.castShadow = true;
    group.add(canopy);
  } else if (spot.style === 'tech-lab') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    body.position.y = 0.35 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    addWindowBand(w, 0.5, d, 0.35 + h * 0.35);
    addWindowBand(w, 0.5, d, 0.35 + h * 0.72);

    // Rooftop server/solar pods
    const pod = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.55, d * 0.45), roofMat);
    pod.position.set(-w * 0.1, 0.35 + h + 0.27, 0);
    pod.castShadow = true;
    group.add(pod);
  } else if (spot.style === 'terrace-block') {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.68, d), bodyMat);
    lower.position.y = 0.35 + (h * 0.68) / 2;
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, h * 0.36, d * 0.78), bodyMat);
    upper.position.set(-w * 0.16, 0.35 + h * 0.68 + (h * 0.36) / 2, 0);
    upper.castShadow = true;
    group.add(upper);

    addWindowBand(w, 0.55, d, 0.35 + h * 0.4);
    const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.15, d * 0.85), windowMat);
    terraceDeck.position.set(w * 0.28, 0.35 + h * 0.68 + 0.08, 0);
    group.add(terraceDeck);
  } else {
    // courtyard-hall or auditorium-wing
    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    main.position.y = 0.35 + h / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    addWindowBand(w, 0.6, d, 0.35 + h * 0.45);
    addWindowBand(w, 0.4, d, 0.35 + h * 0.78);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.45, d * 0.82), roofMat);
    ridge.position.y = 0.35 + h + 0.22;
    ridge.castShadow = true;
    group.add(ridge);
  }

  return { group, height: h + 0.7 };
}

export const CampusScene3D: React.FC<CampusScene3DProps> = ({
  spots,
  metricsById,
  matchingIds,
  selectedSpotId,
  onSelectSpot,
  theme,
  cameraResetSignal,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Keep latest props accessible inside Three.js animation loop & event handlers
  const spotsRef = useRef(spots);
  spotsRef.current = spots;
  const metricsRef = useRef(metricsById);
  metricsRef.current = metricsById;
  const matchingRef = useRef(matchingIds);
  matchingRef.current = matchingIds;
  const selectedRef = useRef(selectedSpotId);
  selectedRef.current = selectedSpotId;
  const onSelectRef = useRef(onSelectSpot);
  onSelectRef.current = onSelectSpot;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const flyTargetRef = useRef<{
    camPos: THREE.Vector3;
    lookAt: THREE.Vector3;
    active: boolean;
  }>({
    camPos: DEFAULT_CAM_POS.clone(),
    lookAt: DEFAULT_TARGET.clone(),
    active: false,
  });

  // Trigger camera fly-to when selectedSpotId changes
  useEffect(() => {
    if (!selectedSpotId) return;
    const spot = spotsRef.current.find((s) => s.id === selectedSpotId);
    if (!spot) return;

    const [sx, , sz] = spot.position;
    const lookAt = new THREE.Vector3(sx, 3.8, sz);
    const offset = new THREE.Vector3(14, 13.5, 17.5);
    flyTargetRef.current = {
      camPos: lookAt.clone().add(offset),
      lookAt,
      active: true,
    };
  }, [selectedSpotId]);

  // Trigger camera reset when reset button is pressed
  useEffect(() => {
    if (cameraResetSignal === 0) return;
    flyTargetRef.current = {
      camPos: DEFAULT_CAM_POS.clone(),
      lookAt: DEFAULT_TARGET.clone(),
      active: true,
    };
  }, [cameraResetSignal]);

  // Update Three.js materials & scene lighting when theme or spot statuses change
  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    dirLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    groundMat: THREE.MeshStandardMaterial;
    plazaMat: THREE.MeshStandardMaterial;
    pathMat: THREE.MeshStandardMaterial;
    roofMat: THREE.MeshStandardMaterial;
    lampGlowMats: THREE.MeshBasicMaterial[];
    rigs: SpotRig[];
  } | null>(null);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    const isNight = theme === 'night';
    const skyColor = new THREE.Color(isNight ? '#070b14' : '#dbeafe');
    objs.scene.background = skyColor;
    objs.scene.fog = new THREE.FogExp2(isNight ? '#070b14' : '#dbeafe', isNight ? 0.012 : 0.0085);

    objs.hemiLight.color.set(isNight ? '#6366f1' : '#ffffff');
    objs.hemiLight.groundColor.set(isNight ? '#0f172a' : '#94a3b8');
    objs.hemiLight.intensity = isNight ? 0.75 : 1.15;

    objs.dirLight.color.set(isNight ? '#a5b4fc' : '#fffbeb');
    objs.dirLight.intensity = isNight ? 1.15 : 1.85;

    objs.groundMat.color.set(isNight ? '#0d1526' : '#cbd5e1');
    objs.plazaMat.color.set(isNight ? '#162036' : '#e2e8f0');
    objs.pathMat.color.set(isNight ? '#1e293b' : '#f1f5f9');
    objs.roofMat.color.set(isNight ? '#1e293b' : '#64748b');

    for (const mat of objs.lampGlowMats) {
      mat.color.set(isNight ? '#fde68a' : '#fef3c7');
    }

    for (const rig of objs.rigs) {
      rig.bodyMat.color.set(isNight ? '#263554' : '#f8fafc');
    }
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b14');
    scene.fog = new THREE.FogExp2('#070b14', 0.012);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);
    camera.position.copy(DEFAULT_CAM_POS);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.18;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 12;
    controls.maxDistance = 64;
    controls.target.copy(DEFAULT_TARGET);

    // Cancel auto-fly if user grabs controls
    const stopFly = () => {
      flyTargetRef.current.active = false;
    };
    controls.addEventListener('start', stopFly);

    // Lights
    const ambientLight = new THREE.AmbientLight('#94a3b8', 0.42);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#818cf8', '#1e293b', 0.85);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#a5b4fc', 1.15);
    dirLight.position.set(22, 34, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 95;
    const d = 32;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // Campus Ground Island Plinth
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#0d1526',
      roughness: 0.9,
      metalness: 0.08,
    });
    const island = new THREE.Mesh(new THREE.BoxGeometry(56, 1.4, 44), groundMat);
    island.position.y = -0.7;
    island.receiveShadow = true;
    scene.add(island);

    // Subtle architectural grid overlay
    const grid = new THREE.GridHelper(54, 27, '#1e293b', '#131d33');
    grid.position.y = 0.015;
    scene.add(grid);

    // Central Campus Quad & Walkways
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#162036', roughness: 0.85 });
    const pathMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.25 });

    const centralPlaza = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.14, 40), plazaMat);
    centralPlaza.position.y = 0.07;
    centralPlaza.receiveShadow = true;
    scene.add(centralPlaza);

    // Cross pathways connecting quad to buildings
    const walkwayNS = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 34), pathMat);
    walkwayNS.position.y = 0.04;
    walkwayNS.receiveShadow = true;
    scene.add(walkwayNS);

    const walkwayEW = new THREE.Mesh(new THREE.BoxGeometry(42, 0.08, 2.6), pathMat);
    walkwayEW.position.y = 0.04;
    walkwayEW.receiveShadow = true;
    scene.add(walkwayEW);

    // Diagonal paths
    const diag1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 28), pathMat);
    diag1.position.y = 0.035;
    diag1.rotation.y = Math.PI / 4;
    diag1.receiveShadow = true;
    scene.add(diag1);

    const diag2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 28), pathMat);
    diag2.position.y = 0.035;
    diag2.rotation.y = -Math.PI / 4;
    diag2.receiveShadow = true;
    scene.add(diag2);

    // Central Quad Fountain Sculpture
    const fountainBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.5, 0.45, 32),
      roofMat
    );
    fountainBasin.position.y = 0.28;
    fountainBasin.castShadow = true;
    fountainBasin.receiveShadow = true;
    scene.add(fountainBasin);

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#06b6d4',
      emissive: '#0891b2',
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.6,
    });
    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.1, 32), waterMat);
    waterDisc.position.y = 0.48;
    scene.add(waterDisc);

    const spire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.7,
      })
    );
    spire.position.y = 1.6;
    spire.castShadow = true;
    scene.add(spire);

    // Stylized Low-Poly Trees around Campus Lawns
    const treePositions: [number, number, number][] = [
      [-6.5, -5.2, 1.0],
      [-5.5, -13.5, 1.15],
      [6.2, -12.5, 0.95],
      [6.8, -4.5, 0.85],
      [-6.5, 4.8, 1.05],
      [-16.5, 11.0, 1.1],
      [-8.0, 13.0, 0.9],
      [7.2, 12.8, 1.0],
      [16.5, 11.5, 1.15],
      [17.2, -11.0, 1.05],
      [-17.2, -11.5, 1.0],
      [0, -16.5, 0.9],
      [-14.5, 2.2, 0.8],
      [14.2, -1.8, 0.85],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#47362b', roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.75 });
    const treeGroups: THREE.Group[] = [];

    treePositions.forEach(([tx, tz, scale], idx) => {
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 7), trunkMat);
      trunk.position.y = 0.55;
      trunk.castShadow = true;
      tg.add(trunk);

      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 2.2, 7),
        idx % 2 === 0 ? leafMat1 : leafMat2
      );
      foliage.position.y = 1.9;
      foliage.castShadow = true;
      tg.add(foliage);

      tg.position.set(tx, 0, tz);
      tg.scale.setScalar(scale);
      scene.add(tg);
      treeGroups.push(tg);
    });

    // Campus Lampposts along walkways
    const lampCoords: [number, number][] = [
      [-3.5, -5.5],
      [3.5, -5.5],
      [-3.5, 5.5],
      [3.5, 5.5],
      [-8.5, 1.8],
      [8.5, -1.8],
    ];
    const lampGlowMats: THREE.MeshBasicMaterial[] = [];
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    lampCoords.forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.3, 8), poleMat);
      pole.position.set(lx, 1.15, lz);
      pole.castShadow = true;
      scene.add(pole);

      const bulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
      lampGlowMats.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
      bulb.position.set(lx, 2.35, lz);
      scene.add(bulb);
    });

    // Build Interactive Study Spot Buildings & Status Beacons
    const rigs: SpotRig[] = [];
    const interactiveMeshes: THREE.Object3D[] = [];

    for (const spot of spotsRef.current) {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#263554',
        roughness: 0.48,
        metalness: 0.2,
      });
      const windowMat = new THREE.MeshStandardMaterial({
        color: spot.accentColor,
        emissive: spot.accentColor,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.4,
      });

      const { group, height } = createBuildingGeometry(spot, bodyMat, roofMat, windowMat);
      group.position.set(...spot.position);
      if (spot.rotationY) group.rotation.y = spot.rotationY;

      // Tag meshes with spotId for raycasting
      const hitMeshes: THREE.Object3D[] = [];
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.spotId = spot.id;
          interactiveMeshes.push(child);
          hitMeshes.push(child);
        }
      });

      const baseBeaconY = height + 1.5;

      // Floating Diamond Status Beacon
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#10b981',
        emissive: '#10b981',
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.3,
      });
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), beaconMat);
      beacon.position.y = baseBeaconY;
      beacon.userData.spotId = spot.id;
      group.add(beacon);
      interactiveMeshes.push(beacon);
      hitMeshes.push(beacon);

      // Vertical Light Beam
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 2.2, 16, 1, true), beamMat);
      beam.position.y = height + 0.6;
      group.add(beam);

      // Pulsing Ground Status Ring
      const ringRadius = Math.max(spot.size[0], spot.size[2]) * 0.66;
      const pulseRingMat = new THREE.MeshBasicMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pulseRing = new THREE.Mesh(
        new THREE.RingGeometry(ringRadius, ringRadius + 0.25, 48),
        pulseRingMat
      );
      pulseRing.rotation.x = -Math.PI / 2;
      pulseRing.position.y = 0.08;
      group.add(pulseRing);

      // Selection Highlight Ring
      const selectRingMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(
        new THREE.RingGeometry(ringRadius + 0.45, ringRadius + 0.78, 48),
        selectRingMat
      );
      selectRing.rotation.x = -Math.PI / 2;
      selectRing.position.y = 0.1;
      group.add(selectRing);

      scene.add(group);

      const labelAnchor = new THREE.Vector3(
        spot.position[0],
        baseBeaconY + 1.2,
        spot.position[2]
      );

      rigs.push({
        spot,
        group,
        hitMeshes,
        beacon,
        beam,
        pulseRing,
        selectRing,
        windowMat,
        bodyMat,
        labelAnchor,
        baseBeaconY,
      });
    }

    sceneObjectsRef.current = {
      scene,
      dirLight,
      hemiLight,
      groundMat,
      plazaMat,
      pathMat,
      roofMat,
      lampGlowMats,
      rigs,
    };

    // Raycasting for Hover & Click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredSpotId: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const getHitSpotId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.spotId as string) || null;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hitId = getHitSpotId(e.clientX, e.clientY);
      hoveredSpotId = hitId;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Was dragging/orbiting
      const hitId = getHitSpotId(e.clientX, e.clientY);
      if (hitId) {
        onSelectRef.current(hitId);
      } else {
        onSelectRef.current(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation Loop
    const clock = new THREE.Clock();
    const projected = new THREE.Vector3();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Gentle spire & tree animation
      spire.rotation.y = elapsed * 0.65;
      spire.position.y = 1.55 + Math.sin(elapsed * 2) * 0.12;
      treeGroups.forEach((tg, i) => {
        tg.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.025;
      });

      // Smooth Camera Fly-To
      if (flyTargetRef.current.active) {
        camera.position.lerp(flyTargetRef.current.camPos, 0.065);
        controls.target.lerp(flyTargetRef.current.lookAt, 0.08);
        if (
          camera.position.distanceTo(flyTargetRef.current.camPos) < 0.15 &&
          controls.target.distanceTo(flyTargetRef.current.lookAt) < 0.1
        ) {
          flyTargetRef.current.active = false;
        }
      }

      controls.update();

      const w = container.clientWidth;
      const h = container.clientHeight;
      const currentSelected = selectedRef.current;
      const currentMatching = matchingRef.current;
      const currentMetrics = metricsRef.current;
      const isNight = themeRef.current === 'night';

      rigs.forEach((rig, idx) => {
        const spotId = rig.spot.id;
        const metric = currentMetrics[spotId];
        const isMatched = currentMatching.has(spotId);
        const isSelected = currentSelected === spotId;
        const isHovered = hoveredSpotId === spotId;

        const statusHex = metric ? getStatusColors(metric.status).hex : '#10b981';

        // Update Beacon & Ring Colors dynamically
        const beaconMat = rig.beacon.material as THREE.MeshStandardMaterial;
        beaconMat.color.set(statusHex);
        beaconMat.emissive.set(statusHex);
        beaconMat.emissiveIntensity = isMatched ? (isSelected ? 1.35 : 0.85) : 0.15;

        const beamMat = rig.beam.material as THREE.MeshBasicMaterial;
        beamMat.color.set(statusHex);
        beamMat.opacity = isMatched ? (isSelected ? 0.42 : 0.2) : 0.03;

        const pulseMat = rig.pulseRing.material as THREE.MeshBasicMaterial;
        pulseMat.color.set(statusHex);
        const pulsePhase = ((elapsed * 0.55 + idx * 0.27) % 1);
        const scale = 1 + pulsePhase * 0.35;
        rig.pulseRing.scale.set(scale, scale, 1);
        pulseMat.opacity = isMatched ? (1 - pulsePhase) * 0.55 : 0.05;

        // Selection ring
        const selectMat = rig.selectRing.material as THREE.MeshBasicMaterial;
        selectMat.opacity = isSelected ? 0.9 : isHovered ? 0.45 : 0;

        // Building window glow
        rig.windowMat.emissiveIntensity = !isMatched
          ? 0.06
          : isSelected || isHovered
            ? 0.72
            : isNight
              ? 0.38
              : 0.16;

        // Float & spin beacon
        rig.beacon.rotation.y = elapsed * 1.1 + idx;
        rig.beacon.position.y = rig.baseBeaconY + Math.sin(elapsed * 2.2 + idx) * 0.24;
        const beaconScale = isSelected ? 1.32 : isHovered ? 1.18 : isMatched ? 1.0 : 0.65;
        rig.beacon.scale.setScalar(beaconScale);

        // Project 3D anchor to 2D screen badge without React re-render
        const labelEl = labelRefs.current[spotId];
        if (labelEl) {
          projected.copy(rig.labelAnchor);
          projected.project(camera);

          const isBehind = projected.z > 1;
          const x = (projected.x * 0.5 + 0.5) * w;
          const y = (-projected.y * 0.5 + 0.5) * h;

          if (isBehind || x < -80 || x > w + 80 || y < -50 || y > h + 50) {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          } else {
            labelEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
            labelEl.style.opacity = isMatched ? '1' : '0.28';
            labelEl.style.pointerEvents = 'auto';
          }
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopFly);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {/* 3D-Projected Crisp Floating Badges */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {spots.map((spot) => {
          const metric = metricsById[spot.id];
          const colors = getStatusColors(metric.status);
          const isSelected = selectedSpotId === spot.id;
          const isNight = theme === 'night';

          return (
            <button
              key={spot.id}
              ref={(el) => {
                labelRefs.current[spot.id] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSpot(spot.id);
              }}
              style={{ opacity: 0 }}
              className={`group absolute top-0 left-0 transition-opacity duration-200 focus:outline-none ${
                isSelected ? 'z-30' : 'z-20'
              }`}
            >
              <div
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border backdrop-blur-md shadow-lg transition-all duration-200 ${
                  isSelected
                    ? isNight
                      ? 'bg-slate-900/95 border-white/60 scale-105 shadow-emerald-500/20'
                      : 'bg-white/95 border-slate-900 scale-105 shadow-xl'
                    : isNight
                      ? 'bg-slate-950/80 border-white/15 hover:border-white/40 hover:bg-slate-900/90'
                      : 'bg-white/85 border-slate-300/80 hover:border-slate-500 hover:bg-white'
                }`}
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  {metric.status === 'quiet' && (
                    <span
                      className={`animate-beacon-ping absolute inline-flex h-full w-full rounded-full ${colors.dot}`}
                    />
                  )}
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${colors.dot}`} />
                </span>

                <div className="text-left leading-tight">
                  <div
                    className={`text-[11px] font-semibold tracking-tight whitespace-nowrap ${
                      isNight ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {spot.shortName}
                  </div>
                  <div
                    className={`flex items-center gap-1.5 text-[10px] ${
                      isNight ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <Users className="w-2.5 h-2.5" />
                      {metric.occupancyPercent}%
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Wifi className="w-2.5 h-2.5" />
                      {metric.wifiMbps}m
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
