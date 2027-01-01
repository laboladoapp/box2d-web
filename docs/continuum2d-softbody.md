# Continuum2D 连续介质软体接入指南（Web / Cocos / C17）

本文档面向需要在业务项目（如 HTML5 物理游戏、Node.js 无头验证或 Cocos Creator 工程）中接入 **Continuum2D（SNH-XPBD 2D 连续介质有限元软体 + Box2D v3 刚柔双向耦合）** 的开发者。所有接口名称、参数默认值与行为契约均与 `@labolado/box2d-web@1.6.4` / `@labolado/cocos-box2d-sdk@1.6.x` 及底层 `continuum2d` 内核实测对齐。

## 1. 架构分层与产物位置

| 层级 | 仓库 / 包名 | 本地构建产物 / 路径 | 适用场景 |
| :--- | :--- | :--- | :--- |
| **Web / HTML5 / Node** | `@labolado/box2d-web` | `labolado-box2d-web-1.7.0.tgz`（解压目录：`.build/web-package/package/`） | 纯前端 Canvas / WebGL 游戏、Vite 工程、原生浏览器 ESM、Node 20+ 自动化测试 |
| **Cocos Creator 3.8.8** | `@labolado/cocos-box2d-sdk` | `B2PhysicsSystem.instance.world`（Web 端走 WASM SIMD128，原生 iOS/Android/macOS/Windows 自动走 C/C++ JSB） | Cocos Creator 跨平台项目，同一套 TS 代码双端零改动运行 |
| **C17 原生内核** | `labolado/continuum2d` | `box2d-v3.2/v2/third_party/continuum2d/`（`continuum2d.h`、`continuum2d_box2d.h`） | 脱离 TS/Cocos 直接在 C/C++ 宿主或原生 `erincatto/box2d` v3 中使用 |

## 2. Web / HTML5 项目安装与初始化

### 方式 A：通过 npm 安装本地 `.tgz` 包（Vite / Webpack / esbuild / Node.js）

```bash
npm install ./labolado-box2d-web-1.7.0.tgz
```

浏览器端请将成对构建产出的 `cb2v2.js` 与 `cb2v2.wasm` 复制到静态资源目录（切勿让打包器混入业务 chunk）：

```bash
mkdir -p public/runtime
cp node_modules/@labolado/box2d-web/dist/runtime/cb2v2.js public/runtime/
cp node_modules/@labolado/box2d-web/dist/runtime/cb2v2.wasm public/runtime/
```

### 方式 B：无打包器原生浏览器 ESM（直接拷贝 `vendor/box2d/`）

若宿主项目是不经过 npm 打包的原生 HTML5 ESM 工程，直接复制构建好的 `dist/` 目录即可（零外部运行时依赖）：

```bash
mkdir -p vendor/box2d
cp -R node_modules/@labolado/box2d-web/dist/* vendor/box2d/
```

在业务 ESM 脚本中直接按相对路径导入，无需额外传 `runtimeUrl` / `wasmUrl`（默认自动加载同目录下的 `./runtime/cb2v2.js` 与 `./runtime/cb2v2.wasm`）：

```js
import { createBox2DWorld, FixedStepScheduler } from './vendor/box2d/index.js';

const { world } = await createBox2DWorld({
  gravity: { x: 0, y: -9.81 },
});
console.log('Continuum2D supported:', world.hasContinuumSoftBodySupport()); // true
```

> 若静态资源挂载在自定义路径（如 `/assets/box2d/cb2v2.js`），可在 `createBox2DWorld({ runtimeUrl, wasmUrl, gravity })` 中显式指定。通过 URL 加载时需走 HTTP(S) 服务（`.wasm` 响应头为 `application/wasm`）；单 HTML 或离线沙箱环境可直接传入预解码 `wasmBinary` 零请求实例化。

## 3. 快速上手：像素坐标转换、软体创建、刚柔碰撞与零拷贝渲染

物理引擎内部严格使用 **国际单位制（米 `m`、秒 `s`、弧度 `rad`）且默认 Y 轴朝上（`gravity.y = -9.81`）**。若业务画面采用 Canvas 2D 屏幕坐标（像素 `px`，Y 轴朝下），推荐按固定比例（如 `PTM = 50` 像素/米）按下述模式做双向转换：

