import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildSculptedCasinoTable } from '../utils/createLuxuryCasinoTable';

export type CharacterAction =
  | 'idle'
  | 'play_card'
  | 'pass'
  | 'win_celebrate'
  | 'determined'
  | 'scared'
  | 'disappointed';

export interface Seat3DInfo {
  name: string;
  gender: 'male' | 'female';
  active?: boolean;
  action?: CharacterAction;
}

interface CasinoWebGL3DProps {
  seats?: Seat3DInfo[];
}

const DEFAULT_SEATS: Seat3DInfo[] = [
  { name: 'Minh Thư', gender: 'female', action: 'idle' },
  { name: 'Hoàng Nam', gender: 'male', action: 'idle' },
  { name: 'Bảo Châu', gender: 'female', action: 'idle' },
];

type CameraPreset = 'opponents' | 'player' | 'overview';

interface RiggedSeatNode {
  root: THREE.Group;
  modelHolder: THREE.Group;
  ring: THREE.Mesh;
  thrownCard: THREE.Mesh;
  mixer: THREE.AnimationMixer | null;
  actionStartTime: number;
  lastAction: CharacterAction;
}

export const CasinoWebGL3D: React.FC<CasinoWebGL3DProps> = ({ seats = DEFAULT_SEATS }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('opponents');
  const [loadedModels, setLoadedModels] = useState(false);
  const presetRef = useRef<CameraPreset>('opponents');
  presetRef.current = preset;

  const seatsRef = useRef<Seat3DInfo[]>(seats);
  seatsRef.current = seats;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 310;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f0806');
    scene.fog = new THREE.FogExp2('#0f0806', 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.6, 4.9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.target.set(0, 0.85, -1.2);

    scene.add(new THREE.AmbientLight('#ffe6cc', 0.88));

    const chandelierSpot = new THREE.SpotLight('#ffdf9e', 115, 30, Math.PI / 2.2, 0.5, 1.1);
    chandelierSpot.position.set(0, 6.2, -0.2);
    chandelierSpot.castShadow = true;
    chandelierSpot.shadow.mapSize.set(1024, 1024);
    scene.add(chandelierSpot);

    const frontFill = new THREE.DirectionalLight('#fff2db', 0.92);
    frontFill.position.set(0, 3.5, 5.5);
    scene.add(frontFill);

    // Floor & Carpet
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({ color: '#1c0e08', roughness: 0.45 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.42;
    floor.receiveShadow = true;
    scene.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 9.5),
      new THREE.MeshStandardMaterial({ color: '#4d1016', roughness: 0.9 })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.y = -1.4;
    carpet.receiveShadow = true;
    scene.add(carpet);

    // Sculpted Beveled Racetrack Casino Table
    scene.add(buildSculptedCasinoTable('ROYAL CASINO • VIP SALON'));

    // Seat Nodes around Racetrack Table
    const seatCoords: [number, number, number, number][] = [
      [-3.1, -1.4, -1.5, 0.72],
      [0, -1.4, -2.65, 0],
      [3.1, -1.4, -1.5, -0.72],
    ];

    const nodes: RiggedSeatNode[] = seatCoords.map(([x, y, z, rotY], idx) => {
      const info = seatsRef.current[idx] ?? DEFAULT_SEATS[idx];
      const root = new THREE.Group();
      root.position.set(x, y, z);
      root.rotation.y = rotY;

      const modelHolder = new THREE.Group();
      root.add(modelHolder);

      const thrownCard = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.015, 0.42),
        new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.25 })
      );
      thrownCard.position.set(0, 1.55, 0.75);
      thrownCard.visible = false;
      root.add(thrownCard);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.58, 0.72, 36),
        new THREE.MeshBasicMaterial({ color: '#f5c542', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      ring.visible = Boolean(info.active);
      root.add(ring);

      scene.add(root);
      return {
        root,
        modelHolder,
        ring,
        thrownCard,
        mixer: null,
        actionStartTime: 0,
        lastAction: 'idle',
      };
    });

    let disposed = false;
    const loader = new GLTFLoader();
    Promise.all([
      loader.loadAsync('/models/char-f-dress.glb'),
      loader.loadAsync('/models/char-m-suit.glb'),
      loader.loadAsync('/models/char-f-smart.glb'),
      loader.loadAsync('/models/chandelier-high.glb'),
      loader.loadAsync('/models/palm.glb'),
    ])
      .then(([fDress, mSuit, fSmart, chandGltf, palmGltf]) => {
        if (disposed) return;

        const chand = chandGltf.scene;
        chand.position.set(0, 3.85, -0.2);
        chand.scale.setScalar(1.3);
        scene.add(chand);

        [-5.2, 5.2].forEach((px) => {
          const palm = SkeletonUtils.clone(palmGltf.scene);
          palm.position.set(px, -1.4, -4.4);
          palm.scale.setScalar(1.35);
          scene.add(palm);
        });

        const charPool = [fDress, mSuit, fSmart];
        nodes.forEach((nd, idx) => {
          const source = charPool[idx % charPool.length];
          const clone = SkeletonUtils.clone(source.scene);
          clone.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });

          const box = new THREE.Box3().setFromObject(clone);
          const size = new THREE.Vector3();
          box.getSize(size);
          clone.scale.setScalar(2.65 / (size.y || 1));
          nd.modelHolder.add(clone);

          const mixer = new THREE.AnimationMixer(clone);
          nd.mixer = mixer;
          const idleClip =
            source.animations.find((c) => c.name.toLowerCase().includes('idle')) ??
            source.animations[0];
          if (idleClip) mixer.clipAction(idleClip).play();
        });

        setLoadedModels(true);
      })
      .catch(() => {});

    let rafId = 0;
    let lastPreset: CameraPreset = 'opponents';
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const t = clock.elapsedTime;

      if (presetRef.current !== lastPreset) {
        lastPreset = presetRef.current;
        if (lastPreset === 'player') {
          camera.position.set(0, 4.1, 6.6);
          controls.target.set(0, 0.5, -0.6);
        } else if (lastPreset === 'opponents') {
          camera.position.set(0, 2.6, 4.9);
          controls.target.set(0, 0.85, -1.2);
        } else {
          camera.position.set(5.4, 5.2, 5.8);
          controls.target.set(0, 0.6, -1.0);
        }
      }

      nodes.forEach((nd, idx) => {
        if (nd.mixer) nd.mixer.update(delta);

        const info = seatsRef.current[idx];
        const act: CharacterAction = info?.action ?? 'idle';
        if (act !== nd.lastAction) {
          nd.lastAction = act;
          nd.actionStartTime = t;
        }
        const elapsed = t - nd.actionStartTime;
        nd.ring.visible = Boolean(info?.active);

        nd.modelHolder.position.set(0, 0, 0);
        nd.modelHolder.rotation.set(0, 0, 0);
        nd.thrownCard.visible = false;

        if (act === 'play_card') {
          const swing = Math.sin(Math.min(elapsed * 4, Math.PI));
          nd.modelHolder.rotation.x = swing * 0.14;
          if (elapsed < 1.4) {
            nd.thrownCard.visible = true;
            const prog = Math.min(elapsed * 2.2, 1);
            nd.thrownCard.position.set(0, 1.75 - prog * 0.3, 0.55 + prog * 1.1);
          }
        } else if (act === 'pass') {
          nd.modelHolder.rotation.y = Math.sin(t * 9) * 0.18;
        } else if (act === 'win_celebrate') {
          nd.modelHolder.position.y = Math.abs(Math.sin(t * 6)) * 0.14;
        } else if (act === 'determined') {
          nd.modelHolder.rotation.x = 0.08;
        } else if (act === 'scared') {
          nd.modelHolder.position.x = Math.sin(t * 28) * 0.025;
        } else if (act === 'disappointed') {
          nd.modelHolder.rotation.x = 0.16;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 310;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', border: '1.5px solid rgba(245, 197, 66, 0.5)', marginBottom: 14 }}>
      <div ref={mountRef} style={{ width: '100%', height: 310, cursor: 'grab' }} />
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 12,
          right: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <span className="pill" style={{ borderColor: '#f5c542', color: '#fde047', fontSize: 11 }}>
          {loadedModels ? '🏛️ Bàn Racetrack 3D & Nhân Vật Casino • Kéo chuột xoay' : '⏳ Đang tải mô hình 3D...'}
        </span>
        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          {[
            { id: 'opponents' as CameraPreset, label: '👀 Ngắm Đối Thủ' },
            { id: 'player' as CameraPreset, label: '🎥 Góc Bàn' },
            { id: 'overview' as CameraPreset, label: '🌐 Toàn Cảnh' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setPreset(btn.id)}
              className={preset === btn.id ? 'gold-btn' : 'secondary-btn'}
              style={{ padding: '4px 10px', fontSize: 11 }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
