/**
 * 中国空间站全系列高精细 3D 建模模块（1 Three.js 单位 = 1 米真实比例）
 * --------------------------------------------------------------------------
 * 覆盖 1992–2025 历史建成构型 + 2026–2035 官方规划扩展构型，共 15 个独立 Group：
 *
 * 【历史与基本构型模块（1992–2025）】
 * 1.  blueprintGhost   1992–1999  921工程“三步走”全息规划蓝图
 * 2.  shenzhouSolo     1999–2011  独立飞行神舟载人飞船（支持三舱段内部拆解）
 * 3.  tiangong1        2011–2016  天宫一号目标飞行器（长 10.4m，太阳翼 18.4m）
 * 4.  tiangong2        2016–2021  天宫二号空间实验室（长 10.4m，含在轨机械臂试验装置）
 * 5.  tianhe           2021.4–今  天和核心舱（长 16.6m，精细五通节点舱，10m 大机械臂）
 * 6.  wentian          2022.7–今  问天实验舱（长 17.9m，主气闸舱，55m 柔性双太阳翼，5m 小机械臂）
 * 7.  mengtian         2022.10–今 梦天实验舱（长 17.9m，货物气闸舱与展开式暴露平台，55m 柔性双太阳翼）
 * 8.  shenzhouForward  2021.6–今  神舟载人飞船（对接天和/天宫前向端口 +Z，长 9.0m）
 * 9.  shenzhouNadir    2022.7–今  神舟载人飞船（对接天和径向对地端口 -Y，长 9.0m）
 * 10. tianzhou         2021.6–今  天舟货运飞船（对接天和后向端口 -Z，长 10.6m）
 *
 * 【官方规划未来扩展模块（2026–2035）】
 * 11. mengzhou         2026–2035  新一代“梦舟”载人飞船（两舱模块化，Ø4.5m 返回舱，长 8.8m）
 * 12. qingzhou         2026–2035  新一代“轻舟”货运飞船（一体化紧凑单舱，长 7.2m）
 * 13. xuntian          2026–2035  巡天空间望远镜 CSST（2m 镀金主镜，可共轨伴飞或停靠在轨维护）
 * 14. coreExtension    2028–2035  扩展核心舱 / 多功能节点舱（前向对接天和，升级为“十”字构型）
 * 15. expLabPort/Stbd  2030–2035  扩展实验舱 I / II（左右对接扩展节点舱，构成六舱 180 吨“干”字母港）
 */
import * as THREE from 'three';
import { createPartMaterialSet, loadExternalGLBIfPresent } from './materials.js';

function finalizePartGroup(group, partId) {
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.partId = partId;
      obj.userData.isPlaceholder = true;
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function createCylinderZ(rTop, rBottom, length, radialSegs = 40) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, length, radialSegs);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createCylinderX(rTop, rBottom, length, radialSegs = 40) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, length, radialSegs);
  geo.rotateZ(-Math.PI / 2);
  return geo;
}

/** 精细异体同构周边式对接机构（APAS：3 导向瓣、8 捕获锁、内舱门、光学靶标与双信标灯） */
function createDockingRing(radius = 0.70, mats) {
  const g = new THREE.Group();

  // 外圈捕获环 + 金属法兰底座
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.085, 16, 36), mats.metal);
  outerRing.position.z = 0.04;
  g.add(outerRing);

  const innerSeal = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.055, 12, 32), mats.docking);
  innerSeal.position.z = 0.02;
  g.add(innerSeal);

  // 法兰阶梯颈环
  const collar = new THREE.Mesh(createCylinderZ(radius * 1.18, radius * 1.28, 0.34, 32), mats.docking);
  collar.position.z = -0.15;
  g.add(collar);

  const flangeBolt = new THREE.Mesh(createCylinderZ(radius * 1.32, radius * 1.32, 0.07, 32), mats.metal);
  flangeBolt.position.z = -0.28;
  g.add(flangeBolt);

  // 8 个周边机电式捕获锁块
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.12), mats.metal);
    latch.position.set(Math.cos(a) * radius * 0.96, Math.sin(a) * radius * 0.96, 0.02);
    latch.rotation.z = a;
    g.add(latch);
  }

  // 3 片标志性导向花瓣（APAS 89/95 标准三瓣布局）
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const petal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.06), mats.metal);
    petal.position.set(Math.cos(angle) * (radius - 0.07), Math.sin(angle) * (radius - 0.07), 0.12);
    petal.rotation.z = angle - Math.PI / 2;
    petal.rotation.x = 0.36;
    g.add(petal);
  }

  // 内嵌圆形密封舱门与微观察窗
  const hatchDoor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, 0.06, 24), mats.hull);
  hatchDoor.rotation.x = Math.PI / 2;
  hatchDoor.position.z = -0.06;
  g.add(hatchDoor);

  const hatchWindow = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), mats.glass);
  hatchWindow.rotation.x = Math.PI / 2;
  hatchWindow.position.set(0, 0.08, -0.04);
  g.add(hatchWindow);

  // 光学对接合作靶标十字架
  const targetBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), mats.carbon);
  targetBase.position.set(0, -(radius + 0.14), -0.12);
  g.add(targetBase);
  const targetPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), mats.handrail);
  targetPin.rotation.x = Math.PI / 2;
  targetPin.position.set(0, -(radius + 0.14), -0.03);
  g.add(targetPin);

  // 绿/红对接状态信标灯
  const ledG = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mats.beacon);
  ledG.position.set(0, radius + 0.15, -0.06);
  g.add(ledG);

  const ledR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), mats.beaconRed);
  ledR.position.set(radius + 0.14, 0, -0.08);
  g.add(ledR);

  return g;
}

/** 精细抛物面拉瓦尔火箭发动机喷管集群（替代简单圆锥） */
function createEngineCluster(count, ringRadius, bellRadius, bellLength, mats) {
  const cluster = new THREE.Group();
  // 通过 LatheGeometry 构造真实钟形喷管轮廓
  const pts = [
    new THREE.Vector2(bellRadius * 0.42, 0),
    new THREE.Vector2(bellRadius * 0.30, bellLength * 0.22),
    new THREE.Vector2(bellRadius * 0.65, bellLength * 0.55),
    new THREE.Vector2(bellRadius * 0.92, bellLength * 0.84),
    new THREE.Vector2(bellRadius * 1.0, bellLength),
  ];
  const bellGeo = new THREE.LatheGeometry(pts, 20);
  bellGeo.rotateX(Math.PI / 2); // 喷口朝向 +Z

  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count + Math.PI / 4;
    const x = Math.cos(a) * ringRadius;
    const y = Math.sin(a) * ringRadius;

    const bell = new THREE.Mesh(bellGeo, mats.docking);
    bell.position.set(x, y, 0);
    cluster.add(bell);

    // 喷管外壁加强冷却环
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(bellRadius * 0.72, 0.022, 8, 20), mats.metal);
    hoop.position.set(x, y, bellLength * 0.6);
    cluster.add(hoop);
  }
  return cluster;
}

/** 为圆柱舱体添加精细航天微结构（环形加强筋、纵向电缆管路、出舱金色扶手） */
function addCylinderHullDetails(parent, axis, startPos, endPos, radius, mats, options = {}) {
  const { ribCount = 3, conduits = 2, handrails = 4, handrailAngles = [0.65, 2.45] } = options;
  const span = endPos - startPos;

  // 1. 环形结构加强筋
  for (let i = 1; i <= ribCount; i++) {
    const pos = startPos + (span * i) / (ribCount + 1);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.032, 0.038, 10, 40), mats.metal);
    if (axis === 'z') {
      rib.position.z = pos;
    } else {
      rib.rotation.y = Math.PI / 2;
      rib.position.x = pos;
    }
    parent.add(rib);
  }

  // 2. 纵向外部电缆/管路防护槽
  for (let c = 0; c < conduits; c++) {
    const a = c === 0 ? Math.PI * 0.25 : Math.PI * 1.25;
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, span * 0.88), mats.metal);
    const mid = (startPos + endPos) / 2;
    const r = radius + 0.05;
    if (axis === 'z') {
      tray.position.set(Math.cos(a) * r, Math.sin(a) * r, mid);
      tray.rotation.z = a;
    } else {
      tray.rotation.y = Math.PI / 2;
      tray.position.set(mid, Math.sin(a) * r, Math.cos(a) * r);
    }
    parent.add(tray);
  }

  // 3. 航天员出舱活动（EVA）明黄色扶手
  const hrLen = Math.min(1.15, span * 0.22);
  const mid = (startPos + endPos) / 2;
  for (let h = 0; h < handrails; h++) {
    const ang = handrailAngles[h % handrailAngles.length];
    const offsetAlong = startPos + span * ((h + 0.5) / handrails);
    const r = radius + 0.11;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, hrLen, 8), mats.handrail);
    if (axis === 'z') {
      bar.rotation.x = Math.PI / 2;
      bar.position.set(Math.cos(ang) * r, Math.sin(ang) * r, offsetAlong);
    } else {
      bar.rotation.z = Math.PI / 2;
      bar.position.set(offsetAlong, Math.sin(ang) * r, Math.cos(ang) * r);
    }
    parent.add(bar);

    // 扶手两端支撑脚
    for (const endSign of [-0.42, 0.42]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6), mats.metal);
      if (axis === 'z') {
        post.position.set(Math.cos(ang) * (radius + 0.05), Math.sin(ang) * (radius + 0.05), mid + (offsetAlong - mid) + endSign * hrLen);
        post.rotation.z = ang - Math.PI / 2;
      } else {
        post.position.set(offsetAlong + endSign * hrLen, Math.sin(ang) * (radius + 0.05), Math.cos(ang) * (radius + 0.05));
        post.rotation.x = Math.PI / 2 - ang;
      }
      parent.add(post);
    }
  }
}

