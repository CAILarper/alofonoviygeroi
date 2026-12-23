import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildHeroModel, AnimatedModelParts } from '../game/models';
import { HERO_CLASSES } from '../game/constants';
import { HeroClassId, Team } from '../game/types';
import { HeroEmblem } from './Icons';

interface HeroPortrait3DProps {
  classId: HeroClassId;
  team?: Team;
  framing?: 'bust' | 'full';
  alive?: boolean;
  className?: string;
  accentColor?: string;
}

let cachedPortraitShadow: THREE.CanvasTexture | null = null;
function getPortraitShadowTex(): THREE.CanvasTexture {
  if (cachedPortraitShadow) return cachedPortraitShadow;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.65)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  cachedPortraitShadow = tex;
  return tex;
}

function disposeHeroGroup(group: THREE.Object3D) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    // Never dispose material textures (heroModels caches shared bump maps)
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const mat of mats) {
      if (mat && typeof mat.dispose === 'function') mat.dispose();
    }
  });
}

export const HeroPortrait3D: React.FC<HeroPortrait3DProps> = ({
  classId,
  team = 'radiant',
  framing = 'bust',
  alive = true,
  className = 'w-full h-full',
  accentColor,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  // Store latest class/team/framing in refs for live swap without recreating WebGL context
  const modelRef = useRef<AnimatedModelParts | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const pedestalRef = useRef<THREE.Mesh | null>(null);
  const baseBodyYRef = useRef(0);
  const aliveRef = useRef(alive);
  aliveRef.current = alive;
  const framingRef = useRef(framing);
  framingRef.current = framing;
  const classIdRef = useRef(classId);
  classIdRef.current = classId;

  const accentHex = accentColor ?? HERO_CLASSES[classId].accentColor;

  // Mount persistent single WebGL portrait renderer once
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: framingRef.current !== 'bust',
        powerPreference: 'low-power',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    cameraRef.current = camera;

    // Crisp 3-point portrait rig (directional only — avoids extra per-pixel point light shader cost)
    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x16202e, 1.2);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d6, 2.35);
    key.position.set(2.4, 3.8, 3.2);
    scene.add(key);

    const coolRim = new THREE.DirectionalLight(0x60a5fa, 1.45);
    coolRim.position.set(-2.8, 2.6, -2.2);
    scene.add(coolRim);

    const accentFill = new THREE.DirectionalLight(new THREE.Color(accentHex), 0.75);
    accentFill.position.set(0, 1.1, 2.8);
    scene.add(accentFill);
    rimLightRef.current = accentFill;

    // Subtle stone pedestal disc visible in 'full' framing
    const pedGeo = new THREE.CylinderGeometry(1.12, 1.28, 0.16, 24);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x1c2430,
      metalness: 0.45,
      roughness: 0.52,
    });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.08;
    scene.add(ped);
    pedestalRef.current = ped;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const updateSize = () => {
      const w = Math.max(48, host.clientWidth || 88);
      const h = Math.max(48, host.clientHeight || 88);
      const maxDpr = framingRef.current === 'bust' ? 1 : 1.25;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(host);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let rafId = 0;
    const t0 = performance.now();
    let lastDraw = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;
      // Throttle secondary WebGL portrait heavily during active match (bust ~8 FPS, showcase ~30 FPS)
      const minInterval = framingRef.current === 'bust' ? 125 : 33;
      if (lastDraw > 0 && now - lastDraw < minInterval) return;
      lastDraw = now;
      const t = (now - t0) * 0.001;
      const parts = modelRef.current;
      if (parts) {
        const isBust = framingRef.current === 'bust';
        const isAlive = aliveRef.current;
        const speed = isAlive ? 1 : 0.15;

        if (isBust) {
          parts.root.rotation.y = reducedMotion ? 0.25 : Math.sin(t * 0.72 * speed) * 0.34;
        } else {
          parts.root.rotation.y = reducedMotion ? 0.38 : 0.32 + Math.sin(t * 0.48 * speed) * 0.55;
        }

        if (!reducedMotion && isAlive) {
          if (parts.body) {
            parts.body.position.y = baseBodyYRef.current + Math.sin(t * 2.2) * 0.032;
          }
          if (parts.head) {
            parts.head.rotation.y = Math.sin(t * 1.1) * 0.14;
            parts.head.rotation.x = Math.sin(t * 1.7) * 0.04;
          }
          if (parts.cape) {
            parts.cape.rotation.x = 0.08 + Math.sin(t * 2.5) * 0.07;
          }
          if (parts.backSpin) {
            parts.backSpin.rotation.z = t * 1.4;
          }
          if (parts.floatingHalo) {
            parts.floatingHalo.rotation.z = t * 0.9;
          }
          if (parts.floatingCrystal) {
            parts.floatingCrystal.rotation.y = t * 1.8;
            parts.floatingCrystal.position.y = 2.6 + Math.sin(t * 2.4) * 0.08;
          }
          if (parts.floatingSigil) {
            parts.floatingSigil.rotation.y = -t * 1.2;
          }
        }
      }
      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (modelRef.current) {
        scene.remove(modelRef.current.root);
        disposeHeroGroup(modelRef.current.root);
        modelRef.current = null;
      }
      pedGeo.dispose();
      pedMat.dispose();
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, []);

  // Swap 3D hero mesh cleanly whenever classId, team, or framing changes
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!scene || !camera || fallback) return;

    if (modelRef.current) {
      scene.remove(modelRef.current.root);
      disposeHeroGroup(modelRef.current.root);
      modelRef.current = null;
    }

    const parts = buildHeroModel(classId, team, getPortraitShadowTex(), false);
    if (parts.ring) parts.ring.visible = false;
    if (parts.shieldDome) parts.shieldDome.visible = false;
    parts.root.position.set(0, 0, 0);
    // Hero models face +Z in buildHeroModel; make sure they face the portrait camera
    parts.root.rotation.set(0, 0.2, 0);
    baseBodyYRef.current = parts.body?.position.y ?? 0;
    scene.add(parts.root);
    modelRef.current = parts;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(accentHex);
    }
    if (pedestalRef.current) {
      pedestalRef.current.visible = framing === 'full';
    }

    // Measure actual hero height (ignoring invisible ground ring/dome) to frame cleanly
    parts.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    (parts.body ?? parts.root).traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.visible) {
        box.expandByObject(m);
      }
    });
    const height = Math.max(1.8, Math.min(4.2, box.max.y - Math.min(0, box.min.y)));

    if (framing === 'bust') {
      // Heroic close-up bust framing inspired by Dota 2 live hero portrait cam
      const headY = height * 0.72;
      camera.position.set(0, headY + 0.14, height * 1.18);
      camera.lookAt(0, headY - 0.14, 0);
    } else {
      // Full-body rotating showcase framing for Hero Draft / Pause menu
      const midY = height * 0.48;
      camera.position.set(0, midY + 0.45, height * 1.98);
      camera.lookAt(0, midY, 0);
    }
  }, [classId, team, framing, accentHex, fallback]);

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden ${className} ${!alive ? 'grayscale opacity-50' : ''}`}
      style={{
        background: `radial-gradient(circle at 50% 34%, ${accentHex}2e 0%, #131c27 48%, #070a0e 100%)`,
      }}
    >
      {!fallback ? (
        <canvas ref={canvasRef} className="block w-full h-full" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <HeroEmblem classId={classId} team={team} className="w-3/5 h-3/5" />
        </div>
      )}
    </div>
  );
};
