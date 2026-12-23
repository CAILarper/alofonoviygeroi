import * as THREE from 'three';
import {
  ARENA_GROUND_SIZE,
  BASE_ELEVATION,
  BASE_GATE_EDGE_INDICES,
  BASE_GATE_OPENING_WIDTH,
  BASE_PLATEAUS,
  BASE_STAIRS,
  DIRE_ANCIENT_POS,
  DIRE_BASE_POLY,
  DIRE_FOUNTAIN,
  HIGH_GROUND_PLATEAUS,
  HIGH_GROUND_STAIRS,
  JUNGLE_TRAILS,
  LOTUS_POOLS,
  MAP_HALF,
  NEUTRAL_CAMPS,
  NeutralCampTier,
  PORTAL_GATES,
  RADIANT_ANCIENT_POS,
  RADIANT_BASE_POLY,
  RADIANT_FOUNTAIN,
  RIVER_PATH,
  ROSHAN_PITS,
  RUNE_META,
  RUNE_SPOTS,
  SHOP_BLUEPRINTS,
  LANE_BRIDGES,
  TOWER_BLUEPRINTS,
  distToTrail,
  groundHeightAt,
  isNearHighGroundStair,
  isRadiantSide,
  riverDist,
  signedDistToPoly,
} from './constants';
import { CreepRole, CreepTier, HeroClassId, RuneType, Team } from './types';
import { ProceduralTextureSet } from './textures';
import { getWc3PaintMap } from './heroModels';

export interface AnimatedModelParts {
  root: THREE.Group;
  body?: THREE.Object3D;
  weaponPivot?: THREE.Object3D;
  leftArmPivot?: THREE.Object3D;
  rightArmPivot?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  rearLeftLeg?: THREE.Object3D;
  rearRightLeg?: THREE.Object3D;
  head?: THREE.Object3D;
  floatingCrystal?: THREE.Object3D;
  floatingHalo?: THREE.Object3D;
  floatingSigil?: THREE.Object3D;
  backSpin?: THREE.Object3D;
  ring?: THREE.Mesh;
  shieldDome?: THREE.Mesh;
  cape?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  spiderLegs?: THREE.Object3D[];
  spiderAbdomen?: THREE.Object3D;
  heroClassId?: HeroClassId;
}

export interface InteractiveTree {
  id: number;
  x: number;
  z: number;
  y: number;
  radius: number;
  isRad: boolean;
  species: 'pine' | 'oak' | 'dead' | 'ember';
  meshes: THREE.InstancedMesh[];
  instanceIdx: number;
  stumpIdx: number;
  baseMatrix: THREE.Matrix4;
  stumpMatrix: THREE.Matrix4;
  alive: boolean;
  regrowTimer: number;
}

function makeContactShadow(tex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.4, radius * 2.4), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

export { buildHeroModel } from './heroModels';

interface CreepMatSet {
  clothMat: THREE.MeshLambertMaterial;
  armorMat: THREE.MeshLambertMaterial;
  trimMat: THREE.MeshLambertMaterial;
  woodMat: THREE.MeshLambertMaterial;
  glowMat: THREE.MeshLambertMaterial;
  glowColor: number;
}
const creepMatCache = new Map<string, CreepMatSet>();

function getCreepMaterials(team: Team, tier: CreepTier): CreepMatSet {
  const key = `${team}_${tier}`;
  const cached = creepMatCache.get(key);
  if (cached) return cached;

  const isRad = team === 'radiant';
  const isSuper = tier === 'super';
  const isMega = tier === 'mega';
  const paintMap = getWc3PaintMap();

  const clothHex = isRad ? (isMega ? 0x0f8a7f : 0x1e7d3c) : isMega ? 0x701622 : 0x9e2328;
  const armorHex = isRad ? (isSuper || isMega ? 0xf2c94c : 0x9ba892) : isSuper || isMega ? 0x8f2424 : 0x4c4043;
  const trimHex = isRad ? 0xf5c542 : isSuper || isMega ? 0xf97316 : 0xd47d2a;
  const woodHex = isRad ? 0x7d5432 : 0x422b26;
  const glowColor = isRad
    ? isMega
      ? 0x2dd4bf
      : isSuper
        ? 0xfef08a
        : 0x52e078
    : isMega
      ? 0xfacc15
      : isSuper
        ? 0xfb923c
        : 0xf05252;

  const set: CreepMatSet = {
    clothMat: new THREE.MeshLambertMaterial({
      color: clothHex,
      map: paintMap,
      emissive: clothHex,
      emissiveIntensity: 0.1,
      flatShading: true,
    }),
    armorMat: new THREE.MeshLambertMaterial({
      color: armorHex,
      map: paintMap,
      emissive: armorHex,
      emissiveIntensity: 0.09,
      flatShading: true,
    }),
    trimMat: new THREE.MeshLambertMaterial({
      color: trimHex,
      map: paintMap,
      emissive: trimHex,
      emissiveIntensity: 0.14,
      flatShading: true,
    }),
    woodMat: new THREE.MeshLambertMaterial({
      color: woodHex,
      map: paintMap,
      flatShading: true,
    }),
    glowMat: new THREE.MeshLambertMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: isMega ? 0.98 : isSuper ? 0.78 : 0.62,
      flatShading: true,
    }),
    glowColor,
  };
  creepMatCache.set(key, set);
  return set;
}

const neutralMatCache = new Map<string, THREE.MeshLambertMaterial>();
function getNeutralMat(key: string, params: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial {
  let m = neutralMatCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      map: getWc3PaintMap(),
      flatShading: true,
      ...params,
    });
    neutralMatCache.set(key, m);
  }
  return m;
}

// Articulated Warcraft 3 Classic–style Creep Models: Footmen/Ghouls, Priests/Necromancers, Ballistas/Meat Wagons
export function buildCreepModel(
  team: Team,
  isRanged: boolean,
  shadowTex: THREE.CanvasTexture,
  tier: CreepTier = 'normal',
  role?: CreepRole,
): AnimatedModelParts {
  const effectiveRole: CreepRole = role ?? (isRanged ? 'ranged' : 'melee');
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const isSuper = tier === 'super';
  const isMega = tier === 'mega';

  const { clothMat, armorMat, trimMat, woodMat, glowMat, glowColor } = getCreepMaterials(team, tier);

  // Subtle aura ring on Mega/Super creeps so players immediately spot pushed waves
  let ring: THREE.Mesh | undefined;
  if (isMega || isSuper) {
    ring = new THREE.Mesh(
      new THREE.RingGeometry(isMega ? 0.58 : 0.46, isMega ? 0.76 : 0.58, 10),
      new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: isMega ? 0.42 : 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
  }

  // === DOTA 2 SIEGE WAGON / CATAPULT ===
  if (effectiveRole === 'siege') {
    root.add(makeContactShadow(shadowTex, 1.05));
    const body = new THREE.Group();
    root.add(body);

    // Reinforced wooden/iron wagon deck
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.56), woodMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    body.add(chassis);

    // Armored front bumper & corner struts
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 0.22), armorMat);
    bumper.position.set(0, 0.6, 0.8);
    body.add(bumper);

    [-0.52, 0.52].forEach((sx) => {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 1.1), armorMat);
      sideFrame.position.set(sx, 0.92, -0.05);
      body.add(sideFrame);
    });

    // Four spoked wagon wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 6);
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [-0.68, 0.5],
      [0.68, 0.5],
      [-0.68, -0.52],
      [0.68, -0.52],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, woodMat);
      wheel.position.set(wx, 0.36, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 4), trimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.36, wz);
      body.add(wheel, hub);
    });

    // Side faction banner poles
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.42), clothMat);
    flag.position.set(0, 1.35, -0.74);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.25, 4), trimMat);
    pole.position.set(0, 1.15, -0.62);
    body.add(pole, flag);

    // Throwing catapult arm + glowing siege boulder
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 0.98, 0.05);
    const armBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.38), woodMat);
    armBeam.position.set(0, 0.22, -0.45);
    armBeam.rotation.x = 0.42;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.44), armorMat);
    basket.position.set(0, 0.46, -0.95);
    const boulder = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
    boulder.position.set(0, 0.66, -0.95);
    weaponPivot.add(armBeam, basket, boulder);
    body.add(weaponPivot);

    return { root, body, weaponPivot, ring, floatingCrystal: boulder };
  }

  // === ARTICULATED MELEE & RANGED LANE CREEPS ===
  const isRangedRole = effectiveRole === 'ranged';
  root.add(makeContactShadow(shadowTex, isRangedRole ? 0.56 : 0.68));

  const body = new THREE.Group();
  root.add(body);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.18), isRangedRole ? clothMat : armorMat);
  leftLeg.position.set(-0.15, 0.22, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.15;
  body.add(leftLeg, rightLeg);

  if (isRangedRole) {
    // Flowing layered robe / acolyte skirt
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.72, 4), clothMat);
    skirt.position.y = 0.48;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.52, 5), clothMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 4, 6), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.1;
    body.add(skirt, torso, collar);

    // Shoulder pads
    const padGeo = new THREE.BoxGeometry(0.2, 0.14, 0.24);
    const padL = new THREE.Mesh(padGeo, armorMat);
    padL.position.set(-0.3, 1.05, 0);
    const padR = padL.clone();
    padR.position.x = 0.3;
    body.add(padL, padR);

    // Hooded head & glowing eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 6, 4), isRad ? armorMat : woodMat);
    head.position.set(0, 1.28, 0.02);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 4), clothMat);
    hood.position.set(0, 1.46, -0.06);
    hood.rotation.x = -0.32;
    const eyeGeo = new THREE.SphereGeometry(0.036, 5, 4);
    const eyeL = new THREE.Mesh(eyeGeo, glowMat);
    eyeL.position.set(-0.07, 1.29, 0.18);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.07;
    body.add(head, hood, eyeL, eyeR);

    // Detailed mage staff with spinning floating crystal
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.38, 0.88, 0.08);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 1.55, 4), isRad ? woodMat : armorMat);
    staff.position.y = 0.18;
    const finial = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 4, 6), trimMat);
    finial.position.y = 1.02;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowMat);
    orb.position.y = 1.02;
    weaponPivot.add(staff, finial, orb);
    body.add(weaponPivot);

    // Short cape strip on back
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.06), clothMat);
    cape.position.set(0, 0.72, -0.26);
    cape.rotation.x = 0.14;
    body.add(cape);

    return { root, body, leftLeg, rightLeg, weaponPivot, floatingCrystal: orb, ring, cape };
  }

  // Melee Knight (Radiant) / Armored Fiend (Dire)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.68, 5), armorMat);
  torso.position.y = 0.74;
  torso.castShadow = true;
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.52, 0.08), clothMat);
  tabard.position.set(0, 0.62, 0.29);
  const coreVent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.08), glowMat);
  coreVent.position.set(0, 0.82, 0.31);
  body.add(torso, tabard, coreVent);

  // Broad armored pauldrons (spiked on Dire / Super)
  const pauldronGeo = isRad ? new THREE.OctahedronGeometry(0.24, 0) : new THREE.ConeGeometry(0.22, 0.42, 4);
  const padL = new THREE.Mesh(pauldronGeo, isSuper || isMega ? trimMat : armorMat);
  padL.position.set(-0.42, 1.02, 0);
  if (!isRad) padL.rotation.z = 0.65;
  const padR = padL.clone();
  padR.position.x = 0.42;
  if (!isRad) padR.rotation.z = -0.65;
  body.add(padL, padR);

  // Helmet with crest / demon horns
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), armorMat);
  head.position.set(0, 1.28, 0.02);
  const eyeGeo = new THREE.BoxGeometry(0.08, 0.045, 0.05);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.08, 1.29, 0.19);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  body.add(head, eyeL, eyeR);

  if (isRad) {
    // Golden winged plume crest on Radiant knight helm
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.44), isSuper || isMega ? glowMat : trimMat);
    crest.position.set(0, 1.52, -0.02);
    body.add(crest);
  } else {
    // Curved obsidian demon horns on Dire melee creep
    const hornGeo = new THREE.ConeGeometry(0.06, 0.34, 4);
    const hornL = new THREE.Mesh(hornGeo, isSuper || isMega ? glowMat : trimMat);
    hornL.position.set(-0.18, 1.5, 0.02);
    hornL.rotation.z = 0.48;
    const hornR = hornL.clone();
    hornR.position.x = 0.18;
    hornR.rotation.z = -0.48;
    body.add(hornL, hornR);
  }

  // Kite / Tower Shield with glowing center emblem
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, isRad ? 0.68 : 0.74, isRad ? 0.48 : 0.54),
    armorMat,
  );
  shield.position.set(-0.46, 0.74, 0.16);
  const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.16), isSuper || isMega ? glowMat : trimMat);
  shieldTrim.position.set(-0.47, 0.76, 0.16);
  body.add(shield, shieldTrim);

  // Weapon pivot: Broadleaf Sword (Radiant) or Jagged War Cleaver (Dire)
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.46, 0.84, 0.12);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.36, 4), woodMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = 0.12;
  const blade = isRad
    ? new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.92), isSuper || isMega ? glowMat : trimMat)
    : new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.72), isSuper || isMega ? glowMat : armorMat);
  blade.position.set(0, 0.02, isRad ? 0.56 : 0.48);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, isRad ? 0.86 : 0.68), glowMat);
  edge.position.set(0, isRad ? 0.08 : 0.18, isRad ? 0.56 : 0.48);
  weaponPivot.add(hilt, blade, edge);
  body.add(weaponPivot);

  return { root, body, leftLeg, rightLeg, weaponPivot, ring };
}

// Composite Defense Tower Model (8 parts)
export function buildTowerModel(
  team: Team,
  tier: 1 | 2 | 3 | 4,
  textures: ProceduralTextureSet,
): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const heightBoost = tier === 4 ? 1.85 : tier === 3 ? 1.5 : tier === 2 ? 1.2 : 0;

  const stoneMat = new THREE.MeshLambertMaterial({
    map: isRad ? textures.radiantStone : textures.direObsidian,
      flatShading: true,
    });
  const trimMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0xeab308 : 0x7c2d12,
      flatShading: true,
    });
  const glowColor = isRad ? 0x34d399 : 0xff4526;
  const crystalMat = new THREE.MeshLambertMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.78,
      flatShading: true,
    });

  root.add(makeContactShadow(textures.contactShadow, 2.35));

  // Stepped stone plinth
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.55, 0.9, 5), stoneMat);
  base1.position.y = 0.45;
  base1.castShadow = true;
  base1.receiveShadow = true;
  root.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.0, 0.85, 5), trimMat);
  base2.position.y = 1.25;
  root.add(base2);

  // Fluted main shaft
  const shaftH = 3.8 + heightBoost;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.48, shaftH, 5), stoneMat);
  shaft.position.y = 1.65 + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  // 4 Corner buttresses
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.48, shaftH * 0.65, 0.65), stoneMat);
    buttress.position.set(Math.cos(a) * 1.32, 1.6 + shaftH * 0.32, Math.sin(a) * 1.32);
    buttress.rotation.y = -a + Math.PI / 2;
    root.add(buttress);
  }

  // Upper crown collar
  const crownY = 1.65 + shaftH;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.15, 0.85, 5), trimMat);
  crown.position.y = crownY + 0.35;
  crown.castShadow = true;
  root.add(crown);

  // Floating glowing energy core
  const floatingCrystal = new THREE.Group();
  floatingCrystal.position.y = crownY + 1.85;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), crystalMat);
  floatingCrystal.add(core);
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 4, 8), trimMat);
  orbitRing.rotation.x = Math.PI / 3;
  floatingCrystal.add(orbitRing);
  root.add(floatingCrystal);

  // Subtle range indicator ring on ground
  const ringMat = new THREE.MeshBasicMaterial({
    color: isRad ? 0x34d399 : 0xef4444,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(13.25, 13.55, 16), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  return { root, floatingCrystal, ring };
}

// Composite Ancient (Throne) Monument
export function buildAncientModel(team: Team, textures: ProceduralTextureSet): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';

  const stoneMat = new THREE.MeshLambertMaterial({
    map: isRad ? textures.radiantStone : textures.direObsidian,
      flatShading: true,
    });
  const trimMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0xf5c542 : 0x9a3412,
      flatShading: true,
    });
  const glowColor = isRad ? 0x5ef2be : 0xff3b2f;
  const glowMat = new THREE.MeshLambertMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.82,
      flatShading: true,
    });

  root.add(makeContactShadow(textures.contactShadow, 4.6));

  const podium1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 1.1, 6), stoneMat);
  podium1.position.y = 0.55;
  podium1.castShadow = true;
  podium1.receiveShadow = true;
  root.add(podium1);

  const podium2 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.8, 1.0, 6), trimMat);
  podium2.position.y = 1.5;
  podium2.castShadow = true;
  root.add(podium2);

  // 4 tall spires cradling the Ancient core
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.68, 6.2, 4), stoneMat);
    spire.position.set(Math.cos(a) * 2.55, 3.6, Math.sin(a) * 2.55);
    spire.rotation.z = Math.cos(a) * 0.22;
    spire.rotation.x = -Math.sin(a) * 0.22;
    spire.castShadow = true;
    root.add(spire);
  }

  const floatingCrystal = new THREE.Group();
  floatingCrystal.position.y = 4.6;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.95, 0), glowMat);
  crystal.scale.set(1, 1.4, 1);
  floatingCrystal.add(crystal);

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.14, 4, 10), trimMat);
  halo1.rotation.x = Math.PI / 2.6;
  floatingCrystal.add(halo1);

  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.1, 4, 10), glowMat);
  halo2.rotation.y = Math.PI / 3;
  floatingCrystal.add(halo2);

  root.add(floatingCrystal);

  return { root, floatingCrystal };
}

// Composite Destructible Dota 2 Barracks (Melee War Hall / Ranged Arcane Spire Hall)
export function buildBarracksModel(
  team: Team,
  kind: 'melee' | 'ranged',
  textures: ProceduralTextureSet,
): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const isMelee = kind === 'melee';

  const stoneMat = new THREE.MeshLambertMaterial({
    map: isRad ? textures.radiantStone : textures.direObsidian,
      flatShading: true,
    });
  const darkStoneMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x5c6f63 : 0x221918,
      flatShading: true,
    });
  const trimMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0xe0bd57 : 0xb45309,
      flatShading: true,
    });
  const roofMat = new THREE.MeshLambertMaterial({
    color: isRad ? (isMelee ? 0x166534 : 0x0f766e) : (isMelee ? 0x450a0a : 0x581c1c),
      flatShading: true,
    });
  const glowColor = isRad ? (isMelee ? 0x5ef2be : 0x38bdf8) : (isMelee ? 0xff5a2f : 0xfb923c);
  const glowMat = new THREE.MeshLambertMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.72,
      flatShading: true,
    });

  root.add(makeContactShadow(textures.contactShadow, 3.6));

  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.48, 5.2), darkStoneMat);
  pad.position.y = 0.22;
  pad.receiveShadow = true;
  pad.castShadow = true;
  root.add(pad);

  const bodyW = isMelee ? 4.8 : 4.2;
  const bodyH = isMelee ? 2.85 : 3.25;
  const bodyD = isMelee ? 4.0 : 3.8;
  const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), stoneMat);
  body.position.y = 0.44 + bodyH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  [-bodyW * 0.5, bodyW * 0.5].forEach((cx) => {
    [-bodyD * 0.5, bodyD * 0.5].forEach((cz) => {
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, bodyH + 0.55, 0.7),
        isRad ? trimMat : darkStoneMat,
      );
      pil.position.set(cx * 0.96, 0.44 + bodyH * 0.5, cz * 0.96);
      pil.castShadow = true;
      root.add(pil);
    });
  });

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 0.36), trimMat);
  doorFrame.position.set(0, 1.45, -bodyD * 0.5 - 0.08);
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.72, 0.22), glowMat);
  doorGlow.position.set(0, 1.3, -bodyD * 0.5 - 0.14);
  root.add(doorFrame, doorGlow);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.6, 0.3, bodyD + 0.6), trimMat);
  cornice.position.y = 0.44 + bodyH;
  root.add(cornice);

  let floatingCrystal: THREE.Object3D | undefined;
  if (isRad) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(isMelee ? 3.95 : 3.4, isMelee ? 2.15 : 3.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = bodyH + (isMelee ? 1.5 : 1.88);
    roof.castShadow = true;
    root.add(roof);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(isMelee ? 0.55 : 0.7, 0), glowMat);
    orb.position.y = bodyH + (isMelee ? 2.85 : 3.65);
    root.add(orb);
    floatingCrystal = orb;
  } else {
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.55, 0.68, bodyD + 0.55), roofMat);
    roofBase.position.y = bodyH + 0.68;
    roofBase.castShadow = true;
    root.add(roofBase);
    if (isMelee) {
      [-1.55, 1.55].forEach((sx) => {
        [-1.2, 1.2].forEach((sz) => {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.15, 4), darkStoneMat);
          spike.position.set(sx, bodyH + 1.9, sz);
          spike.castShadow = true;
          root.add(spike);
        });
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
      orb.position.y = bodyH + 2.55;
      root.add(orb);
      floatingCrystal = orb;
    } else {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.18, 3.65, 4), roofMat);
      spire.position.y = bodyH + 2.65;
      spire.castShadow = true;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), glowMat);
      orb.position.y = bodyH + 4.8;
      root.add(spire, orb);
      floatingCrystal = orb;
    }
  }

  return { root, floatingCrystal };
}