/** 姿控推进器（RCS）四联微喷口舱块 */
function createRCSPod(mats) {
  const pod = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.34), mats.docking);
  pod.add(housing);
  const nozzleGeo = new THREE.ConeGeometry(0.045, 0.12, 10, 1, true);
  for (const dy of [-0.08, 0.08]) {
    const n1 = new THREE.Mesh(nozzleGeo, mats.metal);
    n1.position.set(0, dy, 0.16);
    n1.rotation.x = dy > 0 ? Math.PI / 2 : -Math.PI / 2;
    pod.add(n1);
  }
  const nSide = new THREE.Mesh(nozzleGeo, mats.metal);
  nSide.position.set(0.15, 0, 0);
  nSide.rotation.z = -Math.PI / 2;
  pod.add(nSide);
  return pod;
}

/** 精细五通对接节点舱（带加强八角箍环、外置对接靶标、出舱顶盖、角部交会泛光灯） */
function createFivePortNodeCabin(mats) {
  const node = new THREE.Group();

  // 主球体加压节点舱
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.54, 32, 24), mats.hull);
  node.add(core);

  // 三向加强金属箍带与隔热层法兰
  const ringXY = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.085, 12, 36), mats.metal);
  node.add(ringXY);
  const ringYZ = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.085, 12, 36), mats.metal);
  ringYZ.rotation.y = Math.PI / 2;
  node.add(ringYZ);
  const ringXZ = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.085, 12, 36), mats.metal);
  ringXZ.rotation.x = Math.PI / 2;
  node.add(ringXZ);

  // 节点舱外部出舱金色扶手环
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 16, Math.PI), mats.handrail);
    grip.position.set(Math.cos(a) * 1.18, 1.15, Math.sin(a) * 1.18);
    grip.rotation.y = -a;
    node.add(grip);
  }

  // (a) 前向轴向对接口 (+Z, z = +1.45)
  const fwd = createDockingRing(0.72, mats);
  fwd.position.z = 1.38;
  node.add(fwd);

  // (b) 左舷侧向对接口 (+X, 问天/扩展舱停靠口)
  const port = createDockingRing(0.72, mats);
  port.rotation.y = Math.PI / 2;
  port.position.set(1.38, 0, 0);
  node.add(port);

  // (c) 右舷侧向对接口 (-X, 梦天/扩展舱停靠口)
  const stbd = createDockingRing(0.72, mats);
  stbd.rotation.y = -Math.PI / 2;
  stbd.position.set(-1.38, 0, 0);
  node.add(stbd);

  // (d) 径向对地端口 (-Y, 神舟/梦舟径向停靠口)
  const nadir = createDockingRing(0.72, mats);
  nadir.rotation.x = Math.PI / 2;
  nadir.position.set(0, -1.38, 0);
  node.add(nadir);

  // (e) 天顶出舱口与未来光学舱对接口 (+Y)
  const zenithBase = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, 0.44, 28), mats.metal);
  zenithBase.position.set(0, 1.54, 0);
  node.add(zenithBase);

  const zenithHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.14, 24), mats.hull);
  zenithHatch.position.set(0, 1.78, 0);
  node.add(zenithHatch);

  const zenithRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 10, 24), mats.docking);
  zenithRing.rotation.x = Math.PI / 2;
  zenithRing.position.set(0, 1.85, 0);
  node.add(zenithRing);

  // 4 盏交会对接光学引导灯
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.beacon);
    lamp.position.set(Math.cos(a) * 1.42, 0.85, Math.sin(a) * 1.42);
    node.add(lamp);
  }

  return node;
}

/** 精细大型双自由度柔性太阳翼（问天 / 梦天 55m 级 & 扩展核心舱 38m 级） */
function createLargeFlexibleSolarPair(mats, singleWingLength = 27.2, wingWidth = 4.5) {
  const pivot = new THREE.Group();
  pivot.name = 'LargeFlexibleSolarArrayPair';

  // α/β 双自由度对日定向驱动机构壳体
  const driveHub = new THREE.Mesh(createCylinderX(0.72, 0.72, 1.8, 28), mats.metal);
  pivot.add(driveHub);

  for (const dir of [-1, 1]) {
    const driveCap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.55, 20), mats.docking);
    driveCap.rotation.x = Math.PI / 2;
    driveCap.position.z = dir * 0.95;
    pivot.add(driveCap);

    const wingGroup = new THREE.Group();
    wingGroup.name = dir > 0 ? 'SolarWing_PosZ' : 'SolarWing_NegZ';
    wingGroup.rotation.z = dir * THREE.MathUtils.degToRad(10);

    // 根部 V 型展开桁架臂（Root Yoke）
    const yokeLen = 2.4;
    for (const vx of [-0.45, 0.45]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, yokeLen, 10), mats.carbon);
      strut.rotation.x = Math.PI / 2;
      strut.rotation.z = -dir * Math.sign(vx) * 0.16;
      strut.position.set(vx * 0.65, 0, dir * (1.2 + yokeLen * 0.48));
      wingGroup.add(strut);
    }

    // 中央可展开盘绕式碳纤维收藏筒与主伸展桅杆
    const blanketLen = singleWingLength - 2.4;
    const startZ = 2.4;
    const centerZ = dir * (startZ + blanketLen / 2);

    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, wingWidth + 0.35, 16), mats.metal);
    canister.rotation.z = Math.PI / 2;
    canister.position.z = dir * startZ;
    wingGroup.add(canister);

    // 柔性电池阵主毯（双幅对称张紧）
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, 0.045, blanketLen), mats.flexSolar);
    blanket.position.z = centerZ;
    wingGroup.add(blanket);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, blanketLen + 0.5), mats.carbon);
    spine.position.z = centerZ;
    wingGroup.add(spine);

    // 横向张紧撑杆与折叠压条
    const ribCount = 7;
    for (let i = 1; i <= ribCount; i++) {
      const t = i / (ribCount + 1);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(wingWidth + 0.22, 0.075, 0.09), mats.metal);
      rib.position.z = dir * (startZ + blanketLen * t);
      wingGroup.add(rib);
    }

    // 翼尖张紧横杆、端头配重盒与双色航行信标
    const tipBar = new THREE.Mesh(new THREE.BoxGeometry(wingWidth + 0.35, 0.15, 0.24), mats.metal);
    tipBar.position.z = dir * (singleWingLength + 0.06);
    wingGroup.add(tipBar);

    const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), dir > 0 ? mats.beacon : mats.beaconRed);
    tipBeacon.position.z = dir * (singleWingLength + 0.25);
    wingGroup.add(tipBeacon);

    pivot.add(wingGroup);
  }

  return pivot;
}

/** 2035 扩展实验舱专用外掠式大型柔性太阳翼（向 ±X 外侧伸展，与问天/梦天 55m 翼零干涉！） */
function createOutwardFlexibleSolarPair(mats, sideSign, singleWingLength = 23.5, wingWidth = 4.6) {
  const pivot = new THREE.Group();
  const driveHub = new THREE.Mesh(createCylinderX(0.75, 0.75, 1.9, 28), mats.metal);
  pivot.add(driveHub);

  for (const tiltSign of [-1, 1]) {
    const wing = new THREE.Group();
    // 轻微 V 型上反角，提升立体感并进一步确保大空间余量
    wing.rotation.x = tiltSign * THREE.MathUtils.degToRad(16);

    const rootLen = 2.0;
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, rootLen, 12), mats.carbon);
    yoke.rotation.z = Math.PI / 2;
    yoke.position.x = sideSign * (0.95 + rootLen * 0.5);
    wing.add(yoke);

    const blanketLen = singleWingLength - rootLen;
    const centerX = sideSign * (0.95 + rootLen + blanketLen * 0.5);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(blanketLen, 0.05, wingWidth), mats.flexSolar);
    blanket.position.x = centerX;
    wing.add(blanket);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(blanketLen + 0.3, 0.16, 0.24), mats.carbon);
    spine.position.x = centerX;
    wing.add(spine);

    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, wingWidth + 0.24), mats.metal);
      rib.position.x = sideSign * (0.95 + rootLen + blanketLen * t);
      wing.add(rib);
    }

    const tipBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, wingWidth + 0.35), mats.metal);
    tipBar.position.x = sideSign * (0.95 + singleWingLength + 0.08);
    wing.add(tipBar);

    const tipLed = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), tiltSign > 0 ? mats.beacon : mats.beaconRed);
    tipLed.position.x = sideSign * (0.95 + singleWingLength + 0.28);
    wing.add(tipLed);

    pivot.add(wing);
  }
  return pivot;
}

/** 精细刚性/半刚性太阳翼（神舟 / 天舟 / 梦舟 / 轻舟 / 天宫一号、二号） */
function createRigidSolarPair(mats, singleWingLength = 5.0, wingWidth = 2.0, panelsCount = 4, useFlex = false) {
  const pair = new THREE.Group();
  const mat = useFlex ? mats.flexSolar : mats.rigidSolar;

  for (const dir of [-1, 1]) {
    const side = new THREE.Group();
    const drive = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.95, 16), mats.metal);
    drive.rotation.z = Math.PI / 2;
    drive.position.x = dir * 0.48;
    side.add(drive);

    const segLen = singleWingLength / panelsCount;
    for (let i = 0; i < panelsCount; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.06, 0.042, wingWidth), mat);
      panel.position.x = dir * (0.9 + segLen * (i + 0.5));
      side.add(panel);

      // 金属折叠边框与铰链
      for (const fz of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.05, 0.06, 0.055), mats.metal);
        frame.position.x = dir * (0.9 + segLen * (i + 0.5));
        frame.position.z = fz * (wingWidth / 2);
        side.add(frame);
      }
    }

    // 翼尖导航微灯
    const tipLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dir > 0 ? mats.beacon : mats.beaconRed);
    tipLed.position.x = dir * (0.95 + singleWingLength);
    side.add(tipLed);

    side.rotation.x = THREE.MathUtils.degToRad(16);
    pair.add(side);
  }
  return pair;
}