```js
import { createBox2DWorld } from '@labolado/box2d-web';

const PTM = 50; // 50 px = 1 m
const pxToM = (xPx, yPx) => ({ x: xPx / PTM, y: -yPx / PTM });
const mToPx = (xM, yM) => ({ x: xM * PTM, y: -yM * PTM });

// 生成矩形规则三角网（输入屏幕像素范围，输出物理米坐标网格）
function buildRectSoftMeshPx(leftPx, topPx, widthPx, heightPx, cols = 6, rows = 3) {
  const vertices = [];
  const triangles = [];
  for (let r = 0; r < rows; r++) {
    const yPx = topPx + (heightPx * r) / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const xPx = leftPx + (widthPx * c) / (cols - 1);
      vertices.push(pxToM(xPx, yPx));
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const v00 = r * cols + c;
      const v10 = v00 + 1;
      const v01 = v00 + cols;
      const v11 = v01 + 1;
      // C 内核在提交时会自动将三角形绕序归一化为物理空间逆时针（CCW）
      triangles.push([v00, v10, v11], [v00, v11, v01]);
    }
  }
  return { vertices, triangles };
}

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.81 } });

// 1. 静态地面（屏幕 y = 500 px，半宽 300 px，半高 25 px）
const floorPos = pxToM(400, 500);
const floor = world.createBody({ type: 'static', position: floorPos });
floor.addCollider({
  geometry: { kind: 'box', halfWidth: 300 / PTM, halfHeight: 25 / PTM },
  friction: 0.75,
});

// 2. 创建果冻缓冲软垫（屏幕 [310..490] x [410..470] px）
const mesh = buildRectSoftMeshPx(310, 410, 180, 60, 7, 3);
const jelly = world.createContinuumSoftBody({
  vertices: mesh.vertices,
  triangles: mesh.triangles,
  youngsModulus: 45000,
  poissonRatio: 0.43,
  density: 180,
  pressureStiffness: 25000,
  rayleighDamping: 0.002,
  velocityDamping: 0.15,
  friction: 0.65,
  proxySpacing: 0.06,
  substeps: 6,
  solverIterations: 1,
});

// 3. 在软垫正上方创建 Box2D 动态刚体球（无需手动绑关节即可自动发生双向碰撞与缓冲反弹）
const egg = world.createBody({ type: 'dynamic', position: pxToM(400, 200) });
egg.addCollider({
  geometry: { kind: 'circle', radius: 18 / PTM },
  density: 120,
  friction: 0.5,
  restitution: 0.1,
});

// 提交初始创建指令，立即可读取归一化后的三角形索引与初始指标
world.flush();
let triIndices = jelly.triangles(); // Uint32Array, 长度为 triangleCount * 3

// 4. 每帧步进与零拷贝读取顶点渲染
function stepAndRender(ctx) {
  world.step(1 / 60, 4);

  // meshView() 直接映射 WASM HEAPF32 线性内存，每帧零 GC 分配
  const { vertexCount, positions } = jelly.meshView();
  ctx.fillStyle = 'rgba(255, 120, 180, 0.85)';
  for (let t = 0; t < triIndices.length; t += 3) {
    const i0 = triIndices[t], i1 = triIndices[t + 1], i2 = triIndices[t + 2];
    if (i0 >= vertexCount || i1 >= vertexCount || i2 >= vertexCount) continue;
    const p0 = mToPx(positions[i0 * 2], positions[i0 * 2 + 1]);
    const p1 = mToPx(positions[i1 * 2], positions[i1 * 2 + 1]);
    const p2 = mToPx(positions[i2 * 2], positions[i2 * 2 + 1]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.fill();
  }
}
```

## 4. 刚柔双向铆接（Pin）与实时切割（Cut）

### 4.1 绑定软体与 Box2D 刚体（车轮、铰链底座、挂钩、复合机械结构）

`soft.createPin(def)` 支持将软体内部任意三角形的重心坐标锚点 `(triangleIndex, [w0, w1, w2])` 与任意 Box2D 刚体上的局部锚点 `localAnchor` 做 **双向冲量耦合**（软体重量会拉动动态刚体，刚体运动也会牵引软体；若关联刚体被 `body.destroy()` 销毁，底层铆钉会自动安全解绑，不会悬空崩溃）：

