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

interface HeroVaultProps {
  reels: ProjectItem[];
  activeIndex: number;
  motionEnabled: boolean;
  onSelectIndex: (idx: number) => void;
  onOpenProject: (item: ProjectItem) => void;
}

// Per-reel refined cinema corridor lighting & backlit card halo colors (matching skhiladze.com)
const REEL_THEMES = [
  { hex: 0xff5f20, glow: 'rgba(255, 95, 32, 0.34)' }, // Showreel 2026: warm copper-amber
  { hex: 0xa445db, glow: 'rgba(164, 69, 219, 0.34)' }, // DIV Lang: cinema magenta-violet
  { hex: 0xa6bad2, glow: 'rgba(166, 186, 210, 0.28)' }, // DeutschPintar: architectural silver-steel
  { hex: 0x2cb89e, glow: 'rgba(44, 184, 158, 0.30)' }, // Lintas Download: muted deep teal
  { hex: 0xe68b38, glow: 'rgba(230, 139, 56, 0.30)' }, // DIV-LLMGate: warm anodized bronze
  { hex: 0x5c8ad6, glow: 'rgba(92, 138, 214, 0.30)' }, // Local Torrent / others: cool cobalt steel
];

// Deep moody architectural matte card tones (obsidian charcoal, warm dark copper-umber, dark slate — NEVER bright grey!)
const RIM_PALETTE = [
  0x13161d, // Deep obsidian
  0x3d281f, // Warm dark copper-terracotta
  0x1a1e26, // Charcoal slate
  0x2e2a29, // Dark architectural taupe
  0x483126, // Muted bronze-umber
  0x161a22, // Midnight navy-slate
  0x342824, // Espresso pewter
  0x252932, // Dark gunmetal
];

function makeFloorChevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#030407';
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
  tex.repeat.set(3, 22);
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
  onSelectIndex,
  onOpenProject,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const manualZRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const swipeStartRef = useRef<number | null>(null);
  const [showreelCut, setShowreelCut] = useState(0);

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const reelsLenRef = useRef(reels.length);
  reelsLenRef.current = reels.length;
  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;
  const onOpenProjectRef = useRef(onOpenProject);
  onOpenProjectRef.current = onOpenProject;

  // Live 3-cut Showreel 2026 animation (Aurora -> Kinetic Type -> Live Telemetry Curve)
  useEffect(() => {
    if (!motionEnabled || activeIndex !== 0) return;
    const id = window.setInterval(() => {
      setShowreelCut((c) => (c + 1) % 3);
    }, 3600);
    return () => window.clearInterval(id);
  }, [motionEnabled, activeIndex]);

  const scrollToReel = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(reels.length - 1, idx));
      onSelectIndex(clamped);
      const sec = sectionRef.current;
      if (!sec) return;
      const runway = Math.max(1, sec.offsetHeight - window.innerHeight);
      const targetTop = sec.offsetTop + (clamped / Math.max(1, reels.length - 1)) * runway;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    },
    [reels.length, onSelectIndex]
  );

  useEffect(() => {
    const syncScroll = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const runway = Math.max(1, sec.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / runway));
      scrollProgressRef.current = p;

      const count = Math.max(1, reelsLenRef.current);
      if (count > 1) {
        const rawPos = p * (count - 1);
        const nearest = Math.round(rawPos);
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

    const initW = canvas.clientWidth || window.innerWidth;
    const initH = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(initW, initH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030407);
    scene.fog = new THREE.FogExp2(0x030407, 0.088);

    // Three.js PMREM Studio Environment Map -> genuine metallic reflections on Blender chrome & brushed steel!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.24;
    roomEnv.dispose();
    pmrem.dispose();

    // ARCHITECTURAL SHIFTED 1-POINT TELEPHOTO CAMERA (FOV = 36°, horizon shifted to ~27% from top!)
    // This makes the divider shelf rail at y = CAM_Y (0.86) project as a 100% FLAT HORIZONTAL LINE
    // right along the top edge of the center Showreel card while keeping all vertical edges razor-straight!
    const CAM_Y = 0.86;
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 80);
    camera.position.set(0, CAM_Y, 7.2);
    const applyCameraShift = (w: number, h: number) => {
      camera.aspect = w / h;
      // Positive y-offset shifts the vanishing point UP to ~27% from top of viewport (1:1 skhiladze.com!)
      camera.setViewOffset(w, h, 0, Math.round(h * 0.22), w, h);
      camera.updateProjectionMatrix();
    };
    applyCameraShift(initW, initH);

    // Three.js Post-Processing Pipeline: RenderPass -> UnrealBloomPass -> OutputPass!
    const composer = new EffectComposer(renderer);
    composer.setSize(initW, initH);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.28, 0.55, 0.82);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // DARK MOODY CINEMA LIGHTING: low ambient + narrow metallic spotlight on gantry + warm central aisle core!
    scene.add(new THREE.AmbientLight(0x0f121a, 0.42));

    // Narrow spotlight focused ONLY on the overhead brushed-silver Blender monorail & chrome actuator!
    const gantrySpot = new THREE.SpotLight(0xeef4ff, 9.5, 16, Math.PI / 8, 0.72, 1.5);
    gantrySpot.position.set(0, 3.6, 3.8);
    gantrySpot.target.position.set(0, 1.15, -0.5);
    scene.add(gantrySpot, gantrySpot.target);

    // Central core backlight behind the clamped screen radiating warm amber/violet outward onto inner card edges!
    const coreAccent = new THREE.PointLight(REEL_THEMES[0].hex, 26, 18, 1.65);
    coreAccent.position.set(0, CAM_Y - 0.14, -2.2);
    scene.add(coreAccent);

    const deepCoreAccent = new THREE.PointLight(REEL_THEMES[0].hex, 24, 24, 1.45);
    deepCoreAccent.position.set(0, CAM_Y, -8.2);
    scene.add(deepCoreAccent);

    // Soft overhead volumetric back-glow sprite sitting right behind gantry clamp at vanishing point
    const glowTex = makeGlowSpriteTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(REEL_THEMES[0].hex),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, CAM_Y - 0.04, -10.0);
    glowSprite.scale.set(6.5, 6.5, 1);
    scene.add(glowSprite);

    // Pure deep-black obsidian chevron walkway floor (zero muddy brown wash!)
    const floorTex = makeFloorChevronTexture();
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 46),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x0c0e14,
        roughness: 0.96,
        metalness: 0.04,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -1.66, -12);
    scene.add(floorMesh);

    // Dark anodized matte horizontal guide channel right at y = CAM_Y (0.86) -> crisp flat architectural rail, ZERO glare!
    const railMat = new THREE.MeshStandardMaterial({ color: 0x151820, metalness: 0.28, roughness: 0.84 });
    const railDarkMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, metalness: 0.2, roughness: 0.9 });
    const shelfBarGeo = new THREE.BoxGeometry(2.6, 0.011, 32);
    const shelfBackGeo = new THREE.BoxGeometry(2.5, 0.072, 32);

    const railGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const sx = side * 2.38;
      const topRib = new THREE.Mesh(shelfBarGeo, railMat);
      topRib.position.set(sx, CAM_Y + 0.03, -10);
      const midRib = new THREE.Mesh(shelfBarGeo, railMat);
      midRib.position.set(sx, CAM_Y, -10);
      const botRib = new THREE.Mesh(shelfBarGeo, railMat);
      botRib.position.set(sx, CAM_Y - 0.03, -10);
      const channelBack = new THREE.Mesh(shelfBackGeo, railDarkMat);
      channelBack.position.set(sx + side * 0.08, CAM_Y, -10);
      railGroup.add(topRib, midRib, botRib, channelBack);
    }
    scene.add(railGroup);

    // Floating warm golden bokeh embers drifting gently through the corridor
    const moteTex = makeParticleTexture();
    const moteCount = 115;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.sin(i * 19.7) * 0.52 + (i % 2 === 0 ? 0.1 : -0.1)) * 5.8;
      motePos[i * 3 + 1] = CAM_Y - 0.55 + Math.cos(i * 11.3) * 1.95;
      motePos[i * 3 + 2] = 4.2 - (i / moteCount) * 19.0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.072,
      map: moteTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Glowing `#fb5e28` LED dot snapped to hovered rack card corner (crisp bloomed pinpoint!)
    const hoverDotTex = makeHoverDotTexture();
    const hoverDotMat = new THREE.SpriteMaterial({
      map: hoverDotTex,
      color: new THREE.Color(1.85, 0.92, 0.48),
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const hoverDot = new THREE.Sprite(hoverDotMat);
    hoverDot.scale.set(0.13, 0.13, 1);
    hoverDot.renderOrder = 20;

    const vaultGroup = new THREE.Group();
    vaultGroup.add(hoverDot);
    scene.add(vaultGroup);

    // Dense 64-bay archive corridor (zStep = 0.34 starting at z=2.55 -> reveals 12+ stepped card edges per side!)
    const zStep = 0.34;
    const bays = 64;
    const toothGeo = new THREE.BoxGeometry(0.016, 0.068, 0.016);
    const teethInst = new THREE.InstancedMesh(toothGeo, railMat, bays * 2);
    const toothDummy = new THREE.Object3D();
    for (let i = 0; i < bays; i++) {
      const zBay = 2.55 - i * zStep;
      toothDummy.position.set(-1.12, CAM_Y, zBay);
      toothDummy.updateMatrix();
      teethInst.setMatrixAt(i * 2, toothDummy.matrix);
      toothDummy.position.set(1.12, CAM_Y, zBay);
      toothDummy.updateMatrix();
      teethInst.setMatrixAt(i * 2 + 1, toothDummy.matrix);
    }
    teethInst.instanceMatrix.needsUpdate = true;
    vaultGroup.add(teethInst);

    // Overhead Blender gantry monorail & telescoping pinch-clamp aligned cleanly with shifted 1-point camera!
    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 0.72, 1.05);
    scene.add(rigGroup);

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
      glowTex,
      glowMat,
      railMat,
      railDarkMat,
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

    const loader = new GLTFLoader();
    loader.load(
      './models/gantry_rig.glb',
      (gltf) => {
        if (disposed) return;
        const rig = gltf.scene;
        rig.scale.setScalar(0.64);
        // Boost emissive intensity slightly on the orange carriage LED so UnrealBloomPass makes it glow cleanly
        rig.traverse((obj) => {
          const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m && m.name && m.name.includes('LedOrange')) {
            m.emissiveIntensity = 3.2;
          }
        });
        rigGroup.add(rig);
      },
      undefined,
      () => {
        if (disposed) return;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.8, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x808998, metalness: 0.9, roughness: 0.22 })
        );
        bar.position.y = 0.9;
        rigGroup.add(bar);
      }
    );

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
    const pickTargets: THREE.InstancedMesh[] = [];
    let faceInst: THREE.InstancedMesh | null = null;
    let rimInst: THREE.InstancedMesh | null = null;

    // 64 dense bays × 6 slots (384 sleek edge-to-edge archive cards) + subtle organic pull stagger!
    const collectCardSlots = (): CardSlot[] => {
      const slots: CardSlot[] = [];
      const dummy = new THREE.Object3D();
      let seq = 0;

      const pushCard = (x: number, y: number, z: number, kind: RackKind, scale: number) => {
        const hash = Math.sin(seq * 12.9898 + 4.1414) * 43758.5453;
        const fracHash = hash - Math.floor(hash);
        const staggerX = kind === 'left' ? (fracHash - 0.45) * 0.18 : kind === 'right' ? (0.45 - fracHash) * 0.18 : 0;
        const staggerY = kind === 'top-left' || kind === 'top-right' ? (fracHash - 0.5) * 0.05 : 0;

        dummy.position.set(x + staggerX, y + staggerY, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();

        const rimHex = RIM_PALETTE[(seq * 3 + Math.floor(fracHash * 5)) % RIM_PALETTE.length];
        slots.push({
          matrix: dummy.matrix.clone(),
          pos: dummy.position.clone(),
          quat: dummy.quaternion.clone(),
          scale,
          tileIdx: (seq * 5) % atlas.tileCount,
          rimColor: new THREE.Color(rimHex),
          kind,
        });
        seq++;
      };

      for (let i = 0; i < bays; i++) {
        const zBay = 2.55 - i * zStep;
        // Upper ceiling rack rows resting cleanly RIGHT ABOVE the flat dark horizontal shelf rail (y = 0.86)
        pushCard(-1.76, CAM_Y + 0.52, zBay, 'top-left', 0.56);
        pushCard(1.76, CAM_Y + 0.52, zBay, 'top-right', 0.56);

        // Middle wall rack rows cleanly below the horizontal shelf rail (wider aisle shows 12+ layered edges!)
        pushCard(-2.06, CAM_Y - 0.62, zBay - 0.11, 'left', 0.60);
        pushCard(2.06, CAM_Y - 0.62, zBay - 0.11, 'right', 0.60);

        // Lower wall rack rows framing the dark obsidian chevron aisle
        pushCard(-2.08, CAM_Y - 1.66, zBay - 0.22, 'left', 0.60);
        pushCard(2.08, CAM_Y - 1.66, zBay - 0.22, 'right', 0.60);
      }
      return slots;
    };

    const cardSlots = collectCardSlots();

    const makeAtlasInstancedMaterial = (baseMat: THREE.MeshStandardMaterial) => {
      const mat = baseMat.clone();
      mat.map = atlas.texture;
      mat.color.setHex(0xffffff);
      mat.roughness = 0.62;
      mat.metalness = 0.06;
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
      mat.customProgramCacheKey = () => 'vault_atlas_tile_v4';
      return mat;
    };

    const populateFallbackCards = () => {
      const geo = new THREE.BoxGeometry(2.56, 1.62, 0.024);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.18 });
      const inst = new THREE.InstancedMesh(geo, mat, cardSlots.length);
      cardSlots.forEach((s, idx) => {
        inst.setMatrixAt(idx, s.matrix);
        inst.setColorAt(idx, s.rimColor);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      faceInst = inst;
      hoverParts.push({ inst, base: new THREE.Matrix4() });
      pickTargets.push(inst);
      vaultGroup.add(inst);
      disposables.push(geo, mat, inst);
    };

    const buildInstancedCorridor = (sceneObj: THREE.Object3D) => {
      sceneObj.updateMatrixWorld(true);
      const childMeshes: THREE.Mesh[] = [];
      sceneObj.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          childMeshes.push(node as THREE.Mesh);
        }
      });

      if (childMeshes.length === 0) {
        populateFallbackCards();
        return;
      }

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
          mat.metalness = 0.16;
          mat.roughness = 0.72;
        } else {
          clonedGeo.setAttribute('aTileOffset', new THREE.InstancedBufferAttribute(tileOffsets, 2));
        }

        const inst = new THREE.InstancedMesh(clonedGeo, mat, cardSlots.length);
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
        pickTargets.push(inst);
        vaultGroup.add(inst);
        disposables.push(clonedGeo, mat, inst);
      });
    };

    loader.load(
      './models/vault_card.glb',
      (gltf) => {
        if (disposed) return;
        buildInstancedCorridor(gltf.scene);
      },
      undefined,
      () => {
        if (disposed) return;
        populateFallbackCards();
      }
    );

    const onResize = () => {
      if (!renderer || !canvas) return;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      applyCameraShift(w, h);
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    // ---- Pointer hover (lateral/vertical rack slide-out + HDR bloomed orange corner LED) ----
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hoverAmt = new Float32Array(cardSlots.length);
    const animating = new Set<number>();
    const tmpV = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpCombined = new THREE.Matrix4();
    const tmpC = new THREE.Color();
    const activeColor = new THREE.Color(REEL_THEMES[0].hex);
    const targetColor = new THREE.Color(REEL_THEMES[0].hex);
    let hoverIdx = -1;
    let pointerIn = false;
    let dragging = false;
    let dragLastX = 0;
    let dragDist = 0;

    const applyHover = (idx: number, h: number) => {
      const s = cardSlots[idx];
      if (!s) return;

      tmpV.copy(s.pos);
      if (s.kind === 'left') {
        tmpV.x += 0.34 * h;
        tmpV.z += 0.03 * h;
      } else if (s.kind === 'right') {
        tmpV.x -= 0.34 * h;
        tmpV.z += 0.03 * h;
      } else {
        tmpV.y -= 0.26 * h;
        tmpV.z += 0.03 * h;
      }

      const k = s.scale * (1 + 0.02 * h);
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

    const setHover = (idx: number) => {
      if (idx === hoverIdx) return;
      if (hoverIdx >= 0) animating.add(hoverIdx);
      hoverIdx = idx;
      if (idx >= 0) animating.add(idx);
      canvas.style.cursor = idx >= 0 ? 'pointer' : '';
      if (idx >= 0) canvas.setAttribute('data-cursor', 'Inspect');
      else canvas.removeAttribute('data-cursor');
    };

    const pick = () => {
      if (pickTargets.length === 0 || !pointerIn || dragging) {
        setHover(-1);
        return;
      }
      vaultGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      const id = hits.length > 0 ? hits[0].instanceId : undefined;
      setHover(id !== undefined ? id : -1);
    };

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    };

    const onCanvasMove = (e: PointerEvent) => {
      pointerIn = true;
      updatePointer(e);
      if (dragging) {
        const dx = e.clientX - dragLastX;
        dragLastX = e.clientX;
        dragDist += Math.abs(dx);
        manualZRef.current -= dx * 0.01;
      }
      pick();
    };
    const onCanvasLeave = () => {
      pointerIn = false;
      pick();
    };
    const onCanvasDown = (e: PointerEvent) => {
      dragging = true;
      dragLastX = e.clientX;
      dragDist = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    const onCanvasUp = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      updatePointer(e);
      pick();
    };
    const onCanvasClick = () => {
      if (dragDist > 6) return;
      if (hoverIdx >= 0) {
        const proj = atlasProjects[cardSlots[hoverIdx]?.tileIdx ?? 0];
        if (proj) onOpenProjectRef.current(proj);
      }
    };

    canvas.addEventListener('pointermove', onCanvasMove);
    canvas.addEventListener('pointerleave', onCanvasLeave);
    canvas.addEventListener('pointerdown', onCanvasDown);
    canvas.addEventListener('pointerup', onCanvasUp);
    canvas.addEventListener('pointercancel', onCanvasUp);
    canvas.addEventListener('click', onCanvasClick);

    let raf = 0;
    let frame = 0;
    let lastNow = performance.now();
    let currentZ = 0;
    let smoothTrack = 0;
    let isVisible = true;
    const colorA = new THREE.Color();
    const colorB = new THREE.Color();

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
      const t = now * 0.001;
      const reelCount = Math.max(1, reelsLenRef.current);

      // C-infinity smooth dwell curve: gently weighted around every reel stop, crisp glide between stops,
      // ZERO sharp corners, ZERO discontinuities forward or backward!
      const rawTrack = scrollProgressRef.current * Math.max(0, reelCount - 1);
      const weightedTarget = rawTrack - (0.82 * Math.sin(Math.PI * 2 * rawTrack)) / (Math.PI * 2);

      // dt-normalized exponential smoothing (silky Lenis-like buttery glide on stepped 100px mouse wheels!)
      const prevTrack = smoothTrack;
      const trackAlpha = 1 - Math.exp(-7.8 * dt);
      smoothTrack += (weightedTarget - smoothTrack) * trackAlpha;
      const trackVel = (smoothTrack - prevTrack) / dt;

      // Sync dense 64-bay 3D corridor smoothly to continuous smoothTrack (dt-normalized, zero snap!)
      const targetZ = smoothTrack * 4.08 + manualZRef.current;
      const zAlpha = 1 - Math.exp(-10.5 * dt);
      const prevZ = currentZ;
      currentZ += (targetZ - currentZ) * zAlpha;
      const zVel = (currentZ - prevZ) / dt;
      vaultGroup.position.z = ((currentZ % zStep) + zStep) % zStep;

      // SINGLE CONTINUOUS WORLD-TRACK PROJECTION FOR EVERY CENTER CARD:
      // d = i - smoothTrack (0 = clamped in front, >0 = deeper down corridor, <0 = flying up past lens)
      // Constant zIndex = 40 - i prevents any z-fighting or layer pop!
      const vh = window.innerHeight || 900;
      for (let i = 0; i < reelCount; i++) {
        const el = frameRefs.current[i];
        if (!el) continue;

        const d = i - smoothTrack;
        if (d < -0.78 || d > 1.18) {
          el.style.visibility = 'hidden';
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.visibility = 'visible';
        el.style.zIndex = String(40 - i);
        el.style.pointerEvents = Math.abs(d) < 0.24 ? 'auto' : 'none';

        if (d >= 0) {
          // Approaching forward along the overhead rail from deep inside the corridor (d: 1.18 -> 0)
          const sc = 1 / (1 + d * 1.12); // true 3D perspective projection (0.47 -> 1.00)
          const ty = -d * 58;
          // 100% solid opaque from d <= 0.72 all the way to 0; smooth fog fade only far back (0.72..1.15)
          const fogT = Math.min(1, Math.max(0, (1.15 - d) / 0.43));
          const op = fogT * fogT * (3 - 2 * fogT);
          el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
          el.style.opacity = op.toFixed(3);
        } else {
          // Camera flying smoothly UNDERNEATH the card (d: 0 -> -0.78):
          // Zero initial velocity jerk (pow 1.65) -> accelerates smoothly UP & OVER top viewport edge!
          const k = Math.min(1, -d / 0.74);
          const p = Math.pow(k, 1.65);
          const sc = 1 + p * 0.72;
          const ty = -p * (vh * 0.88);
          const op = k > 0.86 ? Math.max(0, 1 - (k - 0.86) / 0.14) : 1;
          el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
          el.style.opacity = op.toFixed(3);
        }
      }

      // Continuous per-pixel corridor color morph between reel themes (zero abrupt jumps!)
      const idxLo = Math.max(0, Math.min(reelCount - 1, Math.floor(smoothTrack)));
      const idxHi = Math.min(reelCount - 1, idxLo + 1);
      const colorMix = smoothTrack - idxLo;
      colorA.setHex(REEL_THEMES[idxLo % REEL_THEMES.length].hex);
      colorB.setHex(REEL_THEMES[idxHi % REEL_THEMES.length].hex);
      targetColor.copy(colorA).lerp(colorB, colorMix);
      activeColor.lerp(targetColor, 1 - Math.exp(-9 * dt));
      coreAccent.color.copy(activeColor);
      deepCoreAccent.color.copy(activeColor);
      glowMat.color.copy(activeColor);
      if (sectionRef.current && frame % 2 === 0) {
        const r = Math.round(activeColor.r * 255);
        const g = Math.round(activeColor.g * 255);
        const b = Math.round(activeColor.b * 255);
        sectionRef.current.style.setProperty('--vault-glow', `rgba(${r}, ${g}, ${b}, 0.34)`);
      }

      // C-infinity continuous gantry arm motion (smooth bell arc between stops — ZERO teleporting!)
      const fracMod = smoothTrack - Math.floor(smoothTrack);
      const bell = Math.sin(fracMod * Math.PI); // 0 at every reel stop, smooth 1 at exact midpoint!
      rigGroup.rotation.x = Math.max(-0.06, Math.min(0.06, zVel * 0.008));
      rigGroup.position.y = 0.72 + bell * 0.11 + (motionEnabled ? Math.sin(t * 1.4) * 0.004 : 0);
      rigGroup.position.z = 1.05 - bell * 0.95;

      // Subtle dt-normalized telephoto FOV speed surge while scrolling
      const targetFov = 36 + Math.min(2.4, Math.abs(trackVel) * 0.95);
      if (Math.abs(camera.fov - targetFov) > 0.015) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      if (pointerIn && !dragging && frame % 3 === 0) pick();

      if (animating.size > 0) {
        const hAlpha = 1 - Math.exp(-13 * dt);
        animating.forEach((idx) => {
          const target = idx === hoverIdx ? 1 : 0;
          let h = hoverAmt[idx];
          h += (target - h) * hAlpha;
          if (Math.abs(target - h) < 0.004) h = target;
          hoverAmt[idx] = h;
          applyHover(idx, h);
          if (h === target && target === 0) animating.delete(idx);
        });
      }

      if (hoverIdx >= 0 && hoverAmt[hoverIdx] > 0.04) {
        const s = cardSlots[hoverIdx];
        const h = hoverAmt[hoverIdx];
        const dx = s.kind === 'left' ? 0.34 * h : s.kind === 'right' ? -0.34 * h : 0;
        const dy = s.kind === 'top-left' || s.kind === 'top-right' ? -0.26 * h : 0;
        const cornerX = s.kind === 'left' || s.kind === 'top-left' ? 1.2 * s.scale : -1.2 * s.scale;
        const cornerY = -0.72 * s.scale;
        hoverDot.position.set(s.pos.x + dx + cornerX, s.pos.y + dy + cornerY, s.pos.z + 0.05);
        hoverDotMat.opacity = Math.min(1, h * 1.2);
      } else {
        hoverDotMat.opacity += (0 - hoverDotMat.opacity) * (1 - Math.exp(-14 * dt));
      }

      if (motionEnabled) {
        const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        const dzStep = (0.55 + zVel * 0.06) * dt;
        for (let i = 0; i < moteCount; i++) {
          let mz = posAttr.getZ(i) + dzStep;
          if (mz > 4.6) mz = -14.5;
          if (mz < -14.5) mz = 4.6;
          posAttr.setZ(i, mz);
        }
        posAttr.needsUpdate = true;
      }

      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      const camAlpha = 1 - Math.exp(-5.5 * dt);
      camera.position.x += (mx * 0.22 - camera.position.x) * camAlpha;
      camera.position.y += (CAM_Y - my * 0.1 - camera.position.y) * camAlpha;
      camera.lookAt(camera.position.x * 0.15, CAM_Y, -16);

      coreAccent.intensity = 25 + (motionEnabled ? Math.sin(t * 1.8) * 2.2 : 0);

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
      canvas.removeEventListener('pointerdown', onCanvasDown);
      canvas.removeEventListener('pointerup', onCanvasUp);
      canvas.removeEventListener('pointercancel', onCanvasUp);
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

        <div className="hero__stage">
          <div className="hero__stack">
            {reels.map((item, idx) => (
              <div
                key={item.id}
                ref={(el) => {
                  frameRefs.current[idx] = el;
                }}
                className="hero__frame-wrap"
                role="button"
                tabIndex={idx === activeIndex ? 0 : -1}
                aria-label={`Open ${item.title}`}
                aria-hidden={idx !== activeIndex}
                data-cursor="Inspect"
                style={{
                  visibility: idx === 0 ? 'visible' : 'hidden',
                  opacity: idx === 0 ? 1 : 0,
                  pointerEvents: idx === 0 ? 'auto' : 'none',
                }}
                onPointerDown={(e) => {
                  swipeStartRef.current = e.clientX;
                }}
                onPointerUp={(e) => {
                  if (swipeStartRef.current !== null) {
                    const dx = e.clientX - swipeStartRef.current;
                    swipeStartRef.current = null;
                    if (Math.abs(dx) > 48) {
                      scrollToReel(
                        dx < 0 ? (activeIndex + 1) % reels.length : (activeIndex - 1 + reels.length) % reels.length
                      );
                      return;
                    }
                  }
                }}
                onClick={() => onOpenProject(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenProject(item);
                  }
                }}
              >
                <span className="hero__clamp-lip" aria-hidden="true" />

                {idx === 0 ? (
                  <div className="hero__showreel">
                    <div className={`hero__reel-cut${showreelCut === 0 ? ' is-on' : ''}`}>
                      <img
                        className={`hero__img${motionEnabled ? ' is-live' : ''}`}
                        src={item.image}
                        alt={`${item.title} showcase`}
                      />
                    </div>

                    <div className={`hero__reel-cut hero__reel-type${showreelCut === 1 ? ' is-on' : ''}`}>
                      <div className="hero__reel-type-sub">What if your</div>
                      <div className="hero__reel-type-big">systems</div>
                      <div className="hero__reel-type-end">
                        ran with zero GC
                        <span className="hero__reel-dots" aria-hidden="true">
                          <i style={{ background: '#fb5e28' }} />
                          <i style={{ background: '#a445db' }} />
                          <i style={{ background: '#d9ff26' }} />
                        </span>
                      </div>
                    </div>

                    <div className={`hero__reel-cut hero__reel-curve${showreelCut === 2 ? ' is-on' : ''}`}>
                      <div className="hero__curve-head">
                        <div>
                          <span className="hero__curve-kicker">BENCHMARK · LIVE COMPILER</span>
                          <div className="hero__curve-title">Zero GC in 8.66 ms.</div>
                        </div>
                        <div className="hero__curve-stats">
                          <div>
                            <span>THROUGHPUT</span>
                            <b>314,357/s</b>
                          </div>
                          <div>
                            <span>WASM CORE</span>
                            <b>1,076 B</b>
                          </div>
                        </div>
                      </div>
                      <svg className="hero__curve-svg" viewBox="0 0 600 175" preserveAspectRatio="none" aria-hidden="true">
                        <defs>
                          <linearGradient id="divoCurveFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="rgba(130, 185, 255, 0.34)" />
                            <stop offset="100%" stopColor="rgba(130, 185, 255, 0)" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M 10 160 C 90 158, 130 48, 225 46 C 300 44, 330 92, 410 88 C 480 84, 535 148, 590 156 L 590 175 L 10 175 Z"
                          fill="url(#divoCurveFill)"
                        />
                        <path
                          d="M 10 160 C 90 158, 130 48, 225 46 C 300 44, 330 92, 410 88 C 480 84, 535 148, 590 156"
                          fill="none"
                          stroke="rgba(218, 236, 255, 0.85)"
                          strokeWidth="2.2"
                        />
                        <circle cx="225" cy="46" r="5" fill="#ffffff" />
                        <circle cx="225" cy="46" r="14" fill="rgba(160, 212, 255, 0.32)" />
                      </svg>
                    </div>

                    <div className="hero__reel-meta" aria-hidden="true">
                      <span className="hero__reel-meta-l">
                        <i /> 01 — SYSTEMS, AI &amp; 3D
                      </span>
                      <span className="hero__reel-meta-r">DIVO · FOLIO 2026</span>
                    </div>
                  </div>
                ) : (
                  <>
                    <img
                      className="hero__img"
                      src={item.image}
                      alt={`${item.title} showcase`}
                    />
                    <div className="hero__telemetry">
                      <span className="hero__telemetry-dot" aria-hidden="true" />
                      <span>{item.telemetryTag}</span>
                    </div>
                  </>
                )}

                <div className="hero__frame-vignette" />

                <div className="hero__pill">
                  <span>{item.title}</span>
                  <span className="hero__pill-sub">{item.category}</span>
                </div>

                <span className="hero__play" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="7 4 20 12 7 20 7 4" />
                  </svg>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="hero__dots" role="tablist" aria-label="Featured showcase selector">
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