/** 精细 7 自由度空间站关节机械臂（带热控套筒、肘部相机与双末端捕获器） */
function createRoboticArm(mats, length = 6.8) {
  const arm = new THREE.Group();
  const seg = length * 0.45;

  // 基座适配器
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 18), mats.carbon);
  arm.add(base);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), mats.metal);
  shoulder.position.set(0.18, 0.28, 0);
  arm.add(shoulder);

  // 大臂（带白色热控包覆与金属箍）
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, seg, 16), mats.hull);
  upperArm.rotation.z = Math.PI / 2 - 0.18;
  upperArm.position.set(0.18 + seg * 0.48, 0.66, 0.08);
  arm.add(upperArm);

  for (const t of [0.25, 0.5, 0.75]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 16), mats.carbon);
    band.rotation.z = Math.PI / 2 - 0.18;
    band.position.set(0.18 + seg * t, 0.28 + seg * t * 0.18, 0.08 * t);
    arm.add(band);
  }

  // 肘部三自由度旋转关节 + 双目视觉相机
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 16), mats.carbon);
  elbow.position.set(0.18 + seg * 0.94, 1.04, 0.16);
  arm.add(elbow);

  const camPod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), mats.metal);
  camPod.position.set(0.18 + seg * 0.94, 1.28, 0.18);
  arm.add(camPod);

  // 小臂
  const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, seg, 16), mats.hull);
  foreArm.rotation.z = Math.PI / 2 + 0.30;
  foreArm.position.set(0.18 + seg * 1.38, 1.34, 0.26);
  arm.add(foreArm);

  // 腕部与末端目标适配器捕获机构
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.42, 18), mats.docking);
  wrist.rotation.z = Math.PI / 2 + 0.30;
  wrist.position.set(0.18 + seg * 1.86, 1.48, 0.34);
  arm.add(wrist);

  return arm;
}

/* ============================================================================
 * 1. 1992–1999：921工程“三步走”半透明全息规划蓝图
 * ========================================================================== */
function createBlueprintGhostPart() {
  const partId = 'blueprintGhost';
  const group = new THREE.Group();
  group.name = partId;

  const ghostLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56 });
  const ghostSolidMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.13,
    wireframe: true,
  });

  const ring1 = new THREE.Mesh(
    new THREE.RingGeometry(24.5, 24.8, 96),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  ring1.rotation.x = Math.PI / 2;
  group.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.RingGeometry(15.2, 15.4, 72),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  ring2.rotation.x = Math.PI / 2;
  ring2.position.z = 5.8;
  group.add(ring2);

  group.add(new THREE.Mesh(createCylinderZ(2.1, 2.1, 16.6, 16), ghostSolidMat));
  const wireNode = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 1), ghostSolidMat);
  wireNode.position.z = 5.8;
  group.add(wireNode);

  const wireLabL = new THREE.Mesh(createCylinderX(2.1, 2.1, 17.9, 14), ghostSolidMat);
  wireLabL.position.set(10.4, 0, 5.8);
  group.add(wireLabL);

  const wireLabR = new THREE.Mesh(createCylinderX(2.1, 2.1, 17.9, 14), ghostSolidMat);
  wireLabR.position.set(-10.4, 0, 5.8);
  group.add(wireLabR);

  for (const wx of [17.8, -17.8]) {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 52), ghostSolidMat);
    wMesh.position.set(wx, 0, 5.8);
    group.add(wMesh);
  }

  const tLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(38, 4.2, 16.6)), ghostLineMat);
  tLines.position.z = 5.0;
  group.add(tLines);

  group.userData = {
    id: partId,
    name: '921工程 · 中国空间站战略蓝图',
    englishName: 'Project 921 Master Blueprint',
    launchDate: '1992.9.21',
    role: '载人航天“三步走”战略正式立项，规划未来近地轨道长期驻留空间站构型。',
    dimensions: '规划全构型跨度约 55m',
    isGhost: true,
    stage: 3,
    explodeOffset: [0, 4, 0],
    explodeOffsetVec: new THREE.Vector3(0, 4, 0),
    basePosition: new THREE.Vector3(0, 0, 0),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 0),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 4.2, 0),
  };

  return group;
}

/* ============================================================================
 * 2. 神舟载人飞船（长 9.0m，最大直径 2.8m，太阳翼跨度 10.4m）
 *    局部原点 = 前端对接环中心，船体沿局部 +Z 延伸至 z = +9.0m
 * ========================================================================== */
function createShenzhouPart(partId, displayName, launchDate, role, stage, explodeOffset, standalone = false) {
  const mats = createPartMaterialSet(partId, { hullTint: 0xf1f4f8, accentColor: 0xc22b2b });
  const group = new THREE.Group();
  group.name = partId;

  const orbitalSub = new THREE.Group();
  const reentrySub = new THREE.Group();
  const propulsionSub = new THREE.Group();

  // --- 轨道舱 (z: 0.0 -> 2.9) ---
  const dock = createDockingRing(0.64, mats);
  dock.position.z = 0.08;
  orbitalSub.add(dock);

  const orbCyl = new THREE.Mesh(createCylinderZ(1.14, 1.14, 2.35, 36), mats.hull);
  orbCyl.position.z = 1.65;
  orbitalSub.add(orbCyl);

  const orbFrontCap = new THREE.Mesh(new THREE.SphereGeometry(1.14, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.45), mats.hull);
  orbFrontCap.rotation.x = -Math.PI / 2;
  orbFrontCap.scale.set(1, 0.45, 1);
  orbFrontCap.position.z = 2.75;
  orbitalSub.add(orbFrontCap);

  const orbTrim = new THREE.Mesh(createCylinderZ(1.16, 1.16, 0.18, 36), mats.accent);
  orbTrim.position.z = 2.15;
  orbitalSub.add(orbTrim);

  // 轨道舱加强环、舷窗与交会雷达天线
  addCylinderHullDetails(orbitalSub, 'z', 0.55, 2.65, 1.14, mats, { ribCount: 1, conduits: 1, handrails: 2 });
  const orbWin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 18), mats.glass);
  orbWin.rotation.z = Math.PI / 2;
  orbWin.position.set(1.13, 0.24, 1.68);
  orbitalSub.add(orbWin);

  // --- 返回舱 (z: 2.9 -> 5.3) 钟形防热大底 ---
  const reentryCone = new THREE.Mesh(createCylinderZ(1.26, 1.08, 2.15, 36), mats.hull);
  reentryCone.position.z = 4.05;
  reentrySub.add(reentryCone);

  const reentryRim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.055, 10, 32), mats.thermalDark);
  reentryRim.position.z = 5.08;
  reentrySub.add(reentryRim);

  const reentryBottom = new THREE.Mesh(new THREE.SphereGeometry(1.26, 32, 18, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), mats.thermalDark);
  reentryBottom.rotation.x = Math.PI / 2;
  reentryBottom.scale.set(1, 0.42, 1);
  reentryBottom.position.z = 5.05;
  reentrySub.add(reentryBottom);

  const reentryWinFrame = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 10, 20), mats.metal);
  reentryWinFrame.rotation.y = Math.PI / 2;
  reentryWinFrame.position.set(1.15, 0.22, 4.0);
  reentrySub.add(reentryWinFrame);

  const reentryWin = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 18), mats.glass);
  reentryWin.rotation.z = Math.PI / 2;
  reentryWin.position.set(1.14, 0.22, 4.0);
  reentrySub.add(reentryWin);

  // --- 推进舱 (z: 5.3 -> 9.0) + 刚性双太阳翼 (10.4m) ---
  const propFront = new THREE.Mesh(createCylinderZ(1.38, 1.24, 0.65, 36), mats.metal);
  propFront.position.z = 5.62;
  propulsionSub.add(propFront);

  const propBody = new THREE.Mesh(createCylinderZ(1.42, 1.46, 2.55, 36), mats.hull);
  propBody.position.z = 7.2;
  propulsionSub.add(propBody);

  addCylinderHullDetails(propulsionSub, 'z', 5.95, 8.3, 1.43, mats, { ribCount: 2, conduits: 2, handrails: 0 });

  const radBand = new THREE.Mesh(createCylinderZ(1.46, 1.46, 0.72, 36), mats.thermalDark);
  radBand.position.z = 6.72;
  propulsionSub.add(radBand);

  // 4 组环绕姿控微喷口
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rcs = createRCSPod(mats);
    rcs.position.set(Math.cos(a) * 1.46, Math.sin(a) * 1.46, 8.1);
    rcs.rotation.z = a;
    propulsionSub.add(rcs);
  }

  const aftGold = new THREE.Mesh(createCylinderZ(1.42, 1.30, 0.45, 36), mats.goldFoil);
  aftGold.position.z = 8.6;
  propulsionSub.add(aftGold);

  // 4 台抛物面钟形主推进发动机
  const engines = createEngineCluster(4, 0.56, 0.24, 0.52, mats);
  engines.position.z = 8.75;
  propulsionSub.add(engines);

  const solarWings = createRigidSolarPair(mats, 4.75, 1.85, 4, false);
  solarWings.position.z = 7.45;
  propulsionSub.add(solarWings);

  group.add(orbitalSub, reentrySub, propulsionSub);

  if (standalone) {
    orbitalSub.position.z = -4.5;
    reentrySub.position.z = -4.5;
    propulsionSub.position.z = -4.5;
    group.userData.subExplodeTargets = [
      { obj: orbitalSub, baseZ: -4.5, offsetZ: -4.2 },
      { obj: reentrySub, baseZ: -4.5, offsetZ: 0.0 },
      { obj: propulsionSub, baseZ: -4.5, offsetZ: 4.5 },
    ];
  }

  group.userData = {
    id: partId,
    name: displayName,
    englishName: 'Shenzhou Crewed Spacecraft',
    launchDate,
    role,
    dimensions: '长约 9.0 m · 翼展 10.4 m · 重约 8 吨',
    stage,
    explodeOffset,
    explodeOffsetVec: new THREE.Vector3(...explodeOffset),
    basePosition: new THREE.Vector3(0, 0, 0),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 0),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 2.3, standalone ? 0 : 4.2),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 3. 天宫一号 / 天宫二号空间实验室（长 10.4m，最大直径 3.35m，翼展 18.4m）
 * ========================================================================== */
