import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { createVaultAtlasTexture } from '../utils/vaultAtlas';
import { createFeaturedScreenTexture } from '../utils/featuredScreenTexture';
import type { ScreenRect } from './HeroWorkFlock';

interface HeroVaultProps {
  reels: ProjectItem[];
  activeIndex: number;
  motionEnabled: boolean;
  entrySeq?: number;
  transitionProgressRef?: React.MutableRefObject<number>;
  lastCardRectRef?: React.MutableRefObject<ScreenRect | null>;
  onSelectIndex: (idx: number) => void;
  onOpenProject: (item: ProjectItem) => void;
  onRackHoverTick?: (isTop: boolean) => void;
}

const STATION_STEP = 7.04; // 16 * 0.44
const Z_STEP = 0.44;
const CAM_REST_OFFSET = 3.2;
const CAM_Y = 0.78;
const SCREEN_Y = 0.14;
const ARM_Y = 0.765;
const RAIL_Y = 2.04;

// Per-reel refined cinema corridor lighting themes
const REEL_THEMES = [
  0xff5f20, // Showreel 2026: warm copper-amber
  0xa445db, // DIV Lang: cinema magenta-violet
  0xa6bad2, // DeutschPintar: architectural silver-steel
  0x2cb89e, // Lintas Download: muted deep teal
  0xe68b38, // DIV-LLMGate: warm anodized bronze
  0x5c8ad6, // Local Torrent / others: cool cobalt steel
];

// Deep moody architectural matte rack card body tones
const RIM_PALETTE = [
  0x161922,
  0x422a1f,
  0x1e222b,
  0x332c28,
  0x4d3224,
  0x181c25,
  0x382a24,
  0x282c36,
];

