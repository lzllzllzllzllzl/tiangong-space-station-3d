/**
 * 地球与深空环境模块
 * --------------------------------------------------------------------------
 * 负责构建：
 * 1. 高精度自转地球（昼面地表 + 切线空间法线起伏 + 海洋高光 + 夜面城市灯光自动过渡）
 * 2. 独立旋转大气云层（根据太阳光照方向自动呈现晨昏线明暗变化）
 * 3. 物理感大气瑞利散射辉光层（自定义 GLSL Shader）
 * 4. 深空星场粒子系统（THREE.Points 多光谱恒星 + 银河带疏密分布）及太阳辉光
 */
import * as THREE from 'three';

/**
 * 创建地球、云层、大气层与深空星空
 * @param {THREE.Vector3} sunDirection 归一化太阳光方向向量
 * @returns {{ group: THREE.Group, update: (dt: number, elapsed: number) => void }}
 */
export function createEarthAndSpace(sunDirection) {
  const group = new THREE.Group();
  group.name = 'EarthAndSpaceEnvironment';

  // 1. 深空星场粒子系统（THREE.Points）
  const starField = createStarfield();
  group.add(starField);

  // 2. 远景太阳辉光（指示主光源来向）
  const sunGlow = createSunGlow(sunDirection);
  group.add(sunGlow);

  // 3. 地球系统（置于空间站下方近地轨道 400km 视觉比例）
  const EARTH_RADIUS = 112;
  const earthSystem = new THREE.Group();
  earthSystem.name = 'EarthSystem';
  earthSystem.position.set(0, -(EARTH_RADIUS + 25), -14);
  // 调整地轴倾角，使中纬度东亚/太平洋海域与丰富云系位于空间站正下方，避免北极极点直对镜头
  earthSystem.rotation.set(0.92, 0.18, -0.32);
  group.add(earthSystem);

  const loader = new THREE.TextureLoader();
  const loadTex = (url, isSRGB = false) => {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const dayTex = loadTex('./assets/textures/earth_day.jpg', true);
  const nightTex = loadTex('./assets/textures/earth_night.jpg', true);
  const specTex = loadTex('./assets/textures/earth_spec.jpg', false);
  const normalTex = loadTex('./assets/textures/earth_normal.jpg', false);
  const cloudsTex = loadTex('./assets/textures/earth_clouds.png', true);

  const sunDirUniform = { value: sunDirection.clone().normalize() };

  // 3.1 地球地表着色器（支持法线贴图、海洋镜面反射、夜面城市灯光与晨昏过渡）
  const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 96, 64);
  const earthMat = new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayTex },
      uNightMap: { value: nightTex },
      uSpecMap: { value: specTex },
      uNormalMap: { value: normalTex },
      uSunDir: sunDirUniform,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uSpecMap;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      // 通过屏幕空间偏导构建切线空间法线扰动（无需预计算顶点切线）
      vec3 perturbNormal(vec3 N, vec3 pos, vec2 uv) {
        vec3 mapN = texture2D(uNormalMap, uv).xyz * 2.0 - 1.0;
        vec3 dp1 = dFdx(pos);
        vec3 dp2 = dFdy(pos);
        vec2 duv1 = dFdx(uv);
        vec2 duv2 = dFdy(uv);

        vec3 dp2perp = cross(dp2, N);
        vec3 dp1perp = cross(N, dp1);
        vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
        vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
        float invMax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-6);
        mat3 TBN = mat3(T * invMax, B * invMax, N);
        return normalize(TBN * vec3(mapN.x * 0.55, mapN.y * 0.55, mapN.z));
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 N_perturbed = perturbNormal(N, vWorldPos, vUv);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        float ndotlRaw = dot(N, L);
        float ndotl = dot(N_perturbed, L);

        // 平滑的晨昏线光照衰减
        float dayFactor = smoothstep(-0.14, 0.24, ndotlRaw);
        float diffuse = max(ndotl, 0.0) * 1.12;

        vec3 dayColor = texture2D(uDayMap, vUv).rgb;
        vec3 nightLights = texture2D(uNightMap, vUv).rgb;
        float specMask = texture2D(uSpecMap, vUv).r;

        // 海洋太阳耀光 (Blinn-Phong)
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N_perturbed, H), 0.0), 42.0) * specMask * 0.65 * dayFactor;

        // 晨昏线散射暖橙带
        float twilight = exp(-pow((ndotlRaw - 0.02) / 0.13, 2.0));
        vec3 twilightTint = vec3(0.95, 0.36, 0.12) * twilight * 0.22;

        // 视角边缘大气瑞利蓝光混合
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 atmoScatter = vec3(0.24, 0.56, 1.0) * fresnel * (0.12 + 0.68 * dayFactor);

        // 昼面 + 暗面极微弱星光环境色 + 暗面城市灯光
        vec3 litDay = dayColor * (diffuse + 0.045) + vec3(1.0, 0.96, 0.88) * spec + twilightTint;
        float nightMask = smoothstep(0.12, -0.22, ndotlRaw);
        vec3 litNight = dayColor * 0.025 + nightLights * (1.85 * nightMask);

        vec3 finalColor = mix(litNight, litDay, dayFactor) + atmoScatter;
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  });

  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthMesh.name = 'EarthSurface';
  // 初始经度旋转：让中国及东亚位于空间站正下方偏阳面，晨昏线横贯西侧展现夜面城市灯光
  earthMesh.rotation.y = THREE.MathUtils.degToRad(-210);
  earthSystem.add(earthMesh);

  // 3.2 独立云层球壳（带昼夜晨昏明暗着色的自定义着色器）
  const cloudsGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.0085, 80, 56);
  const cloudsMat = new THREE.ShaderMaterial({
    uniforms: {
      uCloudsMap: { value: cloudsTex },
      uSunDir: sunDirUniform,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCloudsMap;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vec4 tex = texture2D(uCloudsMap, vUv);
        vec3 N = normalize(vWorldNormal);
        float ndotl = dot(N, normalize(uSunDir));
        float light = smoothstep(-0.18, 0.35, ndotl);
        float twilight = exp(-pow((ndotl - 0.01) / 0.14, 2.0));

        vec3 cloudCol = mix(vec3(0.05, 0.08, 0.14), vec3(0.96, 0.98, 1.0), light);
        cloudCol += vec3(0.85, 0.42, 0.18) * twilight * 0.35;

        float alpha = tex.a * (0.28 + 0.62 * light);
        gl_FragColor = vec4(cloudCol, alpha);
      }
    `,
  });

  const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
  cloudsMesh.name = 'EarthClouds';
  cloudsMesh.rotation.y = earthMesh.rotation.y;
  earthSystem.add(cloudsMesh);

  // 3.3 大气层外圈瑞利散射辉光（BackSide + 太阳方向调制）
  const atmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.052, 80, 56);
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: sunDirUniform,
    },
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // BackSide 法线朝外，边缘处 dot(N, V) 接近 0，中心处接近 -1
        float rim = clamp(0.68 + dot(N, V), 0.0, 1.0);
        float intensity = pow(rim, 3.8);
        float sunFactor = smoothstep(-0.35, 0.45, dot(N, L));

        vec3 dayAtmo = vec3(0.26, 0.64, 1.0);
        vec3 terminatorAtmo = vec3(0.18, 0.45, 0.92);
        vec3 col = mix(terminatorAtmo, dayAtmo, sunFactor);

        gl_FragColor = vec4(col * intensity * (0.16 + 0.95 * sunFactor), intensity * 0.85);
      }
    `,
  });

  const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
  atmoMesh.name = 'EarthAtmosphereHalo';
  earthSystem.add(atmoMesh);

  return {
    group,
    earthSystem,
    setSunDirection(dir) {
      sunDirUniform.value.copy(dir).normalize();
      sunGlow.position.copy(dir).normalize().multiplyScalar(420);
    },
    update(dt, elapsed) {
      // 地球缓慢自转，云层略快产生大气流动感
      earthMesh.rotation.y += dt * 0.014;
      cloudsMesh.rotation.y += dt * 0.0195;
      starField.rotation.y += dt * 0.0008;
      sunGlow.material.uniforms.uTime.value = elapsed;
    },
  };
}