export function buildRuneModel(type: RuneType): THREE.Group {
  const g = new THREE.Group();
  const meta = RUNE_META[type];
  const mat = new THREE.MeshLambertMaterial({
    color: meta.hex,
    emissive: meta.hex,
    emissiveIntensity: type === 'bounty' ? 0.95 : 0.8,
      flatShading: true,
    });
  if (type === 'bounty') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.26, 8), mat);
    coin.rotation.z = Math.PI / 2;
    coin.position.y = 1.45;
    g.add(coin);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.1, 4, 10),
      new THREE.MeshLambertMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
      flatShading: true,
    }),
    );
    rim.rotation.y = Math.PI / 2;
    rim.position.y = 1.45;
    g.add(rim);
  } else {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mat);
    gem.scale.set(0.85, 1.25, 0.85);
    gem.position.y = 1.45;
    g.add(gem);
  }

  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.08, 12),
    new THREE.MeshBasicMaterial({
      color: meta.hex,
      transparent: true,
      opacity: type === 'bounty' ? 0.7 : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.08;
  g.add(baseRing);

  return g;
}

export function buildWardModel(wardKind: 'observer' | 'sentry', team: Team): AnimatedModelParts {
  const root = new THREE.Group();
  const isObs = wardKind === 'observer';
  const mainHex = isObs ? 0xfacc15 : 0x38bdf8;
  const trimHex = team === 'radiant' ? (isObs ? 0x65a30d : 0x0284c7) : isObs ? 0xd97706 : 0x2563eb;
  const poleHex = isObs ? 0x6b4f2a : 0x334155;

  // Stone/wood pedestal + slender staff
  const baseMat = new THREE.MeshLambertMaterial({ color: poleHex, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.36, 4), baseMat);
  base.position.y = 0.18;
  base.castShadow = true;
  root.add(base);

  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 2.05, 4), baseMat);
  staff.position.y = 1.2;
  staff.castShadow = true;
  root.add(staff);

  // Protective collar cradle under the eye
  const collarMat = new THREE.MeshLambertMaterial({ color: trimHex, flatShading: true });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 4, 8), collarMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 2.0;
  root.add(collar);

  // Floating eye orb + dark/bright iris
  const eyeGroup = new THREE.Group();
  eyeGroup.position.y = 2.38;
  const scleraMat = new THREE.MeshLambertMaterial({
    color: mainHex,
    emissive: mainHex,
    emissiveIntensity: isObs ? 0.65 : 0.78,
      flatShading: true,
    });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.44, 6, 4), scleraMat);
  orb.scale.set(1.12, 0.86, 0.92);
  eyeGroup.add(orb);

  const irisMat = new THREE.MeshBasicMaterial({ color: isObs ? 0x1c1917 : 0xe0f2fe });
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), irisMat);
  iris.position.set(0, 0, 0.34);
  eyeGroup.add(iris);
  root.add(eyeGroup);

  // Soft ground indicator ring (yellow vision / blue true sight aura)
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 1.02, 12),
    new THREE.MeshBasicMaterial({
      color: mainHex,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  root.add(auraRing);

  return { root, floatingCrystal: eyeGroup };
}

// Composite neutral jungle camp creep models (Cobalt/Kobold, Wolf, Centaur, Ancient Golem)
export function buildNeutralModel(
  tier: NeutralCampTier,
  isLeader: boolean,
  shadowTex: THREE.CanvasTexture,
): AnimatedModelParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const eyeMat = getNeutralMat(`eye_${tier}`, {
    color: tier === 'ancient' ? 0xf5dc7f : 0xf0b844,
    emissive: tier === 'ancient' ? 0xc28a1e : 0xa66212,
    emissiveIntensity: tier === 'ancient' ? 0.92 : 0.72,
    map: null,
  });

  if (tier === 'small') {
    // Kobold miner/raider (WC3 Classic amber-brown imp with pickaxe & hood)
    const scale = isLeader ? 1.18 : 0.96;
    root.add(makeContactShadow(shadowTex, 0.72 * scale));

    const skinHex = isLeader ? 0xc76d1a : 0xa8551a;
    const skinMat = getNeutralMat(`kob_skin_${isLeader}`, { color: skinHex, emissive: skinHex, emissiveIntensity: 0.08});
    const leatherMat = getNeutralMat('kob_leather', { color: 0x5c2d10});
    const ironMat = getNeutralMat('kob_iron', { color: 0xbac2cc});

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.2), leatherMat);
    leftLeg.position.set(-0.15, 0.21, 0);
    leftLeg.castShadow = true;
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.15;
    body.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.62, 5), skinMat);
    torso.position.y = 0.68;
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), skinMat);
    head.position.set(0, 1.14, 0.04);
    head.castShadow = true;
    body.add(head);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 4), leatherMat);
    hood.position.set(0, 1.36, -0.02);
    hood.rotation.x = -0.2;
    body.add(hood);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), eyeMat);
    eyeL.position.set(-0.08, 1.16, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    body.add(eyeL, eyeR);

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.32, 0.82, 0.08);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.92, 4), leatherMat);
    shaft.rotation.x = Math.PI / 3;
    shaft.position.set(0, 0.1, 0.26);
    const pick = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), ironMat);
    pick.position.set(0, 0.3, 0.56);
    weaponPivot.add(shaft, pick);
    body.add(weaponPivot);

    body.scale.setScalar(scale);
    return { root, body, leftLeg, rightLeg, weaponPivot };
  }

  if (tier === 'medium') {
    // Timber / Alpha Wolf (sleek quadruped with snout, pointed ears, bushy tail)
    const scale = isLeader ? 1.24 : 0.96;
    root.add(makeContactShadow(shadowTex, 0.95 * scale));

    const furHex = isLeader ? 0xe2ddd4 : 0x948c84;
    const furMat = getNeutralMat(`wolf_fur_${isLeader}`, {
      color: furHex,
      emissive: furHex,
      emissiveIntensity: 0.07,
    });
    const darkFurMat = getNeutralMat(`wolf_dark_${isLeader}`, {
      color: isLeader ? 0x6b635a : 0x59514a,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 1.18), furMat);
    torso.position.set(0, 0.72, 0);
    torso.castShadow = true;
    body.add(torso);

    const mane = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), darkFurMat);
    mane.position.set(0, 0.82, 0.42);
    mane.scale.set(1.05, 0.92, 0.9);
    body.add(mane);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.46), furMat);
    head.position.set(0, 0.92, 0.68);
    head.castShadow = true;
    body.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), darkFurMat);
    snout.position.set(0, 0.86, 0.96);
    body.add(snout);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), darkFurMat);
    earL.position.set(-0.13, 1.16, 0.6);
    const earR = earL.clone();
    earR.position.x = 0.13;
    body.add(earL, earR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 4), eyeMat);
    eyeL.position.set(-0.1, 0.96, 0.9);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    body.add(eyeL, eyeR);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 4), darkFurMat);
    tail.position.set(0, 0.82, -0.78);
    tail.rotation.x = -Math.PI / 2.6;
    body.add(tail);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.16), darkFurMat);
    leftLeg.position.set(-0.2, 0.28, 0.36);
    leftLeg.castShadow = true;
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.2;
    const backL = leftLeg.clone();
    backL.position.z = -0.36;
    const backR = rightLeg.clone();
    backR.position.z = -0.36;
    body.add(leftLeg, rightLeg, backL, backR);

    body.scale.setScalar(scale);
    return { root, body, leftLeg, rightLeg };
  }

  if (tier === 'large') {
    // Centaur Conqueror / Courser (armored brute with horns & heavy war axe)
    const scale = isLeader ? 1.2 : 1.0;
    root.add(makeContactShadow(shadowTex, 1.18 * scale));

    const hideHex = isLeader ? 0x96401e : 0x8f491a;
    const hideMat = getNeutralMat(`cen_hide_${isLeader}`, { color: hideHex, emissive: hideHex, emissiveIntensity: 0.08});
    const bronzeHex = isLeader ? 0xe38c1e : 0xb87b1e;
    const bronzeMat = getNeutralMat(`cen_bronze_${isLeader}`, { color: bronzeHex, emissive: bronzeHex, emissiveIntensity: 0.12});
    const steelMat = getNeutralMat('cen_steel', { color: 0xdfe4ea});

    const horseBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 1.32), hideMat);
    horseBody.position.set(0, 0.92, -0.1);
    horseBody.castShadow = true;
    body.add(horseBody);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.74, 0.2), hideMat);
    leftLeg.position.set(-0.26, 0.37, 0.42);
    leftLeg.castShadow = true;
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.26;
    const rearL = leftLeg.clone();
    rearL.position.z = -0.52;
    const rearR = rightLeg.clone();
    rearR.position.z = -0.52;
    body.add(leftLeg, rightLeg, rearL, rearR);

    const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.88, 5), bronzeMat);
    upperTorso.position.set(0, 1.62, 0.3);
    upperTorso.castShadow = true;
    body.add(upperTorso);

    const pauldronL = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bronzeMat);
    pauldronL.position.set(-0.48, 1.88, 0.28);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.48;
    body.add(pauldronL, pauldronR);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), hideMat);
    head.position.set(0, 2.22, 0.32);
    head.castShadow = true;
    body.add(head);

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 4), steelMat);
    hornL.position.set(-0.26, 2.46, 0.34);
    hornL.rotation.z = 0.55;
    const hornR = hornL.clone();
    hornR.position.x = 0.26;
    hornR.rotation.z = -0.55;
    body.add(hornL, hornR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 4), eyeMat);
    eyeL.position.set(-0.1, 2.24, 0.52);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    body.add(eyeL, eyeR);

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.56, 1.72, 0.36);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.55, 4), hideMat);
    handle.rotation.x = Math.PI / 3.2;
    handle.position.set(0, 0.1, 0.42);
    const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.52), steelMat);
    axeBlade.position.set(0, 0.48, 0.96);
    axeBlade.castShadow = true;
    weaponPivot.add(handle, axeBlade);
    body.add(weaponPivot);

    body.scale.setScalar(scale);
    return { root, body, leftLeg, rightLeg, weaponPivot };
  }

  // Ancient Granite Golem (towering boss with glowing amber crystal core)
  const scale = isLeader ? 1.24 : 1.02;
  root.add(makeContactShadow(shadowTex, 1.65 * scale));

  const rockHex = isLeader ? 0x756f68 : 0x625d56;
  const rockMat = getNeutralMat(`gol_rock_${isLeader}`, {
    color: rockHex,
    emissive: rockHex,
    emissiveIntensity: 0.08,
  });
  const mossMat = getNeutralMat('gol_moss', {
    color: 0x4b7d1a,
    emissive: 0x1e3808,
    emissiveIntensity: 0.09,
  });
  const coreMat = getNeutralMat('gol_core', {
    color: 0xf0ad35,
    emissive: 0xc97b16,
    emissiveIntensity: 0.95,
    map: null,
  });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.0, 0.62), rockMat);
  leftLeg.position.set(-0.56, 0.5, 0);
  leftLeg.castShadow = true;
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.56;
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.OctahedronGeometry(1.08, 0), rockMat);
  torso.position.set(0, 1.85, 0);
  torso.scale.set(1.18, 1.08, 0.88);
  torso.castShadow = true;
  body.add(torso);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
  core.position.set(0, 1.92, 0.68);
  body.add(core);

  const shoulderL = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), mossMat);
  shoulderL.position.set(-1.35, 2.35, 0);
  shoulderL.castShadow = true;
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 1.35;
  body.add(shoulderL, shoulderR);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.66, 0.72), rockMat);
  head.position.set(0, 3.02, 0.16);
  head.castShadow = true;
  body.add(head);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), eyeMat);
  eyeL.position.set(-0.18, 3.05, 0.52);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  body.add(eyeL, eyeR);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(1.38, 1.85, 0.12);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.48, 0.54), rockMat);
  arm.position.set(0.08, -0.35, 0.2);
  arm.rotation.x = -0.22;
  arm.castShadow = true;
  const fist = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), rockMat);
  fist.position.set(0.08, -1.12, 0.36);
  weaponPivot.add(arm, fist);
  body.add(weaponPivot);

  body.scale.setScalar(scale);
  return { root, body, leftLeg, rightLeg, weaponPivot, floatingCrystal: core };
}

// Build complete outdoor Dota-style 3D arena environment with high-ground cliffs, diverse forests, shrines & water
// Portion of the river centre-line that is inside the playable map, with its length for UVs.
const RIVER_VISIBLE = RIVER_PATH.filter((p) => Math.abs(p.x) <= 172);

function riverTangent(i: number): { tx: number; tz: number } {
  const a = RIVER_VISIBLE[Math.max(0, i - 1)];
  const b = RIVER_VISIBLE[Math.min(RIVER_VISIBLE.length - 1, i + 1)];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  return { tx: dx / len, tz: dz / len };
}

/** A point `offset` units away from the river centre-line (positive = Radiant bank), u in [0,1] along the river. */
function riverOffsetPoint(u: number, offset: number): { x: number; z: number } {
  const f = Math.max(0, Math.min(RIVER_VISIBLE.length - 1.001, u * (RIVER_VISIBLE.length - 1)));
  const i = Math.floor(f);
  const t = f - i;
  const a = RIVER_VISIBLE[i];
  const b = RIVER_VISIBLE[i + 1];
  const { tx, tz } = riverTangent(i);
  return { x: a.x + (b.x - a.x) * t - tz * offset, z: a.z + (b.z - a.z) * t + tx * offset };
}

