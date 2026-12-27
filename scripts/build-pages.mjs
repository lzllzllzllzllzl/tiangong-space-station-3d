/**
 * GitHub Pages 静态发布目录构建脚本
 * --------------------------------------------------------------------------
 * 生成 _site/ 目录，包含：
 * - index.html / src/ / assets/
 * - 仅复制运行所需的 Three.js ES Modules 文件（保持零 CDN 依赖、仓库轻量化）
 * - .nojekyll（防止 GitHub Pages 启用 Jekyll 过滤下划线或特殊资源路径）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, '_site');

function copyFile(relSrc, relDest = relSrc) {
  const src = path.join(ROOT, relSrc);
  const dest = path.join(OUT_DIR, relDest);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(relSrc) {
  const src = path.join(ROOT, relSrc);
  const dest = path.join(OUT_DIR, relSrc);
  fs.cpSync(src, dest, { recursive: true });
}

// 1. 清空并重建 _site
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// 2. 复制前端源码与资源
copyFile('index.html');
copyDir('src');
copyDir('assets');

// 3. 精准复制 Three.js 运行时 ES Modules（适配 index.html Import Map）
const threeFiles = [
  'node_modules/three/build/three.module.js',
  'node_modules/three/build/three.core.js',
  'node_modules/three/examples/jsm/controls/OrbitControls.js',
  'node_modules/three/examples/jsm/loaders/GLTFLoader.js',
  'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
];

for (const f of threeFiles) {
  const abs = path.join(ROOT, f);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing required Three.js file: ${f}. Run "npm install" first.`);
  }
  copyFile(f);
}

// 4. 写入 .nojekyll
fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');

console.log('✅ GitHub Pages 构建目录已就绪:', OUT_DIR);
