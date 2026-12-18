import * as THREE from 'three';

function makeRacetrackShape(halfStraight: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfStraight, -radius);
  s.lineTo(halfStraight, -radius);
  s.absarc(halfStraight, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-halfStraight, radius);
  s.absarc(-halfStraight, 0, radius, Math.PI / 2, (3 * Math.PI) / 2, false);
  return s;
}

function makeRacetrackRingShape(
  halfStraight: number,
  outerR: number,
  innerR: number
): THREE.Shape {
  const outer = makeRacetrackShape(halfStraight, outerR);
  const hole = new THREE.Path();
  hole.moveTo(-halfStraight, -innerR);
  hole.lineTo(halfStraight, -innerR);
  hole.absarc(halfStraight, 0, innerR, -Math.PI / 2, Math.PI / 2, false);
  hole.lineTo(-halfStraight, innerR);
  hole.absarc(-halfStraight, 0, innerR, Math.PI / 2, (3 * Math.PI) / 2, false);
  outer.holes.push(hole);
  return outer;
}

export function createFeltTexture(label = 'ROYAL CASINO • VIP CLUB'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 256, 30, 512, 256, 520);
  grad.addColorStop(0, '#166b52');
  grad.addColorStop(0.6, '#0d4435');
  grad.addColorStop(1, '#06241b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Speed-cloth diamond micro-weave
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 512; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < 1024; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Gold Betting Line & Branding
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(130, 72, 764, 368, 175);
  ctx.stroke();

  ctx.fillStyle = 'rgba(245, 197, 66, 0.45)';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 512, 245);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillText('NO LIMIT • VIP TABLE', 512, 274);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b180b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 6, 2, 0.28)' : 'rgba(110, 48, 22, 0.18)';
    ctx.fillRect(0, Math.random() * 512, 512, 1 + Math.random() * 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a seamless, beveled Racetrack Oval Casino Table (no stacked primitive blocks):
 * - Recessed speed-cloth felt
 * - Beveled walnut/mahogany racetrack trim
 * - Padded stitched black leather rail
 * - Turned LatheGeometry twin pedestals
 */
export function buildSculptedCasinoTable(label = 'ROYAL CASINO • VIP CLUB'): THREE.Group {
  const group = new THREE.Group();

  const straightHalf = 1.65;
  const feltR = 1.55;
  const woodR = 1.76;
  const railR = 2.08;

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture(),
    roughness: 0.28,
    metalness: 0.14,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#17151a',
    roughness: 0.42,
    metalness: 0.08,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    roughness: 0.2,
    metalness: 0.88,
  });

  // 1. Felt Surface (Extruded smoothly)
  const feltGeo = new THREE.ExtrudeGeometry(makeRacetrackShape(straightHalf, feltR), {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 48,
  });
  feltGeo.rotateX(-Math.PI / 2);
  // Normalize UVs for planar felt texture
  const posAttr = feltGeo.attributes.position;
  const uvAttr = feltGeo.attributes.uv;
  const totalW = 2 * (straightHalf + feltR);
  const totalD = 2 * feltR;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    uvAttr.setXY(i, (x + totalW / 2) / totalW, 1 - (z + totalD / 2) / totalD);
  }
  const feltMesh = new THREE.Mesh(
    feltGeo,
    new THREE.MeshStandardMaterial({ map: createFeltTexture(label), roughness: 0.86 })
  );
  feltMesh.position.y = 0;
  feltMesh.receiveShadow = true;
  group.add(feltMesh);

  // 2. Walnut Racetrack Trim (Beveled ring around felt)
  const woodRingGeo = new THREE.ExtrudeGeometry(
    makeRacetrackRingShape(straightHalf, woodR, feltR - 0.01),
    { depth: 0.09, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4, curveSegments: 48 }
  );
  woodRingGeo.rotateX(-Math.PI / 2);
  const woodRing = new THREE.Mesh(woodRingGeo, woodMat);
  woodRing.position.y = 0.0;
  woodRing.castShadow = true;
  woodRing.receiveShadow = true;
  group.add(woodRing);

  // 3. Padded Leather Armrest Rail (Thick, smooth beveled pillow)
  const railGeo = new THREE.ExtrudeGeometry(
    makeRacetrackRingShape(straightHalf, railR, woodR - 0.02),
    { depth: 0.14, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.05, bevelSegments: 6, curveSegments: 48 }
  );
  railGeo.rotateX(-Math.PI / 2);
  const rail = new THREE.Mesh(railGeo, leatherMat);
  rail.position.y = 0.01;
  rail.castShadow = true;
  rail.receiveShadow = true;
  group.add(rail);

  // 4. Lower Mahogany Apron
  const apronGeo = new THREE.ExtrudeGeometry(makeRacetrackShape(straightHalf, railR - 0.08), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 48,
  });
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, woodMat);
  apron.position.y = -0.2;
  apron.castShadow = true;
  group.add(apron);

  // 5. Turned Pedestal Legs (LatheGeometry — smooth furniture profile)
  const lathePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.68, 0),
    new THREE.Vector2(0.62, 0.1),
    new THREE.Vector2(0.28, 0.25),
    new THREE.Vector2(0.36, 0.58),
    new THREE.Vector2(0.24, 0.85),
    new THREE.Vector2(0.42, 1.12),
    new THREE.Vector2(0.45, 1.25),
  ];
  const legGeo = new THREE.LatheGeometry(lathePts, 32);
  [-1.35, 1.35].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, -1.42, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  // 6. Stainless Brass Cup Holders embedded in Rail
  [-2.2, -0.8, 0.8, 2.2].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.04, 20), goldMat);
    cup.position.set(cx, 0.19, 1.88);
    group.add(cup);
  });

  return group;
}

