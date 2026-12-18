import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { buildSculptedCasinoTable } from '../utils/createLuxuryCasinoTable';
import { CharacterAction, Seat3DInfo } from './CasinoWebGL3D';

interface TienLenStage3DProps {
  seats: Seat3DInfo[];
}

interface RiggedSeatNode {
  root: THREE.Group;
  modelHolder: THREE.Group;
  ring: THREE.Mesh;
  thrownCard: THREE.Mesh;
  mixer: THREE.AnimationMixer | null;
  actions: Record<string, THREE.AnimationAction>;
  currentClip: string;
  actionStartTime: number;
  lastAction: CharacterAction;
}

export const TienLenStage3D: React.FC<TienLenStage3DProps> = ({ seats }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const seatsRef = useRef<Seat3DInfo[]>(seats);
  seatsRef.current = seats;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 620;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f0806');
    scene.fog = new THREE.FogExp2('#0f0806', 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 3.2, 5.2);
    camera.lookAt(0, 0.55, -1.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#ffe6cc', 0.88));

    const chandelierSpot = new THREE.SpotLight('#ffdf9e', 120, 30, Math.PI / 2.2, 0.5, 1.1);
    chandelierSpot.position.set(0, 6.2, -0.3);
    chandelierSpot.castShadow = true;
    chandelierSpot.shadow.mapSize.set(1024, 1024);
    scene.add(chandelierSpot);

    const frontFill = new THREE.DirectionalLight('#fff2db', 0.9);
    frontFill.position.set(0, 3.8, 5.5);
    scene.add(frontFill);

    // Floor & Carpet
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshStandardMaterial({ color: '#1c0e08', roughness: 0.45 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.42;
    floor.receiveShadow = true;
    scene.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 12),
      new THREE.MeshStandardMaterial({ color: '#4d1016', roughness: 0.9 })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.y = -1.4;
    carpet.receiveShadow = true;
    scene.add(carpet);

    // Wood-Paneled VIP Salon Walls + Framed Art + Warm Wall Sconces
    const wallMat = new THREE.MeshStandardMaterial({ color: '#2b130a', roughness: 0.65 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), wallMat);
    backWall.position.set(0, 3.0, -6.2);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-8.5, 3.0, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(8.5, 3.0, 0);
    scene.add(rightWall);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.8, roughness: 0.25 });
    [-3.2, 3.2].forEach((wx) => {
      const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 0.08), frameMat);
      artFrame.position.set(wx, 2.2, -6.12);
      scene.add(artFrame);
      const artInner = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 1.05),
        new THREE.MeshStandardMaterial({ color: '#142420', roughness: 0.7 })
      );
      artInner.position.set(wx, 2.2, -6.07);
      scene.add(artInner);
    });

    // Sculpted Beveled Racetrack Casino Table
    const casinoTable = buildSculptedCasinoTable('ROYAL CASINO • TIẾN LÊN VIP');
    scene.add(casinoTable);

    // 3 Opponent Seats around Racetrack Table
    const seatCoords: [number, number, number, number][] = [
      [-3.1, -1.4, -1.5, 0.72],
      [0, -1.4, -2.65, 0],
      [3.1, -1.4, -1.5, -0.72],
    ];

    const nodes: RiggedSeatNode[] = seatCoords.map(([x, y, z, rotY], idx) => {
      const info = seatsRef.current[idx];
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
      ring.visible = Boolean(info?.active);
      root.add(ring);

      scene.add(root);
      return {
        root,
        modelHolder,
        ring,
        thrownCard,
        mixer: null,
        actions: {},
        currentClip: '',
        actionStartTime: 0,
        lastAction: 'idle',
      };
    });

    // Load Real GLB Props & Stylized Casino Characters
    let disposed = false;
    const loader = new GLTFLoader();
    Promise.all([
      loader.loadAsync('/models/char-f-dress.glb'),
      loader.loadAsync('/models/char-m-suit.glb'),
      loader.loadAsync('/models/char-f-smart.glb'),
      loader.loadAsync('/models/chandelier-high.glb'),
      loader.loadAsync('/models/palm.glb'),
      loader.loadAsync('/models/stool.glb'),
      loader.loadAsync('/models/glass-cocktail.glb'),
    ])
      .then(([fDress, mSuit, fSmart, chandGltf, palmGltf, stoolGltf, glassGltf]) => {
        if (disposed) return;

        // Hang real 3D Chandelier
        const chand = chandGltf.scene;
        chand.position.set(0, 3.85, -0.2);
        chand.scale.setScalar(1.3);
        scene.add(chand);

        // Cocktail glasses in brass cup holders on rail
        [-2.2, 2.2].forEach((gx) => {
          const glass = SkeletonUtils.clone(glassGltf.scene);
          glass.position.set(gx, 0.21, 1.88);
          glass.scale.setScalar(1.1);
          scene.add(glass);
        });

        // Decorative Palms in background corners
        [-5.2, 5.2].forEach((px) => {
          const palm = SkeletonUtils.clone(palmGltf.scene);
          palm.position.set(px, -1.4, -4.4);
          palm.scale.setScalar(1.35);
          scene.add(palm);
        });

        const charPool = [fDress, mSuit, fSmart];
        nodes.forEach((nd, idx) => {
          const stool = SkeletonUtils.clone(stoolGltf.scene);
          stool.position.set(0, 0, -0.15);
          stool.scale.setScalar(1.25);
          nd.root.add(stool);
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
          const scale = 2.65 / (size.y || 1);
          clone.scale.setScalar(scale);

          nd.modelHolder.add(clone);

          const mixer = new THREE.AnimationMixer(clone);
          nd.mixer = mixer;
          source.animations.forEach((clip) => {
            nd.actions[clip.name] = mixer.clipAction(clip);
          });

          const idleName =
            Object.keys(nd.actions).find((k) => k.toLowerCase().includes('idle')) ??
            Object.keys(nd.actions)[0];
          if (idleName && nd.actions[idleName]) {
            nd.actions[idleName].play();
            nd.currentClip = idleName;
          }
        });
      })
      .catch(() => {});

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const t = clock.elapsedTime;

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

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
};
