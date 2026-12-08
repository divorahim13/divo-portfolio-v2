import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ProjectItem } from '../data/projects';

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
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(242, 242, 239, 0.08)';
    ctx.lineWidth = 1.6;
    const step = 32;
    for (let y = 12; y < 512; y += step) {
      for (let x = 12; x < 512; x += step) {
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
  tex.repeat.set(6, 18);
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, 'rgba(255, 132, 72, 0.72)');
    g.addColorStop(0.28, 'rgba(251, 94, 40, 0.36)');
    g.addColorStop(0.7, 'rgba(251, 94, 40, 0.06)');
    g.addColorStop(1, 'rgba(9, 12, 18, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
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
  const targetZRef = useRef(0);
  const [switching, setSwitching] = useState(false);

  const activeReel = reels[activeIndex] ?? reels[0];

  useEffect(() => {
    targetZRef.current = activeIndex * 2.1;
    setSwitching(true);
    const t = window.setTimeout(() => setSwitching(false), 320);
    return () => window.clearTimeout(t);
  }, [activeIndex]);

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
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090c12);
    scene.fog = new THREE.FogExp2(0x090c12, 0.048);

    const camera = new THREE.PerspectiveCamera(
      46,
      (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight),
      0.1,
      90
    );
    camera.position.set(0, 0.05, 5.2);

    // Atmosphere & Corridor Lighting
    scene.add(new THREE.AmbientLight(0x1f2838, 1.3));

    const overheadCool = new THREE.DirectionalLight(0xcdd8f0, 1.5);
    overheadCool.position.set(1.5, 6.0, 3.5);
    scene.add(overheadCool);

    const backOrange = new THREE.PointLight(0xfb5e28, 42, 42, 1.35);
    backOrange.position.set(0, 0.25, -16);
    scene.add(backOrange);

    const midOrange = new THREE.PointLight(0xff7a4d, 16, 20, 1.5);
    midOrange.position.set(0, 1.75, -2.5);
    scene.add(midOrange);

    const sideRimL = new THREE.PointLight(0x4a638d, 8, 22, 1.5);
    sideRimL.position.set(-4.5, -0.5, -5);
    scene.add(sideRimL);

    const sideRimR = new THREE.PointLight(0x8c4728, 10, 22, 1.5);
    sideRimR.position.set(4.5, -0.5, -5);
    scene.add(sideRimR);

    // Vanishing point warm volumetric sprite
    const glowTex = makeGlowSpriteTexture();
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    glowSprite.position.set(0, 0.2, -24);
    glowSprite.scale.set(16, 16, 1);
    scene.add(glowSprite);

    // Reflective faint chevron floor
    const floorTex = makeFloorChevronTexture();
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 52),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x161b24,
        roughness: 0.52,
        metalness: 0.45,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -3.15, -16);
    scene.add(floorMesh);

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 1.52, -1.65);
    scene.add(rigGroup);

    const disposables: Array<{ dispose: () => void }> = [floorTex, glowTex];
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
        // Fallback minimal geometric gantry if glb fails
        if (disposed) return;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.4, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x202630, metalness: 0.8, roughness: 0.3 })
        );
        bar.position.y = 1.2;
        rigGroup.add(bar);
      }
    );

    const collectCardMatrices = (): THREE.Matrix4[] => {
      const matrices: THREE.Matrix4[] = [];
      const dummy = new THREE.Object3D();
      const pushCard = (x: number, y: number, z: number, rx = 0, ry = 0) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(rx, ry, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      };

      const zStep = 1.95;
      const bays = 19;
      for (let i = 0; i < bays; i++) {
        const z = 1.8 - i * zStep;
        for (const y of [-1.85, -0.35, 1.15]) {
          pushCard(-4.35, y, z, 0, Math.PI / 2);
          pushCard(4.35, y, z, 0, -Math.PI / 2);
        }
        for (const x of [-3.0, -1.75, 1.75, 3.0]) {
          pushCard(x, 2.75, z, Math.PI / 2.6, 0);
        }
        for (const x of [-3.2, 3.2]) {
          pushCard(x, -2.95, z, -Math.PI / 3.2, 0);
        }
      }
      return matrices;
    };

    const cardMatrices = collectCardMatrices();

    const populateFallbackCards = () => {
      const geo = new THREE.BoxGeometry(1.5, 0.92, 0.05);
      const mat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.4, metalness: 0.65 });
      const inst = new THREE.InstancedMesh(geo, mat, cardMatrices.length);
      cardMatrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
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
      childMeshes.forEach((srcMesh) => {
        const inst = new THREE.InstancedMesh(srcMesh.geometry, srcMesh.material, cardMatrices.length);
        cardMatrices.forEach((cardM, idx) => {
          combined.copy(cardM).multiply(srcMesh.matrixWorld);
          inst.setMatrixAt(idx, combined);
        });
        inst.instanceMatrix.needsUpdate = true;
        vaultGroup.add(inst);
        disposables.push(srcMesh.geometry, inst);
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

    let raf = 0;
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

      const targetZ = targetZRef.current;
      const deltaZ = targetZ - currentZ;
      currentZ += deltaZ * 0.085;

      // Infinite seamless modulo wrap along corridor Z
      const wrapSpan = 1.95;
      vaultGroup.position.z = currentZ % wrapSpan;

      // Subtle mechanical gantry reaction when stepping reels
      const vel = targetZ - prevTarget;
      prevTarget += vel * 0.1;
      rigGroup.rotation.x = Math.max(-0.08, Math.min(0.08, deltaZ * 0.028));
      rigGroup.position.y = 1.52 + (motionEnabled ? Math.sin(t * 1.4) * 0.014 : 0);

      // Mouse parallax
      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      camera.position.x += (mx * 0.35 - camera.position.x) * 0.06;
      camera.position.y += (0.05 - my * 0.2 - camera.position.y) * 0.06;
      camera.lookAt(0, 0.02, -12);

      // Gentle ember pulse
      backOrange.intensity = 40 + (motionEnabled ? Math.sin(t * 1.8) * 4 : 0);

      renderer?.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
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
          onClick={() => onOpenProject(activeReel)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenProject(activeReel);
            }
          }}
        >
          <img className="hero__img" src={activeReel.image} alt={`${activeReel.title} showcase`} />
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
            className={`hero__dot-btn${idx === activeIndex ? ' is-active' : ''}`}
            onClick={() => onSelectIndex(idx)}
          >
            <span className="hero__dot-bar" />
          </button>
        ))}
      </div>
    </section>
  );
};