function createTiangongLabPart(partId, displayName, launchDate, role, accentColor, hasPayloadArm = false) {
  const mats = createPartMaterialSet(partId, { hullTint: 0xedf1f7, accentColor });
  const group = new THREE.Group();
  group.name = partId;

  const dock = createDockingRing(0.72, mats);
  dock.position.z = 5.12;
  group.add(dock);

  const frontCone = new THREE.Mesh(createCylinderZ(1.15, 1.675, 0.9, 40), mats.metal);
  frontCone.position.z = 4.55;
  group.add(frontCone);

  const labBody = new THREE.Mesh(createCylinderZ(1.675, 1.675, 5.0, 44), mats.hull);
  labBody.position.z = 1.6;
  group.add(labBody);

  addCylinderHullDetails(group, 'z', -0.7, 3.9, 1.675, mats, { ribCount: 2, conduits: 2, handrails: 4 });

  const trimBand = new THREE.Mesh(createCylinderZ(1.71, 1.71, 0.34, 44), mats.accent);
  trimBand.position.z = 2.9;
  group.add(trimBand);

  for (const side of [-1, 1]) {
    const winFrame = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.038, 10, 20), mats.metal);
    winFrame.rotation.y = Math.PI / 2;
    winFrame.position.set(side * 1.67, 0.25, 1.4);
    group.add(winFrame);

    const win = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 20), mats.glass);
    win.rotation.z = Math.PI / 2;
    win.position.set(side * 1.66, 0.25, 1.4);
    group.add(win);
  }

  const midCone = new THREE.Mesh(createCylinderZ(1.675, 1.42, 1.0, 40), mats.metal);
  midCone.position.z = -1.4;
  group.add(midCone);

  const resBody = new THREE.Mesh(createCylinderZ(1.42, 1.42, 3.1, 40), mats.hull);
  resBody.position.z = -3.45;
  group.add(resBody);

  const darkBand = new THREE.Mesh(createCylinderZ(1.45, 1.45, 0.8, 40), mats.thermalDark);
  darkBand.position.z = -3.4;
  group.add(darkBand);

  const aftCap = new THREE.Mesh(createCylinderZ(1.42, 1.25, 0.45, 36), mats.goldFoil);
  aftCap.position.z = -5.0;
  group.add(aftCap);

  const engines = createEngineCluster(2, 0.52, 0.27, 0.55, mats);
  engines.rotation.y = Math.PI;
  engines.position.z = -5.1;
  group.add(engines);

  const wings = createRigidSolarPair(mats, 8.2, 2.35, 5, false);
  wings.position.z = -3.2;
  group.add(wings);

  // 中继抛物面天线与支架
  const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 10), mats.metal);
  dishMast.position.set(0, 1.92, 2.2);
  group.add(dishMast);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 24, 1, true), mats.hull);
  dish.position.set(0, 2.25, 2.2);
  dish.rotation.x = Math.PI - 0.35;
  group.add(dish);

  if (hasPayloadArm) {
    const testArm = createRoboticArm(mats, 3.8);
    testArm.position.set(0, 1.68, 0.4);
    group.add(testArm);

    // 空间冷原子钟外部实验机箱
    const atomicClock = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.95), mats.goldFoil);
    atomicClock.position.set(0, -1.82, 0.8);
    group.add(atomicClock);
  }

  group.userData = {
    id: partId,
    name: displayName,
    englishName: hasPayloadArm ? 'Tiangong-2 Space Lab' : 'Tiangong-1 Target Spacecraft',
    launchDate,
    role,
    dimensions: '长约 10.4 m · 最大直径 3.35 m · 翼展 18.4 m',
    stage: 3,
    explodeOffset: [0, 0, -6.5],
    explodeOffsetVec: new THREE.Vector3(0, 0, -6.5),
    basePosition: new THREE.Vector3(0, 0, 0),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 0),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 2.8, 0.8),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 4. 天和核心舱（长 16.6m，最大直径 4.2m，精细五通节点舱与 10m 机械臂）
 * ========================================================================== */
function createTianheCorePart() {
  const partId = 'tianhe';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf4f7fc, accentColor: 0xc8232c });
  const group = new THREE.Group();
  group.name = partId;

  // --- 后向资源舱 (z: -8.3 -> -4.05, Ø4.2m) ---
  const aftDock = createDockingRing(0.76, mats);
  aftDock.rotation.y = Math.PI;
  aftDock.position.z = -8.22;
  group.add(aftDock);

  const aftCone = new THREE.Mesh(createCylinderZ(1.9, 1.05, 0.9, 40), mats.metal);
  aftCone.position.z = -7.75;
  group.add(aftCone);

  const resCabin = new THREE.Mesh(createCylinderZ(2.1, 2.1, 3.2, 44), mats.hull);
  resCabin.position.z = -5.65;
  group.add(resCabin);

  addCylinderHullDetails(group, 'z', -7.1, -4.2, 2.1, mats, { ribCount: 2, conduits: 2, handrails: 2 });

  const resGold = new THREE.Mesh(createCylinderZ(2.14, 2.14, 0.65, 44), mats.goldFoil);
  resGold.position.z = -6.75;
  group.add(resGold);

  // 天和核心舱双柔性太阳翼（翼展约 25.4m）
  const coreWingsPivot = new THREE.Group();
  coreWingsPivot.name = 'TianheSolarWings';
  coreWingsPivot.position.z = -5.6;
  coreWingsPivot.add(new THREE.Mesh(createCylinderX(0.58, 0.58, 1.6, 24), mats.metal));

  for (const dir of [-1, 1]) {
    const wing = new THREE.Group();
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.8, 12), mats.carbon);
    boom.rotation.z = Math.PI / 2;
    boom.position.x = dir * 1.1;
    wing.add(boom);

    const blanketLen = 10.6;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(blanketLen, 0.048, 3.6), mats.flexSolar);
    blanket.position.x = dir * (1.8 + blanketLen / 2);
    wing.add(blanket);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(blanketLen, 0.14, 0.22), mats.carbon);
    spine.position.x = dir * (1.8 + blanketLen / 2);
    wing.add(spine);

    for (let i = 1; i <= 4; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.74), mats.metal);
      rib.position.x = dir * (1.8 + (blanketLen * i) / 5);
      wing.add(rib);
    }

    wing.rotation.z = dir * THREE.MathUtils.degToRad(14);
    coreWingsPivot.add(wing);
  }
  group.add(coreWingsPivot);

  // --- 过渡锥段 + 小柱段 (z: -4.05 -> +0.35) ---
  const taperCone = new THREE.Mesh(createCylinderZ(2.1, 1.42, 1.8, 44), mats.metal);
  taperCone.position.z = -3.15;
  group.add(taperCone);

  const smallCol = new THREE.Mesh(createCylinderZ(1.42, 1.42, 2.8, 40), mats.hull);
  smallCol.position.z = -0.85;
  group.add(smallCol);

  addCylinderHullDetails(group, 'z', -2.1, 0.25, 1.42, mats, { ribCount: 1, conduits: 2, handrails: 4 });

  const cmsStripe = new THREE.Mesh(createCylinderZ(1.46, 1.46, 0.28, 40), mats.accent);
  cmsStripe.position.z = -0.6;
  group.add(cmsStripe);

  // --- 大柱段 (z: +0.35 -> +4.55, Ø4.2m) ---
  const bigExpand = new THREE.Mesh(createCylinderZ(1.42, 2.1, 1.05, 44), mats.hull);
  bigExpand.position.z = 0.875;
  group.add(bigExpand);

  const bigCol = new THREE.Mesh(createCylinderZ(2.1, 2.1, 3.2, 48), mats.hull);
  bigCol.position.z = 3.0;
  group.add(bigCol);

  addCylinderHullDetails(group, 'z', 1.5, 4.4, 2.1, mats, { ribCount: 2, conduits: 2, handrails: 4 });

  for (const side of [-1, 1]) {
    const portholeFrame = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 24), mats.metal);
    portholeFrame.rotation.y = Math.PI / 2;
    portholeFrame.position.set(side * 2.1, 0.35, 2.6);
    group.add(portholeFrame);

    const porthole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 20), mats.glass);
    porthole.rotation.z = Math.PI / 2;
    porthole.position.set(side * 2.08, 0.35, 2.6);
    group.add(porthole);

    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 2.25), mats.thermalDark);
    rad.position.set(side * 2.06, -0.65, 3.1);
    group.add(rad);
  }

  // --- 精细五通节点舱 (中心 z = +5.8m) ---
  const nodeCabin = createFivePortNodeCabin(mats);
  nodeCabin.position.z = 5.8;
  group.add(nodeCabin);

  // 中继通信抛物面天线（含背撑骨架与馈源杆）
  const relayMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 12), mats.metal);
  relayMast.position.set(0, 2.75, 2.8);
  group.add(relayMast);

  const relayDish = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.28, 28, 1, true), mats.hull);
  relayDish.position.set(0, 3.55, 2.8);
  relayDish.rotation.x = Math.PI - 0.35;
  group.add(relayDish);

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 10), mats.goldFoil);
  feedHorn.position.set(0, 3.72, 2.88);
  feedHorn.rotation.x = -0.35;
  group.add(feedHorn);

  // 天和 10 米级大机械臂
  const bigArm = createRoboticArm(mats, 7.0);
  bigArm.position.set(0.3, 2.15, 0.6);
  group.add(bigArm);

  group.userData = {
    id: partId,
    name: '天和核心舱',
    englishName: 'Tianhe Core Module',
    launchDate: '2021.4.29',
    role: '中国空间站的管理和控制中心，支持航天员长期驻留、五通交会对接与全站供配电。',
    dimensions: '长 16.6 m · 最大直径 4.2 m · 重约 22.5 吨',
    stage: 3,
    explodeOffset: [0, 0, 0],
    explodeOffsetVec: new THREE.Vector3(0, 0, 0),
    solarPivot: coreWingsPivot,
    basePosition: new THREE.Vector3(0, 0, 0),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 0),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 4.0, -1.5),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 5. 问天实验舱（长 17.9m，最大直径 4.2m，主要气闸舱，55m 柔性双太阳翼）
 * ========================================================================== */
