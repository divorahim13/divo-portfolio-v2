import React, { useEffect, useRef, useState } from 'react';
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

function makeFloorChevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(242, 242, 239, 0.075)';
    ctx.lineWidth = 1.4;
    const step = 34;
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
    g.addColorStop(0, 'rgba(255, 130, 56, 0.88)');
    g.addColorStop(0.22, 'rgba(251, 94, 40, 0.42)');
    g.addColorStop(0.62, 'rgba(251, 94, 40, 0.06)');
    g.addColorStop(1, 'rgba(9, 12, 18, 0)');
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
    g.addColorStop(0, 'rgba(255, 210, 175, 0.95)');
    g.addColorStop(0.4, 'rgba(255, 160, 100, 0.35)');
    g.addColorStop(1, 'rgba(255, 160, 100, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}

export const HeroVault: React.FC<HeroVaultProps> = ({
  reels,
  activeIndex,
  motionEnabled,
  onSelectIndex,
  onOpenProject,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const swipeStartRef = useRef<number | null>(null);
  // Continuous (unwrapped) corridor position so the vault can travel backward as well as forward
  const prevIndexRef = useRef(activeIndex);
  const cumStepsRef = useRef(0);
  const manualZRef = useRef(0);
  const scrollZRef = useRef(0);
  const onOpenProjectRef = useRef(onOpenProject);
  onOpenProjectRef.current = onOpenProject;
  const [switching, setSwitching] = useState(false);
  const [paused, setPaused] = useState(false);

  const activeReel = reels[activeIndex] ?? reels[0];

  useEffect(() => {
    const n = Math.max(1, reels.length);
    let d = activeIndex - prevIndexRef.current;
    if (d > n / 2) d -= n;
    else if (d < -n / 2) d += n;
    prevIndexRef.current = activeIndex;
    cumStepsRef.current += d;
    setSwitching(true);
    const t = window.setTimeout(() => setSwitching(false), 300);
    return () => window.clearTimeout(t);
  }, [activeIndex, reels.length]);

  useEffect(() => {
    if (!motionEnabled || paused || reels.length <= 1) return;
    const id = window.setInterval(() => {
      onSelectIndex((activeIndex + 1) % reels.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [activeIndex, reels.length, motionEnabled, paused, onSelectIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % reels.length);
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + reels.length) % reels.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, reels.length, onSelectIndex]);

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
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e);
    scene.fog = new THREE.FogExp2(0x07090e, 0.056);

    const camera = new THREE.PerspectiveCamera(
      46,
      (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight),
      0.1,
      90
    );
    camera.position.set(0, 0.06, 5.1);

    // Sculptural library rack & steel rail lighting
    scene.add(new THREE.AmbientLight(0x161d2a, 1.15));

    const overheadCool = new THREE.DirectionalLight(0xd6e4ff, 1.9);
    overheadCool.position.set(0.6, 8.0, 4.2);
    scene.add(overheadCool);

    // Tucked deeper inside the corridor between racks -> amber rim on inner card spines!
    const coreAmber = new THREE.PointLight(0xff5b1a, 34, 28, 1.45);
    coreAmber.position.set(0, 1.65, -10.5);
    scene.add(coreAmber);

    const gantryWarm = new THREE.PointLight(0xff7236, 7.5, 16, 1.5);
    gantryWarm.position.set(0, 1.85, -3.2);
    scene.add(gantryWarm);

    scene.add(new THREE.HemisphereLight(0x283852, 0x080a0f, 0.95));

    // Warm volumetric vanishing horizon halo behind ceiling gantry
    const glowTex = makeGlowSpriteTexture();
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glowSprite.position.set(0, 0.72, -21);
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
    floorMesh.position.set(0, -2.92, -18);
    scene.add(floorMesh);

    // Floating warm dust embers drifting gently through the 3D light beams
    const moteTex = makeParticleTexture();
    const moteCount = 72;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.sin(i * 19.7) * 0.5 + (i % 2 === 0 ? 0.15 : -0.15)) * 7.2;
      motePos[i * 3 + 1] = Math.cos(i * 11.3) * 2.9;
      motePos[i * 3 + 2] = 2.8 - (i / moteCount) * 22.0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.085,
      map: moteTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 1.38, -1.62);
    scene.add(rigGroup);

    // Build 12-tile 2K archive atlas from Divo's real projects
    const atlasProjects: ProjectItem[] = PROJECTS.filter((p) => p.darkSafe !== false && !p.isDummy).slice(0, 12);
    while (atlasProjects.length < 12) {
      atlasProjects.push(atlasProjects[atlasProjects.length % Math.max(1, atlasProjects.length)]);
    }
    const atlasEntries = atlasProjects.map((p) => ({ title: p.title, tag: p.category, image: p.image }));
    const atlas = createVaultAtlasTexture(atlasEntries);

    const disposables: Array<{ dispose: () => void }> = [floorTex, glowTex, moteTex, moteGeo, moteMat, atlas];
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(
      './models/gantry_rig.glb',
      (gltf) => {
        if (disposed) return;
        const rig = gltf.scene;
        rig.scale.setScalar(1.08);
        rigGroup.add(rig);
      },
      undefined,
      () => {
        if (disposed) return;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 2.4, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x353c48, metalness: 0.9, roughness: 0.25 })
        );
        bar.position.y = 1.2;
        rigGroup.add(bar);
      }
    );

    const zStep = 0.72;
    interface CardSlot {
      matrix: THREE.Matrix4;
      pos: THREE.Vector3;
      quat: THREE.Quaternion;
      scale: number;
      tileIdx: number;
    }

    // Hoverable instanced parts (artwork face + sleeve body share instance ids)
    interface HoverPart {
      inst: THREE.InstancedMesh;
      base: THREE.Matrix4;
    }
    const hoverParts: HoverPart[] = [];
    let faceInst: THREE.InstancedMesh | null = null;

    // Arrange 28 dense upright filing-card bays flanking corridor & ceiling (matching skhiladze.com archive)
    const collectCardSlots = (): CardSlot[] => {
      const slots: CardSlot[] = [];
      const dummy = new THREE.Object3D();
      let seq = 0;

      const pushCard = (x: number, y: number, z: number, rx: number, ry: number, rz = 0, scale = 1.0) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        slots.push({
          matrix: dummy.matrix.clone(),
          pos: dummy.position.clone(),
          quat: dummy.quaternion.clone(),
          scale,
          tileIdx: (seq * 5) % atlas.tileCount,
        });
        seq++;
      };

      const bays = 28;
      for (let i = 0; i < bays; i++) {
        const zA = 2.6 - i * zStep;
        const zB = zA - zStep * 0.5;

        // Inner & outer vertical library rack columns spanning ceiling to floor
        for (const y of [-2.25, -0.58, 1.10]) {
          pushCard(-2.85, y, zA, 0, 1.24, 0, 0.92);
          pushCard(2.85, y, zA, 0, -1.24, 0, 0.92);
        }
        for (const y of [-1.75, 0.05, 1.82]) {
          pushCard(-4.18, y, zB, 0, 1.18, 0, 0.98);
          pushCard(4.18, y, zB, 0, -1.18, 0, 0.98);
        }
        // Overhead ceiling rack canopies flanking the central steel gantry beam
        pushCard(-1.62, 2.74, zA, 0.16, 0.34, 0, 0.88);
        pushCard(1.62, 2.74, zA, 0.16, -0.34, 0, 0.88);
      }
      return slots;
    };

    const cardSlots = collectCardSlots();

    const makeAtlasInstancedMaterial = (baseMat: THREE.MeshStandardMaterial) => {
      const mat = baseMat.clone();
      mat.map = atlas.texture;
      mat.color.setHex(0xffffff);
      mat.roughness = 0.44;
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
      mat.customProgramCacheKey = () => 'vault_atlas_tile_v1';
      return mat;
    };

    const populateFallbackCards = () => {
      const geo = new THREE.BoxGeometry(1.36, 1.88, 0.05);
      const mat = new THREE.MeshStandardMaterial({ color: 0x141923, roughness: 0.32, metalness: 0.8 });
      const inst = new THREE.InstancedMesh(geo, mat, cardSlots.length);
      cardSlots.forEach((s, idx) => inst.setMatrixAt(idx, s.matrix));
      inst.instanceMatrix.needsUpdate = true;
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

      childMeshes.forEach((srcMesh) => {
        const isArtFace = srcMesh.name.includes('Face');
        const clonedGeo = srcMesh.geometry.clone();
        const srcMat = srcMesh.material as THREE.MeshStandardMaterial;

        const mat = isArtFace ? makeAtlasInstancedMaterial(srcMat) : srcMat.clone();
        if (!isArtFace) {
          mat.color.setHex(0x181e2a);
          mat.metalness = 0.88;
          mat.roughness = 0.28;
        } else {
          clonedGeo.setAttribute('aTileOffset', new THREE.InstancedBufferAttribute(tileOffsets, 2));
        }

        const inst = new THREE.InstancedMesh(clonedGeo, mat, cardSlots.length);
        cardSlots.forEach((slot, idx) => {
          combined.copy(slot.matrix).multiply(srcMesh.matrixWorld);
          inst.setMatrixAt(idx, combined);
        });
        inst.instanceMatrix.needsUpdate = true;
        if (isArtFace) {
          const white = new THREE.Color(1, 1, 1);
          cardSlots.forEach((_, idx) => inst.setColorAt(idx, white));
          faceInst = inst;
        }
        hoverParts.push({ inst, base: srcMesh.matrixWorld.clone() });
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

    // ---- Page scroll scrubs the corridor (scroll down = forward, scroll up = backward) ----
    const onScroll = () => {
      const y = Math.min(Math.max(window.scrollY, 0), window.innerHeight);
      scrollZRef.current = y * 0.009;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ---- Pointer hover / click / drag on the instanced card racks ----
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hoverAmt = new Float32Array(cardSlots.length);
    const animating = new Set<number>();
    const tmpV = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpCombined = new THREE.Matrix4();
    const tmpC = new THREE.Color();
    let hoverIdx = -1;
    let pointerIn = false;
    let dragging = false;
    let dragLastX = 0;
    let dragDist = 0;

    const applyHover = (idx: number, h: number) => {
      const s = cardSlots[idx];
      if (!s) return;
      tmpV.set(0, 0, 1).applyQuaternion(s.quat).multiplyScalar(0.3 * h).add(s.pos);
      const k = s.scale * (1 + 0.09 * h);
      tmpS.set(k, k, k);
      tmpM.compose(tmpV, s.quat, tmpS);
      hoverParts.forEach((part) => {
        tmpCombined.copy(tmpM).multiply(part.base);
        part.inst.setMatrixAt(idx, tmpCombined);
        part.inst.instanceMatrix.needsUpdate = true;
      });
      if (faceInst) {
        tmpC.setRGB(1 + 0.8 * h, 1 + 0.5 * h, 1 + 0.25 * h);
        faceInst.setColorAt(idx, tmpC);
        if (faceInst.instanceColor) faceInst.instanceColor.needsUpdate = true;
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
      if (!faceInst || !pointerIn || dragging) {
        setHover(-1);
        return;
      }
      vaultGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(faceInst, false);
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
    // Horizontal wheel / Shift+wheel over the racks also scrubs the corridor (page scroll stays native)
    const onCanvasWheel = (e: WheelEvent) => {
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        manualZRef.current += (e.deltaX || e.deltaY) * 0.01;
      }
    };
    canvas.addEventListener('pointermove', onCanvasMove);
    canvas.addEventListener('pointerleave', onCanvasLeave);
    canvas.addEventListener('pointerdown', onCanvasDown);
    canvas.addEventListener('pointerup', onCanvasUp);
    canvas.addEventListener('pointercancel', onCanvasUp);
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('wheel', onCanvasWheel, { passive: false });

    let raf = 0;
    let frame = 0;
    let currentZ = 0;
    let prevTarget = 0;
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

      const t = now * 0.001;
      frame++;
      const targetZ = cumStepsRef.current * 2.16 + manualZRef.current + scrollZRef.current;
      const deltaZ = targetZ - currentZ;
      currentZ += deltaZ * 0.085;

      // Positive modulo -> the corridor loops seamlessly in both directions
      vaultGroup.position.z = ((currentZ % zStep) + zStep) % zStep;

      // Cards slide under a still pointer while scrubbing, so keep hover in sync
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

      const vel = targetZ - prevTarget;
      prevTarget += vel * 0.1;
      rigGroup.rotation.x = Math.max(-0.08, Math.min(0.08, deltaZ * 0.025));
      rigGroup.position.y = 1.38 + (motionEnabled ? Math.sin(t * 1.4) * 0.012 : 0);

      if (motionEnabled) {
        const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          let mz = posAttr.getZ(i) + 0.014;
          if (mz > 3.2) mz = -19.0;
          posAttr.setZ(i, mz);
        }
        posAttr.needsUpdate = true;
      }

      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      camera.position.x += (mx * 0.34 - camera.position.x) * 0.06;
      camera.position.y += (0.06 - my * 0.18 - camera.position.y) * 0.06;
      camera.lookAt(0, 0.02, -12);

      coreAmber.intensity = 32 + (motionEnabled ? Math.sin(t * 1.8) * 3.0 : 0);

      renderer?.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('pointermove', onCanvasMove);
      canvas.removeEventListener('pointerleave', onCanvasLeave);
      canvas.removeEventListener('pointerdown', onCanvasDown);
      canvas.removeEventListener('pointerup', onCanvasUp);
      canvas.removeEventListener('pointercancel', onCanvasUp);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('wheel', onCanvasWheel);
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
    <section id="top" className="hero" onPointerMove={handlePointerMove}>
      <canvas ref={canvasRef} className="hero__webgl" aria-hidden="true" />

      <div className="hero__stage">
        <div
          className={`hero__frame-wrap${switching ? ' is-switching' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={`Open ${activeReel.title}`}
          data-cursor="Inspect"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onPointerDown={(e) => {
            swipeStartRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (swipeStartRef.current !== null) {
              const dx = e.clientX - swipeStartRef.current;
              swipeStartRef.current = null;
              if (Math.abs(dx) > 48) {
                onSelectIndex(
                  dx < 0 ? (activeIndex + 1) % reels.length : (activeIndex - 1 + reels.length) % reels.length
                );
                return;
              }
            }
          }}
          onClick={() => onOpenProject(activeReel)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenProject(activeReel);
            }
          }}
        >
          <img
            key={activeReel.id}
            className={`hero__img${motionEnabled ? ' is-live' : ''}`}
            src={activeReel.image}
            alt={`${activeReel.title} showcase`}
          />
          <div className="hero__frame-vignette" />

          <div className="hero__telemetry">
            <span className="hero__telemetry-dot" aria-hidden="true" />
            <span>{activeReel.telemetryTag}</span>
          </div>

          <div className="hero__pill">
            <span>{activeReel.title}</span>
            <span className="hero__pill-sub">{activeReel.category}</span>
          </div>

          <span className="hero__play" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="7 4 20 12 7 20 7 4" />
            </svg>
          </span>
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
            className={`hero__dot-btn${idx === activeIndex ? ' is-active' : ''}${paused ? ' is-paused' : ''}`}
            onClick={() => onSelectIndex(idx)}
          >
            <span className="hero__dot-bar" />
          </button>
        ))}
      </div>
    </section>
  );
};