/** Flat ribbon that follows the river centre-line between two lateral offsets. */
function buildRiverRibbon(offsetA: number, offsetB: number, y: number): THREE.BufferGeometry {
  const n = RIVER_VISIBLE.length;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  const idx: number[] = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const p = RIVER_VISIBLE[i];
    if (i > 0) run += Math.hypot(p.x - RIVER_VISIBLE[i - 1].x, p.z - RIVER_VISIBLE[i - 1].z);
    const { tx, tz } = riverTangent(i);
    const nx = -tz;
    const nz = tx;
    pos.set([p.x + nx * offsetA, y, p.z + nz * offsetA], i * 6);
    pos.set([p.x + nx * offsetB, y, p.z + nz * offsetB], i * 6 + 3);
    uv.set([run / 360, 0], i * 4);
    uv.set([run / 360, 1], i * 4 + 2);
    if (i < n - 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Keeps decorations off the three lanes. */
function isOnLaneCorridor(x: number, z: number): boolean {
  if (Math.abs(x + z) / Math.SQRT2 < 8.8) return true;
  return Math.abs(Math.abs(x) - 108) < 12.5 || Math.abs(Math.abs(z) - 108) < 12.5;
}

export function buildArenaEnvironment(scene: THREE.Scene, textures: ProceduralTextureSet) {
  const envGroup = new THREE.Group();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Deterministic pseudo-random helper
  const hash = (n: number, salt: number) => {
    const v = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  // 1. Displaced terrain mesh with vertex-color elevation & slope shading
  const segs = 64;
  const groundGeo = new THREE.PlaneGeometry(ARENA_GROUND_SIZE, ARENA_GROUND_SIZE, segs, segs);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  const vColors = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    // Subtle elevation & slope shading so cliffs, hills & river trench pop dramatically
    const isRad = isRadiantSide(x, z);
    const slopeX = groundHeightAt(x + 1.5, z) - groundHeightAt(x - 1.5, z);
    const slopeZ = groundHeightAt(x, z + 1.5) - groundHeightAt(x, z - 1.5);
    const slope = Math.min(1, Math.hypot(slopeX, slopeZ) / 2.4);

    let r = 1.0;
    let g = 1.0;
    let b = 1.0;

    if (y < -0.4) {
      // Cool dark ambient occlusion in sunken river bed
      const t = Math.min(1, (-y - 0.4) / 1.6);
      r = 1.0 - t * 0.28;
      g = 1.0 - t * 0.18;
      b = 1.0 - t * 0.1;
    } else if (y > 2.2) {
      // Warm sunlit crests on bases, plateaus & alpine peaks
      const t = Math.min(1, (y - 2.2) / 12);
      if (y > 18) {
        // Distant mountain stone/snow-dusted peaks
        const peakT = Math.min(1, (y - 18) / 22);
        if (isRad) {
          r = 0.85 + peakT * 0.35;
          g = 0.88 + peakT * 0.32;
          b = 0.92 + peakT * 0.35;
        } else {
          r = 0.82 + peakT * 0.16;
          g = 0.68 + peakT * 0.1;
          b = 0.64 + peakT * 0.08;
        }
      } else {
        r = 1.0 + t * (isRad ? 0.14 : 0.1);
        g = 1.0 + t * (isRad ? 0.15 : 0.05);
        b = 1.0 + t * (isRad ? 0.04 : 0.02);
      }
    }

    // Darken steep cliff walls slightly for crisp stone relief
    if (slope > 0.22) {
      const rockMix = (slope - 0.22) / 0.78;
      r *= 1.0 - rockMix * 0.26;
      g *= 1.0 - rockMix * 0.28;
      b *= 1.0 - rockMix * 0.24;
    }

    vColors[i * 3] = Math.max(0.25, Math.min(1.04, r));
    vColors[i * 3 + 1] = Math.max(0.25, Math.min(1.04, g));
    vColors[i * 3 + 2] = Math.max(0.25, Math.min(1.04, b));
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshLambertMaterial({
    map: textures.groundAlbedo,
    vertexColors: true,
      flatShading: true,
    });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  envGroup.add(ground);

  // 2. River water plane sitting inside the sunken -1.95 canyon + soft shoreline foam strips
  const waterGeo = buildRiverRibbon(-12, 12, 0);
  const waterMat = new THREE.MeshLambertMaterial({
    map: textures.waterTexture,
    color: 0x2a6170,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
      flatShading: true,
    });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.68;
  water.receiveShadow = true;
  envGroup.add(water);

  // Subtle shoreline whitewater foam ribbons along both riverbanks
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0x8eaeb5,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-9.1, 9.1].forEach((offset) => {
    const foam = new THREE.Mesh(buildRiverRibbon(offset - 0.68, offset + 0.68, -0.64), foamMat);
    envGroup.add(foam);
  });

  // 3. Sunken Mid River Crossing: carved stone staircases descending into the water (no flat bridge)
  const radBridgeMat = new THREE.MeshLambertMaterial({
    map: textures.radiantStone,
      flatShading: true,
    });
  const dirBridgeMat = new THREE.MeshLambertMaterial({
    map: textures.direObsidian,
      flatShading: true,
    });
  const angle = Math.PI / 4;
  const radLampMat = new THREE.MeshLambertMaterial({
    color: 0x62b595,
    emissive: 0x2b8564,
    emissiveIntensity: 0.68,
      flatShading: true,
    });
  const dirLampMat = new THREE.MeshLambertMaterial({
    color: 0xd99b66,
    emissive: 0xb8581f,
    emissiveIntensity: 0.68,
      flatShading: true,
    });

  // Carved stone steps on both Radiant (along < 0) and Dire (along > 0) mid banks down into the river bed
  const stepCount = 7;
  const stepWidth = 8.4; // Tight Dota-style mid river choke
  const invSq2 = Math.SQRT1_2;
  [-1, 1].forEach((sideSign) => {
    const isRadEnd = sideSign < 0;
    const stepMat = isRadEnd ? radBridgeMat : dirBridgeMat;
    const lampMat = isRadEnd ? radLampMat : dirLampMat;
    for (let s = 0; s < stepCount; s++) {
      const along = sideSign * (6.2 + (s / (stepCount - 1)) * 7.8);
      const sx = along * invSq2;
      const sz = -along * invSq2;
      const sy = groundHeightAt(sx, sz);
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.75, stepWidth),
        stepMat,
      );
      stepMesh.position.set(sx, sy - 0.32, sz);
      stepMesh.rotation.y = angle;
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      envGroup.add(stepMesh);
    }

    // Flanking stone curb rails & lantern pillars framing the narrower central stairs
    [-4.7, 4.7].forEach((lat) => {
      const midAlong = sideSign * 10.2;
      const cx = (midAlong + lat) * invSq2;
      const cz = (-midAlong + lat) * invSq2;
      const cy = groundHeightAt(cx, cz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.9, 0.85), stepMat);
      rail.position.set(cx, cy + 0.25, cz);
      rail.rotation.y = angle;
      rail.rotation.z = sideSign * 0.18;
      rail.castShadow = true;
      rail.receiveShadow = true;
      envGroup.add(rail);

      const topAlong = sideSign * 14.3;
      const px = (topAlong + lat) * invSq2;
      const pz = (-topAlong + lat) * invSq2;
      const py = groundHeightAt(px, pz);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 1.15), stepMat);
      pillar.position.set(px, py + 1.0, pz);
      pillar.rotation.y = angle;
      pillar.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.65, 4), stepMat);
      cap.position.set(px, py + 2.48, pz);
      cap.rotation.y = angle + Math.PI / 4;
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lampMat);
      lamp.position.set(px, py + 2.05, pz);
      envGroup.add(pillar, cap, lamp);
    });
  });

  // Shallow submerged river flagstones across the middle ford for visual readability
  for (let i = -2; i <= 2; i++) {
    const along = i * 2.1;
    const fx = along * invSq2;
    const fz = -along * invSq2;
    const stone = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.22, stepWidth - 1.2),
      i < 0 ? radBridgeMat : dirBridgeMat,
    );
    stone.position.set(fx, -1.86, fz);
    stone.rotation.y = angle;
    stone.receiveShadow = true;
    envGroup.add(stone);
  }

  // Top & Bot lane stone river crossings (where each outer lane meets the river) with corner bollards
  LANE_BRIDGES.forEach((pos) => {
    const sideBridge = new THREE.Mesh(new THREE.BoxGeometry(22.5, 1.2, 29), radBridgeMat);
    sideBridge.position.set(pos.x, -0.4, pos.z);
    sideBridge.receiveShadow = true;
    sideBridge.castShadow = true;
    envGroup.add(sideBridge);

    [
      [-10.2, -13.2],
      [10.2, -13.2],
      [-10.2, 13.2],
      [10.2, 13.2],
    ].forEach(([dx, dz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.5, 4), radBridgeMat);
      post.position.set(pos.x + dx, 0.85, pos.z + dz);
      post.castShadow = true;
      envGroup.add(post);
    });
  });

  // 4. Grand Fountain healing sanctuaries + Monumental Dota 2 Citadel / Fortress Base Complexes
  const buildFountain = (pos: { x: number; z: number }, isRad: boolean) => {
    const fg = new THREE.Group();
    const y = groundHeightAt(pos.x, pos.z);
    fg.position.set(pos.x, y, pos.z);
    fg.rotation.y = isRad ? Math.PI * 0.75 : -Math.PI * 0.25;

    const stoneMat = new THREE.MeshLambertMaterial({
      map: isRad ? textures.radiantStone : textures.direObsidian,
      flatShading: true,
    });
    const darkStoneMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x6b7c74 : 0x261d1c,
      flatShading: true,
    });
    const trimMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0xe0bd57 : 0xb45309,
      flatShading: true,
    });
    const glowColor = isRad ? 0x5ef2be : 0xff6b2b;
    const glowMat = new THREE.MeshLambertMaterial({
      color: glowColor,
      emissive: isRad ? 0x0f8a62 : 0xb84a16,
      emissiveIntensity: 0.72,
      flatShading: true,
    });
    const bannerMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x0f766e : 0x991b1b,
      side: THREE.DoubleSide,
      flatShading: true,
    });

    // Solid +1 tier raised stone sanctuary retaining pedestal anchored into base plateau
    const retainingDrum = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.4, 3.0, 8), darkStoneMat);
    retainingDrum.position.y = -1.5;
    retainingDrum.receiveShadow = true;
    retainingDrum.castShadow = true;
    fg.add(retainingDrum);

    const lowerCollar = new THREE.Mesh(new THREE.CylinderGeometry(11.3, 11.8, 0.55, 8), stoneMat);
    lowerCollar.position.y = -2.45;
    lowerCollar.receiveShadow = true;
    fg.add(lowerCollar);

    const rimBand = new THREE.Mesh(new THREE.TorusGeometry(10.65, 0.22, 4, 10), trimMat);
    rimBand.rotation.x = Math.PI / 2;
    rimBand.position.y = -0.06;
    fg.add(rimBand);

    // Subtle glowing sanctuary defense rim ring
    const defenseRing = new THREE.Mesh(
      new THREE.TorusGeometry(9.85, 0.14, 4, 10),
      new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.72,
      }),
    );
    defenseRing.rotation.x = Math.PI / 2;
    defenseRing.position.y = 0.2;
    fg.add(defenseRing);

    // Multi-tiered octagonal healing plinth
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.6, 0.36, 8), darkStoneMat);
    basePlinth.position.y = 0.08;
    basePlinth.receiveShadow = true;
    fg.add(basePlinth);

    const step = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.9, 0.44, 8), stoneMat);
    step.position.y = 0.28;
    step.receiveShadow = true;
    step.castShadow = true;
    fg.add(step);

    const poolRim = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.62, 4, 10), stoneMat);
    poolRim.rotation.x = Math.PI / 2;
    poolRim.position.y = 0.62;
    poolRim.castShadow = true;
    poolRim.receiveShadow = true;
    fg.add(poolRim);

    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(6.0, 6.0, 0.56, 8),
      new THREE.MeshLambertMaterial({
        color: isRad ? 0x2d8a68 : 0xb0531f,
        emissive: isRad ? 0x145e44 : 0x7d3410,
        emissiveIntensity: 0.45,
      flatShading: true,
    }),
    );
    waterDisc.position.y = 0.42;
    fg.add(waterDisc);

    // Inner floating golden/iron halo in the pool
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 4, 10), trimMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.72;
    fg.add(innerRing);

    // Grand front ceremonial stone staircase (+Z side under the arch, descending to base level)
    for (let s = 0; s < 8; s++) {
      const t = s / 7;
      const stair = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.36, 0.85), stoneMat);
      stair.position.set(0, -0.08 - t * 2.42, 8.3 + t * 4.5);
      stair.receiveShadow = true;
      stair.castShadow = true;
      fg.add(stair);
    }
    [-2.35, 2.35].forEach((ox) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.9, 5.2), darkStoneMat);
      rail.position.set(ox, -1.05, 10.6);
      rail.rotation.x = 0.48;
      rail.castShadow = true;
      rail.receiveShadow = true;
      const railCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 5.35), trimMat);
      railCap.position.set(ox, -0.58, 10.6);
      railCap.rotation.x = 0.48;
      fg.add(rail, railCap);
    });

    // Rear ceremonial stone steps (-Z side descending cleanly to base level)
    for (let s = 0; s < 7; s++) {
      const t = s / 6;
      const stair = new THREE.Mesh(new THREE.BoxGeometry(5.0 - s * 0.12, 0.36, 0.85), stoneMat);
      stair.position.set(0, -0.06 - t * 2.44, -8.3 - t * 3.9);
      stair.receiveShadow = true;
      stair.castShadow = true;
      fg.add(stair);
    }

    // 4 Corner brazier pylons ringing the fountain
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = Math.cos(a) * 8.1;
      const bz = Math.sin(a) * 8.1;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.9, 4), stoneMat);
      ped.position.set(bx, 1.0, bz);
      ped.castShadow = true;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.38, 0.42, 5), trimMat);
      bowl.position.set(bx, 2.05, bz);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
      flame.scale.set(0.8, 1.35, 0.8);
      flame.position.set(bx, 2.65, bz);
      fg.add(ped, bowl, flame);
    }

    // Monumental Back Sanctuary Arch with colonnade wings, keystone crown & hanging banners
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, 7.2);

    // Twin main fluted obelisk columns
    [-3.1, 3.1].forEach((ox) => {
      const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.0, 1.65), darkStoneMat);
      colBase.position.set(ox, 0.5, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 6.4, 5), stoneMat);
      col.position.set(ox, 3.8, 0);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.6), trimMat);
      cap.position.set(ox, 7.1, 0);
      const spire = new THREE.Mesh(
        isRad ? new THREE.ConeGeometry(0.55, 2.0, 4) : new THREE.ConeGeometry(0.45, 2.6, 4),
        trimMat,
      );
      spire.position.set(ox, 8.35, 0);
      archGroup.add(colBase, col, cap, spire);

      // Hanging team war banner
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.6), bannerMat);
      banner.position.set(ox, 4.1, -0.82);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.14), trimMat);
      bar.position.set(ox, 5.95, -0.82);
      archGroup.add(banner, bar);
    });

    // Side wing buttresses
    [-5.4, 5.4].forEach((ox) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 1.05), stoneMat);
      wing.position.set(ox, 1.9, 0.5);
      wing.rotation.y = ox < 0 ? 0.35 : -0.35;
      wing.castShadow = true;
      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.4, 1.25), trimMat);
      wingCap.position.set(ox, 3.95, 0.5);
      wingCap.rotation.y = ox < 0 ? 0.35 : -0.35;
      archGroup.add(wing, wingCap);
    });

    // Arch lintel + stepped keystone crown
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.05, 1.45), stoneMat);
    lintel.position.set(0, 7.25, 0);
    lintel.castShadow = true;
    const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 1.68), trimMat);
    crownTrim.position.set(0, 7.85, 0);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), isRad ? trimMat : darkStoneMat);
    crest.scale.set(1.2, 1.5, 0.6);
    crest.position.set(0, 8.95, 0);
    archGroup.add(lintel, crownTrim, crest);

    // Suspended Sanctuary Core Orb inside the arch
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), glowMat);
    orb.position.set(0, 4.9, 0);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 4, 10), trimMat);
    halo.position.set(0, 4.9, 0);
    halo.rotation.x = Math.PI / 3;
    archGroup.add(orb, halo);

    fg.add(archGroup);
    return fg;
  };
  envGroup.add(buildFountain(RADIANT_FOUNTAIN, true));
  envGroup.add(buildFountain(DIRE_FOUNTAIN, false));

  // 4a. Complete Detailed Dota 2 Team Bases (Plazas, 6 Barracks, High-Ground Gateways, Ramparts, Shops & Biome Props)
  const buildBaseComplex = (ancientPos: { x: number; z: number }, isRad: boolean) => {
    const bg = new THREE.Group();
    const baseY = groundHeightAt(ancientPos.x, ancientPos.z);

    const stoneMat = new THREE.MeshLambertMaterial({
      map: isRad ? textures.radiantStone : textures.direObsidian,
      flatShading: true,
    });
    const darkStoneMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x5c6f63 : 0x221918,
      flatShading: true,
    });
    const trimMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0xdcb955 : 0xb45309,
      flatShading: true,
    });
    const roofMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x166534 : 0x450a0a,
      flatShading: true,
    });
    const glowColor = isRad ? 0x5ef2be : 0xff5a2f;
    const glowMat = new THREE.MeshLambertMaterial({
      color: glowColor,
      emissive: isRad ? 0x0f8a62 : 0xb84a16,
      emissiveIntensity: 0.65,
      flatShading: true,
    });
    const bannerMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x0f766e : 0x991b1b,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const woodMat = new THREE.MeshLambertMaterial({
      color: isRad ? 0x785032 : 0x3b261d,
      flatShading: true,
    });

    // Helper: place a sub-group flush on terrain
    const placeOnGround = (obj: THREE.Object3D, x: number, z: number, rotY = 0) => {
      obj.position.set(x, groundHeightAt(x, z), z);
      obj.rotation.y = rotY;
      bg.add(obj);
    };

    // (1) Ornate Ceremonial Ancient Plaza Floor Rings (subtle polygon offset, zero Z-fighting)
    const plazaMat = new THREE.MeshLambertMaterial({
      map: isRad ? textures.radiantStone : textures.direObsidian,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      flatShading: true,
    });
    const outerPlaza = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 12.2, 0.24, 8), plazaMat);
    outerPlaza.position.set(ancientPos.x, baseY + 0.04, ancientPos.z);
    outerPlaza.receiveShadow = true;
    bg.add(outerPlaza);

    const runeRingMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerRuneRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.65, 16), runeRingMat);
    innerRuneRing.rotation.x = -Math.PI / 2;
    innerRuneRing.position.set(ancientPos.x, baseY + 0.2, ancientPos.z);
    const outerRuneRing = new THREE.Mesh(new THREE.RingGeometry(10.1, 10.45, 16), runeRingMat);
    outerRuneRing.rotation.x = -Math.PI / 2;
    outerRuneRing.position.set(ancientPos.x, baseY + 0.2, ancientPos.z);
    bg.add(innerRuneRing, outerRuneRing);

    // 4 low ceremonial obelisk lamps flanking the Ancient monument
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ox = ancientPos.x + Math.cos(a) * 10.8;
      const oz = ancientPos.z + Math.sin(a) * 10.8;
      const lg = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 0.95), stoneMat);
      ped.position.y = 0.9;
      ped.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.3, 1.18), trimMat);
      cap.position.y = 1.9;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat);
      crystal.position.y = 2.48;
      lg.add(ped, cap, crystal);
      placeOnGround(lg, ox, oz, a);
    }

    // (1b) Symmetrical Elevated Stone Plateau Deck + Cliff Retaining Skirt
    const poly = isRad ? RADIANT_BASE_POLY : DIRE_BASE_POLY;
    const basePlateauShape = new THREE.Shape();
    poly.forEach((pt, idx) => {
      // Shape lives in (x, -z) before rotating -PI/2 around X
      if (idx === 0) basePlateauShape.moveTo(pt.x, -pt.z);
      else basePlateauShape.lineTo(pt.x, -pt.z);
    });
    basePlateauShape.closePath();

    const plateauDeckMat = new THREE.MeshLambertMaterial({
      map: isRad ? textures.radiantStone : textures.direObsidian,
      color: isRad ? 0xe7efe4 : 0x3b3130,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      flatShading: true,
    });
    const plateauGeo = new THREE.ExtrudeGeometry(basePlateauShape, {
      depth: BASE_ELEVATION + 1.0,
      bevelEnabled: false,
    });
    plateauGeo.rotateX(-Math.PI / 2);
    // Keep top surface crisp at y = BASE_ELEVATION + 0.02 so terrain never clips through base stone
    plateauGeo.translate(0, -1.0 + 0.02, 0);
    const plateauMesh = new THREE.Mesh(plateauGeo, plateauDeckMat);
    plateauMesh.receiveShadow = true;
    plateauMesh.castShadow = false;
    bg.add(plateauMesh);

    // (2) Builder for a Fortress Wall Bastion Tower (standing ON the elevated plateau!)
    const buildGateBastion = (isCorner = false) => {
      const g = new THREE.Group();
      const s = isCorner ? 0.92 : 1.0;
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.4 * s, 0.95, 3.4 * s), darkStoneMat);
      base.position.y = 0.475;
      base.castShadow = true;
      base.receiveShadow = true;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.32 * s, 1.66 * s, 5.8 * s, 5), stoneMat);
      tower.position.y = 3.4 * s;
      tower.castShadow = true;
      tower.receiveShadow = true;
      const parapet = new THREE.Mesh(new THREE.CylinderGeometry(1.78 * s, 1.44 * s, 0.95, 5), darkStoneMat);
      parapet.position.y = 6.35 * s;
      parapet.castShadow = true;
      const trimBand = new THREE.Mesh(new THREE.TorusGeometry(1.62 * s, 0.14, 4, 8), trimMat);
      trimBand.rotation.x = Math.PI / 2;
      trimBand.position.y = 5.88 * s;
      const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.64 * s, 0), glowMat);
      brazier.position.y = 7.35 * s;

      // Tall flagpole + waving war banner
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 4), trimMat);
      pole.position.set(1.25 * s, 7.3 * s, 0);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.4), bannerMat);
      flag.position.set(2.0 * s, 8.0 * s, 0);

      g.add(base, tower, parapet, trimBand, brazier, pole, flag);
      return g;
    };

    const buildWallSpan = (len: number, nx: number, nz: number, cx: number, cz: number) => {
      const wg = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 4.1, 2.35), stoneMat);
      wall.position.y = 2.05;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.55, 2.85), darkStoneMat);
      plinth.position.y = 0.275;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(len + 0.2, 0.44, 2.75), darkStoneMat);
      trim.position.y = 4.22;
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(len + 0.24, 0.18, 2.82), trimMat);
      goldBand.position.y = 3.88;
      wg.add(plinth, wall, goldBand, trim);

      // Merlons / battlements along wall crest
      const merlonCount = Math.max(2, Math.floor(len / 3.4));
      for (let m = 0; m < merlonCount; m++) {
        const mx = -len * 0.44 + (m / Math.max(1, merlonCount - 1)) * len * 0.88;
        const merlon = new THREE.Mesh(
          isRad ? new THREE.BoxGeometry(1.42, 1.08, 1.15) : new THREE.ConeGeometry(0.76, 1.55, 4),
          isRad ? stoneMat : darkStoneMat,
        );
        merlon.position.set(mx, 4.86, 0);
        merlon.castShadow = true;
        wg.add(merlon);
      }
      wg.position.set(cx, BASE_ELEVATION, cz);
      wg.rotation.y = Math.atan2(nx, nz);
      bg.add(wg);
    };

    // (3) Perimeter Fortress Walls + 8 Corner Bastions + 3 Gate Openings — ALL standing ON the plateau!
    const WALL_INSET = 1.65;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const edgeDx = b.x - a.x;
      const edgeDz = b.z - a.z;
      const edgeLen = Math.hypot(edgeDx, edgeDz) || 1;
      const ux = edgeDx / edgeLen;
      const uz = edgeDz / edgeLen;
      // Outward unit normal pointing away from base plateau interior
      let nx = -uz;
      let nz = ux;
      if (signedDistToPoly(mx + nx * 2, mz + nz * 2, poly) < 0) {
        nx = -nx;
        nz = -nz;
      }

      // Corner bastion sitting strictly inside the plateau rim at vertex a
      const toCenterX = ancientPos.x - a.x;
      const toCenterZ = ancientPos.z - a.z;
      const tcLen = Math.hypot(toCenterX, toCenterZ) || 1;
      const cornerBastion = buildGateBastion(true);
      cornerBastion.position.set(
        a.x + (toCenterX / tcLen) * (WALL_INSET + 0.5),
        BASE_ELEVATION,
        a.z + (toCenterZ / tcLen) * (WALL_INSET + 0.5),
      );
      cornerBastion.rotation.y = Math.atan2(-toCenterX, -toCenterZ);
      bg.add(cornerBastion);

      // Inset wall centerline onto the flat elevated plateau so stone terrace ledge shows outside
      const wcx = mx - nx * WALL_INSET;
      const wcz = mz - nz * WALL_INSET;
      const isGateEdge = (BASE_GATE_EDGE_INDICES as readonly number[]).includes(i);

      if (isGateEdge) {
        // Split wall symmetrically on both sides of the wide gate opening directly behind the T3 staircase
        const halfOpen = BASE_GATE_OPENING_WIDTH * 0.5;
        const wingLen = edgeLen * 0.5 - halfOpen - 1.2;
        if (wingLen > 0.8) {
          [-1, 1].forEach((side) => {
            const offset = halfOpen + wingLen * 0.5;
            buildWallSpan(wingLen, nx, nz, wcx + ux * offset * side, wcz + uz * offset * side);
          });
        }
        // Pair of flanking Gate Bastion Watchtowers on the plateau right beside the staircase!
        [-halfOpen - 0.15, halfOpen + 0.15].forEach((off) => {
          const gTower = buildGateBastion(false);
          gTower.position.set(wcx + ux * off, BASE_ELEVATION, wcz + uz * off);
          gTower.rotation.y = Math.atan2(-nx, -nz);
          bg.add(gTower);
        });
      } else {
        // Continuous solid fortress wall along all side & rear plateau edges
        buildWallSpan(Math.max(4, edgeLen - 2.6), nx, nz, wcx, wcz);
      }

      // Retaining stone curb along outer lip of non-gate edges for sharp elevation framing
      if (!isGateEdge) {
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(edgeLen + 0.6, 0.52, 0.68),
          trimMat,
        );
        curb.position.set(mx - nx * 0.2, BASE_ELEVATION + 0.26, mz - nz * 0.2);
        curb.rotation.y = Math.atan2(nx, nz);
        curb.castShadow = true;
        curb.receiveShadow = true;
        bg.add(curb);
      }
    }

    // (4) Monumental Carved Stone Staircases directly IN FRONT of all 3 T3 towers (Top, Mid, Bot)
    const baseStairs = BASE_STAIRS.filter((s) => s.side === (isRad ? 'radiant' : 'dire'));
    for (const stair of baseStairs) {
      const sg = new THREE.Group();
      sg.position.set(stair.x, 0, stair.z);
      sg.rotation.y = Math.atan2(-stair.nz, stair.nx);

      const dStart = -2.2;
      const dEnd = 9.4;
      const stepCount = 14;
      const totalRun = dEnd - dStart;
      const stepRun = totalRun / stepCount;
      const width = stair.width;
      const halfW = width * 0.5;

      // Top landing slab flush with the plateau deck in front of the T3 tower
      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, width + 1.0), stoneMat);
      topSlab.position.set(dStart - 0.8, BASE_ELEVATION + 0.08 - 0.75, 0);
      topSlab.receiveShadow = true;
      topSlab.castShadow = true;
      sg.add(topSlab);

      for (let k = 0; k < stepCount; k++) {
        const t = (k + 0.5) / stepCount;
        const along = dStart + (k + 0.5) * stepRun;
        const treadTop = BASE_ELEVATION * (1 - t) + 0.12;
        const treadDepth = treadTop + 0.7;

        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(stepRun + 0.24, treadDepth, width + (k % 2 === 0 ? 0.14 : 0)),
          k % 2 === 0 ? stoneMat : darkStoneMat,
        );
        tread.position.set(along, treadTop - treadDepth * 0.5, 0);
        tread.receiveShadow = true;
        tread.castShadow = true;
        sg.add(tread);

        // Glowing subtle nose strip every 3rd step so the ramp reads unmistakably from above
        if (k % 3 === 1) {
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.06, width - 0.8),
            glowMat,
          );
          strip.position.set(along + stepRun * 0.42, treadTop + 0.03, 0);
          sg.add(strip);
        }

        // Flanking stepped stone balustrades + gold trim caps
        for (const side of [-1, 1]) {
          const balH = treadDepth + 0.85;
          const bal = new THREE.Mesh(
            new THREE.BoxGeometry(stepRun + 0.22, balH, 0.78),
            stoneMat,
          );
          bal.position.set(along, treadTop + 0.85 - balH * 0.5, side * (halfW + 0.42));
          bal.castShadow = true;
          bal.receiveShadow = true;
          sg.add(bal);

          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(stepRun + 0.26, 0.18, 0.92),
            trimMat,
          );
          cap.position.set(along, treadTop + 0.92, side * (halfW + 0.42));
          sg.add(cap);
        }
      }

      // Entrance crystal brazier pillars at bottom & top of each staircase
      for (const side of [-1, 1]) {
        const botPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.3, 1.15), darkStoneMat);
        botPillar.position.set(dEnd + 0.35, 1.15, side * (halfW + 0.45));
        botPillar.castShadow = true;
        const botGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glowMat);
        botGem.position.set(dEnd + 0.35, 2.68, side * (halfW + 0.45));
        sg.add(botPillar, botGem);
      }

      bg.add(sg);
    }

    // (5) Base Shopkeeper Pavilion (detailed stall tucked beside Fountain)
    const shopPos = isRad ? { x: -116, z: 128 } : { x: 116, z: -128 };
    const shop = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.4, 4.6), woodMat);
    deck.position.y = 0.2;
    deck.receiveShadow = true;
    deck.castShadow = true;
    shop.add(deck);
    // 4 timber posts
    [-2.9, 2.9].forEach((px) => {
      [-1.8, 1.8].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 4), woodMat);
        post.position.set(px, 1.8, pz);
        post.castShadow = true;
        shop.add(post);
      });
    });
    // Sloped merchant canopy awning
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 5.2), roofMat);
    canopy.position.set(0, 3.55, 0);
    canopy.rotation.x = 0.14;
    canopy.castShadow = true;
    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.18, 5.35), trimMat);
    canopyTrim.position.set(0, 3.38, 0);
    canopyTrim.rotation.x = 0.14;
    shop.add(canopy, canopyTrim);
    // Glowing artifact counter & hanging lantern
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.1), woodMat);
    counter.position.set(0, 0.9, -0.7);
    counter.castShadow = true;
    const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    relic.position.set(0, 1.85, -0.7);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat);
    lantern.position.set(2.3, 2.8, -1.6);
    // Crates & barrel stack
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), woodMat);
    crate1.position.set(-2.3, 0.85, 0.8);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 1.05, 5), darkStoneMat);
    barrel.position.set(2.1, 0.9, 0.85);
    shop.add(counter, relic, lantern, crate1, barrel);
    placeOnGround(shop, shopPos.x, shopPos.z, isRad ? Math.PI * 0.78 : -Math.PI * 0.22);

    // (6) Base Courtyard Decorations: Radiant stone-planter cypresses vs Dire obsidian monolith spikes + plaza lamps
    const planterSpots = isRad
      ? [
          { x: -116, z: 96 },
          { x: -96, z: 116 },
          { x: -124, z: 112 },
          { x: -112, z: 124 },
          { x: -102, z: 128 },
          { x: -128, z: 102 },
        ]
      : [
          { x: 116, z: -96 },
          { x: 96, z: -116 },
          { x: 124, z: -112 },
          { x: 112, z: -124 },
          { x: 102, z: -128 },
          { x: 128, z: -102 },
        ];

    const cypressLeafMat = new THREE.MeshLambertMaterial({ color: 0x2f6e38, flatShading: true });
    planterSpots.forEach((pt, idx) => {
      const pg = new THREE.Group();
      if (isRad) {
        const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.65, 5), stoneMat);
        planter.position.y = 0.32;
        planter.receiveShadow = true;
        planter.castShadow = true;
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.68, 5), woodMat);
        soil.position.y = 0.34;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.2, 4), woodMat);
        trunk.position.y = 1.6;
        const crown = new THREE.Mesh(
          new THREE.ConeGeometry(1.25, 4.1 + (idx % 2) * 0.8, 4),
          cypressLeafMat,
        );
        crown.position.y = 3.85;
        crown.castShadow = true;
        pg.add(planter, soil, trunk, crown);
      } else {
        // Dire jagged obsidian crystal/magma monolith cluster
        const base = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), darkStoneMat);
        base.scale.set(1.2, 0.55, 1.2);
        base.position.y = 0.32;
        const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 4.8 + (idx % 2) * 1.1, 4), darkStoneMat);
        spike1.position.y = 2.45;
        spike1.rotation.z = 0.14;
        spike1.castShadow = true;
        const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.0, 4), roofMat);
        spike2.position.set(0.62, 1.65, 0.35);
        spike2.rotation.z = -0.32;
        const magmaOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
        magmaOrb.position.set(-0.35, 2.6, 0.45);
        pg.add(base, spike1, spike2, magmaOrb);
      }
      placeOnGround(pg, pt.x, pt.z, idx * 0.7);
    });

    // Ornate base boulevard lamp posts along the diagonal avenue between Fountain and Ancient
    const lampCoords = isRad
      ? [
          { x: -118, z: 112 },
          { x: -112, z: 118 },
          { x: -94, z: 86 },
          { x: -86, z: 94 },
        ]
      : [
          { x: 118, z: -112 },
          { x: 112, z: -118 },
          { x: 94, z: -86 },
          { x: 86, z: -94 },
        ];
    lampCoords.forEach((lc) => {
      const lp = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.6, 4), darkStoneMat);
      post.position.y = 1.8;
      post.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.16), trimMat);
      arm.position.set(0.32, 3.5, 0);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glowMat);
      lamp.position.set(0.68, 3.2, 0);
      lp.add(post, arm, lamp);
      placeOnGround(lp, lc.x, lc.z, isRad ? Math.PI * 0.75 : -Math.PI * 0.25);
    });

    return bg;
  };
  envGroup.add(buildBaseComplex(RADIANT_ANCIENT_POS, true));
  envGroup.add(buildBaseComplex(DIRE_ANCIENT_POS, false));

  // 4b. Sacred River Rune Shrines (sunken stone dais + 3 weathered pillars around each rune spot)
  for (const spot of RUNE_SPOTS) {
    const sg = new THREE.Group();
    const sy = groundHeightAt(spot.x, spot.z);
    sg.position.set(spot.x, Math.max(-0.56, sy), spot.z);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 0.42, 6), radBridgeMat);
    dais.position.y = 0.08;
    dais.receiveShadow = true;
    sg.add(dais);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const pH = 1.6 + (k % 2) * 0.85;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, pH, 4), radBridgeMat);
      col.position.set(Math.cos(a) * 2.55, pH * 0.5 + 0.1, Math.sin(a) * 2.55);
      col.castShadow = true;
      sg.add(col);
    }
    envGroup.add(sg);
  }

  // 4c. High-Ground Ward/Beacon Pillars perched on every jungle plateau overlook
  for (const plat of HIGH_GROUND_PLATEAUS) {
    const isRad = plat.side === 'radiant';
    const pg = new THREE.Group();
    const py = groundHeightAt(plat.x, plat.z);
    pg.position.set(plat.x, py, plat.z);

    const baseStone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.8, 0.55, 5),
      isRad ? radBridgeMat : dirBridgeMat,
    );
    baseStone.position.y = 0.18;
    baseStone.receiveShadow = true;
    baseStone.castShadow = true;
    pg.add(baseStone);

    const obelisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.72, 3.4, 4),
      isRad ? radBridgeMat : dirBridgeMat,
    );
    obelisk.position.y = 1.95;
    obelisk.castShadow = true;
    pg.add(obelisk);

    const brazierRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.12, 4, 8),
      new THREE.MeshLambertMaterial({
        color: isRad ? 0x6ee7b7 : 0xfb923c,
        emissive: isRad ? 0x10805c : 0xb84a14,
        emissiveIntensity: 0.55,
      flatShading: true,
    }),
    );
    brazierRing.rotation.x = Math.PI / 2;
    brazierRing.position.y = 3.65;
    pg.add(brazierRing);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      isRad ? radLampMat : dirLampMat,
    );
    crystal.position.y = 4.25;
    pg.add(crystal);

    envGroup.add(pg);
  }

  // 4d. Carved Stone Staircases leading onto every High-Ground Plateau
  const stairTrimRadMat = new THREE.MeshLambertMaterial({
    color: 0xd8c8a2,
      flatShading: true,
    });
  const stairTrimDirMat = new THREE.MeshLambertMaterial({
    color: 0x3a323b,
      flatShading: true,
    });
  for (const stair of HIGH_GROUND_STAIRS) {
    const isRad = stair.side === 'radiant';
    const stoneMat = isRad ? radBridgeMat : dirBridgeMat;
    const trimMat = isRad ? stairTrimRadMat : stairTrimDirMat;
    const flameMat = isRad ? radLampMat : dirLampMat;

    const sg = new THREE.Group();
    sg.position.set(stair.x, 0, stair.z);
    // Rotate so local +X points straight down the staircase (outward normal) and local Z runs across width
    sg.rotation.y = Math.atan2(-stair.nz, stair.nx);

    const dStart = -3.0; // Top landing flush on plateau
    const dEnd = 6.2; // Bottom landing flush on low ground
    const stepCount = 11;
    const totalRun = dEnd - dStart;
    const stepRun = totalRun / stepCount;
    const width = stair.width;
    const halfW = width * 0.5;
    const rightX = -stair.nz;
    const rightZ = stair.nx;

    const sampleMaxY = (along: number, spread = halfW * 0.85): number => {
      const cx = stair.x + stair.nx * along;
      const cz = stair.z + stair.nz * along;
      const hC = groundHeightAt(cx, cz);
      const hL = groundHeightAt(cx - rightX * spread, cz - rightZ * spread);
      const hR = groundHeightAt(cx + rightX * spread, cz + rightZ * spread);
      return Math.max(hC, hL, hR);
    };

    const topY = sampleMaxY(dStart);
    const botY = Math.min(
      groundHeightAt(stair.x + stair.nx * dEnd, stair.z + stair.nz * dEnd),
      groundHeightAt(stair.x + stair.nx * (dEnd + 0.6), stair.z + stair.nz * (dEnd + 0.6)),
    );

    // Top landing slab flush with plateau edge
    const topSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.35, width + 0.7),
      stoneMat,
    );
    topSlab.position.set(dStart - 0.52, topY + 0.1 - 0.675, 0);
    topSlab.receiveShadow = true;
    topSlab.castShadow = true;
    sg.add(topSlab);

    // Individual carved stone treads descending cleanly down the slope
    for (let k = 0; k < stepCount; k++) {
      const t = (k + 0.5) / stepCount;
      const along = dStart + (k + 0.5) * stepRun;
      const terrainY = sampleMaxY(along);
      const expectedTop = topY * (1 - t) + botY * t + 0.16;
      const treadTop = Math.max(expectedTop, terrainY + 0.12);
      const treadDepth = 1.65;

      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(stepRun + 0.18, treadDepth, width + (k % 2 === 0 ? 0.12 : 0)),
        k % 2 === 0 ? stoneMat : trimMat,
      );
      tread.position.set(along, treadTop - treadDepth * 0.5, 0);
      tread.receiveShadow = true;
      tread.castShadow = true;
      sg.add(tread);

      // Stepped side parapet walls / balustrades flanking both edges of the staircase
      for (const side of [-1, 1]) {
        const wallH = treadDepth + 0.62;
        const wallSeg = new THREE.Mesh(
          new THREE.BoxGeometry(stepRun + 0.16, wallH, 0.56),
          stoneMat,
        );
        wallSeg.position.set(along, treadTop + 0.62 - wallH * 0.5, side * (halfW + 0.34));
        wallSeg.receiveShadow = true;
        wallSeg.castShadow = true;
        sg.add(wallSeg);

        const capSeg = new THREE.Mesh(
          new THREE.BoxGeometry(stepRun + 0.2, 0.14, 0.68),
          trimMat,
        );
        capSeg.position.set(along, treadTop + 0.66, side * (halfW + 0.34));
        sg.add(capSeg);
      }
    }

    // Bottom entry stone landing apron
    const botSlabY = Math.max(sampleMaxY(dEnd + 0.45), botY);
    const botSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.9, width + 1.05),
      stoneMat,
    );
    botSlab.position.set(dEnd + 0.45, botSlabY + 0.08 - 0.45, 0);
    botSlab.receiveShadow = true;
    sg.add(botSlab);

    // Twin upper gateway pillars with glowing braziers + twin lower stone bollards
    for (const side of [-1, 1]) {
      const topPost = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.95), stoneMat);
      topPost.position.set(dStart - 0.1, topY + 0.72, side * (halfW + 0.44));
      topPost.castShadow = true;
      topPost.receiveShadow = true;
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 1.18), trimMat);
      topCap.position.set(dStart - 0.1, topY + 1.98, side * (halfW + 0.44));
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), flameMat);
      flame.position.set(dStart - 0.1, topY + 2.42, side * (halfW + 0.44));
      sg.add(topPost, topCap, flame);

      const botPost = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.35, 0.84), stoneMat);
      botPost.position.set(dEnd + 0.35, botSlabY + 0.38, side * (halfW + 0.48));
      botPost.castShadow = true;
      const botCap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 1.02), trimMat);
      botCap.position.set(dEnd + 0.35, botSlabY + 1.12, side * (halfW + 0.48));
      sg.add(botPost, botCap);
    }

    envGroup.add(sg);
  }

  // 4e. Steep Earthen Cliff Walls sealing all non-staircase edges of every High-Ground Plateau
  interface CliffWallSpot {
    x: number;
    y: number;
    z: number;
    yaw: number;
    len: number;
    h: number;
    depth: number;
    tiltX: number;
    isRad: boolean;
    hasButtress: boolean;
  }
  const cliffWallSpots: CliffWallSpot[] = [];
  for (const p of HIGH_GROUND_PLATEAUS) {
    const poly = p.polygon;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const edgeDx = b.x - a.x;
      const edgeDz = b.z - a.z;
      const edgeLen = Math.hypot(edgeDx, edgeDz);
      if (edgeLen < 1.0) continue;
      // Outward unit normal
      let nx = -edgeDz / edgeLen;
      let nz = edgeDx / edgeLen;
      const emx = (a.x + b.x) * 0.5;
      const emz = (a.z + b.z) * 0.5;
      if (signedDistToPoly(emx + nx * 2.0, emz + nz * 2.0, poly) < 0) {
        nx = -nx;
        nz = -nz;
      }
      const yaw = Math.atan2(-edgeDz, edgeDx);
      const segs = Math.max(1, Math.ceil(edgeLen / 3.4));
      const dirX = edgeDx / edgeLen;
      const dirZ = edgeDz / edgeLen;
      for (let k = 0; k < segs; k++) {
        const s0 = (k / segs) * edgeLen;
        const s1 = ((k + 1) / segs) * edgeLen;
        // Include a small seam overlap so neighboring cliff blocks connect cleanly
        let startS = s0 - 0.35;
        let endS = s1 + 0.35;

        // Clip segment against every staircase outer parapet boundary so earth never overlaps the stairs
        let fullyInsideStair = false;
        for (const s of HIGH_GROUND_STAIRS) {
          const openHalf = s.width * 0.5 + 0.82; // Clears parapet cap + turf overhang lip
          const rx = -s.nz;
          const rz = s.nx;
          const d0x = a.x + dirX * startS - s.x;
          const d0z = a.z + dirZ * startS - s.z;
          const d1x = a.x + dirX * endS - s.x;
          const d1z = a.z + dirZ * endS - s.z;
          const along0 = d0x * s.nx + d0z * s.nz;
          const along1 = d1x * s.nx + d1z * s.nz;
          // Only clip edges near the staircase opening
          if (Math.max(along0, along1) < -4.8 || Math.min(along0, along1) > 7.6) continue;

          const u0 = d0x * rx + d0z * rz;
          const u1 = d1x * rx + d1z * rz;
          const uMin = Math.min(u0, u1);
          const uMax = Math.max(u0, u1);
          if (uMax <= -openHalf || uMin >= openHalf) continue;
          if (uMin >= -openHalf && uMax <= openHalf) {
            fullyInsideStair = true;
            break;
          }
          // Partial overlap: trim the encroaching end to stop right at ±openHalf
          const du = u1 - u0;
          if (Math.abs(du) > 1e-4) {
            const fracAt = (targetU: number) => (targetU - u0) / du;
            if (u0 > -openHalf && u0 < openHalf) {
              const bound = u1 > u0 ? openHalf : -openHalf;
              startS = startS + (endS - startS) * fracAt(bound);
            } else if (u1 > -openHalf && u1 < openHalf) {
              const bound = u0 > u1 ? openHalf : -openHalf;
              endS = startS + (endS - startS) * fracAt(bound);
            }
          } else {
            fullyInsideStair = true;
            break;
          }
        }
        if (fullyInsideStair) continue;

        const clippedLen = endS - startS;
        if (clippedLen < 0.7) continue;
        const midS = (startS + endS) * 0.5;
        const mx = a.x + dirX * midS;
        const mz = a.z + dirZ * midS;

        // Skip corners where a lane cuts past the plateau edge
        const midLaneDist = Math.abs(mx + mz) / Math.SQRT2;
        if (
          midLaneDist < 7.8 ||
          Math.abs(mx + 108) < 11.5 ||
          Math.abs(mz + 108) < 11.5 ||
          Math.abs(mx - 108) < 11.5 ||
          Math.abs(mz - 108) < 11.5
        ) {
          continue;
        }
        if (ROSHAN_PITS.some((rp) => Math.hypot(mx - rp.pos.x, mz - rp.pos.z) < 11.2)) continue;

        const outY = groundHeightAt(mx + nx * 1.8, mz + nz * 1.8);
        const inY = groundHeightAt(mx - nx * 1.4, mz - nz * 1.4);
        const baseBottom = Math.min(outY, 0) - 0.85;
        const topY = Math.max(p.height + 0.06, inY + 0.02);
        const wallH = Math.max(2.6, topY - baseBottom);
        const r = hash(i * 37 + k, p.x + p.z);
        cliffWallSpots.push({
          x: mx + nx * (0.18 + (r - 0.5) * 0.28),
          y: baseBottom + wallH * 0.5,
          z: mz + nz * (0.18 + (r - 0.5) * 0.28),
          yaw,
          len: clippedLen,
          h: wallH,
          depth: 2.35 + r * 0.75,
          tiltX: (hash(i * 19 + k, 41.2) - 0.5) * 0.08,
          isRad: p.side === 'radiant',
          hasButtress: (i + k) % 3 === 0 && clippedLen > 2.2,
        });
      }
    }
  }

  if (cliffWallSpots.length > 0) {
    const cliffWallGeo = new THREE.BoxGeometry(1, 1, 1);
    const cliffLipGeo = new THREE.BoxGeometry(1, 0.44, 1);
    const cliffButtressGeo = new THREE.OctahedronGeometry(0.95, 0);

    const radEarthMat = new THREE.MeshLambertMaterial({
      color: 0x6c5942,
      flatShading: true,
    });
    const radTurfMat = new THREE.MeshLambertMaterial({
      color: 0x417430,
      flatShading: true,
    });
    const dirEarthMat = new THREE.MeshLambertMaterial({
      color: 0x3e3336,
      flatShading: true,
    });
    const dirTurfMat = new THREE.MeshLambertMaterial({
      color: 0x4d3a35,
      flatShading: true,
    });

    const radWalls = cliffWallSpots.filter((w) => w.isRad);
    const dirWalls = cliffWallSpots.filter((w) => !w.isRad);
    const dummy = new THREE.Object3D();

    const buildCliffBatch = (
      list: CliffWallSpot[],
      earthMat: THREE.MeshLambertMaterial,
      lipMat: THREE.MeshLambertMaterial,
    ) => {
      if (list.length === 0) return;
      const wallMesh = new THREE.InstancedMesh(cliffWallGeo, earthMat, list.length);
      const lipMesh = new THREE.InstancedMesh(cliffLipGeo, lipMat, list.length);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      lipMesh.castShadow = true;
      lipMesh.receiveShadow = true;

      const buttresses = list.filter((w) => w.hasButtress);
      const butMesh = buttresses.length
        ? new THREE.InstancedMesh(cliffButtressGeo, earthMat, buttresses.length)
        : null;
      if (butMesh) {
        butMesh.castShadow = true;
        butMesh.receiveShadow = true;
      }

      const shade = new THREE.Color();
      let bi = 0;
      for (let i = 0; i < list.length; i++) {
        const w = list[i];
        dummy.position.set(w.x, w.y, w.z);
        dummy.rotation.set(w.tiltX, w.yaw, 0);
        dummy.scale.set(w.len, w.h, w.depth);
        dummy.updateMatrix();
        wallMesh.setMatrixAt(i, dummy.matrix);
        const v = 0.88 + hash(i, 91.7) * 0.24;
        shade.setRGB(v, v * (w.isRad ? 0.98 : 0.95), v * 0.94);
        wallMesh.setColorAt(i, shade);

        // Overhanging turf / earth crest lip sealing the upper cliff edge crisply
        dummy.position.set(w.x, w.y + w.h * 0.5 - 0.14, w.z);
        dummy.rotation.set(0, w.yaw, 0);
        dummy.scale.set(w.len + 0.18, 1.0, w.depth + 0.36);
        dummy.updateMatrix();
        lipMesh.setMatrixAt(i, dummy.matrix);
        const lv = 0.9 + hash(i, 54.3) * 0.2;
        shade.setRGB(lv, lv, lv * 0.95);
        lipMesh.setColorAt(i, shade);

        if (w.hasButtress && butMesh) {
          dummy.position.set(w.x, w.y - w.h * 0.12, w.z);
          dummy.rotation.set(hash(i, 12.1) * 0.3, w.yaw + hash(i, 13.7) * 0.8, 0);
          dummy.scale.set(1.25 + hash(i, 14.3) * 0.65, w.h * 0.48, 1.55 + hash(i, 15.9) * 0.5);
          dummy.updateMatrix();
          butMesh.setMatrixAt(bi++, dummy.matrix);
        }
      }
      wallMesh.instanceMatrix.needsUpdate = true;
      lipMesh.instanceMatrix.needsUpdate = true;
      if (wallMesh.instanceColor) wallMesh.instanceColor.needsUpdate = true;
      if (lipMesh.instanceColor) lipMesh.instanceColor.needsUpdate = true;
      envGroup.add(wallMesh, lipMesh);
      if (butMesh) {
        butMesh.instanceMatrix.needsUpdate = true;
        envGroup.add(butMesh);
      }
    };

    buildCliffBatch(radWalls, radEarthMat, radTurfMat);
    buildCliffBatch(dirWalls, dirEarthMat, dirTurfMat);
  }

  // 5. Diverse Multi-Species Instanced Forests (Alpine Pines, Broadleaf Oaks, Dead Dire Trees, Ember Trees)
  interface TreeSpot {
    x: number;
    z: number;
    scale: number;
    isRad: boolean;
    species: 'pine' | 'oak' | 'dead' | 'ember';
  }
  const treeSpots: TreeSpot[] = [];

  const isClearOfLaneOrBase = (x: number, z: number): boolean => {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge > MAP_HALF + 1 && edge < ARENA_GROUND_SIZE / 2 - 12) return true;
    if (edge > MAP_HALF - 1) return false;
    // River channel
    if (riverDist(x, z) < 13.4) return false;
    // Mid lane (painted width 14.5 -> half 7.25, leaving ~3.25 units clear verge)
    if (Math.abs(x + z) / Math.SQRT2 < 10.5) return false;
    // Top & Bot lanes (painted width 13.0 -> half 6.5, leaving ~3.3 units clear verge)
    if (Math.abs(x + 108) < 9.8 || Math.abs(z + 108) < 9.8) return false;
    if (Math.abs(x - 108) < 9.8 || Math.abs(z - 108) < 9.8) return false;
    // Jungle footpaths (keep open walking corridor without stray trees encroaching)
    for (const trail of JUNGLE_TRAILS) {
      if (distToTrail(x, z, trail.pts) < trail.width * 0.5 + 1.8) return false;
    }
    // Elevated fortress bases + outer cliff skirt
    for (const bp of BASE_PLATEAUS) {
      if (signedDistToPoly(x, z, bp.polygon) < 4.0) return false;
    }
    // Towers
    for (const tb of TOWER_BLUEPRINTS) {
      if (Math.hypot(x - tb.pos.x, z - tb.pos.z) < 7.8) return false;
    }
    // Neutral jungle camp clearings
    for (const camp of NEUTRAL_CAMPS) {
      if (Math.hypot(x - camp.pos.x, z - camp.pos.z) < camp.clearingRadius + 0.6) return false;
    }
    // Keep plateau central ward shrines, cliff lip walls and staircases unobstructed
    for (const plat of HIGH_GROUND_PLATEAUS) {
      if (Math.hypot(x - plat.x, z - plat.z) < 4.6) return false;
      if (Math.abs(signedDistToPoly(x, z, plat.polygon)) < 2.2) return false;
    }
    if (isNearHighGroundStair(x, z, 1.4)) return false;
    // Keep both Roshan pits, Lotus pools, Twin Gate portals, shops and rune shrines open
    for (const pit of ROSHAN_PITS) {
      if (Math.hypot(x - pit.pos.x, z - pit.pos.z) < 11.8) return false;
    }
    for (const pool of LOTUS_POOLS) {
      if (Math.hypot(x - pool.pos.x, z - pool.pos.z) < 5.8) return false;
    }
    for (const gate of PORTAL_GATES) {
      if (Math.hypot(x - gate.pos.x, z - gate.pos.z) < 5.6) return false;
    }
    for (const shop of SHOP_BLUEPRINTS) {
      if (Math.hypot(x - shop.pos.x, z - shop.pos.z) < 8.2) return false;
    }
    for (const spot of RUNE_SPOTS) {
      if (Math.hypot(x - spot.x, z - spot.z) < 6.4) return false;
    }
    return true;
  };

  const TREE_GRID_CELL = 4.0;
  const treeGrid = new Map<number, TreeSpot[]>();
  const treeGridKey = (gx: number, gz: number) => (gx + 512) * 1024 + (gz + 512);

  const hasRoomFromTrees = (x: number, z: number, minDist: number): boolean => {
    const minDistSq = minDist * minDist;
    const gx0 = Math.floor((x - minDist) / TREE_GRID_CELL);
    const gx1 = Math.floor((x + minDist) / TREE_GRID_CELL);
    const gz0 = Math.floor((z - minDist) / TREE_GRID_CELL);
    const gz1 = Math.floor((z + minDist) / TREE_GRID_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = treeGrid.get(treeGridKey(gx, gz));
        if (!bucket) continue;
        for (let j = 0; j < bucket.length; j++) {
          const dx = x - bucket[j].x;
          const dz = z - bucket[j].z;
          if (dx * dx + dz * dz < minDistSq) return false;
        }
      }
    }
    return true;
  };

  const pushTreeSpot = (x: number, z: number, scale: number, seed: number) => {
    const isRad = isRadiantSide(x, z);
    const species: TreeSpot['species'] = isRad ? (seed < 0.54 ? 'pine' : 'oak') : 'dead';
    const spot: TreeSpot = { x, z, scale, isRad, species };
    treeSpots.push(spot);
    const key = treeGridKey(Math.floor(x / TREE_GRID_CELL), Math.floor(z / TREE_GRID_CELL));
    let bucket = treeGrid.get(key);
    if (!bucket) {
      bucket = [];
      treeGrid.set(key, bucket);
    }
    bucket.push(spot);
  };

  // 5.0 Protective Dota 2 style tree semicircles around selected neutral jungle camps
  const CAMP_TREE_ARCS: Record<string, { centerAngle: number; span: number }> = {
    // Radiant side (5 camps)
    'rad-jng-large':   { centerAngle: -2.62, span: Math.PI * 1.10 }, // NW arc framing centaur camp near mid
    'rad-tri-large':   { centerAngle: -3.14, span: Math.PI * 1.10 }, // W arc behind triangle centaurs
    'rad-tri-ancient': { centerAngle: -1.57, span: Math.PI * 1.10 }, // N arc alcove for ancient golems
    'rad-jng-east':    { centerAngle: -0.52, span: Math.PI * 1.10 }, // NE arc behind east large camp
    'rad-bot-rim-1':   { centerAngle:  1.92, span: Math.PI * 1.10 }, // S arc on outer bottom rim
    // Dire side (5 camps)
    'dir-top-rim-1':   { centerAngle: -2.27, span: Math.PI * 1.10 }, // NW arc on outer top rim
    'dir-jng-large':   { centerAngle: -1.92, span: Math.PI * 1.10 }, // N/NW arc between top lane & centaurs
    'dir-tri-ancient': { centerAngle: -2.44, span: Math.PI * 1.10 }, // NW arc framing dire ancients
    'dir-tri-large':   { centerAngle:  2.09, span: Math.PI * 1.10 }, // SW arc behind dire triangle centaurs
    'dir-rim-bot-1':   { centerAngle: -0.87, span: Math.PI * 1.10 }, // NE arc on outer east rim
  };

  const isClearForCampArc = (x: number, z: number, ownCampId: string): boolean => {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge > MAP_HALF - 3) return false;
    if (riverDist(x, z) < 13.0) return false;
    // Stay outside painted lane surfaces
    if (Math.abs(x + z) / Math.SQRT2 < 8.05) return false;
    if (Math.abs(x + 108) < 7.3 || Math.abs(z + 108) < 7.3) return false;
    if (Math.abs(x - 108) < 7.3 || Math.abs(z - 108) < 7.3) return false;
    // Keep jungle trail walking surfaces unobstructed
    for (const trail of JUNGLE_TRAILS) {
      if (distToTrail(x, z, trail.pts) < trail.width * 0.5 + 1.4) return false;
    }
    for (const bp of BASE_PLATEAUS) {
      if (signedDistToPoly(x, z, bp.polygon) < 3.5) return false;
    }
    for (const tb of TOWER_BLUEPRINTS) {
      if (Math.hypot(x - tb.pos.x, z - tb.pos.z) < 7.5) return false;
    }
    for (const other of NEUTRAL_CAMPS) {
      if (other.id === ownCampId) continue;
      if (Math.hypot(x - other.pos.x, z - other.pos.z) < other.clearingRadius + 0.4) return false;
    }
    for (const plat of HIGH_GROUND_PLATEAUS) {
      if (Math.hypot(x - plat.x, z - plat.z) < 4.6) return false;
      if (Math.abs(signedDistToPoly(x, z, plat.polygon)) < 2.2) return false;
    }
    if (isNearHighGroundStair(x, z, 1.4)) return false;
    for (const pit of ROSHAN_PITS) {
      if (Math.hypot(x - pit.pos.x, z - pit.pos.z) < 11.5) return false;
    }
    for (const pool of LOTUS_POOLS) {
      if (Math.hypot(x - pool.pos.x, z - pool.pos.z) < 5.8) return false;
    }
    for (const gate of PORTAL_GATES) {
      if (Math.hypot(x - gate.pos.x, z - gate.pos.z) < 5.6) return false;
    }
    for (const shop of SHOP_BLUEPRINTS) {
      if (Math.hypot(x - shop.pos.x, z - shop.pos.z) < 8.0) return false;
    }
    for (const spot of RUNE_SPOTS) {
      if (Math.hypot(x - spot.x, z - spot.z) < 6.2) return false;
    }
    return true;
  };

  NEUTRAL_CAMPS.forEach((camp, ci) => {
    const arc = CAMP_TREE_ARCS[camp.id];
    if (!arc) return;
    const baseRadius = camp.clearingRadius * 0.86;
    const count = Math.max(5, Math.round((arc.span * baseRadius) / 4.2));
    const markerCount = camp.tier === 'ancient' ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const jitterA = (hash(9000 + ci * 40 + k, 2.7) - 0.5) * 0.06;
      const jitterR = hash(9000 + ci * 40 + k, 5.1) * 0.55;
      const ang = arc.centerAngle - arc.span * 0.5 + t * arc.span + jitterA;
      const r = baseRadius + jitterR;
      const tx = camp.pos.x + Math.cos(ang) * r;
      const tz = camp.pos.z + Math.sin(ang) * r;
      if (!isClearForCampArc(tx, tz, camp.id)) continue;
      // Avoid clipping the camp's stone totem pillars
      let hitsTotem = false;
      for (let m = 0; m < markerCount; m++) {
        const ma = (m / markerCount) * Math.PI * 2 + 0.6;
        const mx = camp.pos.x + Math.cos(ma) * (camp.clearingRadius * 0.72);
        const mz = camp.pos.z + Math.sin(ma) * (camp.clearingRadius * 0.72);
        if (Math.hypot(tx - mx, tz - mz) < 1.35) {
          hitsTotem = true;
          break;
        }
      }
      if (hitsTotem) continue;
      if (!hasRoomFromTrees(tx, tz, 3.4)) continue;
      const sc = 0.46 + hash(9000 + ci * 40 + k, 8.3) * 0.18;
      pushTreeSpot(tx, tz, sc, hash(9000 + ci * 40 + k, 13.7));
    }
  });

  // 5.1 Dense ambush/juke tree thickets (horseshoe pockets with a narrow entrance for ganks)
  const AMBUSH_THICKETS: { x: number; z: number; openAngle: number; radius: number }[] = [
    // Radiant side (5 ambush pockets)
    { x: -26,  z:   8, openAngle: -0.78, radius: 4.5 }, // Overlooking mid-river SW
    { x: -88,  z: -38, openAngle:  0.15, radius: 5.0 }, // Left-lane river ambush
    { x:  58,  z:  90, openAngle: -1.45, radius: 4.8 }, // Bot-lane gank thicket
    { x:  14,  z:  38, openAngle: -2.25, radius: 4.6 }, // Mid-south river overlook
    { x: -128, z:  48, openAngle:  0.00, radius: 4.8 }, // Outer left-lane juke grove
    // Dire side (5 ambush pockets)
    { x:  26,  z:  -8, openAngle:  2.35, radius: 4.5 }, // Overlooking mid-river NE
    { x:  88,  z:  38, openAngle:  3.00, radius: 5.0 }, // Right-lane river ambush
    { x: -54,  z: -86, openAngle:  1.65, radius: 4.8 }, // Top-lane gank thicket
    { x: -14,  z: -38, openAngle:  0.88, radius: 4.6 }, // Mid-north river overlook
    { x:  128, z: -48, openAngle:  3.14, radius: 4.8 }, // Outer right-lane juke grove
  ];

  AMBUSH_THICKETS.forEach((thicket, ti) => {
    const outerSpan = Math.PI * 1.48; // Leaves a narrow ~94° doorway to slip inside
    const startA = thicket.openAngle + (Math.PI * 2 - outerSpan) * 0.5;
    const outerCount = 6;
    for (let k = 0; k < outerCount; k++) {
      const t = k / (outerCount - 1);
      const a = startA + t * outerSpan + (hash(12000 + ti * 30 + k, 2.1) - 0.5) * 0.09;
      const r = thicket.radius + (hash(12000 + ti * 30 + k, 4.7) - 0.3) * 0.9;
      const tx = thicket.x + Math.cos(a) * r;
      const tz = thicket.z + Math.sin(a) * r;
      if (!isClearOfLaneOrBase(tx, tz)) continue;
      if (!hasRoomFromTrees(tx, tz, 3.4)) continue;
      const sc = 0.54 + hash(12000 + ti * 30 + k, 9.1) * 0.22;
      pushTreeSpot(tx, tz, sc, hash(12000 + ti * 30 + k, 15.3));
    }
    // Lighter backing arc behind the thicket (wide gaps prevent trapping heroes)
    const backCount = 3;
    for (let k = 0; k < backCount; k++) {
      const t = k / (backCount - 1);
      const a = startA + 0.16 * outerSpan + t * (outerSpan * 0.68);
      const r = thicket.radius + 3.2 + hash(12500 + ti * 20 + k, 6.3) * 0.8;
      const tx = thicket.x + Math.cos(a) * r;
      const tz = thicket.z + Math.sin(a) * r;
      if (!isClearOfLaneOrBase(tx, tz)) continue;
      if (!hasRoomFromTrees(tx, tz, 3.6)) continue;
      const sc = 0.58 + hash(12500 + ti * 20 + k, 11.4) * 0.22;
      pushTreeSpot(tx, tz, sc, hash(12500 + ti * 20 + k, 17.8));
    }
  });

  // 5.2 Curated trailside & laneside tree corridors (generous verge so trees frame paths without crowding)
  const addCorridorTrees = (
    pts: [number, number][],
    step: number,
    minOffset: number,
    offsetSpan: number,
    skipChance: number,
    scaleMin: number,
    scaleSpan: number,
    seedBase: number,
    minDist = 3.0,
  ) => {
    let idx = 0;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, az] = pts[s];
      const [bx, bz] = pts[s + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      if (segLen < 1) continue;
      const ux = (bx - ax) / segLen;
      const uz = (bz - az) / segLen;
      const nx = -uz;
      const nz = ux;
      const steps = Math.max(1, Math.floor(segLen / step));
      for (let k = 0; k <= steps; k++) {
        const baseD = (k / Math.max(1, steps)) * segLen;
        for (const side of [-1, 1] as const) {
          idx++;
          const rSkip = hash(seedBase + idx, 3.1);
          if (rSkip < skipChance) continue;
          const jitterAlong = (hash(seedBase + idx, 6.7) - 0.5) * 2.1;
          const dAlong = Math.max(0, Math.min(segLen, baseD + jitterAlong));
          const offset = minOffset + hash(seedBase + idx, 9.3) * offsetSpan;
          const tx = ax + ux * dAlong + nx * side * offset;
          const tz = az + uz * dAlong + nz * side * offset;
          // Thin trees around the mid/river center so central arena stays crisp and open
          if (Math.hypot(tx, tz) < 62 && hash(seedBase + idx, 21.7) < 0.78) continue;
          if (!isClearOfLaneOrBase(tx, tz)) continue;
          if (!hasRoomFromTrees(tx, tz, minDist)) continue;
          const sc = scaleMin + hash(seedBase + idx, 14.5) * scaleSpan;
          pushTreeSpot(tx, tz, sc, hash(seedBase + idx, 19.2));
        }
      }
    }
  };

  // Frame Twin Gate portals & Lotus Pool corners so outer corners stay lush and framed
  const addCornerGrove = (cx: number, cz: number, radii: number[], countPerRing: number, seedBase: number, allowCloseToLane = false) => {
    radii.forEach((r, ri) => {
      for (let k = 0; k < countPerRing; k++) {
        const a = (k / countPerRing) * Math.PI * 2 + (hash(seedBase + ri * 50 + k, 3.3) - 0.5) * 0.25;
        const rr = r + (hash(seedBase + ri * 50 + k, 6.1) - 0.5) * 1.1;
        const tx = cx + Math.cos(a) * rr;
        const tz = cz + Math.sin(a) * rr;
        if (Math.max(Math.abs(tx), Math.abs(tz)) > MAP_HALF - 1) continue;
        if (riverDist(tx, tz) < 12.8) continue;
        // Leave narrow walkway toward the lane/trail so players can always reach the portal/lotus easily
        if (PORTAL_GATES.some((g) => Math.hypot(tx - g.pos.x, tz - g.pos.z) < 5.3)) continue;
        if (LOTUS_POOLS.some((p) => Math.hypot(tx - p.pos.x, tz - p.pos.z) < 5.6)) continue;
        if (TOWER_BLUEPRINTS.some((tb) => Math.hypot(tx - tb.pos.x, tz - tb.pos.z) < 7.4)) continue;
        if (SHOP_BLUEPRINTS.some((sh) => Math.hypot(tx - sh.pos.x, tz - sh.pos.z) < 7.8)) continue;
        if (!allowCloseToLane && (Math.abs(tx + 108) < 8.4 || Math.abs(tz + 108) < 8.4 || Math.abs(tx - 108) < 8.4 || Math.abs(tz - 108) < 8.4)) continue;
        if (allowCloseToLane && (Math.abs(tx + 108) < 7.4 || Math.abs(tz + 108) < 7.4 || Math.abs(tx - 108) < 7.4 || Math.abs(tz - 108) < 7.4)) continue;
        if (JUNGLE_TRAILS.some((tr) => distToTrail(tx, tz, tr.pts) < tr.width * 0.5 + 1.1)) continue;
        if (!hasRoomFromTrees(tx, tz, 3.6)) continue;
        const sc = 0.48 + hash(seedBase + ri * 50 + k, 11.9) * 0.24;
        pushTreeSpot(tx, tz, sc, hash(seedBase + ri * 50 + k, 17.1));
      }
    });
  };
  PORTAL_GATES.forEach((gate, gi) => {
    addCornerGrove(gate.pos.x, gate.pos.z, [6.8, 10.6], 8, 15000 + gi * 300, true);
  });
  LOTUS_POOLS.forEach((pool, li) => {
    addCornerGrove(pool.pos.x, pool.pos.z, [7.2], 7, 16000 + li * 300, true);
  });

  // Frame all 13 jungle footpaths with lighter, spacious tree verges
  JUNGLE_TRAILS.forEach((trail, ti) => {
    addCorridorTrees(
      trail.pts,
      9.0,
      trail.width * 0.5 + 2.8,
      3.0,
      0.36,
      0.46,
      0.24,
      1000 + ti * 200,
      4.1,
    );
  });

  // Frame Mid lane with light roadside trees (kept open near center)
  addCorridorTrees([[-96, 96], [96, -96]], 15.0, 12.2, 2.8, 0.62, 0.48, 0.24, 4000, 4.4);

  // Left (Top vertical) & Right (Bot vertical) lanes: lighter 2-row flanking forest with wide hero-passable gaps
  const leftLanePts: [number, number][] = [[-108, 86], [-108, -100], [-100, -108], [86, -108]];
  const rightLanePts: [number, number][] = [[-86, 108], [100, 108], [108, 100], [108, -86]];
  const sideLaneRows = [
    { step: 5.8, minOff: 11.2, span: 2.0, skip: 0.28, minDist: 3.9 },
    { step: 6.8, minOff: 15.6, span: 2.8, skip: 0.38, minDist: 4.2 },
  ];
  sideLaneRows.forEach((row, ri) => {
    addCorridorTrees(leftLanePts, row.step, row.minOff, row.span, row.skip, 0.46, 0.26, 5000 + ri * 400, row.minDist);
    addCorridorTrees(rightLanePts, row.step, row.minOff, row.span, row.skip, 0.46, 0.26, 7000 + ri * 400, row.minDist);
  });

  // 5.3 Dedicated Pass A: lighter playable arena jungle pockets with generous spacing
  const playableSpan = (MAP_HALF + 1) * 2;
  const playableCap = 2050;
  for (let i = 0; i < 16000; i++) {
    const u1 = hash(i, 1.1);
    const u2 = hash(i, 2.3);
    const u3 = hash(i, 3.7);
    const u4 = hash(i, 4.9);
    const x = (u1 - 0.5) * playableSpan;
    const z = (u2 - 0.5) * playableSpan;
    if (Math.max(Math.abs(x), Math.abs(z)) > MAP_HALF - 1) continue;
    const distCenter = Math.hypot(x, z);
    if (distCenter < 70 && hash(i, 9.7) < 0.88) continue;
    if (!isClearOfLaneOrBase(x, z)) continue;
    const minDist = distCenter < 70 ? 9.2 : 4.25;
    if (!hasRoomFromTrees(x, z, minDist)) continue;

    const scale = 0.48 + u3 * 0.28;
    pushTreeSpot(x, z, scale, u4);
    if (treeSpots.length >= playableCap) break;
  }

  // 5.4 Dedicated Pass B: outer mountain timberline border ring (own budget)
  const outerBaseCount = treeSpots.length;
  const outerLimit = outerBaseCount + 1100;
  for (let i = 0; i < 12000; i++) {
    const u1 = hash(i + 50000, 1.3);
    const u2 = hash(i + 50000, 2.7);
    const u3 = hash(i + 50000, 3.9);
    const u4 = hash(i + 50000, 5.1);
    const x = (u1 - 0.5) * (ARENA_GROUND_SIZE - 20);
    const z = (u2 - 0.5) * (ARENA_GROUND_SIZE - 20);
    const edge = Math.max(Math.abs(x), Math.abs(z));
    if (edge <= MAP_HALF + 1 || edge >= ARENA_GROUND_SIZE / 2 - 12) continue;
    if (!hasRoomFromTrees(x, z, 5.0)) continue;

    const scale = 0.68 + u3 * 0.42;
    pushTreeSpot(x, z, scale, u4);
    if (treeSpots.length >= outerLimit) break;
  }

  const pines = treeSpots.filter((t) => t.species === 'pine');
  const oaks = treeSpots.filter((t) => t.species === 'oak');
  const deads = treeSpots.filter((t) => t.species === 'dead');
  const embers = treeSpots.filter((t) => t.species === 'ember');

  const barkMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const emberLeafMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x6e2812,
    emissiveIntensity: 0.16,
      flatShading: true,
    });

  const interactiveTrees: InteractiveTree[] = [];
  const registerSpeciesTrees = (
    speciesSpots: TreeSpot[],
    meshes: THREE.InstancedMesh[],
    baseRadius: number,
  ) => {
    speciesSpots.forEach((spot, i) => {
      const edge = Math.max(Math.abs(spot.x), Math.abs(spot.z));
      if (edge > MAP_HALF - 2.5) return; // Outer mountain border stays permanent
      const y = groundHeightAt(spot.x, spot.z) - 0.25;
      const baseMatrix = new THREE.Matrix4();
      meshes[0].getMatrixAt(i, baseMatrix);

      const stumpMatrix = new THREE.Matrix4();
      dummy.position.set(spot.x, y + 0.25, spot.z);
      dummy.rotation.set(0, hash(i, spot.x) * Math.PI * 2, 0);
      dummy.scale.set(0, 0, 0); // Hidden until tree is cut!
      dummy.updateMatrix();
      stumpMatrix.copy(dummy.matrix);

      interactiveTrees.push({
        id: interactiveTrees.length,
        x: spot.x,
        z: spot.z,
        y: y + 0.25,
        radius: baseRadius * Math.min(1.25, spot.scale),
        isRad: spot.isRad,
        species: spot.species,
        meshes,
        instanceIdx: i,
        stumpIdx: interactiveTrees.length,
        baseMatrix,
        stumpMatrix,
        alive: true,
        regrowTimer: 0,
      });
    });
  };

  // 5a. Species 1: Tall 3-tier Alpine Pines
  if (pines.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.22, 0.46, 3.2, 4);
    tGeo.translate(0, 1.6, 0);
    const c1Geo = new THREE.ConeGeometry(2.05, 3.3, 4);
    c1Geo.translate(0, 3.1, 0);
    const c2Geo = new THREE.ConeGeometry(1.54, 2.9, 4);
    c2Geo.translate(0, 4.7, 0);
    const c3Geo = new THREE.ConeGeometry(0.98, 2.35, 4);
    c3Geo.translate(0, 6.2, 0);

    const trunks = new THREE.InstancedMesh(tGeo, barkMat, pines.length);
    const tier1 = new THREE.InstancedMesh(c1Geo, leafMat, pines.length);
    const tier2 = new THREE.InstancedMesh(c2Geo, leafMat, pines.length);
    const tier3 = new THREE.InstancedMesh(c3Geo, leafMat, pines.length);
    trunks.castShadow = true;
    tier1.castShadow = false;

    pines.forEach((spot, i) => {
      const y = groundHeightAt(spot.x, spot.z) - 0.25;
      dummy.position.set(spot.x, y, spot.z);
      dummy.rotation.set(0, hash(i, 7.1) * Math.PI * 2, (hash(i, 9.2) - 0.5) * 0.06);
      dummy.scale.set(spot.scale, spot.scale * (0.95 + hash(i, 5.4) * 0.3), spot.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      tier1.setMatrixAt(i, dummy.matrix);
      tier2.setMatrixAt(i, dummy.matrix);
      tier3.setMatrixAt(i, dummy.matrix);

      const vary = hash(i, 12.1);
      color.setHex(0x523620).offsetHSL(0, 0, (vary - 0.5) * 0.05);
      trunks.setColorAt(i, color);
      color.setHex(vary > 0.5 ? 0x1b6230 : 0x257436).offsetHSL((vary - 0.5) * 0.03, 0.04, (vary - 0.5) * 0.05);
      tier1.setColorAt(i, color);
      color.offsetHSL(0.01, 0.02, 0.05);
      tier2.setColorAt(i, color);
      color.offsetHSL(0.015, 0.04, 0.07);
      tier3.setColorAt(i, color);
    });
    trunks.computeBoundingSphere();
    tier1.computeBoundingSphere();
    tier2.computeBoundingSphere();
    tier3.computeBoundingSphere();
    envGroup.add(trunks, tier1, tier2, tier3);
    registerSpeciesTrees(pines, [trunks, tier1, tier2, tier3], 0.88);
  }

  // 5b. Species 2: Lush Broadleaf Oaks & Sunlit Canopy Trees
  if (oaks.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.28, 0.54, 3.3, 5);
    tGeo.translate(0, 1.65, 0);
    const b1Geo = new THREE.OctahedronGeometry(1.9, 0);
    b1Geo.scale(1.14, 0.82, 1.08);
    b1Geo.translate(0, 4.0, 0);
    const b2Geo = new THREE.OctahedronGeometry(1.4, 0);
    b2Geo.translate(1.0, 3.65, 0.55);
    const b3Geo = new THREE.OctahedronGeometry(1.32, 0);
    b3Geo.translate(-0.92, 4.35, -0.48);

    const trunks = new THREE.InstancedMesh(tGeo, barkMat, oaks.length);
    const puff1 = new THREE.InstancedMesh(b1Geo, leafMat, oaks.length);
    const puff2 = new THREE.InstancedMesh(b2Geo, leafMat, oaks.length);
    const puff3 = new THREE.InstancedMesh(b3Geo, leafMat, oaks.length);
    trunks.castShadow = true;
    puff1.castShadow = false;

    oaks.forEach((spot, i) => {
      const y = groundHeightAt(spot.x, spot.z) - 0.25;
      dummy.position.set(spot.x, y, spot.z);
      dummy.rotation.set(0, hash(i, 15.1) * Math.PI * 2, (hash(i, 17.3) - 0.5) * 0.08);
      dummy.scale.setScalar(spot.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      puff1.setMatrixAt(i, dummy.matrix);
      puff2.setMatrixAt(i, dummy.matrix);
      puff3.setMatrixAt(i, dummy.matrix);

      const vary = hash(i, 19.7);
      color.setHex(vary > 0.82 ? 0x9b8e78 : 0x593d26).offsetHSL(0, 0, (vary - 0.5) * 0.05);
      trunks.setColorAt(i, color);
      const oakBase = vary > 0.72 ? 0x7e942a : vary > 0.36 ? 0x3a7824 : 0x2d6220;
      color.setHex(oakBase).offsetHSL((vary - 0.5) * 0.03, 0.03, (vary - 0.5) * 0.05);
      puff1.setColorAt(i, color);
      color.offsetHSL(0.015, 0.03, 0.05);
      puff2.setColorAt(i, color);
      color.offsetHSL(-0.01, 0, -0.04);
      puff3.setColorAt(i, color);
    });
    trunks.computeBoundingSphere();
    puff1.computeBoundingSphere();
    puff2.computeBoundingSphere();
    puff3.computeBoundingSphere();
    envGroup.add(trunks, puff1, puff2, puff3);
    registerSpeciesTrees(oaks, [trunks, puff1, puff2, puff3], 0.96);
  }

  // 5c. Species 3: Leafless Bare Dead Dire Trees (gnarled trunks & forked limbs, zero foliage)
  if (deads.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.18, 0.56, 5.1, 4);
    tGeo.translate(0, 2.55, 0);
    // Pivot each branch from its thick base FIRST so limbs sprout solidly upward/outward from the trunk
    const branchGeo = new THREE.CylinderGeometry(0.06, 0.22, 2.75, 4);
    branchGeo.translate(0, 1.375, 0);
    branchGeo.rotateZ(-0.78);
    branchGeo.translate(0.1, 3.05, 0);
    const twigGeo = new THREE.CylinderGeometry(0.05, 0.17, 2.35, 4);
    twigGeo.translate(0, 1.175, 0);
    twigGeo.rotateZ(0.72);
    twigGeo.rotateY(1.2);
    twigGeo.translate(-0.08, 3.55, 0.06);
    const topBranchGeo = new THREE.CylinderGeometry(0.04, 0.13, 1.95, 4);
    topBranchGeo.translate(0, 0.975, 0);
    topBranchGeo.rotateZ(-0.46);
    topBranchGeo.rotateY(-1.9);
    topBranchGeo.translate(0.05, 4.35, -0.04);

    const trunks = new THREE.InstancedMesh(tGeo, barkMat, deads.length);
    const branches = new THREE.InstancedMesh(branchGeo, barkMat, deads.length);
    const twigs = new THREE.InstancedMesh(twigGeo, barkMat, deads.length);
    const topBranches = new THREE.InstancedMesh(topBranchGeo, barkMat, deads.length);
    trunks.castShadow = true;
    branches.castShadow = false;

    deads.forEach((spot, i) => {
      const y = groundHeightAt(spot.x, spot.z) - 0.25;
      dummy.position.set(spot.x, y, spot.z);
      dummy.rotation.set(0, hash(i, 21.1) * Math.PI * 2, (hash(i, 23.3) - 0.5) * 0.14);
      dummy.scale.setScalar(spot.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      branches.setMatrixAt(i, dummy.matrix);
      twigs.setMatrixAt(i, dummy.matrix);
      topBranches.setMatrixAt(i, dummy.matrix);

      const vary = hash(i, 25.4);
      color.setHex(vary > 0.75 ? 0x56413b : 0x45342f).offsetHSL(0, 0, (vary - 0.5) * 0.05);
      trunks.setColorAt(i, color);
      color.setHex(vary > 0.6 ? 0x664d45 : 0x553f39).offsetHSL(0, 0, (vary - 0.5) * 0.05);
      branches.setColorAt(i, color);
      twigs.setColorAt(i, color);
      topBranches.setColorAt(i, color);
    });
    trunks.computeBoundingSphere();
    branches.computeBoundingSphere();
    twigs.computeBoundingSphere();
    topBranches.computeBoundingSphere();
    envGroup.add(trunks, branches, twigs, topBranches);
    registerSpeciesTrees(deads, [trunks, branches, twigs, topBranches], 0.88);
  }

  // Keep embers array unused safely (Dire uses exclusively leafless dead trees)
  void embers;
  void emberLeafMat;

  // 5e. Cut Tree Stumps InstancedMesh (shown dynamically when trees are chopped or blasted!)
  const stumpGeo = new THREE.CylinderGeometry(0.34, 0.5, 0.54, 5);
  stumpGeo.translate(0, 0.25, 0);
  const stumpMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const stumpMesh = new THREE.InstancedMesh(stumpGeo, stumpMat, Math.max(1, interactiveTrees.length));
  stumpMesh.receiveShadow = true;
  stumpMesh.frustumCulled = false;
  interactiveTrees.forEach((tr) => {
    stumpMesh.setMatrixAt(tr.stumpIdx, tr.stumpMatrix);
    color.setHex(tr.isRad ? 0x8c663d : 0x4e3b35);
    stumpMesh.setColorAt(tr.stumpIdx, color);
  });
  stumpMesh.instanceMatrix.needsUpdate = true;
  if (stumpMesh.instanceColor) stumpMesh.instanceColor.needsUpdate = true;
  envGroup.add(stumpMesh);

  // 6. Undergrowth: Bushes/Ferns, Tall Reeds & Glowing Biome Flora (mushrooms / magma crystals)
  const bushGeo = new THREE.OctahedronGeometry(0.95, 0);
  bushGeo.scale(1.3, 0.68, 1.15);
  const bushCount = 420;
  const bushes = new THREE.InstancedMesh(bushGeo, leafMat, bushCount);
  bushes.receiveShadow = true;
  let bushPlaced = 0;
  for (let i = 0; i < bushCount * 3 && bushPlaced < bushCount; i++) {
    const t = treeSpots[(i * 7) % Math.max(1, treeSpots.length)];
    const a = hash(i, 41.2) * Math.PI * 2;
    const dist = 2.2 + hash(i, 42.7) * 3.6;
    const x = (t ? t.x : 0) + Math.cos(a) * dist;
    const z = (t ? t.z : 0) + Math.sin(a) * dist;
    if (!isClearOfLaneOrBase(x, z)) continue;
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y + 0.15, z);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(0.65 + hash(i, 43.3) * 0.9);
    dummy.updateMatrix();
    bushes.setMatrixAt(bushPlaced, dummy.matrix);
    const isRad = isRadiantSide(x, z);
    color.setHex(isRad ? (bushPlaced % 3 === 0 ? 0x4b7c2b : 0x2a662b) : 0x4a3632).offsetHSL(0, 0, (hash(i, 44.1) - 0.5) * 0.07);
    bushes.setColorAt(bushPlaced, color);
    bushPlaced++;
  }
  bushes.count = bushPlaced;
  bushes.computeBoundingSphere();
  envGroup.add(bushes);

  // Riverbank reeds / grass tufts
  const reedGeo = new THREE.ConeGeometry(0.28, 1.55, 4);
  reedGeo.translate(0, 0.72, 0);
  const reedMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, 240);
  let reedIdx = 0;
  for (let i = 0; i < 320 && reedIdx < 240; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const off = 10.6 + hash(i, 52.3) * 3.8;
    const { x, z } = riverOffsetPoint(0.03 + hash(i, 51.1) * 0.94, side * off);
    if (isOnLaneCorridor(x, z)) continue;
    if (Math.abs(x) > 150 || Math.abs(z) > 150) continue;
    if (ROSHAN_PITS.some((p) => Math.hypot(x - p.pos.x, z - p.pos.z) < 11.5)) continue;
    if (RUNE_SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 4.8)) continue;
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set((hash(i, 53.1) - 0.5) * 0.25, hash(i, 54.4) * Math.PI * 2, (hash(i, 55.2) - 0.5) * 0.25);
    dummy.scale.set(0.85 + hash(i, 56.1) * 0.65, 0.75 + hash(i, 57.3) * 0.95, 0.85);
    dummy.updateMatrix();
    reeds.setMatrixAt(reedIdx, dummy.matrix);
    color.setHex(isRadiantSide(x, z) ? 0x65a30d : 0x78440e).offsetHSL(0, 0, (hash(i, 58.1) - 0.5) * 0.08);
    reeds.setColorAt(reedIdx, color);
    reedIdx++;
  }
  reeds.count = reedIdx;
  reeds.computeBoundingSphere();
  envGroup.add(reeds);

  // Glowing jungle mushrooms (Radiant) & ember magma shards (Dire)
  const glowFloraGeo = new THREE.OctahedronGeometry(0.38, 0);
  glowFloraGeo.scale(1.0, 1.45, 1.0);
  const glowFloraMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x147052,
    emissiveIntensity: 0.28,
      flatShading: true,
    });
  const radFloraCount = 60;
  const dirFloraCount = 60;
  const radFlora = new THREE.InstancedMesh(glowFloraGeo, glowFloraMat, radFloraCount);
  const dirFloraMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x8a3a14,
    emissiveIntensity: 0.32,
      flatShading: true,
    });
  const dirFlora = new THREE.InstancedMesh(glowFloraGeo, dirFloraMat, dirFloraCount);
  let rfi = 0;
  let dfi = 0;
  for (let i = 0; i < treeSpots.length && (rfi < radFloraCount || dfi < dirFloraCount); i += 5) {
    const sp = treeSpots[i];
    if (Math.max(Math.abs(sp.x), Math.abs(sp.z)) > MAP_HALF - 8) continue;
    const x = sp.x + (hash(i, 61.1) - 0.5) * 4.5;
    const z = sp.z + (hash(i, 62.2) - 0.5) * 4.5;
    if (!isClearOfLaneOrBase(x, z)) continue;
    const y = groundHeightAt(x, z);
    dummy.position.set(x, y + 0.35, z);
    dummy.rotation.set(0, hash(i, 63.3) * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + hash(i, 64.4) * 0.9);
    dummy.updateMatrix();
    if (sp.isRad && rfi < radFloraCount) {
      radFlora.setMatrixAt(rfi, dummy.matrix);
      color.setHex(rfi % 2 === 0 ? 0x6ee7b7 : 0x38bdf8);
      radFlora.setColorAt(rfi, color);
      rfi++;
    } else if (!sp.isRad && dfi < dirFloraCount) {
      dirFlora.setMatrixAt(dfi, dummy.matrix);
      color.setHex(dfi % 2 === 0 ? 0xfb923c : 0xfacc15);
      dirFlora.setColorAt(dfi, color);
      dfi++;
    }
  }
  radFlora.count = rfi;
  dirFlora.count = dfi;
  radFlora.computeBoundingSphere();
  dirFlora.computeBoundingSphere();
  envGroup.add(radFlora, dirFlora);

  // 7. Dramatic Cliff Ledges ringing every high-ground plateau + River canyon boulders
  const rockGeo = new THREE.OctahedronGeometry(1.55, 0);
  rockGeo.scale(1.28, 0.82, 1.05);
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });

  const rockSpots: { x: number; z: number; sx: number; sy: number; sz: number; isRad: boolean }[] = [];

  // Helper: keep boulders completely out of Roshan pits, lotus pools, portals, rune shrines & camps
  const isBlockedForRock = (x: number, z: number, extraPit = 0): boolean => {
    for (const pit of ROSHAN_PITS) {
      if (Math.hypot(x - pit.pos.x, z - pit.pos.z) < 14.5 + extraPit) return true;
    }
    for (const pool of LOTUS_POOLS) {
      if (Math.hypot(x - pool.pos.x, z - pool.pos.z) < 9.5) return true;
    }
    for (const gate of PORTAL_GATES) {
      if (Math.hypot(x - gate.pos.x, z - gate.pos.z) < 9.8) return true;
    }
    for (const spot of RUNE_SPOTS) {
      if (Math.hypot(x - spot.x, z - spot.z) < 7.2) return true;
    }
    for (const camp of NEUTRAL_CAMPS) {
      if (camp.tier === 'roshan') continue;
      if (Math.hypot(x - camp.pos.x, z - camp.pos.z) < camp.clearingRadius + 1.4) return true;
    }
    for (const trail of JUNGLE_TRAILS) {
      if (distToTrail(x, z, trail.pts) < trail.width * 0.5 + 1.8) return true;
    }
    if (isNearHighGroundStair(x, z, 1.5)) return true;
    return false;
  };

  // Natural cliff corner rocks accenting the 4 polygonal high-ground plateaus (leaving wide walkable ramps & river clear)
  for (const plat of HIGH_GROUND_PLATEAUS) {
    const poly = plat.polygon;
    for (let k = 0; k < poly.length; k += 2) {
      const pt = poly[k];
      if (riverDist(pt.x, pt.z) < 13.5) continue;
      if (isOnLaneCorridor(pt.x, pt.z)) continue;
      if (isBlockedForRock(pt.x, pt.z, 0)) continue;
      rockSpots.push({
        x: pt.x,
        z: pt.z,
        sx: 1.35 + hash(k, plat.x) * 0.7,
        sy: 1.15 + hash(k, plat.z) * 0.75,
        sz: 1.2 + hash(k, 73.3) * 0.6,
        isRad: plat.side === 'radiant',
      });
    }
  }

  // River canyon rocks
  for (let i = 0; i < 240; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const off = 11.4 + ((i * 19) % 10) * 0.52;
    const { x, z } = riverOffsetPoint(0.03 + (i / 240) * 0.94, side * off);
    if (isOnLaneCorridor(x, z)) continue;
    if (Math.abs(x) > 150 || Math.abs(z) > 150) continue;
    if (isBlockedForRock(x, z, 1.4)) continue;
    const s = 0.88 + ((i * 23) % 10) * 0.16;
    rockSpots.push({ x, z, sx: s, sy: s * 0.85, sz: s, isRad: isRadiantSide(x, z) });
  }

  // Dramatic outer cliff boulders framing the mountain foothills
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const rad = MAP_HALF + 8 + hash(i, 81.2) * 22;
    const x = Math.cos(a) * rad * 1.18;
    const z = Math.sin(a) * rad * 1.18;
    const s = 2.6 + hash(i, 82.4) * 2.4;
    rockSpots.push({ x, z, sx: s, sy: s * 1.25, sz: s, isRad: isRadiantSide(x, z) });
  }

  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
  rocks.receiveShadow = true;
  rockSpots.forEach((r, i) => {
    const y = groundHeightAt(r.x, r.z);
    dummy.position.set(r.x, y + r.sy * 0.15, r.z);
    dummy.rotation.set(hash(i, 91.1) * 0.4, hash(i, 92.2) * Math.PI * 2, hash(i, 93.3) * 0.3);
    dummy.scale.set(r.sx, r.sy, r.sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    color.setHex(r.isRad ? 0x6b7465 : 0x4c4043).offsetHSL(0, 0, ((i % 7) - 3) * 0.025);
    rocks.setColorAt(i, color);
  });
  rocks.computeBoundingSphere();
  envGroup.add(rocks);

  // 8. Stone totems/braziers around each neutral camp clearing edge
  const totemStoneMat = new THREE.MeshLambertMaterial({ color: 0x57534e, flatShading: true });
  const totemGlowMat = new THREE.MeshLambertMaterial({
    color: 0xd49a38,
    emissive: 0xa66516,
    emissiveIntensity: 0.55,
      flatShading: true,
    });
  for (const camp of NEUTRAL_CAMPS) {
    const cg = new THREE.Group();
    const cy = groundHeightAt(camp.pos.x, camp.pos.z);
    cg.position.set(camp.pos.x, cy, camp.pos.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(camp.clearingRadius * 0.62, camp.clearingRadius * 0.66, 12),
      new THREE.MeshBasicMaterial({
        color: camp.hex,
        transparent: true,
        opacity: camp.tier === 'ancient' ? 0.36 : 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    cg.add(ring);

    const markerCount = camp.tier === 'ancient' ? 3 : 2;
    for (let m = 0; m < markerCount; m++) {
      const a = (m / markerCount) * Math.PI * 2 + 0.6;
      const rx = Math.cos(a) * (camp.clearingRadius * 0.72);
      const rz = Math.sin(a) * (camp.clearingRadius * 0.72);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.38, camp.tier === 'ancient' ? 1.9 : 1.25, 4),
        totemStoneMat,
      );
      pillar.position.set(rx, camp.tier === 'ancient' ? 0.95 : 0.62, rz);
      pillar.castShadow = true;
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), totemGlowMat);
      ember.position.set(rx, camp.tier === 'ancient' ? 2.15 : 1.48, rz);
      cg.add(pillar, ember);
    }
    envGroup.add(cg);
  }

  // 9. Atmospheric Gradient Sky Dome (horizon mist blending smoothly into sunlit alpine zenith)
  const skyGeo = new THREE.SphereGeometry(420, 10, 6);
  const sPos = skyGeo.attributes.position as THREE.BufferAttribute;
  const sCol = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i++) {
    const ny = Math.max(0, Math.min(1, (sPos.getY(i) + 40) / 360));
    // Rich WC3 horizon mist (#446278) -> deeper alpine azure zenith (#1c3858)
    sCol[i * 3] = 0.27 + (0.11 - 0.27) * ny;
    sCol[i * 3 + 1] = 0.38 + (0.22 - 0.38) * ny;
    sCol[i * 3 + 2] = 0.47 + (0.35 - 0.47) * ny;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  envGroup.add(skyDome);

  // 10. Drifting Ambient Fireflies (Radiant emerald-gold) & Volcanic Embers (Dire orange)
  const pCount = 260;
  const pPositions = new Float32Array(pCount * 3);
  const pColors = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const x = (hash(i, 101.1) - 0.5) * 280;
    const z = (hash(i, 102.3) - 0.5) * 280;
    const y = groundHeightAt(x, z) + 1.2 + hash(i, 103.7) * 9.5;
    pPositions[i * 3] = x;
    pPositions[i * 3 + 1] = y;
    pPositions[i * 3 + 2] = z;
    if (isRadiantSide(x, z)) {
      color.setHex(i % 2 === 0 ? 0xfef08a : 0x6ee7b7);
    } else {
      color.setHex(i % 2 === 0 ? 0xfb923c : 0xfde047);
    }
    pColors[i * 3] = color.r;
    pColors[i * 3 + 1] = color.g;
    pColors[i * 3 + 2] = color.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.62,
    vertexColors: true,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const ambientPoints = new THREE.Points(pGeo, pMat);
  envGroup.add(ambientPoints);

  // 11. Handcrafted Dota 2 Map Landmarks: Roshan-style Ancient Pit, Lotus Sanctuary, Fallen Logs, Wildflowers & River Lily Pads
  const ruinStoneMat = new THREE.MeshLambertMaterial({
    map: textures.direObsidian,
      flatShading: true,
    });
  const lotusStoneMat = new THREE.MeshLambertMaterial({
    map: textures.radiantStone,
      flatShading: true,
    });
  const goldTrimMat = new THREE.MeshLambertMaterial({
    color: 0xe5be58,
      flatShading: true,
    });
  const roshanGlowMat = new THREE.MeshLambertMaterial({
    color: 0xd98040,
    emissive: 0xb04b14,
    emissiveIntensity: 0.72,
      flatShading: true,
    });
  const lotusGlowMat = new THREE.MeshLambertMaterial({
    color: 0x5ab592,
    emissive: 0x137857,
    emissiveIntensity: 0.62,
      flatShading: true,
    });

  // 11a. Both Roshan Pits: NW (upper-left river bend, lava amber) & SE (lower-right river bend, crimson obsidian)
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xd9ceb4, flatShading: true });
  for (const pit of ROSHAN_PITS) {
    const pitGroup = new THREE.Group();
    const px = pit.pos.x;
    const pz = pit.pos.z;
    const py = groundHeightAt(px, pz);
    pitGroup.position.set(px, py, pz);
    pitGroup.rotation.y = pit.rotation;
    pitGroup.scale.setScalar(0.92);

    const pitGlowMat = new THREE.MeshLambertMaterial({
      color: pit.glowHex,
      emissive: pit.glowHex,
      emissiveIntensity: 0.78,
      flatShading: true,
    });

    const floorRing = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 9.6, 0.32, 8),
      ruinStoneMat,
    );
    floorRing.position.y = -0.02;
    floorRing.receiveShadow = true;
    pitGroup.add(floorRing);

    // Subtle stone entrance apron leading from the pit mouth down toward the river
    const entryApron = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.36, 5.4),
      ruinStoneMat,
    );
    entryApron.position.set(8.6, -0.18, 0);
    entryApron.rotation.z = -0.14;
    entryApron.receiveShadow = true;
    entryApron.castShadow = true;
    pitGroup.add(entryApron);

    // Bone-strewn lair floor: thick dark crater disc sitting cleanly above stone rim (zero z-fighting)
    const crater = new THREE.Mesh(
      new THREE.CylinderGeometry(6.75, 6.95, 0.06, 8),
      new THREE.MeshLambertMaterial({ color: 0x2a1c18, flatShading: true }),
    );
    crater.position.y = 0.16;
    crater.receiveShadow = true;
    pitGroup.add(crater);

    const runeCircle = new THREE.Mesh(
      new THREE.RingGeometry(4.6, 5.18, 16),
      new THREE.MeshBasicMaterial({
        color: pit.glowHex,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    runeCircle.rotation.x = -Math.PI / 2;
    runeCircle.position.y = 0.21;
    pitGroup.add(runeCircle);

    // Horseshoe ring of jagged crag pillars opening toward the river (sunk below ground so none float)
    for (let k = 0; k < 11; k++) {
      const a = 0.95 + (k / 10) * (Math.PI * 2 - 1.9);
      const rx = Math.cos(a) * 8.25;
      const rz = Math.sin(a) * 8.25;
      const h = 3.2 + hash(k + (pit.label === 'NW' ? 40 : 0), 121.3) * 2.7;
      const pillar = new THREE.Mesh(new THREE.ConeGeometry(1.48, h, 4), ruinStoneMat);
      pillar.position.set(rx, h * 0.44 - 0.1, rz);
      pillar.rotation.set((hash(k, 122) - 0.5) * 0.22, a, (hash(k, 123) - 0.5) * 0.22);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      pitGroup.add(pillar);
    }

    // Two flaming entry braziers framing the river-facing pit mouth
    [0.58, -0.58].forEach((offset) => {
      const bx = Math.cos(offset) * 7.65;
      const bz = Math.sin(offset) * 7.65;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.95, 1.12), ruinStoneMat);
      ped.position.set(bx, 0.94, bz);
      ped.castShadow = true;
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), pitGlowMat);
      flame.position.set(bx, 2.3, bz);
      pitGroup.add(ped, flame);
    });

    // Central carved altar monolith seated solidly on the crater floor
    const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.75, 1.05, 4), ruinStoneMat);
    altar.position.y = 0.68;
    altar.castShadow = true;
    altar.receiveShadow = true;
    const idol = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), pitGlowMat);
    idol.position.y = 2.08;
    pitGroup.add(altar, idol);

    for (let k = 0; k < 6; k++) {
      const a = hash(k + (pit.label === 'NW' ? 19 : 0), 161.7) * Math.PI * 2;
      const r = 2.85 + hash(k, 162.9) * 2.9;
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35 + hash(k, 163.3), 5), boneMat);
      tusk.position.set(Math.cos(a) * r, 0.68, Math.sin(a) * r);
      tusk.rotation.set((hash(k, 164.1) - 0.5) * 1.1, 0, (hash(k, 165.2) - 0.5) * 1.1);
      pitGroup.add(tusk);
    }

    envGroup.add(pitGroup);
  }

  // 11a-2. Two Lotus Pools (orange dots on map): stone basin with glowing teal water and up to 3 collectible floating lotuses
  const lotusVisuals: { poolId: string; blossoms: THREE.Group[] }[] = [];
  const lotusWaterMat = new THREE.MeshLambertMaterial({
    color: 0x16808a,
    emissive: 0x0b4a52,
    emissiveIntensity: 0.45,
      flatShading: true,
    });
  const lotusPetalMat = new THREE.MeshLambertMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
      flatShading: true,
    });
  const lotusCoreMat = new THREE.MeshLambertMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
      flatShading: true,
    });
  const lotusLeafMat = new THREE.MeshLambertMaterial({ color: 0x15803d, flatShading: true });

  for (const pool of LOTUS_POOLS) {
    const lg = new THREE.Group();
    const ly = groundHeightAt(pool.pos.x, pool.pos.z);
    lg.position.set(pool.pos.x, ly, pool.pos.z);

    // Outer stepped stone rim
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.8, 0.55, 8),
      pool.side === 'radiant' ? lotusStoneMat : ruinStoneMat,
    );
    rim.position.y = 0.2;
    rim.receiveShadow = true;
    lg.add(rim);

    // Glowing teal pool basin water
    const basin = new THREE.Mesh(new THREE.CircleGeometry(4.35, 10), lotusWaterMat);
    basin.rotation.x = -Math.PI / 2;
    basin.position.y = 0.5;
    lg.add(basin);

    // Subtle orange marker ring around the pool edge
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.55, 5.05, 12),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.52;
    lg.add(ring);

    // 4 carved perimeter shrine stones with tiny warm lamps
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const sx = Math.cos(a) * 4.95;
      const sz = Math.sin(a) * 4.95;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.45, 1.5, 4),
        pool.side === 'radiant' ? lotusStoneMat : ruinStoneMat,
      );
      pillar.position.set(sx, 0.9, sz);
      pillar.castShadow = true;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), lotusPetalMat);
      orb.position.set(sx, 1.88, sz);
      lg.add(pillar, orb);
    }

    // 3 collectible lotus blossom models arranged inside the basin
    const blossoms: THREE.Group[] = [];
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2 - Math.PI * 0.5;
      const bg = new THREE.Group();
      bg.position.set(Math.cos(a) * 1.9, 0.72, Math.sin(a) * 1.9);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 6), lotusLeafMat);
      bg.add(pad);

      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 4), lotusPetalMat);
        petal.position.set(Math.cos(pa) * 0.36, 0.34, Math.sin(pa) * 0.36);
        petal.rotation.z = -Math.cos(pa) * 0.65;
        petal.rotation.x = Math.sin(pa) * 0.65;
        bg.add(petal);
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), lotusCoreMat);
      core.position.y = 0.45;
      bg.add(core);
      lg.add(bg);
      blossoms.push(bg);
    }

    envGroup.add(lg);
    lotusVisuals.push({ poolId: pool.id, blossoms });
  }

  // 11a-3. Two Twin Gate Portals (red dots in NW & SE corners): carved stone arches with swirling crimson-cyan vortex
  const portalVisuals: { gateId: string; vortex: THREE.Mesh; ring: THREE.Mesh }[] = [];
  const portalVortexMat = new THREE.MeshLambertMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.92,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
      flatShading: true,
    });
  const portalRingMat = new THREE.MeshLambertMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 0.75,
      flatShading: true,
    });

  for (const gate of PORTAL_GATES) {
    const gg = new THREE.Group();
    const gy = groundHeightAt(gate.pos.x, gate.pos.z);
    gg.position.set(gate.pos.x, gy, gate.pos.z);
    gg.rotation.y = gate.rotation;

    // Octagonal stone dais
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.4, 0.5, 5), ruinStoneMat);
    pad.position.y = 0.18;
    pad.receiveShadow = true;
    gg.add(pad);

    // Ground glow pad indicating trigger area
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(3.1, 3.65, 12),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.48;
    gg.add(groundRing);

    // Twin gate pillars flanking the archway
    [-3.1, 3.1].forEach((ox) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.82, 6.2, 4), ruinStoneMat);
      col.position.set(ox, 3.3, 0);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), goldTrimMat);
      cap.position.set(ox, 6.55, 0);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), portalRingMat);
      gem.position.set(ox, 7.3, 0);
      gg.add(col, cap, gem);
    });

    // Overhead stone lintel arch
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.48, 4, 8, Math.PI), ruinStoneMat);
    arch.position.y = 6.2;
    arch.castShadow = true;
    gg.add(arch);

    // Swirling portal disc
    const vortex = new THREE.Mesh(new THREE.CircleGeometry(2.65, 10), portalVortexMat);
    vortex.position.y = 3.5;
    gg.add(vortex);

    // Orbiting metal rune ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.14, 4, 10), portalRingMat);
    ring.position.y = 3.5;
    gg.add(ring);

    envGroup.add(gg);
    portalVisuals.push({ gateId: gate.id, vortex, ring });
  }

  // 11b. Shops: two side shops by the outer-lane river crossings + two secret (potion) shops
  for (const shop of SHOP_BLUEPRINTS) {
    const isRadShop = shop.side === 'radiant';
    const sg = new THREE.Group();
    const sy = groundHeightAt(shop.pos.x, shop.pos.z);
    sg.position.set(shop.pos.x, sy, shop.pos.z);
    sg.rotation.y = shop.rotation;

    const woodMat = new THREE.MeshLambertMaterial({ color: isRadShop ? 0x7a5230 : 0x4a2f24, flatShading: true });
    const clothMat = new THREE.MeshLambertMaterial({
      color: shop.kind === 'secret' ? 0x7c3aed : isRadShop ? 0x15803d : 0xb91c1c,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const shopStoneMat = isRadShop ? lotusStoneMat : ruinStoneMat;
    const signMat = shop.kind === 'secret' ? lotusGlowMat : goldTrimMat;

    const platform = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.4, 6), shopStoneMat);
    platform.position.y = 0.16;
    platform.receiveShadow = true;
    sg.add(platform);

    // Four corner posts holding up a sloped canopy
    const postH = shop.kind === 'secret' ? 4.4 : 3.4;
    [
      [-3.4, -2.6],
      [3.4, -2.6],
      [-3.4, 2.6],
      [3.4, 2.6],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, postH, 4), woodMat);
      post.position.set(px, postH / 2 + 0.35, pz);
      post.castShadow = true;
      sg.add(post);
    });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(5.6, shop.kind === 'secret' ? 2.6 : 1.9, 4), clothMat);
    canopy.position.y = postH + 1.35;
    canopy.rotation.y = Math.PI / 4;
    canopy.scale.set(1.0, 1, 0.78);
    canopy.castShadow = true;
    sg.add(canopy);

    // Counter with wares on it
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 1.3), woodMat);
    counter.position.set(0, 0.9, 1.5);
    counter.castShadow = true;
    sg.add(counter);
    for (let k = 0; k < 4; k++) {
      const ware = new THREE.Mesh(
        shop.kind === 'secret' ? new THREE.OctahedronGeometry(0.3, 0) : new THREE.BoxGeometry(0.5, 0.42, 0.5),
        signMat,
      );
      ware.position.set(-1.8 + k * 1.2, 1.65, 1.5);
      sg.add(ware);
    }

    // Floating shop emblem (gold coin for side shops, glowing gem for the secret shop)
    const emblem = new THREE.Mesh(
      shop.kind === 'secret' ? new THREE.OctahedronGeometry(0.85, 0) : new THREE.CylinderGeometry(0.8, 0.8, 0.16, 8),
      signMat,
    );
    emblem.position.y = postH + 3.7;
    if (shop.kind === 'side') emblem.rotation.x = Math.PI / 2;
    sg.add(emblem);

    if (shop.kind === 'secret') {
      const pool = new THREE.Mesh(
        new THREE.CircleGeometry(2.2, 8),
        new THREE.MeshLambertMaterial({ color: 0x4c1d95, emissive: 0x6d28d9, emissiveIntensity: 0.35, flatShading: true }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.4, -0.9);
      sg.add(pool);
    }

    envGroup.add(sg);
  }

  // 11c. Fallen Mossy Logs & Broken Stone Ruin Columns scattered across the jungles
  {
    const logGeo = new THREE.CylinderGeometry(0.32, 0.38, 3.8, 4);
    logGeo.rotateZ(Math.PI / 2);
    const logMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const logCount = 120;
    const logs = new THREE.InstancedMesh(logGeo, logMat, logCount);
    logs.receiveShadow = true;
    let lIdx = 0;
    for (let i = 0; i < treeSpots.length && lIdx < logCount; i += 14) {
      const sp = treeSpots[i];
      if (Math.max(Math.abs(sp.x), Math.abs(sp.z)) > MAP_HALF - 6) continue;
      const a = hash(i, 131.2) * Math.PI * 2;
      const x = sp.x + Math.cos(a) * 2.1;
      const z = sp.z + Math.sin(a) * 2.1;
      const y = groundHeightAt(x, z);
      dummy.position.set(x, y + 0.16, z);
      dummy.rotation.set(0.06, a + 0.8, 0.08);
      dummy.scale.setScalar(0.8 + hash(i, 132.4) * 0.6);
      dummy.updateMatrix();
      logs.setMatrixAt(lIdx, dummy.matrix);
      color.setHex(sp.isRad ? 0x4b3826 : 0x2a201e).offsetHSL(0, 0, (hash(i, 133.1) - 0.5) * 0.06);
      logs.setColorAt(lIdx, color);
      lIdx++;
    }
    logs.count = lIdx;
    logs.computeBoundingSphere();
    envGroup.add(logs);
  }

  // 11d. Jungle Wildflower Clusters (Radiant) & Glowing Lava Embers (Dire)
  {
    const petalGeo = new THREE.OctahedronGeometry(0.22, 0);
    petalGeo.scale(1.3, 0.55, 1.3);
    const flowerMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const fCount = 160;
    const flowers = new THREE.InstancedMesh(petalGeo, flowerMat, fCount);
    let fi = 0;
    for (let i = 0; i < treeSpots.length && fi < fCount; i += 9) {
      const sp = treeSpots[i];
      if (!sp.isRad || Math.max(Math.abs(sp.x), Math.abs(sp.z)) > MAP_HALF - 8) continue;
      const x = sp.x + (hash(i, 141.1) - 0.5) * 5.0;
      const z = sp.z + (hash(i, 142.2) - 0.5) * 5.0;
      const y = groundHeightAt(x, z);
      dummy.position.set(x, y + 0.14, z);
      dummy.rotation.set(0, hash(i, 143.3) * Math.PI * 2, 0);
      dummy.scale.setScalar(0.85 + hash(i, 144.4) * 0.75);
      dummy.updateMatrix();
      flowers.setMatrixAt(fi, dummy.matrix);
      const palette = [0xd4c682, 0xc77d9e, 0x7c9ec2, 0xc8ccc4];
      color.setHex(palette[fi % palette.length]);
      flowers.setColorAt(fi, color);
      fi++;
    }
    flowers.count = fi;
    flowers.computeBoundingSphere();
    envGroup.add(flowers);
  }

  // 11e. Floating River Lily Pads & Soft Lotus Blossoms
  {
    const padGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 6);
    const padMat = new THREE.MeshLambertMaterial({ color: 0x1f5933, flatShading: true });
    const padCount = 64;
    const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const blossomGeo = new THREE.OctahedronGeometry(0.24, 0);
    const blossomMat = new THREE.MeshLambertMaterial({
      color: 0xd18ca9,
      emissive: 0x9c3d6a,
      emissiveIntensity: 0.32,
      flatShading: true,
    });
    const blossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, 22);
    let pi = 0;
    let bi = 0;
    for (let i = 0; i < 120 && pi < padCount; i++) {
      const off = (hash(i, 152.2) - 0.5) * 14.0;
      const { x, z } = riverOffsetPoint(0.05 + hash(i, 151.1) * 0.9, off);
      if (isOnLaneCorridor(x, z)) continue;
      if (Math.abs(x) > 150 || Math.abs(z) > 150) continue;
      dummy.position.set(x, -0.63, z);
      dummy.rotation.set(0, hash(i, 153.3) * Math.PI * 2, 0);
      dummy.scale.setScalar(0.65 + hash(i, 154.4) * 0.75);
      dummy.updateMatrix();
      pads.setMatrixAt(pi, dummy.matrix);
      pi++;
      if (i % 3 === 0 && bi < 22) {
        dummy.position.set(x, -0.46, z);
        dummy.scale.setScalar(0.8 + hash(i, 155.5) * 0.45);
        dummy.updateMatrix();
        blossoms.setMatrixAt(bi, dummy.matrix);
        bi++;
      }
    }
    pads.count = pi;
    blossoms.count = bi;
    pads.computeBoundingSphere();
    blossoms.computeBoundingSphere();
    envGroup.add(pads, blossoms);
  }

  // 11f. Mid-Lane Ancient Colonnade, Broken Ruin Pillars, Small Flanking Bushes & Waymarkers
  // Kept deliberately sparse & positioned strictly outside walkable lane corridors for clean sightlines.
  {
    const midGroup = new THREE.Group();
    const invSqrt2 = 1 / Math.SQRT2;
    const radTrimMat = new THREE.MeshLambertMaterial({
      color: 0xd9bc6a,
      flatShading: true,
    });
    const dirTrimMat = new THREE.MeshLambertMaterial({
      color: 0x9a4822,
      flatShading: true,
    });
    const radBannerMat = new THREE.MeshLambertMaterial({
      color: 0x0f766e,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const dirBannerMat = new THREE.MeshLambertMaterial({
      color: 0x7f1d1d,
      side: THREE.DoubleSide,
      flatShading: true,
    });

    const isClearMidProp = (x: number, z: number): boolean => {
      if (Math.abs(x) > MAP_HALF - 8 || Math.abs(z) > MAP_HALF - 8) return false;
      if (riverDist(x, z) < 11.2) return false;
      for (const tb of TOWER_BLUEPRINTS) {
        if (Math.hypot(x - tb.pos.x, z - tb.pos.z) < 6.8) return false;
      }
      for (const pit of ROSHAN_PITS) {
        if (Math.hypot(x - pit.pos.x, z - pit.pos.z) < 12.2) return false;
      }
      for (const camp of NEUTRAL_CAMPS) {
        if (camp.tier === 'roshan') continue;
        if (Math.hypot(x - camp.pos.x, z - camp.pos.z) < camp.clearingRadius * 0.9) return false;
      }
      for (const spot of RUNE_SPOTS) {
        if (Math.hypot(x - spot.x, z - spot.z) < 6.0) return false;
      }
      if (isNearHighGroundStair(x, z, 1.0)) return false;
      return true;
    };

    const buildMidPillar = (isRad: boolean, variant: 'brazier' | 'banner' | 'broken'): THREE.Group => {
      const pg = new THREE.Group();
      const stoneM = isRad ? lotusStoneMat : ruinStoneMat;
      const trimM = isRad ? radTrimMat : dirTrimMat;
      const glowM = isRad ? radLampMat : dirLampMat;

      // Stepped square plinth sitting flush on terrain
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 1.75), stoneM);
      plinth.position.y = 0.24;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      pg.add(plinth);

      if (variant === 'broken') {
        const stubH = 1.65;
        const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, stubH, 5), stoneM);
        stub.position.y = 0.5 + stubH * 0.5;
        stub.castShadow = true;
        stub.receiveShadow = true;
        const rubble = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 5), stoneM);
        rubble.position.set(1.08, 0.36, 0.42);
        rubble.rotation.set(0.32, 0.6, Math.PI * 0.48);
        rubble.castShadow = true;
        const chip = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), stoneM);
        chip.position.set(-0.92, 0.22, -0.5);
        pg.add(stub, rubble, chip);
        return pg;
      }

      const colH = variant === 'banner' ? 5.6 : 4.5;
      const collarLow = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.34, 5), trimM);
      collarLow.position.y = 0.68;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, colH, 5), stoneM);
      shaft.position.y = 0.8 + colH * 0.5;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.42, 1.38), trimM);
      cap.position.y = 0.8 + colH + 0.14;
      cap.castShadow = true;
      pg.add(collarLow, shaft, cap);

      if (variant === 'brazier') {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.36, 5), trimM);
        bowl.position.y = 0.8 + colH + 0.5;
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowM);
        flame.scale.set(0.85, 1.35, 0.85);
        flame.position.y = 0.8 + colH + 1.02;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 4, 8), trimM);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.8 + colH + 0.7;
        pg.add(bowl, flame, ring);
      } else {
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.05, 4), trimM);
        finial.position.y = 0.8 + colH + 0.85;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.12), trimM);
        arm.position.set(0.68, 0.8 + colH - 0.55, 0);
        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 2.55),
          isRad ? radBannerMat : dirBannerMat,
        );
        banner.position.set(0.84, 0.8 + colH - 1.9, 0);
        pg.add(finial, arm, banner);
      }
      return pg;
    };

    // Place a balanced, tighter colonnade framing the narrower Mid river stairs and T1/T2 approaches
    const midColumns: { along: number; side: number; variant: 'brazier' | 'banner' | 'broken' }[] = [
      // Radiant side of mid
      { along: -18.5, side: -6.6, variant: 'brazier' },
      { along: -18.5, side: 6.6, variant: 'brazier' },
      { along: -31.5, side: -7.1, variant: 'banner' },
      { along: -31.5, side: 7.1, variant: 'broken' },
      { along: -48.0, side: -7.4, variant: 'broken' },
      { along: -48.0, side: 7.4, variant: 'banner' },
      { along: -68.0, side: -7.2, variant: 'brazier' },
      { along: -68.0, side: 7.2, variant: 'brazier' },
      // Dire side of mid (mirrored symmetry)
      { along: 18.5, side: -6.6, variant: 'brazier' },
      { along: 18.5, side: 6.6, variant: 'brazier' },
      { along: 31.5, side: -7.1, variant: 'broken' },
      { along: 31.5, side: 7.1, variant: 'banner' },
      { along: 48.0, side: -7.4, variant: 'banner' },
      { along: 48.0, side: 7.4, variant: 'broken' },
      { along: 68.0, side: -7.2, variant: 'brazier' },
      { along: 68.0, side: 7.2, variant: 'brazier' },
    ];

    for (const c of midColumns) {
      const x = (c.along + c.side) * invSqrt2;
      const z = (-c.along + c.side) * invSqrt2;
      if (!isClearMidProp(x, z)) continue;
      const isRad = isRadiantSide(x, z);
      const pillar = buildMidPillar(isRad, c.variant);
      pillar.position.set(x, groundHeightAt(x, z) - 0.08, z);
      pillar.rotation.y = Math.PI * 0.25 + (c.side > 0 ? Math.PI : 0);
      midGroup.add(pillar);
    }

    // Two subtle low ruin arch pedestals flanking the outer Top & Bot river bridges
    const sideWaymarkers: { x: number; z: number; rotY: number }[] = [
      { x: -122.5, z: -30, rotY: 0 },
      { x: -93.5, z: -30, rotY: Math.PI },
      { x: 122.5, z: 30, rotY: Math.PI },
      { x: 93.5, z: 30, rotY: 0 },
      { x: -18, z: -122.5, rotY: Math.PI * 0.5 },
      { x: 18, z: 122.5, rotY: -Math.PI * 0.5 },
    ];
    for (const wm of sideWaymarkers) {
      if (!isClearMidProp(wm.x, wm.z)) continue;
      const pillar = buildMidPillar(isRadiantSide(wm.x, wm.z), 'brazier');
      pillar.scale.setScalar(0.84);
      pillar.position.set(wm.x, groundHeightAt(wm.x, wm.z) - 0.08, wm.z);
      pillar.rotation.y = wm.rotY;
      midGroup.add(pillar);
    }

    // Small tasteful decorative bushes & flowering/berry shrubs framing lane edges, towers & mid approaches
    const shrubPuffGeo = new THREE.OctahedronGeometry(0.62, 0);
    shrubPuffGeo.scale(1.22, 0.72, 1.08);
    const shrubSubGeo = new THREE.OctahedronGeometry(0.42, 0);
    shrubSubGeo.translate(0.48, -0.05, 0.26);
    const berryGeo = new THREE.OctahedronGeometry(0.14, 0);
    const berryMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });

    const shrubSpots: { x: number; z: number; s: number; isRad: boolean; hasBerry: boolean }[] = [];

    // Curated clusters flanking the Mid lane (clear of walkable center)
    for (let i = 0; i < 42; i++) {
      const along = (hash(i, 201.3) - 0.5) * 144;
      const sideSign = i % 2 === 0 ? 1 : -1;
      const sideOff = 11.9 + hash(i, 202.7) * 3.4;
      const x = (along + sideSign * sideOff) * invSqrt2;
      const z = (-along + sideSign * sideOff) * invSqrt2;
      if (!isClearMidProp(x, z)) continue;
      shrubSpots.push({
        x,
        z,
        s: 0.72 + hash(i, 203.1) * 0.58,
        isRad: isRadiantSide(x, z),
        hasBerry: hash(i, 204.9) > 0.55,
      });
    }

    // Curated sparse clusters along Top & Bot lane shoulders
    for (let i = 0; i < 56; i++) {
      const sideSign = i % 2 === 0 ? 1 : -1;
      const edgeOff = 11.8 + hash(i, 211.5) * 3.1;
      let x = 0;
      let z = 0;
      if (i % 4 === 0) {
        x = -108 + sideSign * edgeOff;
        z = -84 + hash(i, 212.1) * 148;
      } else if (i % 4 === 1) {
        x = 108 + sideSign * edgeOff;
        z = -64 + hash(i, 213.4) * 148;
      } else if (i % 4 === 2) {
        z = -108 + sideSign * edgeOff;
        x = -84 + hash(i, 214.2) * 148;
      } else {
        z = 108 + sideSign * edgeOff;
        x = -64 + hash(i, 215.7) * 148;
      }
      if (!isClearMidProp(x, z)) continue;
      shrubSpots.push({
        x,
        z,
        s: 0.68 + hash(i, 216.8) * 0.62,
        isRad: isRadiantSide(x, z),
        hasBerry: hash(i, 217.3) > 0.6,
      });
    }

    // Small clusters tucked behind the corners of each tower pedestal (3 max per tower, subtle)
    for (const tb of TOWER_BLUEPRINTS) {
      if (tb.tier === 4) continue;
      for (let k = 0; k < 2; k++) {
        const a = hash(k + tb.pos.x, tb.pos.z + 11.2) * Math.PI * 2;
        const dist = 4.6 + hash(k, 222.4) * 1.6;
        const sx = tb.pos.x + Math.cos(a) * dist;
        const sz = tb.pos.z + Math.sin(a) * dist;
        if (Math.abs(sx + sz) / Math.SQRT2 < 10.2) continue;
        shrubSpots.push({
          x: sx,
          z: sz,
          s: 0.62 + hash(k, 223.9) * 0.42,
          isRad: tb.team === 'radiant',
          hasBerry: k === 0,
        });
      }
    }

    if (shrubSpots.length > 0) {
      const shrubMain = new THREE.InstancedMesh(shrubPuffGeo, leafMat, shrubSpots.length);
      const shrubSub = new THREE.InstancedMesh(shrubSubGeo, leafMat, shrubSpots.length);
      shrubMain.receiveShadow = true;
      shrubSub.receiveShadow = true;

      const berrySpots = shrubSpots.filter((s) => s.hasBerry);
      const shrubBerries = new THREE.InstancedMesh(berryGeo, berryMat, Math.max(1, berrySpots.length));
      let bIdx = 0;

      shrubSpots.forEach((sp, i) => {
        const y = groundHeightAt(sp.x, sp.z);
        dummy.position.set(sp.x, y + 0.28 * sp.s, sp.z);
        dummy.rotation.set(0, hash(i, 231.1) * Math.PI * 2, 0);
        dummy.scale.setScalar(sp.s);
        dummy.updateMatrix();
        shrubMain.setMatrixAt(i, dummy.matrix);
        shrubSub.setMatrixAt(i, dummy.matrix);

        if (sp.isRad) {
          color.setHex(i % 2 === 0 ? 0x3b7a38 : 0x4f8a36).offsetHSL((hash(i, 232.3) - 0.5) * 0.03, 0, (hash(i, 233.1) - 0.5) * 0.08);
          shrubMain.setColorAt(i, color);
          color.offsetHSL(0.015, 0.04, 0.06);
          shrubSub.setColorAt(i, color);
        } else {
          color.setHex(i % 2 === 0 ? 0x463129 : 0x382824).offsetHSL(0, 0, (hash(i, 234.7) - 0.5) * 0.05);
          shrubMain.setColorAt(i, color);
          color.offsetHSL(0, 0, 0.04);
          shrubSub.setColorAt(i, color);
        }

        if (sp.hasBerry && bIdx < berrySpots.length) {
          dummy.position.set(
            sp.x + (hash(i, 235.2) - 0.5) * 0.5 * sp.s,
            y + 0.54 * sp.s,
            sp.z + (hash(i, 236.4) - 0.5) * 0.5 * sp.s,
          );
          dummy.scale.setScalar(sp.s * 0.9);
          dummy.updateMatrix();
          shrubBerries.setMatrixAt(bIdx, dummy.matrix);
          color.setHex(sp.isRad ? (i % 3 === 0 ? 0xfde047 : 0xf472b6) : 0xfb923c);
          shrubBerries.setColorAt(bIdx, color);
          bIdx++;
        }
      });
      shrubBerries.count = bIdx;
      shrubMain.computeBoundingSphere();
      shrubSub.computeBoundingSphere();
      shrubBerries.computeBoundingSphere();
      midGroup.add(shrubMain, shrubSub, shrubBerries);
    }

    // Small flat weathered flagstones accenting mid bridge approaches (subtle height offset, zero trip/Z-fight)
    const slabGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.16, 4);
    const slabCount = 24;
    const slabs = new THREE.InstancedMesh(slabGeo, rockMat, slabCount);
    slabs.receiveShadow = true;
    let sIdx = 0;
    for (let i = 0; i < 24; i++) {
      const sign = i < 12 ? -1 : 1;
      const along = sign * (12.8 + (i % 6) * 4.1);
      const side = (i % 2 === 0 ? 1 : -1) * (8.6 + hash(i, 241.3) * 1.4);
      const x = (along + side) * invSqrt2;
      const z = (-along + side) * invSqrt2;
      if (riverDist(x, z) < 10.0) continue;
      const y = groundHeightAt(x, z);
      dummy.position.set(x, y + 0.04, z);
      dummy.rotation.set(0, hash(i, 242.7) * Math.PI, 0);
      dummy.scale.set(0.85 + hash(i, 243.1) * 0.55, 1.0, 0.72 + hash(i, 244.2) * 0.45);
      dummy.updateMatrix();
      slabs.setMatrixAt(sIdx, dummy.matrix);
      color.setHex(isRadiantSide(x, z) ? 0x8b9684 : 0x453b3a).offsetHSL(0, 0, (hash(i, 245.9) - 0.5) * 0.05);
      slabs.setColorAt(sIdx, color);
      sIdx++;
    }
    slabs.count = sIdx;
    slabs.computeBoundingSphere();
    midGroup.add(slabs);

    envGroup.add(midGroup);
  }

  scene.add(envGroup);
  return { envGroup, water, ambientPoints, trees: interactiveTrees, stumpMesh, lotusVisuals, portalVisuals };
}