function createWentianLabPart() {
  const partId = 'wentian';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf3f6fb, accentColor: 0x1d6fd6 });
  const group = new THREE.Group();
  group.name = partId;

  const dock = createDockingRing(0.76, mats);
  dock.rotation.y = -Math.PI / 2;
  dock.position.x = 0.08;
  group.add(dock);

  const dockAdapter = new THREE.Mesh(createCylinderX(1.15, 1.45, 0.9, 36), mats.metal);
  dockAdapter.position.x = 0.55;
  group.add(dockAdapter);

  const workCabin = new THREE.Mesh(createCylinderX(2.1, 2.1, 10.2, 48), mats.hull);
  workCabin.position.x = 6.1;
  group.add(workCabin);

  addCylinderHullDetails(group, 'x', 1.2, 10.9, 2.1, mats, { ribCount: 3, conduits: 2, handrails: 6 });

  const labStripe = new THREE.Mesh(createCylinderX(2.14, 2.14, 0.36, 48), mats.accent);
  labStripe.position.x = 3.2;
  group.add(labStripe);

  for (const side of [-1, 1]) {
    const rad = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 0.16), mats.thermalDark);
    rad.position.set(6.4, -0.45, side * 2.06);
    group.add(rad);
  }

  // --- 凸起式主气闸舱（对地方向 -Y，专用于航天员出舱 EVA） ---
  const airlockCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 2.0, 32), mats.hull);
  airlockCyl.position.set(8.6, -2.45, 0);
  group.add(airlockCyl);

  const airlockRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.06, 10, 28), mats.metal);
  airlockRing.rotation.x = Math.PI / 2;
  airlockRing.position.set(8.6, -2.5, 0);
  group.add(airlockRing);

  const airlockCap = new THREE.Mesh(new THREE.SphereGeometry(1.18, 28, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.metal);
  airlockCap.scale.set(1, 0.45, 1);
  airlockCap.position.set(8.6, -3.4, 0);
  group.add(airlockCap);

  const evaHatch = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 12, 24), mats.docking);
  evaHatch.rotation.x = Math.PI / 2;
  evaHatch.position.set(8.6, -3.86, 0);
  group.add(evaHatch);

  // 气闸舱外置脚限位器与生命科学暴露实验盒
  const bioExpBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.85), mats.goldFoil);
  bioExpBox.position.set(6.2, 2.35, -0.5);
  group.add(bioExpBox);

  // 问天 5 米小机械臂
  const smallArm = createRoboticArm(mats, 4.5);
  smallArm.position.set(3.4, 2.15, 0.35);
  group.add(smallArm);

  // --- 资源舱与尾段 (x: 11.2 -> 17.9) ---
  const resCone = new THREE.Mesh(createCylinderX(2.1, 1.45, 2.1, 40), mats.metal);
  resCone.position.x = 12.25;
  group.add(resCone);

  const resCyl = new THREE.Mesh(createCylinderX(1.45, 1.45, 4.2, 40), mats.hull);
  resCyl.position.x = 15.4;
  group.add(resCyl);

  addCylinderHullDetails(group, 'x', 13.4, 17.3, 1.45, mats, { ribCount: 1, conduits: 2, handrails: 0 });

  const resGold = new THREE.Mesh(createCylinderX(1.49, 1.49, 0.7, 40), mats.goldFoil);
  resGold.position.x = 13.85;
  group.add(resGold);

  const endCap = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.goldFoil);
  endCap.rotation.z = -Math.PI / 2;
  endCap.scale.set(0.42, 1, 1);
  endCap.position.x = 17.5;
  group.add(endCap);

  // 55 米双自由度大型柔性太阳翼
  const giantSolar = createLargeFlexibleSolarPair(mats, 27.2, 4.5);
  giantSolar.position.x = 16.45;
  group.add(giantSolar);

  group.userData = {
    id: partId,
    name: '问天实验舱',
    englishName: 'Wentian Lab Module',
    launchDate: '2022.7.24',
    role: '主要气闸舱与生命科学/生物技术实验平台，配备 55 米双自由度柔性太阳翼与 5 米小机械臂。',
    dimensions: '长 17.9 m · 直径 4.2 m · 太阳翼跨度约 55 m · 重约 23 吨',
    stage: 2,
    explodeOffset: [16, 0, 0],
    explodeOffsetVec: new THREE.Vector3(16, 0, 0),
    solarPivot: giantSolar,
    basePosition: new THREE.Vector3(1.45, 0, 5.8),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(1.45, 0, 5.8),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(9.0, 3.4, 0),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 6. 梦天实验舱（长 17.9m，货物气闸舱 + 展开式暴露实验平台，55m 柔性双太阳翼）
 * ========================================================================== */
function createMengtianLabPart() {
  const partId = 'mengtian';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf1f5fb, accentColor: 0xd99b26 });
  const group = new THREE.Group();
  group.name = partId;

  const dock = createDockingRing(0.76, mats);
  dock.rotation.y = Math.PI / 2;
  dock.position.x = -0.08;
  group.add(dock);

  const dockAdapter = new THREE.Mesh(createCylinderX(1.45, 1.15, 0.9, 36), mats.metal);
  dockAdapter.position.x = -0.55;
  group.add(dockAdapter);

  const workCabin = new THREE.Mesh(createCylinderX(2.1, 2.1, 8.0, 48), mats.hull);
  workCabin.position.x = -5.0;
  group.add(workCabin);

  addCylinderHullDetails(group, 'x', -8.8, -1.2, 2.1, mats, { ribCount: 3, conduits: 2, handrails: 4 });

  const labStripe = new THREE.Mesh(createCylinderX(2.14, 2.14, 0.38, 48), mats.accent);
  labStripe.position.x = -3.4;
  group.add(labStripe);

  // --- 货物气闸舱 + 舱外展开式暴露实验平台 (x: -9.0 -> -12.4) ---
  const payloadCabin = new THREE.Mesh(createCylinderX(2.1, 2.05, 3.2, 44), mats.metal);
  payloadCabin.position.x = -10.6;
  group.add(payloadCabin);

  // 方形货物气闸自动出舱口 + 滑轨机构
  const cargoHatch = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.48, 0.52), mats.docking);
  cargoHatch.position.set(-10.5, 0.1, 1.98);
  group.add(cargoHatch);

  const cargoHatchFrame = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.78, 0.22), mats.accent);
  cargoHatchFrame.position.set(-10.5, 0.1, 1.82);
  group.add(cargoHatchFrame);

  // 展开式暴露实验平台（含多模块科学载荷与转移机构臂）
  const expPlatform = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.65, 1.45), mats.metal);
  expPlatform.position.set(-10.5, -1.95, 1.15);
  group.add(expPlatform);

  for (const dx of [-0.82, 0, 0.82]) {
    const payloadBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.78), dx === 0 ? mats.goldFoil : mats.hull);
    payloadBox.position.set(-10.5 + dx, -2.0, 1.58);
    group.add(payloadBox);
  }

  // 微小卫星在轨释放器管口
  for (const dy of [-0.4, 0.4]) {
    const deployer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 14), mats.carbon);
    deployer.rotation.x = Math.PI / 2;
    deployer.position.set(-11.3, 1.15 + dy, 1.65);
    group.add(deployer);
  }

  // --- 资源舱与尾段 (x: -12.2 -> -17.9) ---
  const resCone = new THREE.Mesh(createCylinderX(1.45, 2.05, 1.8, 40), mats.metal);
  resCone.position.x = -13.1;
  group.add(resCone);

  const resCyl = new THREE.Mesh(createCylinderX(1.45, 1.45, 3.6, 40), mats.hull);
  resCyl.position.x = -15.8;
  group.add(resCyl);

  const resGold = new THREE.Mesh(createCylinderX(1.49, 1.49, 0.7, 40), mats.goldFoil);
  resGold.position.x = -14.4;
  group.add(resGold);

  const endCap = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.goldFoil);
  endCap.rotation.z = Math.PI / 2;
  endCap.scale.set(0.42, 1, 1);
  endCap.position.x = -17.6;
  group.add(endCap);

  const giantSolar = createLargeFlexibleSolarPair(mats, 27.2, 4.5);
  giantSolar.position.x = -16.45;
  group.add(giantSolar);

  group.userData = {
    id: partId,
    name: '梦天实验舱',
    englishName: 'Mengtian Lab Module',
    launchDate: '2022.10.31',
    role: '货物气闸舱与微重力科学研究平台，支持载荷自动进出舱、暴露实验及微小卫星在轨释放。',
    dimensions: '长 17.9 m · 直径 4.2 m · 太阳翼跨度约 55 m · 重约 23 吨',
    stage: 2,
    explodeOffset: [-16, 0, 0],
    explodeOffsetVec: new THREE.Vector3(-16, 0, 0),
    solarPivot: giantSolar,
    basePosition: new THREE.Vector3(-1.45, 0, 5.8),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(-1.45, 0, 5.8),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(-9.0, 3.4, 0),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 7. 天舟货运飞船（长 10.6m，最大直径 3.35m，太阳翼跨度 14.9m）
 * ========================================================================== */
function createTianzhouCargoPart() {
  const partId = 'tianzhou';
  const mats = createPartMaterialSet(partId, { hullTint: 0xedf1f6, accentColor: 0x0e7490 });
  const group = new THREE.Group();
  group.name = partId;

  const dock = createDockingRing(0.75, mats);
  dock.position.z = -0.08;
  group.add(dock);

  const frontCone = new THREE.Mesh(createCylinderZ(1.18, 1.675, 0.9, 40), mats.metal);
  frontCone.position.z = -0.65;
  group.add(frontCone);

  const cargoBody = new THREE.Mesh(createCylinderZ(1.675, 1.675, 4.7, 44), mats.hull);
  cargoBody.position.z = -3.45;
  group.add(cargoBody);

  addCylinderHullDetails(group, 'z', -5.6, -1.2, 1.675, mats, { ribCount: 2, conduits: 2, handrails: 2 });

  const tzStripe = new THREE.Mesh(createCylinderZ(1.71, 1.71, 0.34, 44), mats.accent);
  tzStripe.position.z = -2.2;
  group.add(tzStripe);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 2.8), mats.thermalDark);
    panel.position.set(Math.cos(angle) * 1.66, Math.sin(angle) * 1.66, -3.8);
    panel.rotation.z = angle + Math.PI / 2;
    group.add(panel);
  }

  const midCone = new THREE.Mesh(createCylinderZ(1.675, 1.4, 0.9, 40), mats.metal);
  midCone.position.z = -6.25;
  group.add(midCone);

  const propBody = new THREE.Mesh(createCylinderZ(1.4, 1.4, 3.0, 40), mats.hull);
  propBody.position.z = -8.2;
  group.add(propBody);

  const propBand = new THREE.Mesh(createCylinderZ(1.43, 1.43, 0.78, 40), mats.thermalDark);
  propBand.position.z = -8.1;
  group.add(propBand);

  const aftGold = new THREE.Mesh(createCylinderZ(1.4, 1.28, 0.48, 36), mats.goldFoil);
  aftGold.position.z = -9.85;
  group.add(aftGold);

  const engines = createEngineCluster(4, 0.56, 0.24, 0.56, mats);
  engines.rotation.y = Math.PI;
  engines.position.z = -9.95;
  group.add(engines);

  const wings = createRigidSolarPair(mats, 6.45, 2.25, 5, true);
  wings.position.z = -7.8;
  group.add(wings);

  group.userData = {
    id: partId,
    name: '天舟货运飞船',
    englishName: 'Tianzhou Cargo Spacecraft',
    launchDate: '2021.5.29 (天舟二号起)',
    role: '全密封货运飞船，负责推进剂在轨补加、航天员物资补给与空间站废弃物离轨销毁。',
    dimensions: '长 10.6 m · 最大直径 3.35 m · 翼展 14.9 m · 上行载货 6.8 吨',
    stage: 1,
    explodeOffset: [0, 0, -15.5],
    explodeOffsetVec: new THREE.Vector3(0, 0, -15.5),
    basePosition: new THREE.Vector3(0, 0, -8.3),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, -8.3),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 2.5, -5.0),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 8. 【2026–2035】新一代“梦舟”载人飞船（长 8.8m，返回舱 Ø4.5m，两舱可重复使用构型）
 *    局部原点 = 前端对接环，船体沿局部 +Z 延伸至 z = +8.8m
 * ========================================================================== */