```js
// 将软体第 0 号三角形质心铆接到动态刚体 wheel 局部偏移 (0, -0.1 m) 处，并开启单铆钉抗扭转电机耦合
const wheelPin = jelly.createPin({
  triangleIndex: 0,
  barycentric: [1 / 3, 1 / 3, 1 / 3],
  rigidBody: wheelBody,
  localAnchor: { x: 0, y: -0.1 },
  compliance: 0, // 柔度 (m/N)：传 0 时内核按 1/(E*h) 自动在 [2e-5, 1.5e-2] 内匹配软体刚度与密度量纲（1x 与 100x 密度通用）
  collideConnected: false, // 默认 false，自动豁免该软体与所连刚体的内碰撞
  enableRotation: true, // 开启极分解旋转角度与角速度同步（单铆钉驱动软体轮必备）
  angularCompliance: 1.5e-4, // 角柔度 (rad/(N·m))：0 为刚性角锁死，连杆/软体轮建议 1e-4 ~ 2e-4
  referenceAngle: 0, // 可选初始参考角差（不传则自动采样创建瞬间刚体与软体局部夹角）
  breakForce: 600, // 可选断裂张力阈值 (N，0 表示永不断裂)
  maxStretch: 0.45, // 可选断裂最大拉伸距离 (m，0 表示不限拉伸)
});

// 运行期实时读取铆钉张力/拉伸遥测，或动态修改断裂阈值
const tel = wheelPin.telemetry(); // { pin, force, forceMagnitude, stretch, anchor, target }
wheelPin.setLimits(800, 0.5);

// 监听铆钉自动断裂事件（世界坐标 Pin 与刚体耦合 Pin 均支持）
world.on('pinBreak', (ev) => {
  console.log('pin broken:', ev.reason, ev.forceMagnitude, ev.stretch); // reason: 'force' | 'stretch' | 'both'
});
```

### 4.2 鼠标 / 触摸世界坐标拖拽

不传 `rigidBody` 时，`createPin` 作为世界坐标目标点弹簧/抓手使用，可在每帧动态更新目标位置或开关：

```js
const dragPin = jelly.createPin({
  triangleIndex: hitTriIndex,
  barycentric: [w0, w1, w2],
  target: pxToM(pointerX, pointerY),
  compliance: 5e-5,
  enabled: true,
});

// 指针移动时更新目标点
dragPin.setTarget(pxToM(nextPointerX, nextPointerY), true);

// 松手时停用或销毁
dragPin.destroy();
```

### 4.3 固定单个顶点与施加局部冲量

```js
// 将第 0 号顶点设为静态固定点（invMass = 0），传正数可恢复动态质量
jelly.setVertexInvMass(0, 0);

// 向第 2 号三角形重心施加瞬时冲量（单位：N·s = kg·m/s）
jelly.applyAnchorImpulse(2, [1 / 3, 1 / 3, 1 / 3], { x: 0, y: 4.5 });
```

### 4.4 实时线段切割（`cutSegment`）

调用 `jelly.cutSegment(a, b)` 会沿世界坐标线段 `a -> b` 劈开相交的内部网格边、分裂顶点并自动重建外边界碰撞代理。**注意：切割会改变 `vertexCount` 及三角形顶点索引映射，步进后需重新拉取 `jelly.triangles()`**：

```js
const prevVerts = jelly.metrics().vertexCount;
jelly.cutSegment(pxToM(slashStartX, slashStartY), pxToM(slashEndX, slashEndY));
world.step(1 / 60, 4);

const nextMetrics = jelly.metrics();
if (nextMetrics.vertexCount !== prevVerts) {
  triIndices = jelly.triangles(); // 拓扑已分裂，刷新渲染三角形索引缓存
}
```

## 5. TypeScript / JavaScript API 参数全表

### 5.1 `world.createContinuumSoftBody(def: ContinuumSoftBodyDef)`

