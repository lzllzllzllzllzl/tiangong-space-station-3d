/**
 * 离线生成基于 Natural Earth (world-atlas 50m) 真实地理轮廓的高清地球纹理：
 * - assets/textures/earth_day.jpg     昼面地表与海陆贴图 (2048x1024)
 * - assets/textures/earth_normal.jpg  切线空间法线贴图 (2048x1024)
 * - assets/textures/earth_spec.jpg    海洋高光/陆地粗糙度遮罩 (2048x1024)
 * - assets/textures/earth_night.jpg   夜面主要城市群灯光贴图 (2048x1024)
 * - assets/textures/earth_clouds.png  带气旋与纬向风带的透明云层贴图 (2048x1024)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as topojson from 'topojson-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'textures');
const TMP_GEOJSON = path.join(OUT_DIR, '_land_50m.geojson');

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. 读取 Natural Earth 50m 陆地拓扑并转为 GeoJSON
const landTopo = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'node_modules', 'world-atlas', 'land-50m.json'), 'utf8')
);
const landGeo = topojson.feature(landTopo, landTopo.objects.land);
fs.writeFileSync(TMP_GEOJSON, JSON.stringify(landGeo));

// 2. 使用 Python (Pillow + NumPy) 高精度栅格化与多通道纹理合成
const pyScript = `
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

geojson_path = sys.argv[1]
out_dir = sys.argv[2]

W, H = 2048, 1024

def lonlat_to_xy(lon, lat):
    x = (lon + 180.0) / 360.0 * W
    y = (90.0 - lat) / 180.0 * H
    return (x, y)

# 1. 栅格化高精陆地掩膜
mask_img = Image.new("L", (W, H), 0)
draw = ImageDraw.Draw(mask_img)

with open(geojson_path, "r", encoding="utf-8") as f:
    geo = json.load(f)

def unwrap_and_split_ring(coords):
    """处理跨越 ±180° 国际日期变更线的多边形，消除横向拉丝伪影"""
    if not coords:
        return []
    # 计算展开后的连续经度序列
    unwrapped = []
    prev_lon = coords[0][0]
    offset = 0.0
    for lon, lat in coords:
        diff = lon - prev_lon
        if diff > 180.0:
            offset -= 360.0
        elif diff < -180.0:
            offset += 360.0
        unwrapped.append((lon + offset, lat))
        prev_lon = lon

    # 若整环中心在 [-180, 180] 外，分别平移到主图及左右周期副本
    avg_lon = sum(p[0] for p in unwrapped) / len(unwrapped)
    shifts = []
    if avg_lon > 180.0:
        shifts = [-360.0]
    elif avg_lon < -180.0:
        shifts = [360.0]
    else:
        shifts = [0.0]
    # 靠近边界时在另一侧补画周期副本
    if avg_lon > 150.0:
        shifts.append(-360.0)
    elif avg_lon < -150.0:
        shifts.append(360.0)

    result = []
    for sh in shifts:
        pts = [lonlat_to_xy(p[0] + sh, p[1]) for p in unwrapped]
        if len(pts) >= 3:
            result.append(pts)
    return result

def draw_polygon(rings):
    if not rings:
        return
    for poly_pts in unwrap_and_split_ring(rings[0]):
        draw.polygon(poly_pts, fill=255)
    for hole in rings[1:]:
        for hole_pts in unwrap_and_split_ring(hole):
            draw.polygon(hole_pts, fill=0)

features = geo["features"] if geo["type"] == "FeatureCollection" else [geo]
for feat in features:
    geom = feat["geometry"]
    if geom["type"] == "Polygon":
        draw_polygon(geom["coordinates"])
    elif geom["type"] == "MultiPolygon":
        for poly in geom["coordinates"]:
            draw_polygon(poly)

# 略微抗锯齿用于海岸线过渡
mask_smooth = np.asarray(mask_img.filter(ImageFilter.GaussianBlur(radius=1.0)), dtype=np.float32) / 255.0
land_binary = (mask_smooth > 0.45).astype(np.float32)

# 2. 生成无缝球面多倍频分形噪声 (tileable in X)
rng = np.random.default_rng(20210429)

def tileable_fbm(w, h, octaves=5, base_freq_x=6, base_freq_y=3):
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for i in range(octaves):
        gx = base_freq_x * (2 ** i)
        gy = base_freq_y * (2 ** i)
        grid = rng.random((gy + 1, gx), dtype=np.float32)
        # 双线性插值到 (h, w)，X 方向周期无缝
        xs = np.linspace(0, gx, w, endpoint=False)
        ys = np.linspace(0, gy, h, endpoint=False)
        x0 = np.floor(xs).astype(np.int32)
        y0 = np.floor(ys).astype(np.int32)
        x1 = (x0 + 1) % gx
        y1 = np.minimum(y0 + 1, gy)
        fx = (xs - x0)[None, :]
        fy = (ys - y0)[:, None]
        # smoothstep
        sx = fx * fx * (3.0 - 2.0 * fx)
        sy = fy * fy * (3.0 - 2.0 * fy)
        c00 = grid[y0[:, None], x0[None, :]]
        c10 = grid[y0[:, None], x1[None, :]]
        c01 = grid[y1[:, None], x0[None, :]]
        c11 = grid[y1[:, None], x1[None, :]]
        interp = (c00 * (1 - sx) + c10 * sx) * (1 - sy) + (c01 * (1 - sx) + c11 * sx) * sy
        acc += interp * amp
        norm += amp
        amp *= 0.52
    return acc / norm

noise_macro = tileable_fbm(W, H, octaves=6, base_freq_x=6, base_freq_y=3)
noise_detail = tileable_fbm(W, H, octaves=5, base_freq_x=24, base_freq_y=12)
noise_ridge = 1.0 - np.abs(noise_detail * 2.0 - 1.0)

# 经纬度网格 (度)
lats = np.linspace(90.0, -90.0, H, dtype=np.float32)[:, None]
lons = np.linspace(-180.0, 180.0, W, endpoint=False, dtype=np.float32)[None, :]
abs_lat = np.abs(lats)

# 3. 海岸大陆架浅海晕染
shelf_img = mask_img.filter(ImageFilter.GaussianBlur(radius=10.0))
shelf = np.asarray(shelf_img, dtype=np.float32) / 255.0

# 4. 构造高度场 (用于法线贴图和地形着色)
# 青藏高原/喜马拉雅、安第斯、落基山、阿尔卑斯、东非高原近似抬升
def gaussian_region(lon0, lat0, sx, sy):
    dlon = ((lons - lon0 + 180.0) % 360.0) - 180.0
    dlat = lats - lat0
    return np.exp(-0.5 * ((dlon / sx) ** 2 + (dlat / sy) ** 2))

mountains = (
    gaussian_region(88.0, 32.5, 13.0, 6.5) * 1.15 +   # 青藏高原
    gaussian_region(74.0, 39.0, 9.0, 5.0) * 0.75 +    # 天山/帕米尔
    gaussian_region(-70.0, -20.0, 4.5, 22.0) * 0.85 + # 安第斯山脉
    gaussian_region(-112.0, 44.0, 8.0, 14.0) * 0.7 +  # 落基山脉
    gaussian_region(11.0, 46.5, 6.0, 2.5) * 0.65 +    # 阿尔卑斯
    gaussian_region(38.0, 8.0, 6.0, 9.0) * 0.55       # 东非高原
)

elevation = np.clip(
    land_binary * (0.18 + 0.42 * noise_macro + 0.25 * (noise_ridge ** 2) + 0.55 * mountains * (0.5 + 0.5 * noise_detail)),
    0.0, 1.3
)

# 5. 昼面地表纹理 (NASA Blue Marble 风格)
# 深海到浅海颜色
deep_ocean = np.array([7, 23, 52], dtype=np.float32)
mid_ocean  = np.array([12, 46, 92], dtype=np.float32)
shelf_sea  = np.array([26, 98, 134], dtype=np.float32)

ocean_var = np.clip(0.35 + 0.65 * noise_macro + 0.18 * np.cos(np.radians(lats * 2.5)), 0.0, 1.0)
ocean_rgb = deep_ocean * (1.0 - ocean_var[..., None]) + mid_ocean * ocean_var[..., None]
shelf_factor = np.clip((shelf - 0.12) * 1.65, 0.0, 1.0) * (1.0 - land_binary)
ocean_rgb = ocean_rgb * (1.0 - shelf_factor[..., None] * 0.65) + shelf_sea * (shelf_factor[..., None] * 0.65)

# 极地海冰
sea_ice = np.clip((abs_lat - 78.5 + (noise_macro - 0.5) * 9.0) / 6.0, 0.0, 1.0)
ocean_rgb = ocean_rgb * (1.0 - sea_ice[..., None]) + np.array([218, 228, 236], dtype=np.float32) * sea_ice[..., None]

# 陆地生态带：热带雨林、温带森林、草原、副热带沙漠（撒哈拉/阿拉伯/澳洲/中亚戈壁）
lush_green   = np.array([34, 76, 40], dtype=np.float32)
temp_green   = np.array([58, 94, 52], dtype=np.float32)
savanna      = np.array([108, 112, 68], dtype=np.float32)
desert_sand  = np.array([178, 152, 110], dtype=np.float32)
desert_red   = np.array([154, 114, 82], dtype=np.float32)
mountain_rock = np.array([112, 102, 92], dtype=np.float32)
snow_ice     = np.array([232, 238, 244], dtype=np.float32)

# 干旱带权重（撒哈拉、阿拉伯、中亚/塔克拉玛干、澳洲内陆、北美西南）
arid_belt = (
    gaussian_region(14.0, 23.0, 24.0, 9.0) * 1.15 +   # 撒哈拉
    gaussian_region(46.0, 23.0, 12.0, 9.0) * 1.05 +   # 阿拉伯半岛
    gaussian_region(68.0, 41.0, 18.0, 8.0) * 0.85 +   # 中亚/新疆戈壁
    gaussian_region(133.0, -24.0, 14.0, 8.5) * 1.05 + # 澳大利亚内陆
    gaussian_region(-110.0, 32.0, 10.0, 7.5) * 0.78 + # 北美西南部沙漠
    gaussian_region(18.0, -24.0, 6.5, 7.5) * 0.72     # 纳米布/卡拉哈里
)
arid = np.clip(arid_belt * (0.65 + 0.55 * noise_macro), 0.0, 1.0)
tropical = np.clip(1.0 - np.abs(abs_lat - 4.0) / 18.0, 0.0, 1.0) * (1.0 - arid * 0.85)
boreal = np.clip((abs_lat - 45.0) / 22.0, 0.0, 1.0)
polar_snow = np.clip((abs_lat - 67.0 + (noise_macro - 0.5) * 10.0) / 7.0, 0.0, 1.0)
peak_snow = np.clip((elevation - 0.88) * 2.6, 0.0, 1.0) * (noise_ridge ** 1.8)

land_rgb = temp_green * (1.0 - tropical[..., None]) + lush_green * tropical[..., None]
land_rgb = land_rgb * (1.0 - (noise_macro * 0.45)[..., None]) + savanna * (noise_macro * 0.45)[..., None]
land_rgb = land_rgb * (1.0 - boreal[..., None] * 0.35) + np.array([46, 68, 48], dtype=np.float32) * (boreal[..., None] * 0.35)
# 沙漠混合
sand_mix = desert_sand * (0.6 + 0.4 * noise_detail[..., None]) + desert_red * (0.4 - 0.4 * noise_detail[..., None])
land_rgb = land_rgb * (1.0 - arid[..., None]) + sand_mix * arid[..., None]
# 山脉岩石与积雪
rock_w = np.clip((elevation - 0.48) * 1.8, 0.0, 0.75)
land_rgb = land_rgb * (1.0 - rock_w[..., None]) + mountain_rock * rock_w[..., None]
snow_w = np.clip(np.maximum(polar_snow, peak_snow), 0.0, 1.0)
land_rgb = land_rgb * (1.0 - snow_w[..., None]) + snow_ice * snow_w[..., None]

# 微纹理明暗层次
land_rgb *= (0.86 + 0.28 * noise_detail[..., None])

day_rgb = ocean_rgb * (1.0 - mask_smooth[..., None]) + land_rgb * mask_smooth[..., None]
day_img = Image.fromarray(np.clip(day_rgb, 0, 255).astype(np.uint8), mode="RGB")
day_img.save(os.path.join(out_dir, "earth_day.jpg"), quality=92, optimize=True)

# 6. 海洋高光遮罩 (高光=海洋，低光=陆地，极地海冰低光)
spec = (1.0 - mask_smooth) * (1.0 - sea_ice * 0.85)
spec_img = Image.fromarray(np.clip(spec * 255.0, 0, 255).astype(np.uint8), mode="L")
spec_img.save(os.path.join(out_dir, "earth_spec.jpg"), quality=88, optimize=True)

# 7. 切线空间法线贴图 (Sobel 梯度)
height_bump = elevation * 1.45 + shelf * 0.08 + noise_detail * 0.12 * (1.0 - land_binary)
dx = np.roll(height_bump, -1, axis=1) - np.roll(height_bump, 1, axis=1)
dy = np.roll(height_bump, -1, axis=0) - np.roll(height_bump, 1, axis=0)
strength = 4.2
nx = -dx * strength
ny = dy * strength
nz = np.ones_like(nx)
inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
normal_rgb = np.stack([
    (nx * inv_len * 0.5 + 0.5) * 255.0,
    (ny * inv_len * 0.5 + 0.5) * 255.0,
    (nz * inv_len * 0.5 + 0.5) * 255.0
], axis=-1)
normal_img = Image.fromarray(np.clip(normal_rgb, 0, 255).astype(np.uint8), mode="RGB")
normal_img.save(os.path.join(out_dir, "earth_normal.jpg"), quality=90, optimize=True)

# 8. 夜面城市灯光贴图 (真实世界主要城市群 + 陆地掩膜约束)
city_lights = np.zeros((H, W), dtype=np.float32)

# (lon, lat, radius_deg, intensity) — 重点涵盖中国及全球主要都市圈
cities = [
    # 中国主要城市群（空间站下方核心视野）
    (116.4, 39.9, 2.8, 1.0),   # 京津冀
    (121.5, 31.2, 3.2, 1.0),   # 长三角
    (113.3, 23.1, 2.8, 0.98),  # 粤港澳大湾区
    (114.3, 30.6, 2.2, 0.80),  # 武汉/华中
    (104.1, 30.7, 2.2, 0.78),  # 成渝
    (108.9, 34.3, 1.8, 0.72),  # 西安
    (120.2, 36.1, 1.9, 0.75),  # 山东半岛
    (123.4, 41.8, 1.8, 0.70),  # 沈阳/东北
    (121.5, 25.0, 1.3, 0.80),  # 台湾
    # 东亚/东南亚/南亚
    (139.7, 35.7, 2.4, 1.0),   # 东京
    (135.5, 34.7, 2.0, 0.92),  # 大阪
    (127.0, 37.6, 1.9, 0.92),  # 首尔
    (100.5, 13.8, 1.8, 0.72),  # 曼谷
    (103.8, 1.3, 1.4, 0.85),   # 新加坡
    (106.8, -6.2, 2.0, 0.75),  # 雅加达
    (77.2, 28.6, 3.2, 0.90),   # 新德里
    (72.9, 19.1, 2.4, 0.88),   # 孟买
    (77.6, 13.0, 2.0, 0.75),   # 班加罗尔
    (88.4, 22.6, 2.2, 0.78),   # 加尔各答
    (74.3, 31.5, 2.0, 0.75),   # 拉合尔
    # 欧洲/中东/非洲
    (-0.1, 51.5, 2.6, 0.95),   # 伦敦
    (2.3, 48.9, 2.6, 0.92),    # 巴黎
    (5.0, 51.5, 2.8, 0.95),    # 荷比卢/鲁尔
    (12.5, 41.9, 2.2, 0.85),   # 意大利
    (-3.7, 40.4, 2.0, 0.82),   # 马德里
    (37.6, 55.8, 2.6, 0.88),   # 莫斯科
    (29.0, 41.0, 2.0, 0.82),   # 伊斯坦布尔
    (31.2, 30.0, 2.2, 0.92),   # 开罗/尼罗河三角洲
    (55.3, 25.2, 1.8, 0.82),   # 迪拜/波斯湾
    (51.4, 35.7, 1.8, 0.75),   # 德黑兰
    (28.0, -26.2, 1.8, 0.72),  # 约翰内斯堡
    (3.4, 6.5, 1.8, 0.70),     # 拉各斯
    # 美洲/大洋洲
    (-74.0, 40.7, 3.4, 1.0),   # 美国东海岸
    (-87.6, 41.9, 3.0, 0.90),  # 五大湖区
    (-81.4, 28.5, 2.2, 0.85),  # 佛罗里达
    (-96.8, 32.8, 2.8, 0.88),  # 德州
    (-118.2, 34.1, 2.6, 0.98), # 洛杉矶
    (-122.4, 37.8, 2.0, 0.90), # 旧金山湾区
    (-122.3, 47.6, 1.6, 0.75), # 西雅图
    (-99.1, 19.4, 2.2, 0.88),  # 墨西哥城
    (-46.6, -23.5, 2.5, 0.90), # 圣保罗
    (-58.4, -34.6, 2.0, 0.80), # 布宜诺斯艾利斯
    (151.2, -33.9, 1.6, 0.82), # 悉尼
    (145.0, -37.8, 1.5, 0.78), # 墨尔本
]

spark_noise = tileable_fbm(W, H, octaves=5, base_freq_x=64, base_freq_y=32)
spark_fine = tileable_fbm(W, H, octaves=3, base_freq_x=180, base_freq_y=90)
spark_dots = np.clip((spark_noise - 0.50) * 4.5, 0.0, 1.0) ** 2.0 * (0.4 + 0.6 * spark_fine)

for lon0, lat0, rad, inten in cities:
    dlon = ((lons - lon0 + 180.0) % 360.0) - 180.0
    dlat = lats - lat0
    dist2 = (dlon / rad) ** 2 + (dlat / (rad * 0.85)) ** 2
    core = np.exp(-0.5 * dist2) * inten
    halo = np.exp(-0.5 * (dist2 / 5.5)) * inten * 0.45 * spark_dots
    city_lights += core * (0.20 + 1.15 * spark_dots) + halo

# 严格限制在陆地内，避免海洋上飘浮城市灯光
city_lights = np.clip(city_lights * land_binary, 0.0, 1.0)
night_rgb = np.stack([
    np.clip(city_lights * 255.0 * 1.15, 0, 255),
    np.clip((city_lights ** 1.15) * 205.0, 0, 255),
    np.clip((city_lights ** 1.6) * 115.0, 0, 255),
], axis=-1)
night_img = Image.fromarray(night_rgb.astype(np.uint8), mode="RGB")
night_img.save(os.path.join(out_dir, "earth_night.jpg"), quality=90, optimize=True)

# 9. 带纬向急流与涡旋扰动的大气云层贴图
c_base = tileable_fbm(W, H, octaves=6, base_freq_x=8, base_freq_y=5)
c_warp = tileable_fbm(W, H, octaves=4, base_freq_x=6, base_freq_y=3)
c_fine = tileable_fbm(W, H, octaves=5, base_freq_x=28, base_freq_y=14)

# 沿纬向拉伸并叠加斜压涡旋扭曲
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
swirl_x = np.floor(xx + (c_warp - 0.5) * 140.0 + np.sin(yy / H * math.pi * 6.0) * 35.0).astype(np.int32) % W
swirl_y = np.clip(np.floor(yy + (c_base - 0.5) * 75.0).astype(np.int32), 0, H - 1)
warped = c_base[swirl_y, swirl_x]

# 热带辐合带(ITCZ)与中纬度西风带云量略多
band_boost = 0.08 * np.exp(-((lats - 5.0) / 8.0) ** 2) + 0.08 * np.exp(-((abs_lat - 48.0) / 14.0) ** 2)
cloud_density = warped * 0.62 + c_fine * 0.38 + band_boost
cloud_alpha = np.clip((cloud_density - 0.50) * 3.1, 0.0, 1.0) ** 1.15
cloud_rgba = np.zeros((H, W, 4), dtype=np.uint8)
cloud_rgba[..., 0] = 246
cloud_rgba[..., 1] = 250
cloud_rgba[..., 2] = 255
cloud_rgba[..., 3] = np.clip(cloud_alpha * 225.0, 0, 255).astype(np.uint8)
cloud_img = Image.fromarray(cloud_rgba, mode="RGBA")
cloud_img.save(os.path.join(out_dir, "earth_clouds.png"), optimize=True)

print("Earth textures generated successfully in", out_dir)
`;

try {
  execFileSync('python', ['-c', pyScript, TMP_GEOJSON, OUT_DIR], { stdio: 'inherit' });
} finally {
  if (fs.existsSync(TMP_GEOJSON)) fs.unlinkSync(TMP_GEOJSON);
}