function createMengzhouPart() {
  const partId = 'mengzhou';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf5f8fd, accentColor: 0x0284c7 });
  const group = new THREE.Group();
  group.name = partId;

  // 前向对接环 (z = 0)
  const dock = createDockingRing(0.75, mats);
  dock.position.z = 0.08;
  group.add(dock);

  // 前段对接过渡颈段
  const noseCone = new THREE.Mesh(createCylinderZ(1.05, 1.55, 0.9, 36), mats.metal);
  noseCone.position.z = 0.6;
  group.add(noseCone);

  // --- 大尺寸钝头锥形返回舱 (z: 1.05 -> 4.35, 最大直径 4.5m) ---
  const capsule = new THREE.Mesh(createCylinderZ(2.22, 1.52, 3.15, 48), mats.hull);
  capsule.position.z = 2.65;
  group.add(capsule);

  addCylinderHullDetails(group, 'z', 1.3, 4.0, 1.92, mats, { ribCount: 1, conduits: 2, handrails: 0 });

  // 大面积舷窗组（梦舟标志性双大舷窗）
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 22), mats.glass);
    win.rotation.z = Math.PI / 2;
    win.position.set(sx * 1.84, 0.35, 2.6);
    group.add(win);
  }

  // 新一代航天蓝特征腰带
  const mzStripe = new THREE.Mesh(createCylinderZ(2.14, 2.02, 0.28, 48), mats.accent);
  mzStripe.position.z = 3.55;
  group.add(mzStripe);

  // 黑色碳基防热大底罩
  const heatShield = new THREE.Mesh(new THREE.SphereGeometry(2.22, 36, 18, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42), mats.thermalDark);
  heatShield.rotation.x = Math.PI / 2;
  heatShield.scale.set(1, 0.26, 1);
  heatShield.position.z = 4.18;
  group.add(heatShield);

  // --- 现代大推力服务舱 (z: 4.35 -> 8.2, Ø3.8m) ---
  const serviceBody = new THREE.Mesh(createCylinderZ(1.92, 1.92, 3.75, 44), mats.metal);
  serviceBody.position.z = 6.2;
  group.add(serviceBody);

  addCylinderHullDetails(group, 'z', 4.6, 7.8, 1.92, mats, { ribCount: 2, conduits: 2, handrails: 0 });

  // 蓝色散热辐射带与尾部金箔包覆
  const rad = new THREE.Mesh(createCylinderZ(1.95, 1.95, 0.8, 44), mats.thermalDark);
  rad.position.z = 5.4;
  group.add(rad);

  const aftGold = new THREE.Mesh(createCylinderZ(1.92, 1.68, 0.55, 36), mats.goldFoil);
  aftGold.position.z = 8.15;
  group.add(aftGold);

  const engines = createEngineCluster(4, 0.72, 0.30, 0.62, mats);
  engines.position.z = 8.25;
  group.add(engines);

  // 新一代大面积太阳翼（翼展约 13.6m）
  const wings = createRigidSolarPair(mats, 5.8, 2.5, 5, false);
  wings.position.z = 6.5;
  group.add(wings);

  group.userData = {
    id: partId,
    name: '梦舟载人飞船（新一代）',
    englishName: 'Mengzhou Next-Gen Crewed Spacecraft',
    launchDate: '规划 2026–2027 首访',
    role: '中国新一代可重复使用两舱载人飞船，采用大尺寸返回舱与模块化服务舱，兼顾空间站轮换与深空载人任务。',
    dimensions: '长约 8.8 m · 返回舱直径 4.5 m · 翼展 13.6 m',
    isFuture: true,
    stage: 1,
    explodeOffset: [0, 0, 15.5],
    explodeOffsetVec: new THREE.Vector3(0, 0, 15.5),
    basePosition: new THREE.Vector3(0, 0, 7.25),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 7.25),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 2.8, 4.2),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 9. 【2026–2035】新一代“轻舟”货运飞船（长 7.2m，一体化单舱设计，27m³ 货舱）
 *    局部原点 = 前端对接环，船体沿局部 -Z 延伸至 z = -7.2m（停靠后向端口）
 * ========================================================================== */
function createQingzhouPart() {
  const partId = 'qingzhou';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf4f7fb, accentColor: 0x10b981 });
  const group = new THREE.Group();
  group.name = partId;

  const dock = createDockingRing(0.72, mats);
  dock.position.z = -0.08;
  group.add(dock);

  const nose = new THREE.Mesh(createCylinderZ(1.15, 1.58, 0.75, 36), mats.metal);
  nose.position.z = -0.5;
  group.add(nose);

  // 一体化紧凑单舱加压货舱 (z: -0.88 -> -5.5, Ø3.16m)
  const mainBody = new THREE.Mesh(createCylinderZ(1.58, 1.58, 4.6, 40), mats.hull);
  mainBody.position.z = -3.18;
  group.add(mainBody);

  addCylinderHullDetails(group, 'z', -5.3, -1.0, 1.58, mats, { ribCount: 2, conduits: 2, handrails: 2 });

  // 翠绿/青色新一代商业航天涂装条带 + 光学敏感器暗带
  const qzStripe = new THREE.Mesh(createCylinderZ(1.62, 1.62, 0.42, 40), mats.accent);
  qzStripe.position.z = -1.85;
  group.add(qzStripe);

  const sensorBand = new THREE.Mesh(createCylinderZ(1.61, 1.61, 0.52, 40), mats.thermalDark);
  sensorBand.position.z = -4.55;
  group.add(sensorBand);

  // 紧凑尾部推进裙段 + 4 台钟形推进喷管
  const aftSkirt = new THREE.Mesh(createCylinderZ(1.58, 1.25, 0.95, 36), mats.goldFoil);
  aftSkirt.position.z = -5.95;
  group.add(aftSkirt);

  const engines = createEngineCluster(4, 0.52, 0.22, 0.48, mats);
  engines.rotation.y = Math.PI;
  engines.position.z = -6.35;
  group.add(engines);

  // 轻量化大面积太阳翼（翼展约 12.6m）
  const wings = createRigidSolarPair(mats, 5.4, 2.1, 4, true);
  wings.position.z = -3.8;
  group.add(wings);

  group.userData = {
    id: partId,
    name: '轻舟货运飞船（新一代）',
    englishName: 'Qingzhou Cargo Spacecraft',
    launchDate: '规划 2026–2027 首飞',
    role: '中国科学院抓总研制的新一代低成本、高应变一体化货运飞船，提供 27m³ 货舱与约 2 吨快速冷链/物资补给。',
    dimensions: '长 7.2 m · 直径 3.2 m · 翼展 12.6 m · 货舱 27 m³',
    isFuture: true,
    stage: 1,
    explodeOffset: [0, 0, -15.5],
    explodeOffsetVec: new THREE.Vector3(0, 0, -15.5),
    basePosition: new THREE.Vector3(0, 0, -8.3),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, -8.3),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 2.5, -3.5),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 10. 【2026–2035】巡天空间望远镜 CSST（2 米级镀金主镜，可共轨伴飞或停靠维护）
 *     局部原点 = 尾部维护对接环 (z = 0)；光学镜筒朝向 +Z（主镜面朝 +Z 观测深空）
 *     - 停靠扩展核心舱前向维护口 (z = +18.4)：basePosition=(0, 0, 18.4), rot=(0,0,0)
 *     - 共轨伴飞模式：停泊于空间站侧前上方 (24, 11, 24)，优雅倾角展现 2m 金色主镜！
 * ========================================================================== */