| 字段名 | 类型 | 默认值 | 取值约束与物理说明 |
| :--- | :--- | :--- | :--- |
| `vertices` | `readonly Vec2[] \| Float32Array` | 必填 | 静止网格顶点坐标（单位：`m`），至少 3 个顶点，上限 `16384`；`Float32Array` 为 `[x0, y0, x1, y1, ...]` |
| `triangles` | `readonly [number, number, number][] \| Uint32Array` | 必填 | 三角形顶点索引，至少 1 个三角形，上限 `32768`；每个三角形静止有向面积绝对值必须 `> 1e-10`（禁止共线退化） |
| `youngsModulus` | `number` | `45000` | 杨氏模量 $E$（2D 单位：`N/m`），控制抗拉压整体硬度；当 `mu <= 0` 时由 $(E, \nu)$ 自动换算拉梅常数 |
| `poissonRatio` | `number` | `0.43` | 泊松比 $\nu \in [0, 0.499)$，越接近 `0.48` 体积/面积不可压缩感（果冻肉感）越强 |
| `mu` / `lambda` | `number` | `0` / `0` | 可选直接指定拉梅剪切模量 $\mu$ 与第一拉梅参数 $\lambda$（均 `<= 0` 时使用 `youngsModulus` + `poissonRatio`） |
| `density` | `number` | `200` | 2D 面密度（`kg/m²`），必须 `> 0`；**必须与所耦合的 Box2D 刚体保持同一质量量纲**（若刚体采用 `wood=1.2`、`iron=7.5` 等 `1×` 自然密度，软体应同样用 `0.8 ~ 3.0` 并按 $E/\rho$ 同比例配置 `youngsModulus ~ 800..12000`，**切勿单方面将软体密度放大 `24×`**） |
| `pressureStiffness` | `number` | `25000` | 全局轮廓面积保持刚度（`>= 0`），防止大冲击下软体整体塌缩，`0` 表示关闭全局面积约束 |
| `restAreaScale` | `number` | `1.0` | 目标膨胀系数（`> 0`），`> 1.0` 产生充气鼓胀效果 |
| `rayleighDamping` | `number` | `0.002` | SNH 应变率瑞利阻尼（`>= 0`），抑制高频网格颤振而不拖慢整体自由落体 |
| `velocityDamping` | `number` | `0.15` | 全局线性速度阻尼（`>= 0`），单位 `1/s` |
| `friction` | `number` | `0.5` | 软体边界与刚体接触的摩擦系数（`>= 0`），实际接触摩擦取 $\sqrt{\mu_{\text{soft}} \cdot \mu_{\text{rigid}}}$ |
| `restitution` | `number` | `0.0` | 软体边界弹性恢复系数（`[0, 1]`），软-刚接触有效恢复系数取 $\max(e_{\text{soft}}, e_{\text{rigid}})$，运行期可通过 `soft.setRestitution(e)` 动态调整 |
| `hitEvents` / `hitEventThreshold` | `boolean` / `number` | `false` / `0.5` | 开启后当碰撞冲量超过阈值时触发 `world.on('softBodyHit', (softBody, other, hit) => ...)` 事件 |
| `adhesionStrength` | `number` | `0` | 软-刚与软-软接触表面粘附强度（`>= 0`，推荐 `400 ~ 1200`），启用后支持贴附静态竖墙、软-软/软-刚持久粘连键与倒挂软体天花板 |
| `adhesionMaxLength` | `number` | `0` | 持久粘连拔丝键的最大断裂拉丝长度（`m`，`0` 表示内核按单元尺寸自动推导默认值）；运行期可通过 `soft.setAdhesion(strength, maxLength)` 动态调节 |
| `tearStretchThreshold` | `number` | `0` | 过载自动撕裂主拉伸比阈值（`0` 关闭；启用时建议 `1.6 ~ 2.5`），超限后在交错步进末尾自动切分网格并迁移铆钉 |
| `tearConsecutiveSteps` | `number` | `3` | 连续超限帧数/子步计数阈值，防止瞬时尖峰误触发自动撕裂 |
| `filter`（或顶层 `categoryBits` / `maskBits` / `groupIndex`） | `FilterInput` | `1n` / `~0n` / `0` | 64 位碰撞过滤位（同时兼容 `{ category, mask, group }` 与 `{ categoryBits, maskBits, groupIndex }`）；显式传入 `maskBits: 0n` 可作为全屏蔽层生效 |
| `proxySpacing` | `number` | `0.06` | 外边界碰撞代理采样间距（`m`，必须 `> 1e-4`）；建议取最小刚体半径的 `0.3 ~ 0.5` 倍 |
| `positionOffset` | `Vec2` | `{ x: 0, y: 0 }` | 初始世界坐标平移（在 `initialAngle` 旋转之后叠加） |
| `initialAngle` | `number` | `0` | 初始逆时针旋转角（弧度 `rad`） |
| `initialVelocity` | `Vec2` | `{ x: 0, y: 0 }` | 初始线速度（`m/s`） |
| `substeps` | `number` | `6` | 每帧连续介质子步数（`1..64`）；与 `world.step(dt, box2dSubSteps)` 配合时实际取 `max(substeps, box2dSubSteps)` |
| `solverIterations` | `number` | `1` | 每个子步内的 XPBD 约束迭代次数（`1..32`），SNH-XPBD 在 `substeps = 6, solverIterations = 1` 下即可稳定抗翻转 |
| `userData` | `unknown` | `undefined` | 业务侧自定义挂载对象，原样保存在实例 `soft.userData` 上 |

