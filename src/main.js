/**
 * 中国空间站演化史 3D 交互场景主入口
 * --------------------------------------------------------------------------
 * 职责：
 * 1. 初始化 Three.js WebGLRenderer、Scene、PerspectiveCamera 与 OrbitControls
 * 2. 构建物理感轨道光照（强侧向太阳主光 + 地球蓝色反照光 + 轨道环境反射贴图）
 * 3. 实例化地球/云层/大气/星空环境 (src/earth.js)、空间站舱段库 (src/station/parts.js)
 * 4. 协调完全解耦的 TimelineController 与 ExplodeController，实现时间轴演化与爆炸视图共存
 * 5. 处理射线检测（Hover / 点击选中高亮）与平滑相机视角切换
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createEarthAndSpace } from './earth.js';
import { buildAllStationParts } from './station/parts.js';
import { setPartHighlight } from './station/materials.js';
import { TimelineController } from './station/timeline.js';
import { ExplodeController } from './station/explode.js';
import { HudController } from './ui/hud.js';

/** 相机视角预设配置（适配 1992–2035 六舱大跨度构型） */
const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(56, 28, 66),
    target: new THREE.Vector3(0, 1.0, 9.0),
  },
  top: {
    pos: new THREE.Vector3(2, 84, 16),
    target: new THREE.Vector3(0, 0, 10.0),
  },
  side: {
    pos: new THREE.Vector3(58, 7, 10),
    target: new THREE.Vector3(0, 1.0, 9.0),
  },
  closeup: {
    pos: new THREE.Vector3(14.5, 7.5, 18.0),
    target: new THREE.Vector3(0, 0.2, 5.8),
  },
};

/**
 * 构建轨道环境反射贴图（天顶深空 + 下方地球蔚蓝反照 + 侧向太阳高光），
 * 让空间站金属对接环、金箔隔热层与柔性太阳翼具备逼真太空金属质感。
 */
function buildOrbitalEnvironment(renderer, sunDir) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030712);

  // 下方地球蔚蓝反照柔光半球
  const earthBounce = new THREE.Mesh(
    new THREE.SphereGeometry(18, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.BackSide })
  );
  earthBounce.position.set(0, -14, 0);
  envScene.add(earthBounce);

  // 侧向太阳高光反射面板
  const sunPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff7e6, side: THREE.DoubleSide })
  );
  sunPanel.position.copy(sunDir).multiplyScalar(16);
  sunPanel.lookAt(0, 0, 0);
  envScene.add(sunPanel);

  // 柔和青白补光条，勾勒暗部金属轮廓
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  rimPanel.position.set(-14, 6, -12);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