function createXuntianTelescopePart() {
  const partId = 'xuntian';
  const mats = createPartMaterialSet(partId, { hullTint: 0xeef3fa, accentColor: 0xf59e0b });
  const group = new THREE.Group();
  group.name = partId;

  // 尾部在轨维护对接环 (z = 0)
  const dock = createDockingRing(0.72, mats);
  dock.rotation.y = Math.PI;
  dock.position.z = 0.08;
  group.add(dock);

  // --- 巡天平台 / 服务舱段 (z: 0.6 -> 6.4) ---
  const busAdapter = new THREE.Mesh(createCylinderZ(1.15, 1.85, 1.0, 36), mats.metal);
  busAdapter.position.z = 0.75;
  group.add(busAdapter);

  const serviceBus = new THREE.Mesh(createCylinderZ(1.95, 1.95, 4.4, 8), mats.hull);
  serviceBus.rotation.z = Math.PI / 8; // 八边形精密卫星平台构型！
  serviceBus.position.z = 3.4;
  group.add(serviceBus);

  addCylinderHullDetails(group, 'z', 1.5, 5.4, 1.88, mats, { ribCount: 2, conduits: 2, handrails: 4 });

  const busGold = new THREE.Mesh(createCylinderZ(1.97, 1.97, 0.55, 8), mats.goldFoil);
  busGold.rotation.z = Math.PI / 8;
  busGold.position.z = 2.0;
  group.add(busGold);

  // Ka 波段高速科学数据回传高增益抛物面天线
  const kaMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 10), mats.metal);
  kaMast.position.set(0, 2.35, 3.2);
  group.add(kaMast);

  const kaDish = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.34, 28, 1, true), mats.hull);
  kaDish.position.set(0, 3.15, 3.2);
  kaDish.rotation.x = Math.PI - 0.45;
  group.add(kaDish);

  // --- 巡天光学设施主光机与多波段后端仪器舱 (z: 5.6 -> 14.2) ---
  const instBay = new THREE.Mesh(createCylinderZ(2.15, 1.95, 3.4, 36), mats.metal);
  instBay.position.z = 7.3;
  group.add(instBay);

  // 外层遮光罩主镜筒（前端略外扩，带多道消杂光环）
  const baffleTube = new THREE.Mesh(createCylinderZ(2.22, 2.15, 5.2, 44), mats.hull);
  baffleTube.position.z = 11.4;
  group.add(baffleTube);

  // 遮光罩内部消光黑筒
  const innerDark = new THREE.Mesh(createCylinderZ(2.08, 2.02, 4.9, 36, 1, true), mats.carbon);
  innerDark.position.z = 11.55;
  group.add(innerDark);

  // 标志性琥珀金/深灰遮光罩前缘护圈与可开合防尘盖
  const apertureRing = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.14, 14, 44), mats.accent);
  apertureRing.position.z = 14.0;
  group.add(apertureRing);

  // 2 米级镀金高反主镜（位于镜筒深处，视角斜看可见璀璨金光！）
  const primaryMirror = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.98, 0.18, 44), mats.mirrorOptic);
  primaryMirror.rotation.x = Math.PI / 2;
  primaryMirror.position.z = 9.75;
  group.add(primaryMirror);

  // 主镜中心遮光副镜锥
  const primaryHole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.35, 24), mats.carbon);
  primaryHole.rotation.x = Math.PI / 2;
  primaryHole.position.z = 9.95;
  group.add(primaryHole);

  // 副镜及其四翼碳纤维十字支撑支架（Spider Vanes）
  const secondaryMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.25, 20), mats.docking);
  secondaryMirror.rotation.x = Math.PI / 2;
  secondaryMirror.position.z = 13.0;
  group.add(secondaryMirror);

  for (let i = 0; i < 4; i++) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.02, 0.22), mats.carbon);
    const a = (i * Math.PI) / 2;
    vane.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 13.0);
    vane.rotation.z = a + Math.PI / 2;
    group.add(vane);
  }

  // 巡天 22 米大型双太阳翼（安装于服务平台两侧）
  const wings = createRigidSolarPair(mats, 9.5, 2.75, 6, false);
  wings.position.z = 3.6;
  group.add(wings);

  group.userData = {
    id: partId,
    name: '巡天空间望远镜 (CSST)',
    englishName: 'China Space Station Telescope (Xuntian)',
    launchDate: '规划 2026–2027 共轨运行',
    role: '2 米口径旗舰级广域巡天空间望远镜，视场约为哈勃 300 倍；平时与空间站共轨飞行，必要时主动停靠空间站接受在轨维护与补加。',
    dimensions: '全长约 14.5 m · 主镜口径 2 m · 翼展 22 m',
    isFuture: true,
    stage: 1,
    explodeOffset: [0, 11, 14],
    explodeOffsetVec: new THREE.Vector3(0, 11, 14),
    solarPivot: wings,
    basePosition: new THREE.Vector3(24, 11, 22),
    baseRotation: new THREE.Euler(-0.25, -0.55, 0),
    targetBasePosition: new THREE.Vector3(24, 11, 22),
    targetBaseRotation: new THREE.Euler(-0.25, -0.55, 0),
    labelAnchor: new THREE.Vector3(0, 3.5, 9.0),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 11. 【2028–2035】扩展核心舱 / 多功能节点舱（长 15.4m，太阳翼 38m）
 *     局部原点 = 后向对接环 (z = 0)，与天和前向端口 (z = +7.25) 对接，
 *     整体沿 +Z 延伸形成“十”字构型；其前向新五通节点舱位于 local z = +9.6
 *     （空间站世界坐标 z = +16.85），供左右扩展实验舱对接构成六舱“干”字构型！
 * ========================================================================== */
function createCoreExtensionPart() {
  const partId = 'coreExtension';
  const mats = createPartMaterialSet(partId, { hullTint: 0xf4f8ff, accentColor: 0x0ea5e9 });
  const group = new THREE.Group();
  group.name = partId;

  // 后向对接环 (z = 0)
  const aftDock = createDockingRing(0.76, mats);
  aftDock.rotation.y = Math.PI;
  aftDock.position.z = 0.08;
  group.add(aftDock);

  const aftCone = new THREE.Mesh(createCylinderZ(1.4, 1.05, 0.85, 36), mats.metal);
  aftCone.position.z = 0.5;
  group.add(aftCone);

  // 多功能扩展加压主舱 (z: 0.9 -> 8.1, Ø4.2m)
  const mainCabin = new THREE.Mesh(createCylinderZ(2.1, 2.1, 7.2, 48), mats.hull);
  mainCabin.position.z = 4.5;
  group.add(mainCabin);

  addCylinderHullDetails(group, 'z', 1.2, 7.8, 2.1, mats, { ribCount: 3, conduits: 2, handrails: 6 });

  // 天青色下一代扩展舱标识带
  const extStripe = new THREE.Mesh(createCylinderZ(2.14, 2.14, 0.42, 48), mats.accent);
  extStripe.position.z = 3.2;
  group.add(extStripe);

  // 两侧对称全景太空穹顶观察窗（Cupola 风格）
  for (const side of [-1, 1]) {
    const cupolaFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 0.36, 8), mats.metal);
    cupolaFrame.rotation.z = Math.PI / 2;
    cupolaFrame.position.set(side * 2.15, 0.35, 5.2);
    group.add(cupolaFrame);

    const cupolaGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.40, 8), mats.glass);
    cupolaGlass.rotation.z = Math.PI / 2;
    cupolaGlass.position.set(side * 2.18, 0.35, 5.2);
    group.add(cupolaGlass);

    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 2.6), mats.thermalDark);
    rad.position.set(side * 2.06, -0.7, 3.8);
    group.add(rad);
  }

  // --- 过渡段与资源供电段 (z: 8.1 -> 12.2) ---
  const resCone = new THREE.Mesh(createCylinderZ(2.1, 1.55, 1.3, 40), mats.metal);
  resCone.position.z = 8.75;
  group.add(resCone);

  const resCyl = new THREE.Mesh(createCylinderZ(1.55, 1.55, 2.2, 40), mats.hull);
  resCyl.position.z = 10.5;
  group.add(resCyl);

  // 连接资源舱与前置扩展节点舱的加压过渡通道
  const nodeTunnel = new THREE.Mesh(createCylinderZ(1.36, 1.36, 1.3, 36), mats.metal);
  nodeTunnel.position.z = 11.95;
  group.add(nodeTunnel);

  const resGold = new THREE.Mesh(createCylinderZ(1.58, 1.58, 0.65, 40), mats.goldFoil);
  resGold.position.z = 10.0;
  group.add(resGold);

  // 新一代高位桁架式 38 米双自由度柔性太阳翼（安装于 y=+4.4m，与问天/梦天 55m 翼拥有充足垂向安全净空）
  const solarTrussMast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 3.8, 16), mats.metal);
  solarTrussMast.position.set(0, 2.6, 10.5);
  group.add(solarTrussMast);

  const extSolar = createLargeFlexibleSolarPair(mats, 19.0, 4.2);
  extSolar.position.set(0, 4.4, 10.5);
  group.add(extSolar);

  // --- 前置第二代五通多功能扩展节点舱 (local z = +13.8, 空间站世界坐标 z = +21.05) ---
  // 全部 5 个方向对接口（前向巡天/梦舟、左/右扩展实验舱、径向/天顶）均 100% 无遮挡开放！
  const extNode = createFivePortNodeCabin(mats);
  extNode.position.z = 13.8;
  group.add(extNode);

  group.userData = {
    id: partId,
    name: '扩展核心舱（多功能节点舱）',
    englishName: 'Core Extension & Multi-Port Node Module',
    launchDate: '规划 2028–2030 扩容',
    role: '对接于天和核心舱前向对接口，将空间站由“T”字升级为“十”字构型，末端新增五通节点舱，为六舱扩展及巡天望远镜在轨维护提供枢纽。',
    dimensions: '长 15.4 m · 直径 4.2 m · 高位柔性太阳翼跨度 38 m',
    isFuture: true,
    stage: 2,
    explodeOffset: [0, 0, 14.5],
    explodeOffsetVec: new THREE.Vector3(0, 0, 14.5),
    solarPivot: extSolar,
    basePosition: new THREE.Vector3(0, 0, 7.25),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(0, 0, 7.25),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(0, 5.4, 10.5),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 12. 【2030–2035】扩展实验舱 I / II（各长 18.2m，外掠 46m 柔性太阳翼）
 *     分别对接于扩展核心舱节点舱（station z = +16.85）的左舷 (+X) 与右舷 (-X)，
 *     构成标志性的六舱 180 吨级“干”字太空母港构型！
 * ========================================================================== */
function createExpansionLabPart(partId, sideSign, displayName, englishName, role, accentColor) {
  const mats = createPartMaterialSet(partId, { hullTint: 0xf3f7fd, accentColor });
  const group = new THREE.Group();
  group.name = partId;

  // 对接环 (x = 0)
  const dock = createDockingRing(0.76, mats);
  dock.rotation.y = -sideSign * (Math.PI / 2);
  dock.position.x = sideSign * 0.08;
  group.add(dock);

  const adapter = new THREE.Mesh(
    createCylinderX(sideSign > 0 ? 1.45 : 1.15, sideSign > 0 ? 1.15 : 1.45, 0.9, 36),
    mats.metal
  );
  adapter.position.x = sideSign * 0.55;
  group.add(adapter);

  // 主加压科研与在轨制造实验舱 (x: 1.0 -> 11.4, Ø4.2m)
  const workCabin = new THREE.Mesh(createCylinderX(2.1, 2.1, 10.4, 48), mats.hull);
  workCabin.position.x = sideSign * 6.2;
  group.add(workCabin);

  addCylinderHullDetails(group, 'x', sideSign > 0 ? 1.2 : -11.0, sideSign > 0 ? 11.0 : -1.2, 2.1, mats, {
    ribCount: 3,
    conduits: 2,
    handrails: 6,
  });

  const stripe = new THREE.Mesh(createCylinderX(2.14, 2.14, 0.42, 48), mats.accent);
  stripe.position.x = sideSign * 3.6;
  group.add(stripe);

  // 第二代多功能气闸/高微重力隔离实验隔舱 + 舱外大型挂载平台
  const extAirlock = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.38, 1.8, 32), mats.metal);
  extAirlock.position.set(sideSign * 9.5, -2.3, 0);
  group.add(extAirlock);

  const extPlatform = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 2.2), mats.metal);
  extPlatform.position.set(sideSign * 6.4, 2.45, 0);
  group.add(extPlatform);

  for (const dx of [-0.95, 0, 0.95]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 1.5), dx === 0 ? mats.goldFoil : mats.hull);
    rack.position.set(sideSign * 6.4 + dx, 3.2, 0);
    group.add(rack);
  }

  // 资源舱与尾段 (x: 11.4 -> 18.2)
  const resCone = new THREE.Mesh(
    createCylinderX(sideSign > 0 ? 1.45 : 2.1, sideSign > 0 ? 2.1 : 1.45, 1.8, 40),
    mats.metal
  );
  resCone.position.x = sideSign * 12.3;
  group.add(resCone);

  const resCyl = new THREE.Mesh(createCylinderX(1.48, 1.48, 4.6, 40), mats.hull);
  resCyl.position.x = sideSign * 15.5;
  group.add(resCyl);

  const resGold = new THREE.Mesh(createCylinderX(1.52, 1.52, 0.72, 40), mats.goldFoil);
  resGold.position.x = sideSign * 14.0;
  group.add(resGold);

  const endCap = new THREE.Mesh(new THREE.SphereGeometry(1.48, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.goldFoil);
  endCap.rotation.z = -sideSign * (Math.PI / 2);
  endCap.scale.set(0.42, 1, 1);
  endCap.position.x = sideSign * 17.8;
  group.add(endCap);

  // 外掠 V 型大型柔性太阳翼（向外侧 ±X 展开 46m，与问天/梦天 55m 翼零干涉！）
  const outwardSolar = createOutwardFlexibleSolarPair(mats, sideSign, 23.5, 4.6);
  outwardSolar.position.x = sideSign * 16.6;
  group.add(outwardSolar);

  group.userData = {
    id: partId,
    name: displayName,
    englishName,
    launchDate: '规划 2030–2035 远期扩展',
    role,
    dimensions: '长 18.2 m · 直径 4.2 m · 外掠太阳翼跨度 46 m · 重约 25 吨',
    isFuture: true,
    stage: 2,
    explodeOffset: [sideSign * 16.5, 0, 0],
    explodeOffsetVec: new THREE.Vector3(sideSign * 16.5, 0, 0),
    solarPivot: outwardSolar,
    basePosition: new THREE.Vector3(sideSign * 1.45, 0, 21.05),
    baseRotation: new THREE.Euler(0, 0, 0),
    targetBasePosition: new THREE.Vector3(sideSign * 1.45, 0, 21.05),
    targetBaseRotation: new THREE.Euler(0, 0, 0),
    labelAnchor: new THREE.Vector3(sideSign * 11.5, 4.8, 0),
  };

  finalizePartGroup(group, partId);
  loadExternalGLBIfPresent(group, partId);
  return group;
}