### 5.2 实测材质预设参考

| 材质风格 | `youngsModulus` | `poissonRatio` | `density` | `pressureStiffness` | `rayleighDamping` | `velocityDamping` | `substeps` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1× 自然量纲布丁果冻（配刚体 `1..8`）** | `1200 ~ 2400` | `0.43` | `1.0 ~ 1.5` | `900 ~ 1500` | `0.002` | `0.15` | `4 ~ 6` |
| **1× 自然量纲承重软梁/软轮（配刚体 `1..8`）** | `3500 ~ 12000` | `0.42` | `1.2 ~ 2.0` | `2000 ~ 6000` | `0.002` | `0.10` | `4 ~ 6` |
| **100× 重质量量纲布丁果冻（配刚体 `100..800`）** | `32000 ~ 48000` | `0.43` | `160 ~ 200` | `25000` | `0.002` | `0.15` | `6` |
| **100× 重质量高弹凝胶蹦床（配刚体 `100..800`）** | `75000 ~ 110000` | `0.45` | `180` | `45000` | `0.0008` | `0.05` | `6 ~ 8` |
| **100× 重质量高阻尼软垫（配刚体 `100..800`）** | `120000 ~ 180000` | `0.40` | `240` | `60000` | `0.006` | `0.30` | `8` |

### 5.3 实例读取、碰撞豁免与过载撕裂事件

- **`soft.setRestitution(restitution)` / `soft.restitution`、`soft.setFriction(friction)` / `soft.friction`、`soft.setPressureStiffness(pressureStiffness)` / `soft.pressureStiffness`、`soft.setAdhesionStrength(strength)` / `soft.adhesionStrength` / `soft.adhesionMaxLength`**：运行期无需销毁重建网格或铆钉即可动态切换表面摩擦（如油面打滑、冰霜减速）、内部充气/失压刚度（如摇晃碳酸铝罐增压或刺破果实泄压）及粘附强度（`setAdhesionStrength` 保留当前 `adhesionMaxLength`，切分出的子软体自动继承父软体的全部 5 项运行期标量）。
- **`soft.weld(otherSoftBody, { maxDistance })` 与 `world.on('softBodyWeld', handler)`**：将距离不超过 `maxDistance` 的两块同世界软体边界顶点在线缝合合并至当前软体（自动迁移三角形、逐三角形材质与铆钉，销毁被合并的源软体并派发 `softBodyWeld` 事件）。
- **`world.setContinuumMaterialDef(materialId, def)`、`soft.setTriangleMaterials(...)`、`soft.setRegionMaterial(region)` 与 `soft.triangleMaterials()`**：
  - `ContinuumMaterialDef` 除支持逐材质 `youngsModulus`、`poissonRatio`、塑性（`yieldStrain`、`creepRate`、`recoveryRate`、`maxPlasticStrain`）与 `tearStretchThreshold` 外，还支持可选 `friction`（`>= 0`）与 `adhesionStrength`（`[0, 1e7]`）：省略时自动继承所属软体的 `soft.friction` / `soft.adhesionStrength`；显式设为 `0` 可在粘性软体上构造不粘底脆皮（注意软-软粘附键取接触双方有效粘附的 `max`，因此 `0` 表示自身不提供粘附，若贴靠另一高粘附软体仍会被对方粘住）。
  - `soft.setTriangleMaterials(materialIds)`（全量数组）与 `soft.setTriangleMaterials(triangleIndices, materialIds | scalarMaterialId)`（按变形后精确三角形索引局部覆写，如 `softBodyHit` 回调中的 `hit.triangleIndex` 局部煎烤结壳）在步进外或 `softBodyHit`/`softBodyTear` 回调后调用 `soft.triangleMaterials()` 会自动同步最新材质数组；三角形索引在下次拓扑分裂/缝合（`cutSegment`、撕裂或 `weld`）前保持稳定。
