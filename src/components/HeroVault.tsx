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
    ctx.strokeStyle = 'rgba(242, 242, 239, 0.065)';
    ctx.lineWidth = 1.4;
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
  tex.repeat.set(6, 20);
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, 'rgba(255, 118, 58, 0.85)');
    g.addColorStop(0.24, 'rgba(251, 94, 40, 0.38)');
    g.addColorStop(0.65, 'rgba(251, 94, 40, 0.05)');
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
  const swipeStartRef = useRef<number | null>(null);
  const [switching, setSwitching] = useState(false);
  const [paused, setPaused] = useState(false);

  const activeReel = reels[activeIndex] ?? reels[0];

  useEffect(() => {
    targetZRef.current = activeIndex * 2.1;
    setSwitching(true);
    const t = window.setTimeout(() => setSwitching(false), 300);
    return () => window.clearTimeout(t);
  }, [activeIndex]);

  // Subtle auto-advance showreel timer (paused on hover or reduced motion)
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
    renderer.toneMappingExposure = 1.02;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090c12);
    scene.fog = new THREE.FogExp2(0x090c12, 0.058);

    const camera = new THREE.PerspectiveCamera(
      45,
      (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight),
      0.1,
      90
    );
    camera.position.set(0, 0.04, 5.2);

    // Gallery corridor lighting: cool slate wall rim + focused center warm horizon glow
    scene.add(new THREE.AmbientLight(0x161d29, 1.05));

    const overheadCool = new THREE.DirectionalLight(0xbcc9e2, 1.25);
    overheadCool.position.set(1.2, 6.0, 3.8);
    scene.add(overheadCool);

    const backOrange = new THREE.PointLight(0xfb5e28, 18, 28, 1.5);
    backOrange.position.set(0, 0.3, -18.5);
    scene.add(backOrange);

    const midOrange = new THREE.PointLight(0xe55222, 4.5, 16, 1.5);
    midOrange.position.set(0, 1.55, -3.2);
    scene.add(midOrange);

    const sideRimL = new THREE.PointLight(0x2a3b58, 4.5, 22, 1.5);
    sideRimL.position.set(-4.2, -0.4, -5);
    scene.add(sideRimL);

    const sideRimR = new THREE.PointLight(0x2a3b58, 4.5, 22, 1.5);
    sideRimR.position.set(4.2, -0.4, -5);
    scene.add(sideRimR);

    // Vanishing point warm volumetric sprite
    const glowTex = makeGlowSpriteTexture();
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glowSprite.position.set(0, 0.25, -24);
    glowSprite.scale.set(14.5, 14.5, 1);
    scene.add(glowSprite);

    // Subtle chevron corridor aisle floor
    const floorTex = makeFloorChevronTexture();
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 56),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0x11151e,
        roughness: 0.48,
        metalness: 0.52,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -2.95, -18);
    scene.add(floorMesh);

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 1.44, -1.62);
    scene.add(rigGroup);

    const disposables: Array<{ dispose: () => void }> = [floorTex, glowTex];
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
          new THREE.BoxGeometry(0.16, 2.4, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x202630, metalness: 0.8, roughness: 0.3 })
        );
        bar.position.y = 1.2;
        rigGroup.add(bar);
      }
    );

    const zStep = 0.82;
    const collectCardMatrices = (): THREE.Matrix4[] => {
      const matrices: THREE.Matrix4[] = [];
      const dummy = new THREE.Object3D();
      const pushCard = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 0.56, sy = 0.88) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.set(sx, sy, 0.9);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      };

      const bays = 28;
      for (let i = 0; i < bays; i++) {
        const z = 1.4 - i * zStep;
        for (const y of [-1.52, -0.45, 0.62, 1.68]) {
          pushCard(-3.88, y, z, 0, Math.PI / 2, 0, 0.52, 0.86);
          pushCard(3.88, y, z, 0, -Math.PI / 2, 0, 0.52, 0.86);
        }
        for (const x of [-2.45, -1.45, 1.45, 2.45]) {
          pushCard(x, 2.68, z, Math.PI / 2.45, 0, 0, 0.52, 0.86);
        }
      }
      return matrices;
    };

    const cardMatrices = collectCardMatrices();

    const populateFallbackCards = () => {
      const geo = new THREE.BoxGeometry(1.45, 0.9, 0.05);
      const mat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.28, metalness: 0.86 });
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
        if (srcMesh.name.includes('CornerPlay')) return;
        const srcMat = srcMesh.material as THREE.MeshStandardMaterial;
        const clonedMat = srcMat.clone();
        clonedMat.color.setHex(0x0b0f17);
        clonedMat.emissiveIntensity = 0;
        clonedMat.metalness = 0.86;
        clonedMat.roughness = 0.28;

        const inst = new THREE.InstancedMesh(srcMesh.geometry, clonedMat, cardMatrices.length);
        cardMatrices.forEach((cardM, idx) => {
          combined.copy(cardM).multiply(srcMesh.matrixWorld);
          inst.setMatrixAt(idx, combined);
        });
        inst.instanceMatrix.needsUpdate = true;
        vaultGroup.add(inst);
        disposables.push(srcMesh.geometry, clonedMat, inst);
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

      vaultGroup.position.z = currentZ % zStep;

      const vel = targetZ - prevTarget;
      prevTarget += vel * 0.1;
      rigGroup.rotation.x = Math.max(-0.08, Math.min(0.08, deltaZ * 0.025));
      rigGroup.position.y = 1.44 + (motionEnabled ? Math.sin(t * 1.4) * 0.012 : 0);

      const mx = motionEnabled ? mouseRef.current.x : 0;
      const my = motionEnabled ? mouseRef.current.y : 0;
      camera.position.x += (mx * 0.32 - camera.position.x) * 0.06;
      camera.position.y += (0.04 - my * 0.18 - camera.position.y) * 0.06;
      camera.lookAt(0, 0.02, -12);

      backOrange.intensity = 17 + (motionEnabled ? Math.sin(t * 1.8) * 2.0 : 0);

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