function initApp() {
  const container = document.getElementById('canvas-container');

  // 1. 渲染器配置（ACES 电影级色调映射 + 抗锯齿 + 高分屏适配）
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // 2. 场景与相机
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 1600);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  // 3. 轨道控制器（支持阻尼旋转、缩放与平移）
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 10;
  controls.maxDistance = 220;
  controls.target.copy(CAMERA_PRESETS.overview.target);
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.42;
  controls.update();

  // 4. 太阳光照系统（模拟太空强侧向太阳直射光，支持实时调节照射角度）
  const sunDirection = new THREE.Vector3();
  const updateSunDirection = (angleDeg) => {
    const rad = THREE.MathUtils.degToRad(angleDeg);
    sunDirection.set(Math.cos(rad) * 0.92, 0.36, Math.sin(rad) * 0.92).normalize();
    sunLight.position.copy(sunDirection).multiplyScalar(160);
    if (spaceEnv && spaceEnv.setSunDirection) {
      spaceEnv.setSunDirection(sunDirection);
    }
  };
  const sunLight = new THREE.DirectionalLight(0xfff6e8, 3.35);
  scene.add(sunLight);

  // 地球蔚蓝反照光（从 -Y 向上映射到空间站腹面与暗部，还原真实 400km 近地轨道光学特征）
  const earthShineLight = new THREE.HemisphereLight(0x0b1730, 0x2a76d8, 0.85);
  scene.add(earthShineLight);

  // 极微弱背面轮廓补光，防止背阴面完全死黑丢失几何结构
  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.48);
  rimLight.position.set(-80, 25, -60);
  scene.add(rimLight);

  // 轨道金属环境反射贴图
  scene.environment = buildOrbitalEnvironment(renderer, sunDirection);

  // 5. 地球、云层、大气层辉光与深空星场
  const spaceEnv = createEarthAndSpace(sunDirection);
  scene.add(spaceEnv.group);
  updateSunDirection(28);

  // 6. 构建中国空间站全系列舱段与时间轴/爆炸视图控制器
  const { stationRoot, parts } = buildAllStationParts();
  scene.add(stationRoot);

  const timelineCtrl = new TimelineController(parts);
  const explodeCtrl = new ExplodeController();

  // 7. 相机平滑过渡状态
  let cameraTransition = null;
  const flyTo = (targetPos, targetLookAt, duration = 0.85) => {
    cameraTransition = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: targetPos.clone(),
      endTarget: targetLookAt.clone(),
      elapsed: 0,
      duration,
    };
  };

  // 用户手动拖拽相机时立即取消自动飞行过渡
  controls.addEventListener('start', () => {
    cameraTransition = null;
  });

  // 8. 交互选中与 Hover 独立高亮状态
  let selectedPartId = null;
  let hoveredPartId = null;
  let labelHoveredPartId = null;

  const refreshHighlights = () => {
    for (const id of Object.keys(parts)) {
      if (id === selectedPartId) setPartHighlight(id, 'selected');
      else if (id === hoveredPartId || id === labelHoveredPartId) setPartHighlight(id, 'hover');
      else setPartHighlight(id, 'none');
    }
  };

  const getPartWorldCenter = (part) => {
    const anchor = part.userData.labelAnchor
      ? part.userData.labelAnchor.clone()
      : new THREE.Vector3(0, 0, 0);
    return anchor.applyMatrix4(part.matrixWorld);
  };

  // 9. 初始化 HUD 界面控制器
  const hud = new HudController({
    onTimelineChange: (val) => {
      timelineCtrl.setSliderValue(val);
      syncHudState();
    },
    onJumpMilestone: (milestoneId) => {
      timelineCtrl.jumpToMilestone(milestoneId);
      syncHudState();
    },
    onPlayStateChange: () => {},
    onExplodeChange: (v) => {
      explodeCtrl.setTarget(v);
    },
    onExplodeTarget: (v) => {
      explodeCtrl.setTarget(v);
    },
    onCameraPreset: (presetKey) => {
      const preset = CAMERA_PRESETS[presetKey];
      if (preset) flyTo(preset.pos, preset.target, 0.9);
    },
    onToggleAutoRotate: (enabled) => {
      controls.autoRotate = enabled;
    },
    onSunAngleChange: (deg) => {
      updateSunDirection(deg);
    },
    onSelectPart: (partId) => {
      selectedPartId = partId;
      refreshHighlights();
      hud.setSelectedPart(partId ? parts[partId] : null);
    },
    onFocusPart: (partId) => {
      const part = parts[partId];
      if (!part || !part.visible) return;
      const center = getPartWorldCenter(part);
      const offset = new THREE.Vector3(19, 10, 22);
      flyTo(center.clone().add(offset), center, 0.85);
    },
    onHoverPartFromLabel: (partId) => {
      labelHoveredPartId = partId;
      refreshHighlights();
    },
  });

  function syncHudState() {
    const active = timelineCtrl.getActiveParts();
    hud.syncTimeline(timelineCtrl.sliderValue, timelineCtrl.currentMilestone, active.length);
    hud.syncActivePartsList(active);

    // 若当前选中的部件在新时间节点中已隐藏，自动取消选中避免误导
    if (selectedPartId && (!parts[selectedPartId] || !parts[selectedPartId].visible)) {
      selectedPartId = null;
      refreshHighlights();
      hud.setSelectedPart(null);
    }
  }

  // 初始化界面状态
  syncHudState();
  hud.syncExplodeUI(0);

  // 10. 鼠标射线拾取（支持 Hover 高亮与点击选中，拖动视角不误触发点击）
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  const pickPartAtEvent = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const visibleGroups = timelineCtrl.getActiveParts().filter((p) => !p.userData.isGhost);
    const hits = raycaster.intersectObjects(visibleGroups, true);

    for (const hit of hits) {
      let cur = hit.object;
      while (cur) {
        if (cur.userData && cur.userData.partId && parts[cur.userData.partId]) {
          return parts[cur.userData.partId];
        }
        cur = cur.parent;
      }
    }
    return null;
  };

  renderer.domElement.addEventListener('pointermove', (event) => {
    const hitPart = pickPartAtEvent(event);
    const nextHover = hitPart ? hitPart.userData.id : null;
    if (nextHover !== hoveredPartId) {
      hoveredPartId = nextHover;
      refreshHighlights();
      renderer.domElement.style.cursor = hoveredPartId ? 'pointer' : 'grab';
    }
    hud.updateHoverTooltip(hitPart, event.clientX, event.clientY);
  });

  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerDownPos = { x: event.clientX, y: event.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (event) => {
    const dx = event.clientX - pointerDownPos.x;
    const dy = event.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 5) return; // 拖动旋转视角，不触发选中

    const hitPart = pickPartAtEvent(event);
    selectedPartId = hitPart ? hitPart.userData.id : null;
    refreshHighlights();
    hud.setSelectedPart(hitPart);
  });

  // 11. 窗口尺寸自适应
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 12. 主渲染循环
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // 自动演化播放
    hud.tickAutoplay(dt);

    // 1) 时间轴控制器：仅更新可见性、生长缩放与对接基准位姿 (basePosition / baseRotation)
    timelineCtrl.update(dt);

    // 2) 爆炸视图控制器：在 basePosition 基础上叠加分阶段偏移，与时间轴完全解耦
    explodeCtrl.update(parts, dt, elapsed);

    // 3) 地球自转与云层漂移
    spaceEnv.update(dt, elapsed);

    // 4) 平滑相机视角过渡
    if (cameraTransition) {
      cameraTransition.elapsed += dt;
      const t = Math.min(cameraTransition.elapsed / cameraTransition.duration, 1);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(cameraTransition.startPos, cameraTransition.endPos, ease);
      controls.target.lerpVectors(cameraTransition.startTarget, cameraTransition.endTarget, ease);
      if (t >= 1) cameraTransition = null;
    }

    controls.update();
    stationRoot.updateMatrixWorld();

    // 5) 更新 3D 屏幕投影标签
    hud.update3DLabels(parts, camera);

    renderer.render(scene, camera);
  }

  animate();

  // 暴露只读调试/自动化测试接口，便于控制台快速检验各阶段状态
  window.__CSS_APP__ = {
    scene,
    camera,
    controls,
    parts,
    timelineCtrl,
    explodeCtrl,
    setTimelineImmediate(val) {
      timelineCtrl.setSliderValue(val);
      timelineCtrl.applyTargetState(true);
      for (const id of Object.keys(timelineCtrl.animState)) {
        timelineCtrl.animState[id].grow = parts[id].userData.targetVisible ? 1 : 0;
      }
      timelineCtrl.update(0.016);
      syncHudState();
    },
    setExplodeImmediate(val) {
      explodeCtrl.setImmediate(val);
      explodeCtrl.update(parts, 0.016, 0);
      hud.syncExplodeUI(val);
    },
    setCameraPreset(key) {
      const p = CAMERA_PRESETS[key];
      if (!p) return;
      cameraTransition = null;
      camera.position.copy(p.pos);
      controls.target.copy(p.target);
      controls.update();
    },
  };
}

initApp();
