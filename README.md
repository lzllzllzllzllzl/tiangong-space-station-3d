# 中国空间站演化史 · 3D 交互式可视化 (1992–2035)

> 🌐 在线访问（GitHub Pages）：[https://lzllzllzllzllzl.github.io/tiangong-space-station-3d/](https://lzllzllzllzllzl.github.io/tiangong-space-station-3d/)

基于 **Three.js（ES Modules）** 构建的中国空间站演化史与未来规划交互式三维 Web 场景。背景为带云层、夜面城市灯光与大气瑞利辉光的自转地球及深空星场，前景按 `1 单位 = 1 米` 真实比例精细还原空间站各舱段与飞船。支持通过时间轴滑块（1992–2035）动态演绎从 921 立项蓝图、神舟飞船、天宫一号/二号、天和核心舱、“一/L/T”基本构型建成，直至 2026–2035 年“梦舟/轻舟 + 巡天望远镜共轨”、“十”字四舱扩容与“干”字六舱 180 吨级太空母港的完整演进，并提供与时间轴完全解耦的三阶段爆炸视图、实时太阳光角调节及单部件独立高亮交互。

---

## 快速运行

环境要求：Node.js 18+（无需打包器构建步骤，直接以原生 ES Modules + Import Map 运行）。

```bash
# 1. 安装 Three.js 依赖（当前工作区已安装完成，可跳过）
npm install

# 2. 启动本地静态服务
npm start
```

启动后在浏览器访问：[http://127.0.0.1:8080](http://127.0.0.1:8080)

> 如需重新离线生成基于 Natural Earth 50m 地理数据的地球纹理（需本机 Python 3 + Pillow + NumPy）：
> ```bash
> npm run generate:textures
> ```

---

## 项目结构

```text
├── index.html                        # 主页面与 Three.js Import Map 配置
├── package.json                      # 依赖声明与运行脚本
├── scripts/
│   ├── serve.mjs                     # 零依赖本地 HTTP 静态服务器
│   └── generate-earth-textures.mjs   # 离线生成真实地理轮廓地球 5 通道贴图
├── assets/
│   ├── textures/                     # 地球昼面/法线/海洋高光/夜面城市灯光/云层贴图
│   └── models/
│       └── manifest.json             # 可选：外部 GLB/GLTF 模型替换注册表
└── src/
    ├── main.js                       # 场景、轨道光照、OrbitControls 与交互主入口
    ├── earth.js                      # 地球自定义着色器、云层、大气散射辉光与深空粒子星空
    ├── station/
    │   ├── materials.js              # 独立材质库、程序化航天贴图、独立高亮与 GLTFLoader 替换接口
    │   ├── parts.js                  # 全系列空间站舱段/飞船 3D 建模（按真实比例 1 unit = 1m）
    │   ├── timeline.js               # 1992–2025 历史时间轴状态机（可见性与对接转位）
    │   └── explode.js                # 三阶段爆炸视图控制器（仅管理拆解偏移，与时间轴解耦）
    └── ui/
        ├── hud.js                    # 时间轴、拆解滑块、部件抽屉、详情卡与 3D 投影标签
        └── styles.css                # 航天遥测风深色玻璃拟态界面样式
```

---

## 历史时间轴与未来规划构型（1992–2035，共 12 节点）

| 时间节点 | 构型状态 | 展示部件与对接关系 |
| --- | --- | --- |
| `1992–1999` | 立项与战略蓝图 | 921 工程“三步走”半透明全息规划蓝图占位符 |
| `1999–2011` | 神舟飞船阶段 | 独立飞行神舟载人飞船（支持轨道舱/返回舱/推进舱三段内部拆解） |
| `2011–2016` | 天宫一号阶段 | 天宫一号目标飞行器 + 前向对接神舟九号/十号 |
| `2016–2021` | 天宫二号阶段 | 天宫二号空间实验室（含在轨机械臂试验组件与冷原子钟）+ 前向对接神舟十一号 |
| `2021.4–2021.6` | 天和核心舱入轨 | 仅显示天和核心舱（长 16.6m，精细五通节点舱，10m 大机械臂） |
| `2021.6–2022.6` | 核心舱 + 货运/载人 | 天和核心舱 + 天舟二号（后向 -Z）+ 神舟十二号（前向 +Z） |
| `2022.7–2022.10` | “一”字构型 | 天和 + 问天实验舱（前向 +Z 轴向对接）+ 神舟十四号（径向 -Y）+ 天舟四号（后向 -Z） |
| `2022.10–2022.11` | “L”构型 | 问天在轨平面转位 90° 至左舷（+X），梦天实验舱前向对接（+Z）+ 神舟 + 天舟 |
| `2022.11–2025` | “T”字基本构型 | 天和 + 问天（左 +X）+ 梦天（右 -X，双 55m 柔性太阳翼）+ 神舟（前向 +Z / 径向 -Y）+ 天舟（后向 -Z）三舱三船基本建成构型 |
| `2026–2027`（规划） | 梦舟/轻舟 + 巡天共轨 | “T”字三舱 + 新一代“梦舟”载人飞船（前向）+ “轻舟”货运飞船（后向）+ 神舟（径向）+ 巡天空间望远镜（CSST，2m 镀金主镜）共轨伴飞 |
| `2028–2030`（规划） | “十”字构型（四舱扩容） | 天和前向对接“扩展核心舱/多功能节点舱”，升级为“十”字四舱构型；巡天空间望远镜停靠扩展节点前向口在轨维护，梦舟停靠天和径向口 |
| `2030–2035`（规划） | “干”字构型（六舱母港） | 扩展节点舱两侧再增建扩展实验舱 I / II（外掠 46m 柔性翼，与问天/梦天 55m 翼及扩展核心舱 38m 高位翼零干涉），构成约 180 吨级六舱双横梁太空母港 |

---

## 核心技术要点

### 1. 时间轴与爆炸视图完全解耦
- **`TimelineController`（`src/station/timeline.js`）**：仅控制每个部件 `Group` 的可见性、从对接口生长缩放系数以及基准对接位姿（`userData.basePosition`、`userData.baseRotation`），支持问天/梦天 90° 平面转位平滑过渡。
- **`ExplodeController`（`src/station/explode.js`）**：仅读取 `userData.stage` 与 `userData.explodeOffset`，按“阶段 1 外部飞船 → 阶段 2 实验舱 → 阶段 3 核心舱与子段”顺序计算滑出系数，并以叠加公式更新最终世界位置：
  ```js
  part.position.copy(ud.basePosition).addScaledVector(ud.explodeOffsetVec, factor);
  ```
- 无论用户在爆炸视图展开状态下拖动时间轴，还是在任意历史时期拖动拆解滑块，两种控制互不冲突。

### 2. 替换为自定义外部 GLTF/GLB 模型
项目默认使用按真实比例构建的程序化几何体（天和核心舱 16.6m、问天/梦天实验舱 17.9m、太阳翼跨度约 55m、神舟 9.0m、天舟 10.6m）。若需替换为高精度外部模型：
1. 将模型文件放入 `assets/models/`（例如 `assets/models/tianhe.glb`、`assets/models/wentian.glb`）；
2. 在 `assets/models/manifest.json` 的 `"models"` 字段中注册映射：
   ```json
   {
     "models": {
       "tianhe": "./assets/models/tianhe.glb",
       "wentian": "./assets/models/wentian.glb",
       "mengtian": "./assets/models/mengtian.glb",
       "shenzhouForward": "./assets/models/shenzhou.glb",
       "tianzhou": "./assets/models/tianzhou.glb"
     }
   }
   ```
3. 刷新页面后，`src/station/materials.js` 中的 `loadExternalGLBIfPresent` 将通过 `GLTFLoader` 自动加载模型，并保留全部时间轴、转位、独立高亮与爆炸视图功能（请确保外部模型局部原点与对接口方向与 `src/station/parts.js` 注释一致）。