/* ============================================================================
 * 构建中国空间站全历史 + 2035 远景规划完整部件库（15 个独立 Group）
 * ========================================================================== */
export function buildAllStationParts() {
  const stationRoot = new THREE.Group();
  stationRoot.name = 'ChinaSpaceStationRoot';

  const parts = {
    // --- 1992–2025 历史演进与“T”字基本构型 ---
    blueprintGhost: createBlueprintGhostPart(),
    shenzhouSolo: createShenzhouPart(
      'shenzhouSolo',
      '神舟载人飞船',
      '1999.11.20 (神舟一号首飞)',
      '中国载人航天第一步成果：突破天地往返、航天员出舱活动与空间交会对接关键技术。',
      1,
      [0, 0, 0],
      true
    ),
    tiangong1: createTiangongLabPart(
      'tiangong1',
      '天宫一号目标飞行器',
      '2011.9.29',
      '中国首个自主研制的载人空间试验平台，先后与神舟八号、九号、十号完成空间交会对接。',
      0xc8232c,
      false
    ),
    tiangong2: createTiangongLabPart(
      'tiangong2',
      '天宫二号空间实验室',
      '2016.9.15',
      '中国首个真正意义上的空间实验室，完成航天员 33 天中期驻留、在轨推进剂补加与机械臂试验。',
      0x1d4ed8,
      true
    ),
    tianhe: createTianheCorePart(),
    wentian: createWentianLabPart(),
    mengtian: createMengtianLabPart(),
    shenzhouForward: createShenzhouPart(
      'shenzhouForward',
      '神舟载人飞船（前向端口）',
      '2021.6.17 (神舟十二号起)',
      '对接于天和核心舱节点舱前向轴向端口，承担航天员天地往返与乘组轮换任务。',
      1,
      [0, 0, 14.5],
      false
    ),
    shenzhouNadir: createShenzhouPart(
      'shenzhouNadir',
      '神舟载人飞船（径向端口）',
      '2022.6.5 (神舟十四号径向首驳)',
      '对接于天和核心舱节点舱径向对地端口（-Y），实现六飞行器“三舱三船”最大构型及在轨乘组交接。',
      1,
      [0, -13.5, 0],
      false
    ),
    tianzhou: createTianzhouCargoPart(),

    // --- 2026–2035 官方规划未来扩展构型 ---
    mengzhou: createMengzhouPart(),
    qingzhou: createQingzhouPart(),
    xuntian: createXuntianTelescopePart(),
    coreExtension: createCoreExtensionPart(),
    expLabPort: createExpansionLabPart(
      'expLabPort',
      1,
      '扩展实验舱 I（在轨制造与服务）',
      'Expansion Lab Module I',
      '规划于 2030–2035 年对接于扩展节点舱左舷，搭载高精度空间在轨制造、新材料加工与大型舱外载荷平台。',
      0x06b6d4
    ),
    expLabStbd: createExpansionLabPart(
      'expLabStbd',
      -1,
      '扩展实验舱 II（深空生态与探测）',
      'Expansion Lab Module II',
      '规划于 2030–2035 年对接于扩展节点舱右舷，配备受控生态生命保障实验舱与深空探测中继通信枢纽，构成 180 吨级六舱母港。',
      0x6366f1
    ),
  };

  for (const part of Object.values(parts)) {
    stationRoot.add(part);
  }

  return { stationRoot, parts };
}
