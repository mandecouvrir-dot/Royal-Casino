import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface TreasureChest3DProps {
  triggerKey: number;
}

/**
 * Full-screen WebGL Three.js 3D Royal Treasure Chest opening animation
 * with metallic 24k gold trim, glowing gem mound inside, dynamic god-rays,
 * and 3D spinning gold coins erupting straight toward the viewer.
 */
export const TreasureChest3D: React.FC<TreasureChest3DProps> = ({ triggerKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 2.25, 7.55);
    camera.lookAt(0, 0.45, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // ── Studio Lighting ──
    const ambient = new THREE.AmbientLight(0xfff1d0, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe9a6, 2.6);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.8);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfef08a, 1.1);
    fillLight.position.set(0, -3, 5);
    scene.add(fillLight);

    // Dynamic treasure glow inside chest
    const treasureLight = new THREE.PointLight(0xffd026, 0, 12, 1.4);
    treasureLight.position.set(0, 0.55, 0.1);
    scene.add(treasureLight);

    // ── PBR Materials ──
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c240a,
      roughness: 0.42,
      metalness: 0.15,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3b1506,
      roughness: 0.55,
      metalness: 0.1,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffc82c,
      emissive: 0x5a3200,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.92,
    });
    const brightGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0x7c4800,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.96,
    });
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x475569,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.98,
    });
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      roughness: 0.05,
      metalness: 0.25,
    });
    const rubyMat = new THREE.MeshStandardMaterial({
      color: 0xff1e42,
      emissive: 0x88001b,
      emissiveIntensity: 0.65,
      roughness: 0.1,
      metalness: 0.35,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10e588,
      emissive: 0x045c34,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.3,
    });
    const sapphireMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      metalness: 0.35,
    });
    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x6b071c,
      roughness: 0.85,
      metalness: 0.05,
    });

    // ── Root Chest Group ──
    const chestRoot = new THREE.Group();
    chestRoot.position.set(0, -0.55, 0);
    scene.add(chestRoot);

    const W = 2.8;
    const H = 1.35;
    const D = 1.75;

    // Chest Base Body
    const baseGroup = new THREE.Group();
    chestRoot.add(baseGroup);

    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), woodMat);
    baseBox.position.y = H / 2;
    baseGroup.add(baseBox);

    // Recessed horizontal wood planks on front
    for (let i = 0; i < 3; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.04, 0.04), darkWoodMat);
      plank.position.set(0, 0.32 + i * 0.36, D / 2 + 0.01);
      baseGroup.add(plank);
    }

    // Inner crimson velvet floor
    const velvetInner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.1, D - 0.18), velvetMat);
    velvetInner.position.y = H - 0.04;
    baseGroup.add(velvetInner);

    // 24k Gold Frame Bands on Base
    const topRimF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.16, 0.14), goldMat);
    topRimF.position.set(0, H - 0.04, D / 2 + 0.02);
    baseGroup.add(topRimF);

    const topRimB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.16, 0.14), goldMat);
    topRimB.position.set(0, H - 0.04, -D / 2 - 0.02);
    baseGroup.add(topRimB);

    const topRimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, D + 0.12), goldMat);
    topRimL.position.set(-W / 2 - 0.02, H - 0.04, 0);
    baseGroup.add(topRimL);

    const topRimR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, D + 0.12), goldMat);
    topRimR.position.set(W / 2 + 0.02, H - 0.04, 0);
    baseGroup.add(topRimR);

    const botRim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.18, D + 0.16), goldMat);
    botRim.position.y = 0.09;
    baseGroup.add(botRim);

    // 4 Corner Gold Pillars + 2 Front Straps
    const pillarPositions = [
      [-W / 2 - 0.01, D / 2 + 0.01],
      [W / 2 + 0.01, D / 2 + 0.01],
      [-W / 2 - 0.01, -D / 2 - 0.01],
      [W / 2 + 0.01, -D / 2 - 0.01],
    ];
    pillarPositions.forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, H + 0.04, 0.18), goldMat);
      p.position.set(px, H / 2, pz);
      baseGroup.add(p);
    });

    [-0.78, 0.78].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.18, H + 0.02, D + 0.1), goldMat);
      strap.position.set(sx, H / 2, 0);
      baseGroup.add(strap);
      // Studs
      [0.35, 0.72, 1.05].forEach((sy) => {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), brightGoldMat);
        stud.position.set(sx, sy, D / 2 + 0.06);
        baseGroup.add(stud);
      });
    });

    // Side Gold Ring Handles
    [-1, 1].forEach((side) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 10, 24), brightGoldMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * (W / 2 + 0.09), H * 0.52, 0);
      baseGroup.add(ring);
    });

    // Ornate Central Lock Plate with Ruby Gem
    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.12), brightGoldMat);
    lockPlate.position.set(0, H - 0.24, D / 2 + 0.07);
    baseGroup.add(lockPlate);

    const lockRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), rubyMat);
    lockRuby.scale.set(1, 1.2, 0.65);
    lockRuby.position.set(0, H - 0.24, D / 2 + 0.15);
    baseGroup.add(lockRuby);

    // ── Overflowing Treasure Mound Inside Chest ──
    const treasureGroup = new THREE.Group();
    treasureGroup.position.set(0, H - 0.02, 0);
    baseGroup.add(treasureGroup);

    const moundGeo = new THREE.SphereGeometry(1.15, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const mound = new THREE.Mesh(moundGeo, brightGoldMat);
    mound.scale.set(1.08, 0.42, 0.66);
    treasureGroup.add(mound);

    const staticCoinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.045, 18);
    const barGeo = new THREE.BoxGeometry(0.42, 0.14, 0.2);
    for (let i = 0; i < 64; i++) {
      const mat = i % 4 === 0 ? silverMat : i % 2 === 0 ? brightGoldMat : goldMat;
      const coin = new THREE.Mesh(staticCoinGeo, mat);
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.random() * 0.98;
      coin.position.set(
        Math.cos(angle) * rad * 1.18,
        0.1 + (1 - rad) * 0.44 + Math.random() * 0.08,
        Math.sin(angle) * rad * 0.7
      );
      coin.rotation.set(Math.random() * 0.9, Math.random() * Math.PI, Math.random() * 0.9);
      treasureGroup.add(coin);
    }

    // Gold & Silver Bullion Bars stacked inside chest
    for (let i = 0; i < 10; i++) {
      const bar = new THREE.Mesh(barGeo, i % 3 === 0 ? silverMat : brightGoldMat);
      bar.position.set((Math.random() - 0.5) * 1.65, 0.25 + Math.random() * 0.28, (Math.random() - 0.5) * 0.85);
      bar.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.35);
      treasureGroup.add(bar);
    }

    const gemMats = [rubyMat, emeraldMat, sapphireMat, diamondMat];
    for (let i = 0; i < 18; i++) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15 + Math.random() * 0.07, 0), gemMats[i % 4]);
      gem.position.set(
        (Math.random() - 0.5) * 1.95,
        0.26 + Math.random() * 0.28,
        (Math.random() - 0.5) * 0.95
      );
      gem.rotation.set(Math.random(), Math.random(), Math.random());
      treasureGroup.add(gem);
    }

    // ── Arched 3D Lid (pivots around back top edge) ──
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, H, -D / 2);
    chestRoot.add(lidPivot);

    const lidInnerGroup = new THREE.Group();
    lidInnerGroup.position.set(0, 0, D / 2);
    lidPivot.add(lidInnerGroup);

    // Half-cylinder arched wood lid
    const lidCylGeo = new THREE.CylinderGeometry(D / 2, D / 2, W, 28, 1, false, 0, Math.PI);
    const lidCyl = new THREE.Mesh(lidCylGeo, woodMat);
    lidCyl.rotation.z = Math.PI / 2;
    lidCyl.rotation.x = -Math.PI / 2;
    lidInnerGroup.add(lidCyl);

    // Gold arched straps over lid
    [-W / 2 + 0.04, -0.78, 0.78, W / 2 - 0.04].forEach((lx) => {
      const archGeo = new THREE.CylinderGeometry(D / 2 + 0.045, D / 2 + 0.045, 0.19, 28, 1, false, 0, Math.PI);
      const arch = new THREE.Mesh(archGeo, goldMat);
      arch.rotation.z = Math.PI / 2;
      arch.rotation.x = -Math.PI / 2;
      arch.position.x = lx;
      lidInnerGroup.add(arch);
    });

    // Front lid gold lip + crown clasp
    const lidLip = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.14, 0.12), brightGoldMat);
    lidLip.position.set(0, 0.06, D / 2 + 0.03);
    lidInnerGroup.add(lidLip);

    // ── Golden Volumetric Light Beam Cone ──
    const beamGeo = new THREE.ConeGeometry(3.4, 7.5, 32, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, H + 3.2, 0);
    beamMesh.rotation.x = Math.PI; // point narrow end into chest
    chestRoot.add(beamMesh);

    // ── 180 Flying 3D Metallic Gold Coins, Silver Coins, Bars & Gems ──
    interface CoinState {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
      delay: number;
      active: boolean;
    }

    const coinGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.06, 22);
    const flyBarGeo = new THREE.BoxGeometry(0.38, 0.12, 0.18);
    const flyGemGeo = new THREE.OctahedronGeometry(0.19, 0);
    const coinStates: CoinState[] = [];

    for (let i = 0; i < 180; i++) {
      let mesh: THREE.Mesh;
      if (i % 12 === 0) {
        mesh = new THREE.Mesh(flyGemGeo, gemMats[i % 4]);
      } else if (i % 15 === 0) {
        mesh = new THREE.Mesh(flyBarGeo, i % 30 === 0 ? silverMat : brightGoldMat);
      } else if (i % 4 === 0) {
        mesh = new THREE.Mesh(coinGeo, silverMat);
      } else {
        mesh = new THREE.Mesh(coinGeo, i % 2 === 0 ? brightGoldMat : goldMat);
      }
      mesh.visible = false;
      scene.add(mesh);

      const wave = i < 60 ? 0 : i < 120 ? 0.24 : 0.5;
      const spread = (Math.random() - 0.5) * 7.6;
      const forward = 2.6 + Math.random() * 6.0;
      const upward = 5.6 + Math.random() * 5.2;

      coinStates.push({
        mesh,
        vx: spread,
        vy: upward,
        vz: forward,
        rx: (Math.random() - 0.5) * 15,
        ry: (Math.random() - 0.5) * 15,
        rz: (Math.random() - 0.5) * 11,
        delay: 0.42 + wave + Math.random() * 0.28,
        active: false,
      });
    }

    // ── Sparkle Star Particles ──
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    const starVel = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 1.8;
      starPos[i * 3 + 1] = 0.8;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
      starVel[i * 3] = (Math.random() - 0.5) * 7.5;
      starVel[i * 3 + 1] = 3.0 + Math.random() * 6.5;
      starVel[i * 3 + 2] = (Math.random() - 0.2) * 5.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff3a1,
      size: 0.16,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // ── Animation Loop ──
    let rafId = 0;
    const clock = new THREE.Clock();

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // 1. Entry Pop & Anticipation Shake (0.0s -> 0.42s)
      if (t < 0.22) {
        const p = t / 0.22;
        const ease = 1 - Math.pow(1 - p, 3);
        const s = 0.2 + ease * 0.92;
        chestRoot.scale.setScalar(s);
        chestRoot.rotation.y = (1 - ease) * -0.45;
      } else if (t < 0.44) {
        const shake = Math.sin(t * 72) * 0.09;
        chestRoot.scale.set(1.06 + Math.abs(shake) * 0.4, 0.96 - Math.abs(shake) * 0.3, 1.06);
        chestRoot.rotation.z = shake;
        chestRoot.rotation.y = Math.sin(t * 38) * 0.08;
        treasureLight.intensity = 4 + (t - 0.22) * 20;
      } else {
        // 2. Lid Bursts Wide Open!
        const openT = Math.min(1, (t - 0.44) / 0.42);
        // Back-out elastic overshoot
        const overshoot = 1 + 1.7 * Math.pow(openT - 1, 3) + 0.7 * Math.pow(openT - 1, 2);
        lidPivot.rotation.x = -1.92 * Math.min(1.06, Math.max(0, overshoot));

        chestRoot.scale.setScalar(1.02 + Math.sin(t * 5) * 0.025);
        chestRoot.rotation.z = 0;
        chestRoot.rotation.y = Math.sin((t - 0.44) * 1.4) * 0.22;

        // Golden Light Pillar + Glow
        treasureLight.intensity = 16 + Math.sin(t * 14) * 3.5;
        beamMat.opacity = Math.min(0.36, (t - 0.44) * 1.2) * (0.85 + Math.sin(t * 9) * 0.15);
        beamMesh.rotation.y += dt * 1.4;

        // Sparkles burst
        starMat.opacity = Math.max(0, 1 - (t - 0.44) * 0.42);
        const posArr = starGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < starCount; i++) {
          posArr[i * 3] += starVel[i * 3] * dt;
          posArr[i * 3 + 1] += starVel[i * 3 + 1] * dt;
          posArr[i * 3 + 2] += starVel[i * 3 + 2] * dt;
          starVel[i * 3 + 1] -= 4.2 * dt;
        }
        starGeo.attributes.position.needsUpdate = true;
      }

      // 3. 3D Coins Erupting & Pouring Toward Viewer
      for (const c of coinStates) {
        if (t >= c.delay) {
          if (!c.active) {
            c.active = true;
            c.mesh.visible = true;
            c.mesh.position.set(
              (Math.random() - 0.5) * 1.6,
              0.75,
              (Math.random() - 0.5) * 0.8
            );
          }
          c.mesh.position.x += c.vx * dt;
          c.mesh.position.y += c.vy * dt;
          c.mesh.position.z += c.vz * dt;
          c.vy -= 11.8 * dt; // gravity
          c.mesh.rotation.x += c.rx * dt;
          c.mesh.rotation.y += c.ry * dt;
          c.mesh.rotation.z += c.rz * dt;
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [triggerKey]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2,
        pointerEvents: 'none',
      }}
    />
  );
};
