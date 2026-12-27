/**
 * 空间站高精细独立材质库、程序化航天表面 PBR 贴图与 GLTF/GLB 替换加载器
 * --------------------------------------------------------------------------
 * 升级特性：
 * 1. 1024×1024 程序化航天蒙皮 PBR 三件套（漫反射 + 凹凸法线感 + 粗糙度差异），
 *    还原螺栓检修盖板、散热百叶窗、微陨石防护板接缝与隔热毯褶皱。
 * 2. 柔性砷化镓太阳翼（金铜/深钴电池阵 + 折叠压痕凹凸贴图）与刚性硅电池翼贴图。
 * 3. 新增精细航天材质：巡天望远镜光学主镜镀金反射面、EVA 出舱金色扶手、
 *    下一代钛珍珠白舱体涂层、红/绿航行与对接信标灯。
 * 4. 每个舱段（partId）独享克隆材质实例，Hover / 选中高亮互不干扰。
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

let cachedTextures = null;

function createCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

function getSharedTextures() {
  if (cachedTextures) return cachedTextures;

  // 1. 柔性太阳翼电池片纹理（1024px 金铜-琥珀砷化镓柔性电池阵）
  const flexSolarMap = createCanvasTexture(1024, 1024, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#7c5620');
    grad.addColorStop(0.5, '#c28c34');
    grad.addColorStop(1, '#5b3e17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 电池折叠子阵分割缝（每 128px 一道折叠压痕）
    for (let y = 0; y < h; y += 128) {
      ctx.fillStyle = 'rgba(18, 22, 32, 0.85)';
      ctx.fillRect(0, y, w, 4);
      ctx.fillStyle = 'rgba(255, 228, 158, 0.55)';
      ctx.fillRect(0, y + 4, w, 2);
    }

    // 电池片子单元（微细网格）
    const cellW = 64;
    const cellH = 32;
    for (let y = 0; y < h; y += cellH) {
      for (let x = 0; x < w; x += cellW) {
        const alt = ((x / cellW) + (y / cellH)) % 3 === 0;
        ctx.fillStyle = alt ? 'rgba(250, 200, 96, 0.34)' : 'rgba(38, 66, 122, 0.30)';
        ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
        // 单元切角微暗边
        ctx.strokeStyle = 'rgba(20, 24, 34, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2.5, y + 2.5, cellW - 5, cellH - 5);
      }
    }

    // 纵向银金汇流条
    ctx.strokeStyle = 'rgba(255, 234, 178, 0.58)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += cellW) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // 中央碳纤维展开桁架条与铆钉
    ctx.fillStyle = '#1d2432';
    ctx.fillRect(w * 0.482, 0, w * 0.036, h);
    ctx.fillStyle = '#8fa0b8';
    for (let y = 16; y < h; y += 32) {
      ctx.fillRect(w * 0.49, y, 3, 6);
      ctx.fillRect(w * 0.506, y, 3, 6);
    }
  }, 1, 5, true);

  // 太阳翼折叠凹凸贴图
  const solarBump = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = '#303030';
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = '#b8b8b8';
      ctx.fillRect(0, y + 3, w, 2);
    }
    ctx.strokeStyle = '#505050';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }, 1, 5, false);

  // 2. 刚性硅太阳翼纹理（神舟 / 天舟 / 天宫一号、二号 经典深蓝硅电池板）
  const rigidSolarMap = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0c224a';
    ctx.fillRect(0, 0, w, h);
    const cw = 32;
    const ch = 16;
    for (let y = 0; y < h; y += ch) {
      for (let x = 0; x < w; x += cw) {
        ctx.fillStyle = ((x + y) % 64 === 0) ? '#163b7a' : '#102e64';
        ctx.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      }
    }
    ctx.strokeStyle = 'rgba(196, 222, 255, 0.55)';
    ctx.lineWidth = 1.2;
    for (let x = 0; x < w; x += cw) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = '#243045';
      ctx.fillRect(0, y, w, 4);
    }
  }, 1, 3, true);

  // 3. 1024px 高精细航天器舱体热控蒙皮贴图（漫反射 + 凹凸 + 粗糙度）
  const hullMap = createCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e7edf5';
    ctx.fillRect(0, 0, w, h);

    const cols = 8;
    const rows = 8;
    const pw = w / cols;
    const ph = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = (r * 37 + c * 17) % 7;
        const base = 224 + (hash - 3) * 3;
        ctx.fillStyle = `rgb(${base}, ${base + 4}, ${base + 10})`;
        ctx.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4);

        // 每块微陨石防护板四周细微倒角与角部螺栓点
        ctx.strokeStyle = 'rgba(72, 88, 112, 0.36)';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * pw + 1, r * ph + 1, pw - 2, ph - 2);

        ctx.fillStyle = 'rgba(88, 102, 124, 0.55)';
        const pad = 10;
        const corners = [
          [c * pw + pad, r * ph + pad],
          [(c + 1) * pw - pad, r * ph + pad],
          [c * pw + pad, (r + 1) * ph - pad],
          [(c + 1) * pw - pad, (r + 1) * ph - pad],
        ];
        for (const [bx, by] of corners) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // 间隔排布圆形检修口盖与散热百叶窗格栅
        if ((r + c) % 5 === 0) {
          ctx.fillStyle = 'rgba(155, 168, 186, 0.35)';
          ctx.fillRect(c * pw + 16, r * ph + 18, pw - 32, ph * 0.38);
          ctx.strokeStyle = 'rgba(64, 78, 98, 0.48)';
          ctx.lineWidth = 1.5;
          for (let lx = c * pw + 20; lx < (c + 1) * pw - 18; lx += 8) {
            ctx.beginPath();
            ctx.moveTo(lx, r * ph + 20);
            ctx.lineTo(lx, r * ph + 18 + ph * 0.38 - 2);
            ctx.stroke();
          }
        } else if ((r * 3 + c) % 7 === 0) {
          ctx.strokeStyle = 'rgba(92, 108, 130, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(c * pw + pw * 0.5, r * ph + ph * 0.5, 16, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // 纵向热控条纹（标尺刻度感）
    ctx.fillStyle = 'rgba(115, 132, 156, 0.22)';
    ctx.fillRect(0, h * 0.495, w, 6);
  }, 2, 2, true);

  const hullBump = createCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 8;
    const pw = w / cols;
    const ph = h / rows;
    ctx.strokeStyle = '#3c3c3c';
    ctx.lineWidth = 3;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * pw, 0);
      ctx.lineTo(i * pw, h);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * ph);
      ctx.lineTo(w, j * ph);
      ctx.stroke();
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = '#c8c8c8';
        for (const [bx, by] of [
          [c * pw + 10, r * ph + 10],
          [(c + 1) * pw - 10, r * ph + 10],
          [c * pw + 10, (r + 1) * ph - 10],
          [(c + 1) * pw - 10, (r + 1) * ph - 10],
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if ((r + c) % 5 === 0) {
          ctx.fillStyle = '#606060';
          for (let lx = c * pw + 20; lx < (c + 1) * pw - 18; lx += 8) {
            ctx.fillRect(lx, r * ph + 20, 3, ph * 0.36);
          }
        }
      }
    }
  }, 2, 2, false);

  const hullRoughness = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#747474';
    ctx.fillRect(0, 0, w, h);
    const pw = w / 8;
    const ph = h / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const v = 100 + ((r * 19 + c * 29) % 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(c * pw + 2, r * ph + 2, pw - 4, ph - 4);
      }
    }
  }, 2, 2, false);

  // 4. 多层隔热包覆凹凸贴图（Gold Kapton 褶皱金属箔）
  const foilBump = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 950; i++) {
      const x = (i * 97) % w;
      const y = (i * 193) % h;
      const s = 8 + (i % 16);
      const lum = 80 + ((i * 37) % 115);
      ctx.fillStyle = `rgba(${lum},${lum},${lum},0.48)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y + ((i % 11) - 5));
      ctx.lineTo(x + s * 0.45, y + s);
      ctx.closePath();
      ctx.fill();
    }
  }, 3, 3, false);

  cachedTextures = { flexSolarMap, solarBump, rigidSolarMap, hullMap, hullBump, hullRoughness, foilBump };
  return cachedTextures;
}

/** 存储每个部件的独立材质实例列表 */
const partMaterialsRegistry = new Map();

