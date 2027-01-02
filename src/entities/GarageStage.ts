import * as THREE from 'three';

export interface GarageStage {
  group: THREE.Group;
  turntable: THREE.Group;
  update(elapsed: number): void;
}

function createHexGridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle floor radial vignette
  const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  rg.addColorStop(0, 'rgba(30, 68, 128, 0.38)');
  rg.addColorStop(0.55, 'rgba(12, 22, 42, 0.25)');
  rg.addColorStop(1, 'rgba(4, 7, 14, 0.92)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp subtle tech grid
  ctx.strokeStyle = 'rgba(64, 196, 255, 0.14)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPlinthTopTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111722';
  ctx.fillRect(0, 0, 512, 512);

  // Brushed circular turntable grooves
  for (let r = 24; r < 252; r += 10) {
    ctx.strokeStyle = r % 40 === 0 ? 'rgba(255,204,72,0.34)' : 'rgba(140,185,235,0.09)';
    ctx.lineWidth = r % 40 === 0 ? 3 : 1;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Radial tick marks
  ctx.save();
  ctx.translate(256, 256);
  for (let i = 0; i < 36; i++) {
    ctx.rotate((Math.PI * 2) / 36);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,208,80,0.6)' : 'rgba(92,216,255,0.28)';
    ctx.fillRect(-1.5, -246, 3, i % 3 === 0 ? 16 : 9);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGarageStage(): GarageStage {
  const group = new THREE.Group();
  group.visible = false;

  // Glossy dark showroom floor
  const floorTex = createHexGridTexture();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.65,
      envMapIntensity: 1.5
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Curved dark studio cyclorama backdrop wall
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 11.5, 9.5, 48, 1, true, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({
      color: '#0b1220',
      roughness: 0.72,
      metalness: 0.35,
      side: THREE.BackSide
    })
  );
  wall.position.y = 4.6;
  wall.rotation.y = Math.PI;
  group.add(wall);

  // Vertical glowing LED studio light ribs along backdrop wall
  const ribGeo = new THREE.BoxGeometry(0.14, 6.8, 0.14);
  const ribCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 1.85, 2.8) });
  const ribGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.35) });
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.24;
    const rib = new THREE.Mesh(ribGeo, Math.abs(i) % 2 === 0 ? ribCyan : ribGold);
    rib.position.set(Math.sin(a) * 10.9, 3.6, -Math.cos(a) * 10.9);
    rib.rotation.y = -a;
    group.add(rib);
  }

  // Overhead circular glowing showroom halo light ring
  const topRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.08, 10, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.8) })
  );
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 4.6;
  group.add(topRing);

  // Subtle volumetric overhead spotlight cone
  const coneGeo = new THREE.CylinderGeometry(2.45, 3.6, 4.7, 32, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.45, 0.78, 1.25),
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.y = 2.35;
  group.add(cone);

  // Raised beveled rotating turntable pedestal
  const turntable = new THREE.Group();
  const plinthBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.45, 0.22, 48),
    new THREE.MeshStandardMaterial({ color: '#141c2b', roughness: 0.3, metalness: 0.78 })
  );
  plinthBase.position.y = 0.11;
  plinthBase.receiveShadow = true;
  turntable.add(plinthBase);

  const plinthTop = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 48),
    new THREE.MeshStandardMaterial({
      map: createPlinthTopTexture(),
      roughness: 0.22,
      metalness: 0.72,
      envMapIntensity: 1.8
    })
  );
  plinthTop.rotation.x = -Math.PI / 2;
  plinthTop.position.y = 0.225;
  plinthTop.receiveShadow = true;
  turntable.add(plinthTop);

  // Concentric glowing LED trim rings around turntable
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.22, 0.036, 10, 64),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.9, 0.35) })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.22;
  turntable.add(innerRing);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.58, 0.03, 8, 64),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 2.1, 3.0) })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.03;
  turntable.add(outerRing);

  group.add(turntable);

  // Dedicated 3-point studio showroom lighting
  const key = new THREE.PointLight('#fff1d6', 28, 18, 1.3);
  key.position.set(3.8, 5.2, 4.2);
  group.add(key);

  const rim = new THREE.PointLight('#42d4ff', 24, 18, 1.3);
  rim.position.set(-4.2, 3.6, -4.0);
  group.add(rim);

  const warmRim = new THREE.PointLight('#ff9a2e', 18, 16, 1.4);
  warmRim.position.set(4.0, 2.2, -3.5);
  group.add(warmRim);

  return {
    group,
    turntable,
    update(elapsed: number) {
      const pulse = 0.065 + Math.sin(elapsed * 2.2) * 0.02;
      coneMat.opacity = pulse;
      outerRing.scale.setScalar(1 + Math.sin(elapsed * 1.8) * 0.012);
    }
  };
}