- **`soft.resetPlasticity(rateHz?)`**：不传参或传 `0` 时立即将塑性形变张量重置为 `Fp = I`（保留旧行为；若顶点仍处于深凹陷且未锁定，瞬间大弹性回弹可能触发轻微二次屈服）；传入指数衰减率 `rateHz`（`[0.1, 1000]`，单位 `1/s`，时间常数 `1 / rateHz`）时，C 内核按指数速率平滑恢复 `Fp -> I`，同时解除塑性凹坑压力屏蔽并在顶点弹回稳定前抑制瞬态重屈服，单次调用即可实现充气铝罐平滑无残余弹回。
- **`world.adhesionBondsView()` / `soft.adhesionBondsView()` 与 `soft.setAdhesion(strength, maxLength)`**：零拷贝只读视图，返回当前所有活跃的软-软与软-刚持久粘连拔丝键 `{ count, bonds: Float32Array(count * 5), snapCount, snapImpulse }`（每键 5 浮点 `[ax, ay, bx, by, stretchRatio]`），以及本帧（按查询对象精确过滤的）拉断键数量与拔丝回弹总冲量，可直接驱动拔丝渲染与拉断音效。**注意：WASM 端 `bonds` 复用后端单份零拷贝暂存区，仅在同后端下一次调用 `adhesionBondsView()` 或 WASM 堆扩容前有效；跨查询保留请调用 `bonds.slice()`。**
- **`world.pinTelemetry()` / `soft.pinTelemetry()` / `pin.telemetry()` 与 `world.on('pinBreak', handler)`**：查询活跃铆钉的实时张力向量、张力模长、拉伸量及锚点/目标点世界坐标；当铆钉超过 `breakForce` 或 `maxStretch` 时内核自动解绑释放句柄，并经由 `pinBreak` 事件通知业务层。
- **`soft.setRegionRestScale({ restMin, restMax, axis, scaleAlong, scaleAcross, rate })`**：对指定静止区域施加各向异性静止形变梯度生长或收缩（如肌肉收缩、植物生长推进）。
- **`world.on('softBodyHit', (softBody, other, hit) => ...)`**：当开启 `hitEvents: true` 时回传碰撞点 `point`、外法线 `normal`、冲量 `impulse`、接近速度 `approachSpeed` 及命中三角形 `triangleIndex` 与重心坐标 `barycentric`。
- **软体精确网格空间查询（步进前首帧与步进后均可直接查询，不会混入 `world.query.rayCastClosest` 等纯刚体查询结果）**：
  - `world.query.rayCastSoftBodyClosest(origin, translation, filter?)` / `world.query.rayCastSoftBodyAll(origin, translation, filter?)`
  - `world.query.pointQuerySoftBody(point, filter?)` / `world.query.overlapAABBSoftBody(lower, upper, filter?)`
  - 单软体实例快捷查询：`soft.rayCast(origin, translation)` 与 `soft.testPoint(point)`
- **`world.setNoCollide(softA, softB, noCollide)`**：动态设置两块连续介质软体之间是否免碰撞（如多部件拼装软体机器人的相邻部位）。
- **`soft.addExcludedRigidBody(rigidBody)` / `soft.removeExcludedRigidBody(rigidBody)`**：手动添加或移除该软体与指定 Box2D 刚体之间的碰撞豁免。
- **`world.on('softBodyTear', handler)`**：监听过载自动撕裂事件（由 `tearStretchThreshold` 触发），回调负载包含 `{ parentSoftBody, childSoftBodies, migratedPins, detachedPins }`，便于业务侧同步新建渲染 Mesh 与更新铆钉归属。
- **`soft.meshView(): SoftbodyMeshBatch`**：返回 `{ vertexCount, positions, velocities }`，其中 `positions` 与 `velocities` 在 WASM 端为 `HEAPF32` 零拷贝子视图（长度均为 `vertexCount * 2`）。**仅限当帧同步读取渲染**，若期间触发了 WASM 内存扩容，旧视图 `ArrayBuffer` 会 detach，再次调用 `soft.meshView()` 会自动重绑最新内存。
- **`soft.meshSnapshot(): SoftbodyMeshBatch`**：返回独立拷贝的 `Float32Array`，可安全跨帧持久化保存或用于回放比对。
- **`soft.triangles(): Uint32Array`**：返回长度为 `triangleCount * 3` 的局部顶点索引数组（已保证逆时针 CCW 绕序）。
- **`soft.metrics(): SoftbodyMetrics`**：
  - `vertexCount` / `triangleCount` / `boundaryEdgeCount`：当前实时网格规模
  - `simdBackendId`：当前生效的硬件加速后端（`0` = Portable Scalar，`1` = ARM64 NEON，`2` = WebAssembly SIMD128）
  - `restArea` / `currentArea`：静止面积与当前面积（`currentArea / restArea` 正常在 `0.92 ~ 1.05` 之间）
  - `minDetF`：全网格最小形变梯度行列式 $\min \det(F)$（`> 0` 表示零单元翻转；SNH-XPBD 即使遭遇极端挤压发生局部 `< 0` 也能自动恢复至正面积）
  - `totalEnergy` / `momentumX` / `momentumY`：总机械能（动能 + 重力势能 + SNH 弹性能）与线动量分量