/**
 * 为单个空间站舱段创建独立的高精细材质集合
 * @param {string} partId
 * @param {{ hullTint?: number, accentColor?: number }} options
 */
export function createPartMaterialSet(partId, options = {}) {
  const { hullTint = 0xf2f5fa, accentColor = 0xc8232c } = options;
  const tex = getSharedTextures();

  const materials = {
    // 主白色热控蒙皮（含凹凸拼接缝与粗糙度贴图）
    hull: new THREE.MeshStandardMaterial({
      color: hullTint,
      map: tex.hullMap,
      bumpMap: tex.hullBump,
      bumpScale: 0.025,
      roughnessMap: tex.hullRoughness,
      roughness: 0.44,
      metalness: 0.24,
    }),
    // 银灰结构铝合金（加强筋、节点舱箍环、驱动机构、桁架）
    metal: new THREE.MeshStandardMaterial({
      color: 0xb2bfd0,
      roughness: 0.28,
      metalness: 0.78,
    }),
    // 深钛灰精密对接机构与发动机喷口内壁
    docking: new THREE.MeshStandardMaterial({
      color: 0x323b4a,
      bumpMap: tex.foilBump,
      bumpScale: 0.018,
      roughness: 0.38,
      metalness: 0.84,
    }),
    // 金色 Kapton 多层隔热箔（资源舱、推进舱尾段）
    goldFoil: new THREE.MeshStandardMaterial({
      color: 0xe3ac42,
      bumpMap: tex.foilBump,
      bumpScale: 0.055,
      roughness: 0.26,
      metalness: 0.88,
    }),
    // 柔性太阳翼（金铜-深钴电池阵 + 折叠凹凸）
    flexSolar: new THREE.MeshStandardMaterial({
      map: tex.flexSolarMap,
      bumpMap: tex.solarBump,
      bumpScale: 0.018,
      roughness: 0.30,
      metalness: 0.44,
      side: THREE.DoubleSide,
    }),
    // 刚性太阳翼（深蓝硅电池阵 + 折叠凹凸）
    rigidSolar: new THREE.MeshStandardMaterial({
      map: tex.rigidSolarMap,
      bumpMap: tex.solarBump,
      bumpScale: 0.014,
      roughness: 0.24,
      metalness: 0.50,
      side: THREE.DoubleSide,
    }),
    // 碳纤维展开桁架与机械臂关节
    carbon: new THREE.MeshStandardMaterial({
      color: 0x202736,
      roughness: 0.48,
      metalness: 0.48,
    }),
    // 暗色散热辐射器与防热盾底缘
    thermalDark: new THREE.MeshStandardMaterial({
      color: 0x232a36,
      roughness: 0.56,
      metalness: 0.42,
    }),
    // 舷窗光学蓝宝石玻璃
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x091a30,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      reflectivity: 0.95,
    }),
    // 任务特征饰条
    accent: new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.34,
      metalness: 0.28,
    }),
    // 航天员出舱金色/明黄扶手与警告标识
    handrail: new THREE.MeshStandardMaterial({
      color: 0xf0b830,
      roughness: 0.32,
      metalness: 0.62,
    }),
    // 巡天空间望远镜 2 米级主镜光学镀金/镀银高反膜
    mirrorOptic: new THREE.MeshPhysicalMaterial({
      color: 0xd4b25a,
      roughness: 0.05,
      metalness: 0.96,
      clearcoat: 1.0,
      reflectivity: 1.0,
    }),
    // 导航与对接青绿信标灯
    beacon: new THREE.MeshStandardMaterial({
      color: 0x38f2b8,
      emissive: 0x16d99a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    // 红色对接/防撞信标灯
    beaconRed: new THREE.MeshStandardMaterial({
      color: 0xff5a5a,
      emissive: 0xef4444,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  };

  partMaterialsRegistry.set(partId, Object.values(materials));
  return materials;
}

/**
 * 独立设置单个部件的高亮状态（hover 或 selected），完全不影响其他舱段
 * @param {string} partId
 * @param {'none' | 'hover' | 'selected'} state
 */
export function setPartHighlight(partId, state) {
  const mats = partMaterialsRegistry.get(partId);
  if (!mats) return;

  for (const mat of mats) {
    if (!mat || !mat.emissive) continue;
    if (mat.color && (mat.color.getHex() === 0x38f2b8 || mat.color.getHex() === 0xff5a5a)) continue;

    if (state === 'selected') {
      mat.emissive.setHex(0x1bb6e8);
      mat.emissiveIntensity = 0.42;
    } else if (state === 'hover') {
      mat.emissive.setHex(0x38bdf8);
      mat.emissiveIntensity = 0.26;
    } else {
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0.0;
    }
  }
}

let modelManifestPromise = null;

function getModelManifest() {
  if (!modelManifestPromise) {
    modelManifestPromise = fetch('./assets/models/manifest.json')
      .then((res) => (res.ok ? res.json() : { models: {} }))
      .then((data) => data.models || {})
      .catch(() => ({}));
  }
  return modelManifestPromise;
}

/**
 * 外部 GLTF/GLB 模型自动替换接口
 */
export async function loadExternalGLBIfPresent(group, partId) {
  try {
    const manifest = await getModelManifest();
    const glbPath = manifest[partId];
    if (!glbPath) return false;

    const gltf = await gltfLoader.loadAsync(glbPath);
    const model = gltf.scene;
    model.name = `${partId}_GLTFModel`;

    const toRemove = group.children.filter((c) => c.userData.isPlaceholder !== false);
    for (const child of toRemove) {
      group.remove(child);
    }

    const independentMats = [];
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData.partId = partId;
        if (obj.material) {
          const cloned = Array.isArray(obj.material)
            ? obj.material.map((m) => m.clone())
            : obj.material.clone();
          obj.material = cloned;
          if (Array.isArray(cloned)) independentMats.push(...cloned);
          else independentMats.push(cloned);
        }
      }
    });

    partMaterialsRegistry.set(partId, independentMats);
    group.add(model);
    console.info(`[CSS-3D] 已加载外部 GLB 模型: ${glbPath}`);
    return true;
  } catch (err) {
    console.warn(`[CSS-3D] 外部 GLB 模型加载失败 (${partId}):`, err);
    return false;
  }
}
