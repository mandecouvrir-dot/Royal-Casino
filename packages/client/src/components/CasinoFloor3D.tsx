import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GAME_CATALOG, GameId } from '@casino/core';
import {
  buildSculptedCasinoTable,
  buildSculptedRouletteWheel,
  buildSculptedSlotMachine,
} from '../utils/createLuxuryCasinoTable';

interface CasinoFloor3DProps {
  onSelectGame: (gameId: GameId) => void;
}

function createFloorCarpetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f0e18';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#2a0810';
  ctx.lineWidth = 10;
  for (let i = -512; i < 1024; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 512, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  [
    [128, 128],
    [384, 128],
    [128, 384],
    [384, 384],
    [256, 256],
  ].forEach(([cx, cy]) => {
    ctx.fillStyle = '#11403f';
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c99a3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e3cc98';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStationSignTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b0b0e';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 480, 10);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 82);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(subtitle, 256, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CasinoFloor3D: React.FC<CasinoFloor3DProps> = ({ onSelectGame }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const onSelectRef = useRef(onSelectGame);
  onSelectRef.current = onSelectGame;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 980;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c070a');
    scene.fog = new THREE.FogExp2('#0c070a', 0.018);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0, 10.5, 19.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Real PBR Environment Map so gold, glass, and mahogany reflect realistically
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.target.set(0, 1.0, 0);

    // Warm Casino Hall Lighting
    scene.add(new THREE.AmbientLight('#ffe4c4', 0.55));

    const mainLight = new THREE.DirectionalLight('#fff0d4', 1.25);
    mainLight.position.set(8, 20, 12);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(1024, 1024);
    scene.add(mainLight);

    const warmGoldL = new THREE.PointLight('#ffcf70', 30, 32);
    warmGoldL.position.set(-10, 7, -5);
    scene.add(warmGoldL);

    const warmGoldR = new THREE.PointLight('#ffcf70', 30, 32);
    warmGoldR.position.set(10, 7, 5);
    scene.add(warmGoldR);

    // Carpeted Casino Floor + Enclosed Wood-Paneled Walls
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({ map: createFloorCarpetTexture(), roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#24110a', roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f5c542', roughness: 0.18, metalness: 0.92 });
    [
      { x: 0, z: -22, ry: 0 },
      { x: -22, z: 0, ry: Math.PI / 2 },
      { x: 22, z: 0, ry: -Math.PI / 2 },
    ].forEach(({ x, z, ry }) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(46, 11), wallMat);
      wall.position.set(x, 5.5, z);
      wall.rotation.y = ry;
      scene.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(46, 0.22, 0.2), goldMat);
      trim.position.set(x, 3.6, z);
      trim.rotation.y = ry;
      scene.add(trim);
    });

    // Marble & Gold Columns
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#1b1821', roughness: 0.28, metalness: 0.2 });
    [
      [-17, -13],
      [17, -13],
      [-17, 13],
      [17, 13],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 10, 24), marbleMat);
      col.position.set(cx, 5, cz);
      col.castShadow = true;
      scene.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.45, 24), goldMat);
      cap.position.set(cx, 0.22, cz);
      scene.add(cap);
    });

    // 12 Interactive Sculpted 3D Stations
    const hitTargets: THREE.Object3D[] = [];
    const stationRings = new Map<GameId, THREE.Mesh>();
    const stationCoords = new Map<GameId, [number, number]>();
    let rouletteWheelMesh: THREE.Group | null = null;

    GAME_CATALOG.forEach((game, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const sx = (col - 1.5) * 7.6;
      const sz = (row - 1) * 7.8;
      stationCoords.set(game.id, [sx, sz]);

      const station = new THREE.Group();
      station.position.set(sx, 0, sz);

      if (game.id === 'slot') {
        const slotCab = buildSculptedSlotMachine();
        slotCab.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.userData = { gameId: game.id, gameName: game.name };
            hitTargets.push(obj);
          }
        });
        station.add(slotCab);
      } else {
        // Use our Sculpted Racetrack Oval Table (scaled to floor proportion)
        const table = buildSculptedCasinoTable(game.name.toUpperCase());
        table.scale.setScalar(0.68);
        table.position.y = 0.96;
        table.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.userData = { gameId: game.id, gameName: game.name };
            hitTargets.push(obj);
          }
        });
        station.add(table);

        if (game.id === 'roulette') {
          const { root, rotor } = buildSculptedRouletteWheel();
          root.position.set(0, 1.0, 0);
          root.scale.setScalar(0.95);
          station.add(root);
          rouletteWheelMesh = rotor;
        }
      }

      // Floating 3D Signboard
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 0.92),
        new THREE.MeshBasicMaterial({
          map: createStationSignTexture(game.name, game.players, game.accentColor),
          side: THREE.DoubleSide,
        })
      );
      sign.position.set(0, 3.25, 0);
      sign.userData = { gameId: game.id, gameName: game.name };
      station.add(sign);
      hitTargets.push(sign);

      // Floor Hover Ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 2.88, 40),
        new THREE.MeshBasicMaterial({ color: '#f5c542', side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      station.add(ring);
      stationRings.set(game.id, ring);

      scene.add(station);
    });

    // Load Real GLB Chandeliers, Lounge Furniture, Drinks, Palms & Stylized Characters
    const mixers: THREE.AnimationMixer[] = [];
    const loader = new GLTFLoader();
    Promise.all([
      loader.loadAsync('/models/chandelier-high.glb'),
      loader.loadAsync('/models/stool.glb'),
      loader.loadAsync('/models/couch.glb'),
      loader.loadAsync('/models/lamp-floor.glb'),
      loader.loadAsync('/models/palm.glb'),
      loader.loadAsync('/models/glass-cocktail.glb'),
      loader.loadAsync('/models/char-f-dress.glb'),
      loader.loadAsync('/models/char-m-suit.glb'),
      loader.loadAsync('/models/char-f-smart.glb'),
    ])
      .then(([chandGltf, stoolGltf, couchGltf, lampGltf, palmGltf, glassGltf, fDress, mSuit, fSmart]) => {
        // 3 Grand Crystal Chandeliers along the ceiling
        [-7.6, 0, 7.6].forEach((cx) => {
          const chand = SkeletonUtils.clone(chandGltf.scene);
          chand.position.set(cx, 6.2, -2);
          chand.scale.setScalar(1.65);
          scene.add(chand);
        });

        // VIP Lounge Couches & Floor Lamps along the perimeter
        [-11, 11].forEach((lx) => {
          const couch = SkeletonUtils.clone(couchGltf.scene);
          couch.position.set(lx, 0, -16.5);
          couch.scale.setScalar(1.25);
          scene.add(couch);

          const lamp = SkeletonUtils.clone(lampGltf.scene);
          lamp.position.set(lx + 2.2, 0, -16.5);
          lamp.scale.setScalar(1.3);
          scene.add(lamp);
        });

        // Palms in hall corners
        [
          [-15.5, -11.5],
          [15.5, -11.5],
          [-15.5, 11.5],
          [15.5, 11.5],
        ].forEach(([px, pz]) => {
          const palm = SkeletonUtils.clone(palmGltf.scene);
          palm.position.set(px, 0, pz);
          palm.scale.setScalar(1.5);
          scene.add(palm);
        });

        // Place bar stools + cocktail glasses at stations
        stationCoords.forEach(([sx, sz], gid) => {
          if (gid === 'slot') {
            const stool = SkeletonUtils.clone(stoolGltf.scene);
            stool.position.set(sx, 0, sz + 1.55);
            stool.scale.setScalar(1.1);
            scene.add(stool);
          } else {
            [-1.4, 1.4].forEach((ox) => {
              const stool = SkeletonUtils.clone(stoolGltf.scene);
              stool.position.set(sx + ox, 0, sz + 1.65);
              stool.scale.setScalar(1.1);
              scene.add(stool);
            });
            const glass = SkeletonUtils.clone(glassGltf.scene);
            glass.position.set(sx + 1.1, 1.09, sz + 1.15);
            scene.add(glass);
          }
        });

        // Stylized Casino Characters on the Floor
        const chars = [fDress, mSuit, fSmart, fDress, mSuit];
        const npcSpots: [number, number, number][] = [
          [-3.8, -3.8, 0.4],
          [3.8, -3.8, -0.4],
          [-3.8, 3.8, 2.5],
          [3.8, 3.8, -2.5],
          [0, -11.5, 0],
        ];
        npcSpots.forEach(([nx, nz, ry], i) => {
          const src = chars[i % chars.length];
          const clone = SkeletonUtils.clone(src.scene);
          const box = new THREE.Box3().setFromObject(clone);
          const size = new THREE.Vector3();
          box.getSize(size);
          clone.scale.setScalar(1.9 / (size.y || 1));
          clone.position.set(nx, 0, nz);
          clone.rotation.y = ry;
          scene.add(clone);

          const mixer = new THREE.AnimationMixer(clone);
          const clip =
            src.animations.find((c) => c.name.toLowerCase().includes('idle')) ?? src.animations[0];
          if (clip) mixer.clipAction(clip).play();
          mixers.push(mixer);
        });
      })
      .catch(() => {});

    // Raycaster for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let currentHover: GameId | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const { gameId, gameName } = hits[0].object.userData as { gameId: GameId; gameName: string };
        currentHover = gameId;
        setHoveredName(gameName);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        currentHover = null;
        setHoveredName(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6 && currentHover) {
        onSelectRef.current(currentHover);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      mixers.forEach((m) => m.update(delta));
      if (rouletteWheelMesh) rouletteWheelMesh.rotation.y += delta * 1.4;

      stationRings.forEach((ring, gid) => {
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = currentHover === gid ? 0.92 : 0.22;
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 980;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      pmrem.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 22,
        overflow: 'hidden',
        border: '1.5px solid rgba(245, 197, 66, 0.48)',
        boxShadow: '0 22px 55px rgba(0,0,0,0.75)',
      }}
    >
      <div ref={mountRef} style={{ width: '100%', height: 440 }} />
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 14,
          right: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <span className="pill" style={{ borderColor: '#f5c542', color: '#fde047', fontSize: 12 }}>
          🏛️ Sàn Casino 3D (PBR + Asset GLB) • Kéo chuột xoay / Bấm vào bàn để chơi
        </span>
        {hoveredName && (
          <span className="gold-btn" style={{ padding: '5px 14px', fontSize: 12 }}>
            ▶ Vào bàn: {hoveredName}
          </span>
        )}
      </div>
    </div>
  );
};