/**
 * 创建深空稀疏多光谱恒星粒子系统
 */
function createStarfield() {
  const starCount = 4200;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);

  // 确定性伪随机，保证每次打开星图优雅一致
  let seed = 9212021;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const palette = [
    new THREE.Color('#cadcff'), // 蓝白巨星
    new THREE.Color('#f4f7ff'), // 纯白恒星
    new THREE.Color('#fff4dc'), // 暖黄恒星
    new THREE.Color('#ffd9b3'), // 淡橙恒星
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 460 + rand() * 340;
    const theta = rand() * Math.PI * 2;
    // 约 30% 恒星聚集在倾斜银河带附近，其余均匀分布于天球
    let phi;
    if (rand() < 0.3) {
      const band = (rand() - 0.5) * 0.45 + (rand() - 0.5) * 0.25;
      phi = Math.PI * 0.5 + band;
    } else {
      phi = Math.acos(2 * rand() - 1);
    }

    let x = r * Math.sin(phi) * Math.cos(theta);
    let y = r * Math.cos(phi);
    let z = r * Math.sin(phi) * Math.sin(theta);

    // 将银河带倾斜 32°
    const tilt = 0.56;
    const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
    const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y2;
    positions[i * 3 + 2] = z2;

    const c = palette[Math.floor(rand() * palette.length)];
    const brightness = 0.45 + Math.pow(rand(), 2.2) * 0.55;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;

    sizes[i] = 1.1 + Math.pow(rand(), 4.0) * 3.4;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (340.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float alpha = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'DeepSpaceStarfield';
  return points;
}

/**
 * 远景太阳光晕 Billboard（提示光照方向）
 */
function createSunGlow(sunDirection) {
  const geo = new THREE.PlaneGeometry(180, 180);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // 始终面向相机
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        float core = exp(-r * 16.0);
        float halo = exp(-r * 5.2) * 0.42;
        float rays = exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 4.5) * 0.18
                   + exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 4.5) * 0.18;
        float pulse = 0.96 + 0.04 * sin(uTime * 1.4);
        vec3 col = vec3(1.0, 0.96, 0.86) * (core * 1.6 + halo + rays) * pulse;
        float alpha = clamp((core + halo + rays) * smoothstep(0.5, 0.12, r), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'SunFlareBillboard';
  mesh.position.copy(sunDirection).normalize().multiplyScalar(420);
  return mesh;
}