function makeFloorChevronTexture(repeatY: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(242, 242, 239, 0.14)';
    ctx.lineWidth = 1.4;
    const step = 30;
    for (let y = 14; y < 512; y += step) {
      for (let x = 14; x < 512; x += step) {
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 3);
        ctx.lineTo(x, y + 3);
        ctx.lineTo(x + 4, y - 3);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, repeatY);
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    g.addColorStop(0.24, 'rgba(255, 255, 255, 0.44)');
    g.addColorStop(0.6, 'rgba(255, 255, 255, 0.08)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(c);
}

function makeParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 236, 210, 1)');
    g.addColorStop(0.32, 'rgba(255, 165, 96, 0.55)');
    g.addColorStop(1, 'rgba(255, 140, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}

function makeHoverDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 5, 64, 64, 60);
    g.addColorStop(0, 'rgba(255, 245, 230, 1)');
    g.addColorStop(0.22, 'rgba(255, 102, 42, 1)');
    g.addColorStop(0.48, 'rgba(251, 94, 40, 0.46)');
    g.addColorStop(1, 'rgba(251, 94, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

type RackKind = 'left' | 'right' | 'top-left' | 'top-right';

export const HeroVault: React.FC<HeroVaultProps> = ({
  reels,
  activeIndex,
  motionEnabled,
  entrySeq = 0,
  transitionProgressRef,
  lastCardRectRef,
  onSelectIndex,
  onOpenProject,
  onRackHoverTick,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<HTMLDivElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const exitProgressRef = useRef(0);
  const diveProgressRef = useRef(0);
  const lastScrollTimeRef = useRef(0);
  const [showreelCut, setShowreelCut] = useState(0);
  const setShowreelCutRef = useRef<((cut: number) => void) | null>(null);

  const transitionProgressPropRef = useRef(transitionProgressRef);
  transitionProgressPropRef.current = transitionProgressRef;
  const lastCardRectPropRef = useRef(lastCardRectRef);
  lastCardRectPropRef.current = lastCardRectRef;

  const reelsRef = useRef(reels);
  reelsRef.current = reels;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;
  const onOpenProjectRef = useRef(onOpenProject);
  onOpenProjectRef.current = onOpenProject;
  const onRackHoverTickRef = useRef(onRackHoverTick);
  onRackHoverTickRef.current = onRackHoverTick;

  useEffect(() => {
    if (entrySeq <= 0) return;
    scrollProgressRef.current = 0;
    exitProgressRef.current = 0;
    diveProgressRef.current = motionEnabled ? 1 : 0;
  }, [entrySeq, motionEnabled]);

  const activeReel = reels[activeIndex] ?? reels[0];

  // Cycle Showreel 2026 canvas cuts when motion is enabled & at index 0
  useEffect(() => {
    if (!motionEnabled || activeIndex !== 0) return;
    const id = window.setInterval(() => {
      setShowreelCut((c) => (c + 1) % 3);
    }, 3600);
    return () => window.clearInterval(id);
  }, [motionEnabled, activeIndex]);

  useEffect(() => {
    setShowreelCutRef.current?.(showreelCut);
  }, [showreelCut]);

  const scrollToReel = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(reels.length - 1, idx));
      onSelectIndex(clamped);
      const sec = sectionRef.current;
      if (!sec) return;
      const vh = window.innerHeight || 900;
      const heroH = sec.offsetHeight;
      let reelSpan: number;
      if (window.innerWidth > 760) {
        const transitionSpan = vh * 1.2;
        const dwellSpan = vh * 0.3;
        const transitionStartY = Math.max(1, heroH - transitionSpan * 2);
        reelSpan = Math.max(1, transitionStartY - dwellSpan);
      } else {
        reelSpan = Math.max(1, heroH - vh);
      }
      const targetTop = sec.offsetTop + (clamped / Math.max(1, reels.length - 1)) * reelSpan;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    },
    [reels.length, onSelectIndex]
  );

  // Sync vertical scroll inside 550vh Hero runway (reels + 30vh calm dwell + 120vh chevron flock into #work)
  useEffect(() => {
    const syncScroll = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const heroH = sec.offsetHeight;
      let p = 0;
      let vxRaw = 0;

      if (window.innerWidth > 760) {
        const transitionSpan = vh * 1.2;
        const dwellSpan = vh * 0.3;
        const transitionStartY = Math.max(1, heroH - transitionSpan * 2);
        const reelSpan = Math.max(1, transitionStartY - dwellSpan);
        p = Math.min(1, Math.max(0, -rect.top / reelSpan));
        vxRaw = (-rect.top - transitionStartY) / transitionSpan;
      } else {
        const reelSpan = Math.max(1, heroH - vh);
        p = Math.min(1, Math.max(0, -rect.top / reelSpan));
        vxRaw = 0;
      }

      scrollProgressRef.current = p;
      exitProgressRef.current = Math.min(1, Math.max(0, vxRaw));
      if (transitionProgressPropRef.current) {
        transitionProgressPropRef.current.current = exitProgressRef.current;
      }
      lastScrollTimeRef.current = performance.now();

      const count = Math.max(1, reelsRef.current.length);
      if (count > 1) {
        const nearest = Math.round(p * (count - 1));
        if (nearest !== activeIndexRef.current) {
          onSelectIndexRef.current(nearest);
        }
      }
    };
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });
    syncScroll();
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, []);

  // Keyboard arrows move forward/backward inside the Hero runway
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        scrollToReel((activeIndexRef.current + 1) % Math.max(1, reels.length));
      } else if (e.key === 'ArrowLeft') {
        scrollToReel((activeIndexRef.current - 1 + reels.length) % Math.max(1, reels.length));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [reels.length, scrollToReel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const initW = canvas.clientWidth || window.innerWidth;
    const initH = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040508);
    scene.fog = new THREE.FogExp2(0x040508, 0.082);

    // PMREM Environment -> crisp silver metallic speculars on Blender monorail & chrome mast
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.22;
    roomEnv.dispose();
    pmrem.dispose();

    // Exact FOV 52° + shifted 1-point perspective (horizon at ~28.5% from top, verticals 100% straight!)
    const camera = new THREE.PerspectiveCamera(52, initW / initH, 0.12, 75);
    camera.position.set(0, CAM_Y, CAM_REST_OFFSET);
    const applyCameraShift = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.setViewOffset(w, h, 0, Math.round(h * 0.215), w, h);
      camera.updateProjectionMatrix();
    };
    applyCameraShift(initW, initH);

    // Three.js EffectComposer: RenderPass -> UnrealBloomPass (threshold 0.91 -> ZERO text blur!) -> OutputPass
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(initW, initH);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.22, 0.48, 0.91);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // Architectural studio lighting
    scene.add(new THREE.AmbientLight(0x10131c, 0.46));

    // Following overhead spotlight keeping brushed-silver monorail & chrome mast crisp along entire corridor
    const gantrySpot = new THREE.SpotLight(0xeef4ff, 11.5, 20, Math.PI / 7.5, 0.72, 1.35);
    gantrySpot.position.set(0, 3.3, CAM_REST_OFFSET + 1.2);
    gantrySpot.target.position.set(0, 1.25, CAM_REST_OFFSET - 3.2);
    scene.add(gantrySpot, gantrySpot.target);

    // Moving horizon volumetric glow sprite ahead of camera
    const glowTex = makeGlowSpriteTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(REEL_THEMES[0]),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, CAM_Y - 0.05, CAM_REST_OFFSET - 11.0);
    glowSprite.scale.set(7.2, 7.2, 1);
    scene.add(glowSprite);

    // World-locked multi-bay corridor bounds
    const currentReels = reelsRef.current;
    const bays = Math.max(96, currentReels.length * 16 + 44);
    const zStart = 2.6;
    const zEnd = zStart - (bays - 1) * Z_STEP;
    const totalCorridorLen = zStart - zEnd + 14;
    const corridorMidZ = (zStart + zEnd) * 0.5;

    // Obsidian matte chevron walkway floor
    const floorTex = makeFloorChevronTexture(Math.round(totalCorridorLen * 1.1));
    const floorGeo = new THREE.PlaneGeometry(3.6, totalCorridorLen);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x05070b,
      roughness: 0.97,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -2.05, corridorMidZ);
    scene.add(floorMesh);

    // Dark matte horizontal guide tracks tucked cleanly under racks at x = ±2.85, y = CAM_Y (0.78)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x11141b, metalness: 0.22, roughness: 0.88 });
    const shelfBarGeo = new THREE.BoxGeometry(2.3, 0.016, totalCorridorLen);
    const shelfBackGeo = new THREE.BoxGeometry(2.2, 0.075, totalCorridorLen);
    const shelfDarkMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, metalness: 0.15, roughness: 0.92 });
    const shelfGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const sx = side * 2.85;
      const topRib = new THREE.Mesh(shelfBarGeo, railMat);
      topRib.position.set(sx, CAM_Y + 0.032, corridorMidZ);
      const midRib = new THREE.Mesh(shelfBarGeo, railMat);
      midRib.position.set(sx, CAM_Y, corridorMidZ);
      const botRib = new THREE.Mesh(shelfBarGeo, railMat);
      botRib.position.set(sx, CAM_Y - 0.032, corridorMidZ);
      const backBar = new THREE.Mesh(shelfBackGeo, shelfDarkMat);
      backBar.position.set(sx + side * 0.06, CAM_Y, corridorMidZ);
      shelfGroup.add(topRib, midRib, botRib, backBar);
    }
    scene.add(shelfGroup);

    // Precision slotted rack teeth along inner rail edge (x = ±1.70, y = CAM_Y)
    const toothGeo = new THREE.BoxGeometry(0.018, 0.076, 0.018);
    const teethInst = new THREE.InstancedMesh(toothGeo, railMat, bays * 2);
    const toothDummy = new THREE.Object3D();
    for (let i = 0; i < bays; i++) {
      const zBay = zStart - i * Z_STEP;
      toothDummy.position.set(-1.7, CAM_Y, zBay);
      toothDummy.updateMatrix();
      teethInst.setMatrixAt(i * 2, toothDummy.matrix);
      toothDummy.position.set(1.7, CAM_Y, zBay);
      toothDummy.updateMatrix();
      teethInst.setMatrixAt(i * 2 + 1, toothDummy.matrix);
    }
    teethInst.instanceMatrix.needsUpdate = true;
    scene.add(teethInst);

    // Floating warm dust embers along the whole corridor
    const moteTex = makeParticleTexture();
    const moteCount = 180;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.sin(i * 19.7) * 0.5 + (i % 2 === 0 ? 0.08 : -0.08)) * 4.2;
      motePos[i * 3 + 1] = CAM_Y - 0.55 + Math.cos(i * 11.3) * 1.9;
      motePos[i * 3 + 2] = zStart + 1.0 - (i / moteCount) * (totalCorridorLen - 4);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.065,
      map: moteTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Glowing HDR `#fb5e28` corner dot snapped to hovered rack card
    const hoverDotTex = makeHoverDotTexture();
    const hoverDotMat = new THREE.SpriteMaterial({
      map: hoverDotTex,
      color: new THREE.Color(1.9, 0.95, 0.5),
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const hoverDot = new THREE.Sprite(hoverDotMat);
    hoverDot.scale.set(0.068, 0.068, 1);
    hoverDot.renderOrder = 25;
    scene.add(hoverDot);

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    const railContainer = new THREE.Group();
    scene.add(railContainer);

    const stationsContainer = new THREE.Group();
    scene.add(stationsContainer);

    // Build 12-tile dark moody 16:10 archive atlas from Divo's real projects
    const atlasProjects: ProjectItem[] = PROJECTS.filter((p) => p.darkSafe !== false && !p.isDummy).slice(0, 12);
    while (atlasProjects.length < 12) {
      atlasProjects.push(atlasProjects[atlasProjects.length % Math.max(1, atlasProjects.length)]);
    }
    const atlasEntries = atlasProjects.map((p) => ({ title: p.title, tag: p.category, image: p.image }));
    const atlas = createVaultAtlasTexture(atlasEntries);

    const disposables: Array<{ dispose: () => void }> = [
      envRT,
      floorTex,
      floorGeo,
      floorMat,
      glowTex,
      glowMat,
      railMat,
      shelfDarkMat,
      shelfBarGeo,
      shelfBackGeo,
      toothGeo,
      teethInst,
      moteTex,
      moteGeo,
      moteMat,
      hoverDotTex,
      hoverDotMat,
      atlas,
      composer,
      bloomPass,
    ];
    let disposed = false;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const loader = new GLTFLoader();

    // ---- 1. Continuous Ceiling Monorail (`gantry_rail.glb`) ----
    loader.load('./models/gantry_rail.glb', (gltf) => {
      if (disposed) return;
      const railSpan = currentReels.length * STATION_STEP + 28;
      const railCount = Math.ceil(railSpan / 16) + 1;
      for (let r = 0; r < railCount; r++) {
        const seg = gltf.scene.clone();
        seg.position.set(0, RAIL_Y, -r * 16);
        railContainer.add(seg);
      }
      gltf.scene.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) {
          const m = n as THREE.Mesh;
          disposables.push(m.geometry);
        }
      });
    });

    // ---- 2. World-Locked 3D Featured Stations (`featured_screen.glb` + `gantry_arm.glb`) ----
    interface StationNode {
      idx: number;
      zStation: number;
      root: THREE.Group;
      screenHolder: THREE.Group;
      armHolder: THREE.Group;
      light: THREE.PointLight;
      faceMat: THREE.MeshBasicMaterial;
      faceMesh: THREE.Mesh | null;
      hoverZ: number;
    }

    const screenPickTargets: THREE.Mesh[] = [];
    const stations: StationNode[] = currentReels.map((item, i) => {
      const zStation = -i * STATION_STEP;
      const root = new THREE.Group();
      root.position.set(0, 0, zStation);
      stationsContainer.add(root);

      const screenHolder = new THREE.Group();
      screenHolder.position.set(0, SCREEN_Y, 0);
      root.add(screenHolder);

      const armHolder = new THREE.Group();
      armHolder.position.set(0, ARM_Y, 0);
      root.add(armHolder);

      const themeHex = REEL_THEMES[i % REEL_THEMES.length];
      const light = new THREE.PointLight(themeHex, i === 0 ? 28 : 0, 14, 1.55);
      light.position.set(0, 0.55, -0.75);
      root.add(light);

      const texHandle = createFeaturedScreenTexture(item, i, maxAniso);
      disposables.push(texHandle);
      if (i === 0) {
        setShowreelCutRef.current = texHandle.setShowreelCut;
      }

      const faceMat = new THREE.MeshBasicMaterial({
        map: texHandle.texture,
        toneMapped: false,
        transparent: true,
        alphaTest: 0.02,
        opacity: i === 0 ? 1 : 0,
      });
      disposables.push(faceMat);

      return {
        idx: i,
        zStation,
        root,
        screenHolder,
        armHolder,
        light,
        faceMat,
        faceMesh: null,
        hoverZ: 0,
      };
    });

    loader.load('./models/gantry_arm.glb', (gltf) => {
      if (disposed) return;
      gltf.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          disposables.push(mesh.geometry);
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat && mat.name && mat.name.includes('LedOrange')) {
            mat.emissiveIntensity = 3.4;
          }
        }
      });
      stations.forEach((st) => {
        const armClone = gltf.scene.clone();
        st.armHolder.add(armClone);
      });
    });

    let faceBox: THREE.Box3 | null = null;
    const faceCornerVec = new THREE.Vector3();

    loader.load('./models/featured_screen.glb', (gltf) => {
      if (disposed) return;
      stations.forEach((st) => {
        const screenClone = gltf.scene.clone();
        screenClone.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (mesh.name.includes('Face')) {
            if (!faceBox) {
              mesh.geometry.computeBoundingBox();
              if (mesh.geometry.boundingBox) faceBox = mesh.geometry.boundingBox.clone();
            }
            mesh.material = st.faceMat;
            mesh.userData.stationIdx = st.idx;
            st.faceMesh = mesh;
            screenPickTargets.push(mesh);
          }
        });
        st.screenHolder.add(screenClone);
      });
    });

    // ---- 3. Instanced Corridor Archive Rack Slots (`vault_card.glb`) ----
    interface CardSlot {
      matrix: THREE.Matrix4;
      pos: THREE.Vector3;
      quat: THREE.Quaternion;
      scale: number;
      tileIdx: number;
      rimColor: THREE.Color;
      kind: RackKind;
    }

    interface HoverPart {
      inst: THREE.InstancedMesh;
      base: THREE.Matrix4;
    }
    const hoverParts: HoverPart[] = [];
    const rackPickTargets: THREE.InstancedMesh[] = [];
    let faceInst: THREE.InstancedMesh | null = null;
    let rimInst: THREE.InstancedMesh | null = null;

    const collectCardSlots = (): CardSlot[] => {
      const slots: CardSlot[] = [];
      const dummy = new THREE.Object3D();
      let seq = 0;

      const pushCard = (x: number, y: number, z: number, kind: RackKind, staggerRange: number) => {
        const hash = Math.sin(seq * 12.9898 + 4.1414) * 43758.5453;
        const fracHash = hash - Math.floor(hash);
        const staggerX =
          kind === 'left'
            ? (fracHash - 0.5) * 2 * staggerRange
            : kind === 'right'
            ? (0.5 - fracHash) * 2 * staggerRange
            : 0;
        const staggerY = kind === 'top-left' || kind === 'top-right' ? fracHash * 0.04 : 0;

        dummy.position.set(x + staggerX, y + staggerY, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();

        const rimHex = RIM_PALETTE[(seq * 3 + Math.floor(fracHash * 5)) % RIM_PALETTE.length];
        slots.push({
          matrix: dummy.matrix.clone(),
          pos: dummy.position.clone(),
          quat: dummy.quaternion.clone(),
          scale: 1.0,
          tileIdx: (seq * 5) % atlas.tileCount,
          rimColor: new THREE.Color(rimHex),
          kind,
        });
        seq++;
      };

      for (let i = 0; i < bays; i++) {
        const zBay = zStart - i * Z_STEP;
        // Upper ceiling rack rows with clean air-gap clearance above flat divider rail
        pushCard(-2.74, CAM_Y + 0.8, zBay, 'top-left', 0);
        pushCard(2.74, CAM_Y + 0.8, zBay, 'top-right', 0);

        // Middle wall rack rows cleanly below horizontal divider rail
        pushCard(-2.84, -0.01, zBay - 0.14, 'left', 0.09);
        pushCard(2.84, -0.01, zBay - 0.14, 'right', 0.09);

        // Lower wall rack rows framing dark chevron walkway
        pushCard(-2.88, -1.46, zBay - 0.28, 'left', 0.12);
        pushCard(2.88, -1.46, zBay - 0.28, 'right', 0.12);
      }
      return slots;
    };

    const cardSlots = collectCardSlots();

    const makeAtlasInstancedMaterial = (baseMat: THREE.MeshStandardMaterial) => {
      const mat = baseMat.clone();
      mat.map = atlas.texture;
      mat.color.setHex(0xffffff);
      mat.roughness = 0.58;
      mat.metalness = 0.08;
      mat.side = THREE.DoubleSide;
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aTileOffset;\nvarying vec2 vTileOffset;\n')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTileOffset = aTileOffset;\n');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vTileOffset;\n')
          .replace(
            '#include <map_fragment>',
            `#ifdef USE_MAP
              vec2 tileUv = vMapUv * vec2(0.244, 0.326) + vec2(0.003, 0.003) + vTileOffset;
              vec4 sampledDiffuseColor = texture2D( map, tileUv );
              diffuseColor *= sampledDiffuseColor;
            #endif`
          );
      };
      mat.customProgramCacheKey = () => 'vault_atlas_tile_v5';
      return mat;
    };

    const buildInstancedCorridor = (sceneObj: THREE.Object3D) => {
      sceneObj.updateMatrixWorld(true);
      const childMeshes: THREE.Mesh[] = [];
      sceneObj.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          childMeshes.push(node as THREE.Mesh);
        }
      });

      const combined = new THREE.Matrix4();
      const tileOffsets = new Float32Array(cardSlots.length * 2);
      cardSlots.forEach((slot, idx) => {
        const col = slot.tileIdx % 4;
        const row = Math.floor(slot.tileIdx / 4);
        tileOffsets[idx * 2 + 0] = col * 0.25;
        tileOffsets[idx * 2 + 1] = row * (1 / 3);
      });

      const white = new THREE.Color(1, 1, 1);

      childMeshes.forEach((srcMesh) => {
        const isArtFace = srcMesh.name.includes('Face');
        const clonedGeo = srcMesh.geometry.clone();
        const srcMat = srcMesh.material as THREE.MeshStandardMaterial;

        const mat = isArtFace ? makeAtlasInstancedMaterial(srcMat) : srcMat.clone();
        if (!isArtFace) {
          mat.color.setHex(0xffffff);
          mat.metalness = 0.3;
          mat.roughness = 0.55;
        } else {
          clonedGeo.setAttribute('aTileOffset', new THREE.InstancedBufferAttribute(tileOffsets, 2));
        }

        const inst = new THREE.InstancedMesh(clonedGeo, mat, cardSlots.length);
        inst.frustumCulled = false;
        cardSlots.forEach((slot, idx) => {
          combined.copy(slot.matrix).multiply(srcMesh.matrixWorld);
          inst.setMatrixAt(idx, combined);
          inst.setColorAt(idx, isArtFace ? white : slot.rimColor);
        });
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

        if (isArtFace) {
          faceInst = inst;
        } else {
          rimInst = inst;
        }
        hoverParts.push({ inst, base: srcMesh.matrixWorld.clone() });
        rackPickTargets.push(inst);
        vaultGroup.add(inst);
        disposables.push(clonedGeo, mat, inst);
      });
    };

    loader.load('./models/vault_card.glb', (gltf) => {
      if (disposed) return;
      buildInstancedCorridor(gltf.scene);
    });

    const onResize = () => {
      if (!renderer || !canvas) return;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const newDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(newDpr);
      renderer.setSize(w, h, false);
      applyCameraShift(w, h);
      composer.setPixelRatio(newDpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    // ---- Unified Raycasting on Center 3D Screens AND Surrounding Rack Cards ----
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hoverAmt = new Float32Array(cardSlots.length);
    const animating = new Set<number>();
    const tmpV = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpCombined = new THREE.Matrix4();
    const tmpC = new THREE.Color();

    let hoverRackIdx = -1;
    let hoverStationIdx = -1;
    let pointerIn = false;

    const applyRackHover = (idx: number, h: number) => {
      const s = cardSlots[idx];
      if (!s) return;

      tmpV.copy(s.pos);
      if (s.kind === 'left') {
        tmpV.x += 0.36 * h;
        tmpV.z += 0.035 * h;
      } else if (s.kind === 'right') {
        tmpV.x -= 0.36 * h;
        tmpV.z += 0.035 * h;
      } else if (s.kind === 'top-left') {
        tmpV.x += 0.34 * h;
        tmpV.y -= 0.042 * h;
        tmpV.z += 0.035 * h;
      } else {
        tmpV.x -= 0.34 * h;
        tmpV.y -= 0.042 * h;
        tmpV.z += 0.035 * h;
      }

      const k = s.scale * (1 + 0.012 * h);
      tmpS.set(k, k, k);
      tmpM.compose(tmpV, s.quat, tmpS);
      hoverParts.forEach((part) => {
        tmpCombined.copy(tmpM).multiply(part.base);
        part.inst.setMatrixAt(idx, tmpCombined);
        part.inst.instanceMatrix.needsUpdate = true;
      });

      if (faceInst) {
        tmpC.setRGB(1 + 0.52 * h, 1 + 0.42 * h, 1 + 0.32 * h);
        faceInst.setColorAt(idx, tmpC);
        if (faceInst.instanceColor) faceInst.instanceColor.needsUpdate = true;
      }
      if (rimInst) {
        tmpC.copy(s.rimColor).multiplyScalar(1 + 0.55 * h);
        rimInst.setColorAt(idx, tmpC);
        if (rimInst.instanceColor) rimInst.instanceColor.needsUpdate = true;
      }
    };

    const setRackHover = (idx: number) => {
      if (idx === hoverRackIdx) return;
      if (hoverRackIdx >= 0) animating.add(hoverRackIdx);
      hoverRackIdx = idx;
      if (idx >= 0) {
        animating.add(idx);
        const s = cardSlots[idx];
        onRackHoverTickRef.current?.(s ? s.kind.startsWith('top') : false);
      }
    };

    const updateCursorAttr = () => {
      const anyHit = hoverStationIdx >= 0 || hoverRackIdx >= 0;
      canvas.style.cursor = anyHit ? 'pointer' : '';
      if (anyHit) canvas.setAttribute('data-cursor', 'Inspect');
      else canvas.removeAttribute('data-cursor');
    };

    const pick = () => {
      if (!pointerIn) {
        hoverStationIdx = -1;
        setRackHover(-1);
        updateCursorAttr();
        return;
      }
      camera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, camera);

      const visibleScreens = screenPickTargets.filter((m) => {
        const sIdx = m.userData.stationIdx as number | undefined;
        if (sIdx === undefined) return false;
        const st = stations[sIdx];
        return st && st.root.visible && Math.abs(camera.position.z - st.zStation - CAM_REST_OFFSET) < 0.85;
      });

      const allTargets: THREE.Object3D[] = [...visibleScreens, ...rackPickTargets];
      if (allTargets.length === 0) {
        hoverStationIdx = -1;
        setRackHover(-1);
        updateCursorAttr();
        return;
      }

      const hits = raycaster.intersectObjects(allTargets, false);
      if (hits.length === 0) {
        hoverStationIdx = -1;
        setRackHover(-1);
      } else {
        const top = hits[0];
        if (top.object.userData.stationIdx !== undefined) {
          hoverStationIdx = top.object.userData.stationIdx as number;
          setRackHover(-1);
        } else {
          hoverStationIdx = -1;
          setRackHover(top.instanceId !== undefined ? top.instanceId : -1);
        }
      }
      updateCursorAttr();
    };

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    };

    const onCanvasMove = (e: PointerEvent) => {
      pointerIn = true;
      updatePointer(e);
      pick();
    };
    const onCanvasLeave = () => {
      pointerIn = false;
      pick();
    };
    const onCanvasClick = () => {
      if (hoverStationIdx >= 0) {
        const item = reelsRef.current[hoverStationIdx];
        if (item) onOpenProjectRef.current(item);
        return;
      }
      if (hoverRackIdx >= 0) {
        const proj = atlasProjects[cardSlots[hoverRackIdx]?.tileIdx ?? 0];
        if (proj) onOpenProjectRef.current(proj);
      }
    };

    canvas.addEventListener('pointermove', onCanvasMove);
    canvas.addEventListener('pointerleave', onCanvasLeave);
    canvas.addEventListener('click', onCanvasClick);

    let raf = 0;
    let frame = 0;
    let lastNow = performance.now();
    let smoothTrack = 0;
    let dockOffset = 0;
    let smoothExit = 0;
    let isVisible = true;
    const activeColor = new THREE.Color(REEL_THEMES[0]);
    const colorA = new THREE.Color();
    const colorB = new THREE.Color();
    const targetColor = new THREE.Color();

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) {
        lastNow = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      frame++;
      const reelCount = Math.max(1, reelsRef.current.length);

      // Portal dive-in progression into frontmost Station 0 after IntroGate warp
      if (diveProgressRef.current > 0) {
        diveProgressRef.current = Math.max(0, diveProgressRef.current - dt / 1.15);
      }
      const diveP = diveProgressRef.current;
      const diveEase = diveP * diveP * diveP;

      // Silky linear scroll-to-corridor dolly + gentle idle docking + 3D Portal Exit Glide into Section 2
      const rawTrack = diveP > 0 ? 0 : scrollProgressRef.current * Math.max(0, reelCount - 1);
      const timeSinceScroll = now - lastScrollTimeRef.current;
      const nearestStop = Math.round(rawTrack);
      const nearDiff = nearestStop - rawTrack;
      const wantsDock = diveP <= 0 && exitProgressRef.current <= 0.02 && timeSinceScroll > 180 && Math.abs(nearDiff) < 0.32;
      dockOffset += ((wantsDock ? nearDiff : 0) - dockOffset) * (1 - Math.exp(-6.5 * dt));

      const prevTrack = smoothTrack;
      if (diveP > 0) {
        smoothTrack = 0;
        dockOffset = 0;
        smoothExit = 0;
      } else {
        smoothTrack += (rawTrack + dockOffset - smoothTrack) * (1 - Math.exp(-8.2 * dt));
        smoothExit += (exitProgressRef.current - smoothExit) * (1 - Math.exp(-8.5 * dt));
      }
      const trackVel = (smoothTrack - prevTrack) / dt;

      // World-space Z stops cleanly at the last station while Section 1 -> 2 chevron flock dissolves in-place,
      // or dives straight down corridor entrance into Station 0 during IntroGate portal entry
      const zCam = CAM_REST_OFFSET - smoothTrack * STATION_STEP + diveEase * 6.8;
      const dimRaw = Math.min(1, Math.max(0, (smoothExit - 0.14) / 0.4));
      const dimEase = dimRaw * dimRaw * (3 - 2 * dimRaw);
      if (renderer) renderer.toneMappingExposure = (1.06 - dimEase * 0.96) * (1 - diveEase * 0.78);

      if (dotsRef.current) {
        const dotsFade = Math.max(0, 1 - Math.max(0, (smoothExit - 0.02) / 0.12));
        dotsRef.current.style.opacity = dotsFade.toFixed(3);
        dotsRef.current.style.transform = `translate3d(-50%, ${((1 - dotsFade) * 14).toFixed(1)}px, 0)`;
        dotsRef.current.style.pointerEvents = dotsFade > 0.2 ? 'auto' : 'none';
      }

      // Subtle parallax + dynamic telephoto FOV breath
      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      const camAlpha = 1 - Math.exp(-5.8 * dt);
      camera.position.x += (mx * 0.18 - camera.position.x) * camAlpha;
      camera.position.y += (CAM_Y - my * 0.08 - camera.position.y) * camAlpha;
      camera.position.z = zCam;
      camera.lookAt(camera.position.x * 0.14, CAM_Y, zCam - 16);

      const targetFov = 52 + diveEase * 18 + Math.min(2.2, Math.abs(trackVel) * 0.85);
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      // Smoothly interpolate corridor theme accent color across stations
      const idxLo = Math.max(0, Math.min(reelCount - 1, Math.floor(smoothTrack)));
      const idxHi = Math.min(reelCount - 1, idxLo + 1);
      const colorMix = smoothTrack - idxLo;
      colorA.setHex(REEL_THEMES[idxLo % REEL_THEMES.length]);
      colorB.setHex(REEL_THEMES[idxHi % REEL_THEMES.length]);
      targetColor.copy(colorA).lerp(colorB, colorMix);
      activeColor.lerp(targetColor, 1 - Math.exp(-9 * dt));
      glowMat.color.copy(activeColor);

      // Move overhead monorail spotlight & vanishing horizon halo smoothly with camera
      gantrySpot.position.set(0, 3.3, zCam + 1.2);
      gantrySpot.target.position.set(0, 1.25, zCam - 3.2);
      glowSprite.position.set(0, CAM_Y - 0.05, zCam - 11.0);

      // Update each world-locked 3D Station (Screen + Blender Gantry Arm + PointLight)
      const hoverZAlpha = 1 - Math.exp(-12 * dt);
      for (let i = 0; i < stations.length; i++) {
        const st = stations[i];
        const dist = zCam - st.zStation; // 3.20 at rest, decreases toward 0 as camera flies past!

        if (dist < 0.25 || dist > 15.5) {
          st.root.visible = false;
          st.light.intensity = 0;
          continue;
        }

        st.root.visible = true;

        // Smooth upward overhead fly-past once camera advances past resting offset (dist < 3.20)
        // Clears the outgoing screen & clamp over top edge so incoming station is clearly revealed underneath!
        const lift = dist < CAM_REST_OFFSET ? Math.pow(Math.max(0, (CAM_REST_OFFSET - dist) / 2.2), 1.25) * 1.05 : 0;
        st.root.position.y = lift;

        // Smooth fog emergence 12.5 -> 8.2, dissolving in-place into v-chevron raster on Section 2 transition
        const emerge = Math.min(1, Math.max(0, (12.5 - dist) / (12.5 - 8.2)));
        const isLast = i === stations.length - 1;
        const vxFade = isLast && smoothExit > 0.04 ? Math.max(0, 1 - (smoothExit - 0.04) / 0.16) : 1;
        st.faceMat.opacity = emerge * vxFade;

        // Subtle forward nudge when pointer hovers this station's 3D screen
        const targetHoverZ = hoverStationIdx === i && smoothExit < 0.04 ? 0.035 : 0;
        st.hoverZ += (targetHoverZ - st.hoverZ) * hoverZAlpha;
        st.screenHolder.position.z = st.hoverZ;

        // Station PointLight illuminates its own corridor neighborhood smoothly in 3D space
        st.light.intensity = Math.max(0, 1 - Math.abs(dist - CAM_REST_OFFSET) / 7.5) * 28 * (1 - dimEase);
      }

      // Project last station face bounding rect into viewport CSS pixels for seamless flock departure
      const lastSt = stations[stations.length - 1];
      if (lastCardRectPropRef.current && lastSt?.faceMesh && faceBox && smoothTrack > reelCount - 1.6) {
        camera.updateMatrixWorld();
        lastSt.faceMesh.updateMatrixWorld(true);
        const minX = faceBox.min.x;
        const maxX = faceBox.max.x;
        const minY = faceBox.min.y;
        const maxY = faceBox.max.y;
        const minZ = faceBox.min.z;
        const maxZ = faceBox.max.z;
        let ndcMinX = Infinity;
        let ndcMaxX = -Infinity;
        let ndcMinY = Infinity;
        let ndcMaxY = -Infinity;
        const xs = [minX, maxX];
        const ys = [minY, maxY];
        const zs = [minZ, maxZ];
        for (const cx of xs) {
          for (const cy of ys) {
            for (const cz of zs) {
              faceCornerVec.set(cx, cy, cz).applyMatrix4(lastSt.faceMesh.matrixWorld).project(camera);
              if (faceCornerVec.x < ndcMinX) ndcMinX = faceCornerVec.x;
              if (faceCornerVec.x > ndcMaxX) ndcMaxX = faceCornerVec.x;
              if (faceCornerVec.y < ndcMinY) ndcMinY = faceCornerVec.y;
              if (faceCornerVec.y > ndcMaxY) ndcMaxY = faceCornerVec.y;
            }
          }
        }
        const vw = canvas.clientWidth || window.innerWidth || 1440;
        const vh = canvas.clientHeight || window.innerHeight || 900;
        const left = (ndcMinX * 0.5 + 0.5) * vw;
        const right = (ndcMaxX * 0.5 + 0.5) * vw;
        const top = (-ndcMaxY * 0.5 + 0.5) * vh;
        const bottom = (-ndcMinY * 0.5 + 0.5) * vh;
        const rectW = right - left;
        const rectH = bottom - top;
        if (rectW >= 120 && rectH >= 70) {
          lastCardRectPropRef.current.current = { left, top, width: rectW, height: rectH };
        }
      }

      if (pointerIn && frame % 3 === 0) pick();

      if (animating.size > 0) {
        const hAlpha = 1 - Math.exp(-13 * dt);
        animating.forEach((idx) => {
          const target = idx === hoverRackIdx ? 1 : 0;
          let h = hoverAmt[idx];
          h += (target - h) * hAlpha;
          if (Math.abs(target - h) < 0.004) h = target;
          hoverAmt[idx] = h;
          applyRackHover(idx, h);
          if (h === target && target === 0) animating.delete(idx);
        });
      }

      if (hoverRackIdx >= 0 && hoverAmt[hoverRackIdx] > 0.04) {
        const s = cardSlots[hoverRackIdx];
        const h = hoverAmt[hoverRackIdx];
        const isLeft = s.kind === 'left' || s.kind === 'top-left';
        const isTop = s.kind === 'top-left' || s.kind === 'top-right';
        const dx = (isTop ? 0.34 : 0.36) * h * (isLeft ? 1 : -1);
        const dy = isTop ? -0.042 * h : 0;
        const cornerX = isLeft ? 0.98 : -0.98;
        const cornerY = -0.54;
        hoverDot.position.set(s.pos.x + dx + cornerX, s.pos.y + dy + cornerY, s.pos.z + 0.045);
        hoverDotMat.opacity = Math.min(1, h * 1.2);
      } else {
        hoverDotMat.opacity += (0 - hoverDotMat.opacity) * (1 - Math.exp(-14 * dt));
      }

      if (motionEnabled) {
        const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        const minZ = zCam - 18.0;
        const maxZ = zCam + 1.0;
        const spanZ = maxZ - minZ;
        for (let i = 0; i < moteCount; i++) {
          let mz = posAttr.getZ(i) + 0.42 * dt;
          if (mz > maxZ) mz -= spanZ;
          if (mz < minZ) mz += spanZ;
          posAttr.setZ(i, mz);
        }
        posAttr.needsUpdate = true;
      }

      composer.render();
    };

    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', onCanvasMove);
      canvas.removeEventListener('pointerleave', onCanvasLeave);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.style.cursor = '';
      canvas.removeAttribute('data-cursor');
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
    };
  }, [motionEnabled]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    mouseRef.current = {
      x: (e.clientX / window.innerWidth) * 2 - 1,
      y: (e.clientY / window.innerHeight) * 2 - 1,
    };
  };

  return (
    <section id="top" ref={sectionRef} className="hero" onPointerMove={handlePointerMove}>
      <div className="hero__pin">
        <canvas ref={canvasRef} className="hero__webgl" aria-hidden="true" />

        <button
          type="button"
          className="sr-only"
          aria-label={`Open ${activeReel.title}`}
          onClick={() => onOpenProject(activeReel)}
        >
          Inspect {activeReel.title}
        </button>

        <div ref={dotsRef} className="hero__dots" role="tablist" aria-label="Featured showcase selector">
          {reels.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={item.title}
              className={`hero__dot-btn${idx === activeIndex ? ' is-active' : ''}`}
              onClick={() => scrollToReel(idx)}
            >
              <span className="hero__dot-bar" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
