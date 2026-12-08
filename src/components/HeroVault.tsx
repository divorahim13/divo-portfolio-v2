import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { createVaultAtlasTexture } from '../utils/vaultAtlas';

interface HeroVaultProps {
  reels: ProjectItem[];
  activeIndex: number;
  motionEnabled: boolean;
  onSelectIndex: (idx: number) => void;
  onOpenProject: (item: ProjectItem) => void;
}

// Refined architectural corridor accent colors per reel (cinematic, never oversaturated neon)
const REEL_PALETTE = [
  0xff6224, // Showreel 2026: warm copper-amber
  0x8b44c9, // DIV Lang: muted cinema violet
  0x8ea4be, // DeutschPintar: cool architectural silver-slate
  0x269e8a, // Lintas Download: muted deep teal
  0xd98032, // DIV-LLMGate: warm anodized bronze
  0x4b74b8, // Local Torrent / others: refined steel blue
];

function makeFloorChevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(242, 242, 239, 0.085)';
    ctx.lineWidth = 1.4;
    const step = 32;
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
  tex.repeat.set(3, 18);
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.24, 'rgba(255, 255, 255, 0.45)');
    g.addColorStop(0.62, 'rgba(255, 255, 255, 0.08)');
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
    g.addColorStop(0, 'rgba(255, 224, 196, 0.95)');
    g.addColorStop(0.4, 'rgba(255, 175, 125, 0.35)');
    g.addColorStop(1, 'rgba(255, 160, 100, 0)');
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
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(255, 232, 214, 1)');
    g.addColorStop(0.18, 'rgba(251, 94, 40, 0.98)');
    g.addColorStop(0.42, 'rgba(251, 94, 40, 0.42)');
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

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const reelsLenRef = useRef(reels.length);
  reelsLenRef.current = reels.length;
  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;
  const onOpenProjectRef = useRef(onOpenProject);
  onOpenProjectRef.current = onOpenProject;

  // Smoothly scroll the pinned runway to a specific featured reel index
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

  // Sync vertical scroll inside the 460vh Hero runway to active reel index + continuous 3D tunnel progress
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

  // Keyboard arrows move forward/backward inside the pinned Hero runway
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);
    scene.fog = new THREE.FogExp2(0x07090e, 0.068);

    const camera = new THREE.PerspectiveCamera(
      46,
      (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight),
      0.1,
      90
    );
    camera.position.set(0, 0.08, 5.1);

    // Sculptural library rack & central steel gantry lighting
    scene.add(new THREE.AmbientLight(0x1a2232, 1.15));

    const overheadCool = new THREE.DirectionalLight(0xdce8ff, 1.75);
    overheadCool.position.set(0.4, 8.5, 5.0);
    scene.add(overheadCool);

    // Dynamic corridor core light (shifts hue smoothly per featured reel!)
    const coreAccent = new THREE.PointLight(REEL_PALETTE[0], 34, 28, 1.42);
    coreAccent.position.set(0, 1.35, -7.8);
    scene.add(coreAccent);

    const gantryAccent = new THREE.PointLight(REEL_PALETTE[0], 9.0, 18, 1.48);
    gantryAccent.position.set(0, 1.85, -2.4);
    scene.add(gantryAccent);

    scene.add(new THREE.HemisphereLight(0x30415c, 0x07090e, 1.05));

    // Volumetric vanishing horizon halo behind ceiling gantry (tinted per reel)
    const glowTex = makeGlowSpriteTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(REEL_PALETTE[0]),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, 0.78, -19);
    glowSprite.scale.set(13.5, 13.5, 1);
    scene.add(glowSprite);

    // Dark central chevron walkway aisle framed by lower racks
    const floorTex = makeFloorChevronTexture();
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 56),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x10141d,
        roughness: 0.92,
        metalness: 0.12,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -2.62, -16);
    scene.add(floorMesh);

    // Sleek horizontal brushed-aluminum divider rails between upper ceiling rack & wall racks (matching skhiladze.com)
    const railMat = new THREE.MeshStandardMaterial({ color: 0x4b5566, metalness: 0.86, roughness: 0.34 });
    const shelfGeo = new THREE.BoxGeometry(2.6, 0.055, 36);
    const shelfL = new THREE.Mesh(shelfGeo, railMat);
    shelfL.position.set(-2.78, 1.30, -10);
    const shelfR = new THREE.Mesh(shelfGeo, railMat);
    shelfR.position.set(2.78, 1.30, -10);
    scene.add(shelfL, shelfR);

    // Floating warm dust motes drifting through the corridor light
    const moteTex = makeParticleTexture();
    const moteCount = 72;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.sin(i * 19.7) * 0.5 + (i % 2 === 0 ? 0.14 : -0.14)) * 7.2;
      motePos[i * 3 + 1] = Math.cos(i * 11.3) * 2.8;
      motePos[i * 3 + 2] = 2.8 - (i / moteCount) * 20.0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.082,
      map: moteTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Glowing orange LED dot sprite snapped to hovered rack card corner (1:1 skhiladze.com)
    const hoverDotTex = makeHoverDotTexture();
    const hoverDotMat = new THREE.SpriteMaterial({
      map: hoverDotTex,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const hoverDot = new THREE.Sprite(hoverDotMat);
    hoverDot.scale.set(0.32, 0.32, 1);
    hoverDot.renderOrder = 20;

    const vaultGroup = new THREE.Group();
    vaultGroup.add(hoverDot);
    scene.add(vaultGroup);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 1.08, -1.62);
    scene.add(rigGroup);

    // Build 12-tile 16:10 landscape archive atlas from Divo's real projects
    const atlasProjects: ProjectItem[] = PROJECTS.filter((p) => p.darkSafe !== false && !p.isDummy).slice(0, 12);
    while (atlasProjects.length < 12) {
      atlasProjects.push(atlasProjects[atlasProjects.length % Math.max(1, atlasProjects.length)]);
    }
    const atlasEntries = atlasProjects.map((p) => ({ title: p.title, tag: p.category, image: p.image }));
    const atlas = createVaultAtlasTexture(atlasEntries);

    const disposables: Array<{ dispose: () => void }> = [
      floorTex,
      glowTex,
      glowMat,
      railMat,
      shelfGeo,
      moteTex,
      moteGeo,
      moteMat,
      hoverDotTex,
      hoverDotMat,
      atlas,
    ];
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(
      './models/gantry_rig.glb',
      (gltf) => {
        if (disposed) return;
        const rig = gltf.scene;
        rig.scale.setScalar(1.06);
        rigGroup.add(rig);
      },
      undefined,
      () => {
        if (disposed) return;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.4, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x626b7a, metalness: 0.9, roughness: 0.24 })
        );
        bar.position.y = 1.2;
        rigGroup.add(bar);
      }
    );

    const zStep = 0.54;
    interface CardSlot {
      matrix: THREE.Matrix4;
      pos: THREE.Vector3;
      quat: THREE.Quaternion;
      scale: number;
      tileIdx: number;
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

    // 34 dense forward-facing (ry=0) landscape filing-card bays flanking corridor & ceiling (1:1 skhiladze.com!)
    const collectCardSlots = (): CardSlot[] => {
      const slots: CardSlot[] = [];
      const dummy = new THREE.Object3D();
      let seq = 0;

      const pushCard = (x: number, y: number, z: number, kind: RackKind, scale = 1.0) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0); // Forward-facing filing rack cards perpendicular to Z!
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        slots.push({
          matrix: dummy.matrix.clone(),
          pos: dummy.position.clone(),
          quat: dummy.quaternion.clone(),
          scale,
          tileIdx: (seq * 5) % atlas.tileCount,
          kind,
        });
        seq++;
      };

      const bays = 34;
      for (let i = 0; i < bays; i++) {
        const zBay = 2.85 - i * zStep;
        // Upper ceiling rack rows flanking central steel gantry (above horizontal shelf rail)
        pushCard(-2.34, 2.16, zBay, 'top-left', 0.96);
        pushCard(2.34, 2.16, zBay, 'top-right', 0.96);

        // Middle wall rack rows (below horizontal shelf rail)
        pushCard(-2.64, 0.40, zBay - 0.14, 'left', 1.02);
        pushCard(2.64, 0.40, zBay - 0.14, 'right', 1.02);

        // Lower wall rack rows tightly stacked below middle row framing dark chevron walkway
        pushCard(-2.64, -1.20, zBay - 0.28, 'left', 1.02);
        pushCard(2.64, -1.20, zBay - 0.28, 'right', 1.02);
      }
      return slots;
    };

    const cardSlots = collectCardSlots();

    const makeAtlasInstancedMaterial = (baseMat: THREE.MeshStandardMaterial) => {
      const mat = baseMat.clone();
      mat.map = atlas.texture;
      mat.color.setHex(0xffffff);
      mat.roughness = 0.42;
      mat.metalness = 0.14;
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
      mat.customProgramCacheKey = () => 'vault_atlas_tile_v2';
      return mat;
    };

    const populateFallbackCards = () => {
      const geo = new THREE.BoxGeometry(2.46, 1.56, 0.095);
      const mat = new THREE.MeshStandardMaterial({ color: 0x202632, roughness: 0.34, metalness: 0.72 });
      const inst = new THREE.InstancedMesh(geo, mat, cardSlots.length);
      const white = new THREE.Color(1, 1, 1);
      cardSlots.forEach((s, idx) => {
        inst.setMatrixAt(idx, s.matrix);
        inst.setColorAt(idx, white);
      });
      inst.instanceMatrix.needsUpdate = true;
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
          mat.color.setHex(0x2e333e);
          mat.metalness = 0.56;
          mat.roughness = 0.50;
        } else {
          clonedGeo.setAttribute('aTileOffset', new THREE.InstancedBufferAttribute(tileOffsets, 2));
        }

        const inst = new THREE.InstancedMesh(clonedGeo, mat, cardSlots.length);
        cardSlots.forEach((slot, idx) => {
          combined.copy(slot.matrix).multiply(srcMesh.matrixWorld);
          inst.setMatrixAt(idx, combined);
          inst.setColorAt(idx, white);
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
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    // ---- Pointer hover (lateral/vertical pull-out + glowing orange LED) & drag on the racks ----
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hoverAmt = new Float32Array(cardSlots.length);
    const animating = new Set<number>();
    const tmpV = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpCombined = new THREE.Matrix4();
    const tmpC = new THREE.Color();
    const activeColor = new THREE.Color(REEL_PALETTE[0]);
    const targetColor = new THREE.Color(REEL_PALETTE[0]);
    let hoverIdx = -1;
    let pointerIn = false;
    let dragging = false;
    let dragLastX = 0;
    let dragDist = 0;

    const applyHover = (idx: number, h: number) => {
      const s = cardSlots[idx];
      if (!s) return;

      // 1:1 skhiladze.com rack pull-out motion:
      // Left wall -> slides inward (+X); Right wall -> slides inward (-X); Top ceiling -> drops downward (-Y)
      tmpV.copy(s.pos);
      if (s.kind === 'left') {
        tmpV.x += 0.46 * h;
        tmpV.z += 0.08 * h;
      } else if (s.kind === 'right') {
        tmpV.x -= 0.46 * h;
        tmpV.z += 0.08 * h;
      } else {
        tmpV.y -= 0.36 * h;
        tmpV.z += 0.08 * h;
      }

      const k = s.scale * (1 + 0.025 * h);
      tmpS.set(k, k, k);
      tmpM.compose(tmpV, s.quat, tmpS);
      hoverParts.forEach((part) => {
        tmpCombined.copy(tmpM).multiply(part.base);
        part.inst.setMatrixAt(idx, tmpCombined);
        part.inst.instanceMatrix.needsUpdate = true;
      });

      if (faceInst) {
        tmpC.setRGB(1 + 0.62 * h, 1 + 0.45 * h, 1 + 0.32 * h);
        faceInst.setColorAt(idx, tmpC);
        if (faceInst.instanceColor) faceInst.instanceColor.needsUpdate = true;
      }
      if (rimInst) {
        tmpC.setRGB(1 + 0.5 * h, 1 + 0.32 * h, 1 + 0.16 * h);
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
        manualZRef.current -= dx * 0.014;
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
    let currentZ = 0;
    let smoothProgress = 0;
    let isVisible = true;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      if (!isVisible) return;

      frame++;
      const t = now * 0.001;
      const reelCount = Math.max(1, reelsLenRef.current);

      // Smoothly interpolate scroll runway progress for silky Lenis-like 3D corridor travel
      const rawP = scrollProgressRef.current;
      const prevSmooth = smoothProgress;
      smoothProgress += (rawP - smoothProgress) * 0.105;
      const scrollVel = (smoothProgress - prevSmooth) * 60;
      const rawReelPos = smoothProgress * Math.max(0, reelCount - 1);

      const targetZ = rawReelPos * 4.8 + manualZRef.current;
      const deltaZ = targetZ - currentZ;
      currentZ += deltaZ * 0.125;

      // Positive modulo loops the 34-bay corridor seamlessly forward AND backward!
      vaultGroup.position.z = ((currentZ % zStep) + zStep) % zStep;

      // 3D Depth Stack Transition with Dwell Plateaus:
      // Each reel stays 100% solid & clamped across ±22% around its stop; between stops the outgoing card
      // swoops forward past the camera while the incoming card glides out of the deep vault tunnel!
      const baseIdx = Math.min(reelCount - 1, Math.floor(rawReelPos));
      const nextIdx = Math.min(reelCount - 1, baseIdx + 1);
      const frac = rawReelPos - baseIdx; // 0..1 inside interval [baseIdx, nextIdx]
      // Dwell plateau [0..0.22] -> 0, cinematic fly-through [0.22..0.78] -> 0..1, dwell plateau [0.78..1] -> 1
      const rawU = Math.min(1, Math.max(0, (frac - 0.22) / 0.56));
      const u = rawU * rawU * (3 - 2 * rawU); // smoothstep 0..1
      const visualReelPos = baseIdx + u;
      const nearestIdx = Math.round(visualReelPos);
      const transitionArc = Math.sin(u * Math.PI); // 0 when clamped at rest, 1 at exact transition midpoint

      for (let i = 0; i < reelCount; i++) {
        const el = frameRefs.current[i];
        if (!el) continue;

        if (i === baseIdx && u < 0.995) {
          el.style.visibility = 'visible';
          el.style.pointerEvents = u < 0.35 ? 'auto' : 'none';
          el.style.zIndex = '32';
          if (u <= 0.002) {
            // 100% solid clamped resting state (zero ghosting!)
            el.style.transform = 'translate3d(0, 0, 0) scale(1)';
            el.style.opacity = '1';
            el.style.filter = 'none';
          } else {
            // Outgoing card flying forward & upward past the camera lens
            const easeOut = u * u;
            const sc = 1 + easeOut * 0.42;
            const ty = -easeOut * 38;
            const rx = easeOut * 8;
            const op = Math.max(0, 1 - Math.pow(u / 0.68, 1.8));
            const blurPx = easeOut * 9;
            el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) perspective(1150px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
            el.style.opacity = op.toFixed(3);
            el.style.filter = blurPx < 0.15 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
          }
        } else if (i === nextIdx && nextIdx !== baseIdx && u > 0.005) {
          el.style.visibility = 'visible';
          el.style.pointerEvents = u > 0.65 ? 'auto' : 'none';
          el.style.zIndex = '28';
          if (u >= 0.998) {
            // 100% solid clamped resting state (zero ghosting!)
            el.style.transform = 'translate3d(0, 0, 0) scale(1)';
            el.style.opacity = '1';
            el.style.filter = 'none';
          } else {
            // Incoming card emerging forward along the gantry rail from deep inside the corridor
            const rem = 1 - u;
            const easeRem = rem * rem * (3 - 2 * rem);
            const sc = 1 - easeRem * 0.44;
            const ty = -easeRem * 26;
            const rx = -easeRem * 6.5;
            const op = Math.min(1, Math.max(0, (u - 0.12) / 0.68));
            const br = 1 - easeRem * 0.5;
            el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) perspective(1150px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
            el.style.opacity = op.toFixed(3);
            el.style.filter = rem < 0.01 ? 'none' : `brightness(${br.toFixed(3)})`;
          }
        } else {
          el.style.visibility = 'hidden';
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
      }

      // Smoothly transition corridor atmosphere color per featured reel
      const paletteHex = REEL_PALETTE[nearestIdx % REEL_PALETTE.length];
      targetColor.setHex(paletteHex);
      activeColor.lerp(targetColor, 0.075);
      coreAccent.color.copy(activeColor);
      gantryAccent.color.copy(activeColor);
      glowMat.color.copy(activeColor);

      // Mechanical gantry carriage lifts & retracts smoothly as cards release/clamp during scroll transition!
      rigGroup.rotation.x = Math.max(-0.085, Math.min(0.085, deltaZ * 0.032));
      rigGroup.position.y = 1.08 + transitionArc * 0.16 + (motionEnabled ? Math.sin(t * 1.4) * 0.008 : 0);
      rigGroup.position.z = -1.62 - transitionArc * 0.65;

      // Subtle cinematic camera FOV speed surge while scrolling through the corridor
      const targetFov = 46 + Math.min(3.8, Math.abs(scrollVel) * 1.45);
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov += (targetFov - camera.fov) * 0.12;
        camera.updateProjectionMatrix();
      }

      // Keep hover synchronized as cards glide beneath cursor during scroll
      if (pointerIn && !dragging && frame % 3 === 0) pick();

      if (animating.size > 0) {
        animating.forEach((idx) => {
          const target = idx === hoverIdx ? 1 : 0;
          let h = hoverAmt[idx];
          h += (target - h) * 0.18;
          if (Math.abs(target - h) < 0.004) h = target;
          hoverAmt[idx] = h;
          applyHover(idx, h);
          if (h === target && target === 0) animating.delete(idx);
        });
      }

      // Position glowing orange indicator dot on hovered card's inner bottom corner
      if (hoverIdx >= 0 && hoverAmt[hoverIdx] > 0.04) {
        const s = cardSlots[hoverIdx];
        const h = hoverAmt[hoverIdx];
        const dx = s.kind === 'left' ? 0.46 * h : s.kind === 'right' ? -0.46 * h : 0;
        const dy = s.kind === 'top-left' || s.kind === 'top-right' ? -0.36 * h : 0;
        const cornerX = s.kind === 'left' || s.kind === 'top-left' ? 1.14 * s.scale : -1.14 * s.scale;
        const cornerY = -0.68 * s.scale;
        hoverDot.position.set(s.pos.x + dx + cornerX, s.pos.y + dy + cornerY, s.pos.z + 0.14);
        hoverDotMat.opacity = Math.min(1, h * 1.15);
      } else {
        hoverDotMat.opacity += (0 - hoverDotMat.opacity) * 0.22;
      }

      if (motionEnabled) {
        const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          let mz = posAttr.getZ(i) + 0.012 + deltaZ * 0.035;
          if (mz > 3.2) mz = -17.5;
          if (mz < -17.5) mz = 3.2;
          posAttr.setZ(i, mz);
        }
        posAttr.needsUpdate = true;
      }

      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      camera.position.x += (mx * 0.28 - camera.position.x) * 0.06;
      camera.position.y += (0.08 - my * 0.16 - camera.position.y) * 0.06;
      camera.lookAt(0, 0.02, -12);

      coreAccent.intensity = 33 + (motionEnabled ? Math.sin(t * 1.8) * 2.8 : 0);

      renderer?.render(scene, camera);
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
                <img
                  className={`hero__img${motionEnabled && idx === activeIndex ? ' is-live' : ''}`}
                  src={item.image}
                  alt={`${item.title} showcase`}
                />
                <div className="hero__frame-vignette" />

                <div className="hero__telemetry">
                  <span className="hero__telemetry-dot" aria-hidden="true" />
                  <span>{item.telemetryTag}</span>
                </div>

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