## 6. 关键工程契约与常见避坑清单

1. **命令缓冲延迟生效（`pendingCreate`）**：
   `createContinuumSoftBody`、`createPin`、`cutSegment`、`setVertexInvMass`、`applyAnchorImpulse` 均写入双缓冲命令队列，在下次 `world.step()` 或 `world.flush()` 时批量提交到底层 C 内核。刚创建软体尚未 `flush()` / `step()` 时，`meshView()` 与 `triangles()` 返回空数组；若需要在首帧渲染前读取初始网格，请先调用一次 `world.flush()`。
2. **自定义多边形剖分建议**：
   对于玩家手绘或布尔裁剪出的任意凹多边形，切勿只做简单扇形剖分（狭长三角形会导致局部刚度不均）。建议在外轮廓按固定步长（如 `25 ~ 40 px`）重采样并在内部撒点后做受约束 Delaunay 剖分（CDT），保证内部三角形最小角 `>= 20°`。
3. **销毁与生命周期**：
   移除单个软体时调用 `soft.destroy()`（其名下所有 `pin` 会自动级联失效）；切换关卡销毁整个世界时调用 `world.destroy()` 即可一次性释放全部 Box2D 与 Continuum2D 原生内存。

## 7. Cocos Creator 3.8.8 与 C17 原生直连速查

### 7.1 Cocos Creator 3.8.8（Web WASM + Native JSB 统一接口）

在挂载了 `B2PhysicsSystem` 的场景中等待 `await B2PhysicsSystem.instance.ready` 后，直接通过 `B2PhysicsSystem.instance.world` 调用完全相同的 API，无需编写任何平台分支：

```ts
const sys = B2PhysicsSystem.instance!;
await sys.ready;
const ppm = sys.pixelsPerMeter;

const soft = sys.world.createContinuumSoftBody({
  vertices: localVertsMeters,
  triangles: triIndices,
  youngsModulus: 48000,
  poissonRatio: 0.43,
});
sys.world.flush();
```

### 7.2 纯 C17 直连上游 `erincatto/box2d` v3（不经 `cocos-box2d`）

若在独立 C/C++ 项目中使用 `v2/third_party/continuum2d`，开启 `-DC2D_WITH_BOX2D=ON -DC2D_BOX2D_DIR=/path/to/box2d` 链接 `continuum2d_box2d` 静态库即可直接驱动原生 `b2WorldId` 与 `b2BodyId`：

```c
#include <box2d/box2d.h>
#include "continuum2d_box2d.h"

b2WorldDef b2_def = b2DefaultWorldDef();
b2WorldId b2_world = b2CreateWorld(&b2_def);

c2d_world_def c2d_def = c2d_default_world_def();
c2d_b2_world *coupled = c2d_b2_world_create(b2_world, &c2d_def, 1024);

c2d_softbody_def sb_def = c2d_default_softbody_def();
sb_def.vertices = verts;
sb_def.vertex_count = vert_count;
sb_def.triangles = tris;
sb_def.triangle_count = tri_count;
c2d_body_id sb = c2d_b2_softbody_create(coupled, &sb_def);

// 每个时间步自动完成 Box2D 刚体子步推进、AABB 接触代理碰撞与双向铆钉冲量同步
c2d_b2_world_step(coupled, 1.0f / 60.0f, 6);
```