/**
 * Builds an authentic slanted Stepper Slot Machine cabinet (adapted from JadenB9/casino-simulator)
 */
export function buildSculptedSlotMachine(): THREE.Group {
  const group = new THREE.Group();

  const profilePts: [number, number][] = [
    [-0.45, 0], [0.36, 0], [0.36, 0.08], [0.32, 0.12], [0.35, 0.16],
    [0.35, 1.05], [0.56, 1.15], [0.6, 1.2], [0.6, 1.24], [0.38, 1.32],
    [0.38, 2.1], [0.4, 2.15], [0.32, 2.78], [0.28, 2.82], [-0.45, 2.82],
  ];

  const shape = new THREE.Shape();
  shape.moveTo(profilePts[0][0], profilePts[0][1]);
  for (let i = 1; i < profilePts.length; i++) {
    shape.lineTo(profilePts[i][0], profilePts[i][1]);
  }
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.525);
  bodyGeo.rotateY(Math.PI / 2);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#6e0d14',
    metalness: 0.38,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f5c542',
    metalness: 0.9,
    roughness: 0.18,
  });

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Reel Window Canvas Texture (777)
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 96px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('7  7  7', 256, 160);
  const reelTex = new THREE.CanvasTexture(c);
  reelTex.colorSpace = THREE.SRGBColorSpace;

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.06), goldMat);
  bezel.position.set(0, 1.72, 0.39);
  group.add(bezel);

  const reelFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.46),
    new THREE.MeshBasicMaterial({ map: reelTex })
  );
  reelFace.position.set(0, 1.72, 0.425);
  group.add(reelFace);

  // Pull Lever + Red Ball
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 12), goldMat);
  leverArm.position.set(0.62, 1.72, 0.05);
  leverArm.rotation.z = -0.22;
  group.add(leverArm);

  const leverBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 16),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.2, metalness: 0.2 })
  );
  leverBall.position.set(0.7, 2.08, 0.05);
  group.add(leverBall);

  // Topper Light Candle
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.9 })
  );
  candle.position.set(0, 2.94, 0);
  group.add(candle);

  return group;
}

/**
 * Builds a turned LatheGeometry European Roulette Wheel (adapted from JadenB9/casino-simulator)
 */
export function buildSculptedRouletteWheel(): { root: THREE.Group; rotor: THREE.Group } {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(), roughness: 0.24, metalness: 0.18 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#f5c542', roughness: 0.18, metalness: 0.9 });

  const bowlPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.66, 0),
    new THREE.Vector2(0.68, 0.08),
    new THREE.Vector2(0.66, 0.16),
    new THREE.Vector2(0.56, 0.16),
    new THREE.Vector2(0.46, 0.06),
    new THREE.Vector2(0.01, 0.05),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 48), woodMat);
  bowl.castShadow = true;
  root.add(bowl);

  const rotor = new THREE.Group();
  rotor.position.y = 0.07;
  root.add(rotor);

  // Numbered 37-Pocket Ring Texture
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const slice = (Math.PI * 2) / 37;
  for (let i = 0; i < 37; i++) {
    ctx.fillStyle = i === 0 ? '#15803d' : i % 2 === 1 ? '#b91c1c' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 250, i * slice, (i + 1) * slice);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const ringTex = new THREE.CanvasTexture(c);
  ringTex.colorSpace = THREE.SRGBColorSpace;

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.03, 40),
    new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.35 })
  );
  rotor.add(disc);

  // Central Brass Turret & Cross Arms
  const turret = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 24), brassMat);
  turret.position.y = 0.08;
  rotor.add(turret);

  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10), brassMat);
  arm1.rotation.z = Math.PI / 2;
  arm1.position.y = 0.12;
  const arm2 = arm1.clone();
  arm2.rotation.y = Math.PI / 2;
  rotor.add(arm1, arm2);

  return { root, rotor };
}
