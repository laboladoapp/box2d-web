# @labolado/box2d-web

独立于 Cocos Creator 的 **Box2D v3.2 + Flux2D + Continuum2D（SNH-XPBD 连续介质软体）** WebAssembly 物理包，可用于纯 Web 应用（Vite / Webpack / esbuild / 原生浏览器 ESM / 单 HTML 内联离线包）与 Node.js（20+）无头物理仿真及测试。

## 包含内容

- `@labo/core`：面向对象的物理世界 API（`createWorld`、`FixedStepScheduler`、刚体、碰撞器、关节含 `GearJoint` / `PulleyJoint` / 0Hz 松弛 `RopeJoint`、任意顶点数凸/凹多边形自动分解 `addPolygonColliders`、`onPreSolve` 接触修改与 `postSolve` 全帧冲量事件、同步预步进质量计算 `getMassData`、空间查询含软体精确网格射线/点/AABB 查询、接触冲量与碰撞事件、Flux2D 多相流体/湿沙粘土颗粒系统、Continuum2D 连续介质软体与刚柔双向耦合）。
- `@labo/backend-wasm`：`createCoreBackend` / `createBackend` WASM 桥接层（支持 WebAssembly SIMD128、预加载 `wasmBinary` 零网络请求实例化与零拷贝网格/粒子视图）。
- `dist/runtime/cb2v2.js` 与 `dist/runtime/cb2v2.wasm`：由同一次构建产出的成对 Emscripten 运行时。
- `@labolado/box2d-web/l2`：进阶 L2 接口（`createCallbackApi`、`createCollisionApi`、`createDynamicTreeApi`、`createCharacterApi`、`createDeterminismApi`、`createQueryStatsApi`）。
- `@labolado/box2d-web/extras`：可选 Web 便利层（独立子入口，不影响主入口体积），包含 Canvas 2D 渲染器（`CanvasRenderer` / `createCanvasRenderer`，支持刚体、关节、流体粒子、软体网格与精灵贴图）、鼠标/触控弹性拖拽（`createPointerDrag`）、SVG Path 采点与凹多边形碰撞体导入（`svgPathToVertices` / `svgPathToContours` / `addSvgPathColliders`），以及常用场景预设（`createWalls` / `createStack` / `createPyramid` / `createChain` / `createBridge` / `createCar` / `createNewtonsCradle`）。
- 完整 TypeScript 声明文件（`dist/index.d.ts`、`dist/l2.d.ts`）与上游许可证文本（`LICENSE`、`THIRD_PARTY_NOTICES`、`licenses/`）。

## 安装

从 Release 构建产物 `.tgz` 安装：

```sh
npm install /path/to/labolado-box2d-web-1.7.10.tgz
```

或者直接安装解压后的包目录（或发布到 npm registry 后 `npm install @labolado/box2d-web`）：

```sh
npm install /path/to/web-package/package
```

## 快速开始

### 1. 现代前端项目（Vite / Webpack / Rollup / esbuild）

`cb2v2.js` 与 `cb2v2.wasm` 为 Emscripten 独立运行时文件，建议原样复制到静态资源目录（例如 `public/runtime/`），不要让打包器把它们混入业务 chunk：

```sh
mkdir -p public/runtime
cp node_modules/@labolado/box2d-web/dist/runtime/cb2v2.js public/runtime/
cp node_modules/@labolado/box2d-web/dist/runtime/cb2v2.wasm public/runtime/
```

业务代码（TypeScript / ESM）：

```ts
import { createBox2DWorld, FixedStepScheduler } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({
  runtimeUrl: '/runtime/cb2v2.js',
  wasmUrl: '/runtime/cb2v2.wasm',
  gravity: { x: 0, y: -9.8 },
  workerCount: 1,
});

// 1. 静态地面（单位：米）
const ground = world.createBody({ type: 'static', position: { x: 0, y: -1 } });
ground.addCollider({ geometry: { kind: 'box', halfWidth: 10, halfHeight: 0.5 } });

// 2. 动态方块
const box = world.createBody({ type: 'dynamic', position: { x: 0, y: 3 } });
box.addCollider({
  geometry: { kind: 'box', halfWidth: 0.5, halfHeight: 0.5 },
  density: 1,
  friction: 0.5,
  restitution: 0.2,
});

// 3. 监听世界事件（world.on 为 world.events.on 的便捷别名）
world.on('contactBegin', (_a, _b, manifold) => {
  for (const pt of manifold.points) {
    if (pt.totalNormalImpulse > 1.0) {
      console.log('impact impulse:', pt.totalNormalImpulse, 'friction:', pt.tangentImpulse);
    }
  }
});

// 4. 固定步长循环
const scheduler = new FixedStepScheduler(1 / 60, 4, 5);
let last = performance.now();

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const { steps } = scheduler.advance(dt);
  for (let i = 0; i < steps; i++) {
    world.step(scheduler.dt, scheduler.subSteps);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

> **离线单文件 / `srcdoc` 零 `.wasm` 网络请求加载**：如果宿主运行在 `iframe srcdoc`、离线 WebView 或内联单 HTML 环境，可直接向 `createBox2DWorld({ wasmBinary })` 或 `initBox2DWeb({ wasmBinary })` 传入预解码的 `Uint8Array` / `ArrayBuffer`，此时运行时不会发起任何 `*.wasm` 网络请求。

### 2. Node.js 20+ 无头仿真 / 测试（零配置）

在 Node.js ESM 中无需手动配置路径，直接调用即可自动从包内 `./dist/runtime/` 加载 `cb2v2.js` 与 `cb2v2.wasm`：

```ts
import { createBox2DWorld } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.8 } });
try {
  const floor = world.createBody({ type: 'static', position: { x: 0, y: -0.25 } });
  floor.addCollider({ geometry: { kind: 'box', halfWidth: 5, halfHeight: 0.25 } });

  const box = world.createBody({ type: 'dynamic', position: { x: 0, y: 3 } });
  box.addCollider({ geometry: { kind: 'box', halfWidth: 0.25, halfHeight: 0.25 }, density: 1 });

  for (let i = 0; i < 60; i++) world.step(1 / 60, 4);
  console.log('box position:', box.position);
} finally {
  world.destroy();
}
```

### 3. Flux2D 流体与干沙/湿沙颗粒系统

```ts
import { createBox2DWorld, PARTICLE_FLAGS } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.8 } });
const water = world.createParticleSystem({
  radius: 0.115,
  density: 1,
  gravityScale: 1,
  maxCount: 2000,
  // 颗粒材料可选库仑内摩擦角 frictionAngle（rad，范围 [0, ~1.396]，干沙约 32°–38°）与独立黏聚力 cohesion（>=0，湿沙/粘土团聚）
});

water.createGroup({
  shape: { kind: 'circle', radius: 0.6 },
  position: { x: 0, y: 2 },
  particleFlags: PARTICLE_FLAGS.water,
  color: [64, 176, 255, 220],
});

world.step(1 / 60, 4);
// 推荐渲染路径：直接读取按系统隔离的 SoA 渲染缓冲与各向异性流体表面缓冲
const { count, positions, colors } = water.renderBuffers();
const { anisotropy, foam } = water.surfaceBuffers();
console.log('render count:', count, 'anisotropy[0..2]:', anisotropy.subarray(0, 3), 'foam[0]:', foam[0]);
world.destroy();
```

#### 粒子标志、批量修改与力场

- `PARTICLE_FLAGS`：`water`(0)、`wall`(4)、`spring`(8)、`elastic`(16)、`viscous`(32)、`powder`(64)、`tensile`(128)、`colorMixing`(256)，可用 `|` 组合。`spring` 和 `elastic` 只在 `createGroup` 时生效（创建时记录静止形状），事后改到单个粒子上无效。`GROUP_FLAGS`：`rigid`、`canBeEmpty`。
- `floatRestingBodies`（创建选项，也可随时改 `system.floatRestingBodies`，默认 `false`）：让比流体轻的刚体从静态地面上浮起。粒子钻不进贴地物体的底缝，所以默认情况下贴地的轻物体不受浮力、不会上浮。开启后用估算的水压补上这部分力，适合“注水后玩具浮起”这类关卡。限制：只对静态碰撞体有效；浅水里被水砸中的轻物体可能弹起一点；密度接近流体的物体可能停在低处；三个以上紧挨成排的物体、紧贴重物或墙角的物体，以及在深水底沉静后才释放的圆形物体，可能仍然贴地。
- `collider.applyBuoyancy({ point, density, normal?, velocity?, linearDrag?, angularDrag? }, wake?)`：不用粒子的水面浮力，每步调用一次。`point` 是水面上任意一点，`normal` 默认朝上，`velocity` 是水流速度，两个阻力系数默认 0，单位 1/s。只对圆形、胶囊和多边形有效；世界走第一步之前不起作用。阻力限幅按碰撞体分别计算，由多个碰撞体拼成的轻物体要用较小的阻力。
- 铰链弹簧的扭矩上限：创建时用 `spring.maxTorque`，运行中用 `joint.maxSpringTorque`，默认不限。
- `system.updateParticles(handles, { phase?, flags?, color?, velocity? })`：`handles` 是 `buffers().handles` 或其中任意几组（每个粒子 4 个字）。每个字段可给一个统一值，也可给逐粒子数组（`color` 用 `Uint8Array`，`velocity` 用 `Float32Array`）。下一次 `flush()` / `step()` 生效，不创建逐粒子包装对象。句柄必须都是该系统里存活的粒子，否则抛错且不排入任何修改。粒子数可能到达 `maxCount` 时，同一帧里要先调用它、再 `createParticle`，否则淘汰旧粒子会让整批命令在 `flush()` 时被拒绝。每次调用都会读取整个系统，尽量合并。
- `system.setEffector(slot, def)` 是圆形力场，除 `drain` 外从中心到 `radius` 按 `(1-u)²(1+2u)` 衰减（`u = 距离/radius`）。墙粒子不受影响。

| `kind` | `strength` | 方向 |
|---|---|---|
| `radial` | 加速度 m/s² | **正值推开**，负值吸入 |
| `vortex` | 切向加速度 m/s² | 正值逆时针；`radialPull` 正值向内 |
| `jet` | 加速度 m/s² | 沿 `direction`（只取方向） |
| `drag` | 阻尼速率 1/s | 减速，负值按 0 |
| `drain` | 不使用 | 删除半径内的粒子 |

`phaseMask` 第 n 位对应相 n，默认 0 表示全部。`powder` 受到的加速度与水相同，但颗粒间摩擦会减慢运动。

```ts
system.setEffector(0, { kind: 'radial', position: { x: 0, y: 1 }, radius: 2, strength: -20 }); // 磁铁吸沙
system.setEffector(1, { kind: 'vortex', position: { x: 0, y: 1 }, radius: 2, strength: 8, radialPull: 3 });
system.setEffector(2, { kind: 'jet', position: { x: -2, y: 0 }, radius: 1, strength: 30, direction: { x: 1, y: 0 } });
system.setEffector(3, { kind: 'drag', position: { x: 2, y: 0 }, radius: 1, strength: 6 });
system.setEffector(4, { kind: 'drain', position: { x: 0, y: -2 }, radius: 0.3, strength: 0 });
```

> **水面着色器与缓冲说明**：
> - `surfaceBuffers().anisotropy` 为与 `renderBuffers().positions` 1:1 对齐的 `Float32Array(count * 3)`，每粒子打包 `[cosTheta, sinTheta, stretchRatio]`（主轴单位向量 + `[1.0, 3.0]` 拉伸比）；`foam` 为 `[0.0, 1.0]` 浪花强度。完整物理布局及可直接拷贝运行的 ~60 行零依赖纯 WebGL2 屏幕空间水面渲染器见 `docs/water-rendering.md`。
> - `particles` 内部 Map 为惰性填充：调用 `snapshot()` 或 `queryRegion()` 前 `size === 0`，而 `renderBuffers()` / `surfaceBuffers()` 从第 1 帧起即可直接读取，且多粒子系统并发读取互不覆盖。

### 4. Continuum2D 连续介质软体、弹性恢复、焊接与精确网格查询

```ts
import { createBox2DWorld } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.81 } });

const floor = world.createBody({ type: 'static', position: { x: 0, y: -0.25 } });
floor.addCollider({ geometry: { kind: 'box', halfWidth: 4, halfHeight: 0.25 }, friction: 0.7 });

const jelly = world.createContinuumSoftBody({
  vertices: [
    { x: -0.6, y: 0.05 },
    { x: 0.6, y: 0.05 },
    { x: 0.6, y: 0.55 },
    { x: -0.6, y: 0.55 },
  ],
  triangles: [
    [0, 1, 2],
    [0, 2, 3],
  ],
  youngsModulus: 12000,
  poissonRatio: 0.43,
  density: 1.5,
  pressureStiffness: 4000,
  restitution: 0.85,
  hitEvents: true,
  substeps: 6,
});

const ball = world.createBody({ type: 'dynamic', position: { x: 0, y: 2.0 } });
ball.addCollider({ geometry: { kind: 'circle', radius: 0.2 }, density: 1.2, restitution: 0.85 });

world.on('softBodyHit', (_sb, _other, ev) => {
  console.log('softbody hit impulse:', ev.impulse, 'point:', ev.point);
});

world.flush();
// 步进前后均可直接对软体精确三角网发起射线、点选或 AABB 查询
const rayHit = world.query.rayCastSoftBodyClosest({ x: 0, y: 1.2 }, { x: 0, y: -1.5 });
console.log('pre-step softbody ray hit:', rayHit?.point);

for (let i = 0; i < 60; i++) world.step(1 / 60, 6);

const { vertexCount, positions } = jelly.meshView();
const metrics = jelly.metrics();
console.log({ vertexCount, minDetF: metrics.minDetF, ballY: ball.position.y, pos0: positions[0] });
world.destroy();
```

> 完整的参数表、弹性恢复系数 `restitution`、在线缝合焊接 `weld`、区域异质材料与定向生长（`setRegionMaterial` / `setRegionRestScale`）、软体精确网格空间查询、刚柔铆钉（`createPin`）与实时切割（`cutSegment`）请参见 `docs/continuum2d-softbody.md`。

### 5. 复用同一个 WASM 实例创建多个 World

如果需要先后创建或重置多个物理世界，建议用 `initBox2DWeb()` 只加载一次 WASM（单个实例同时存活的世界上限为 `127`，超限会抛出明确提示并指引调用 `world.destroy()` 回收槽位）：

```ts
import { initBox2DWeb } from '@labolado/box2d-web';

const runtime = await initBox2DWeb({
  runtimeUrl: '/runtime/cb2v2.js',
  wasmUrl: '/runtime/cb2v2.wasm',
});

const worldA = runtime.createWorld({ gravity: { x: 0, y: -9.8 } });
// ...
worldA.destroy();
```

### 6. L2 进阶接口（回调、碰撞几何、角色、确定性快照）

```ts
import { initBox2DWeb } from '@labolado/box2d-web';
import { createCallbackApi, createDeterminismApi } from '@labolado/box2d-web/l2';

const runtime = await initBox2DWeb();
const world = runtime.createWorld({ gravity: { x: 0, y: -9.8 }, workerCount: 1 });
const callbacks = createCallbackApi(runtime.module).attach(world, 1);
const determinism = createDeterminismApi(runtime.module);
// ...
callbacks.destroy();
world.destroy();
```

### 7. PreSolve 单向平台/传送带、滑轮组/绳索关节与 >8 顶点多边形自动分解

```ts
import { createBox2DWorld } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -10 } });

// 1. PreSolve 接触修改（单向平台放行、传送带切向速度、摩擦/弹性覆盖）与禁用接触状态追踪
const platform = world.createBody({ type: 'static', position: { x: 0, y: 0 } });
const platCol = platform.addCollider({ geometry: { kind: 'box', halfWidth: 4, halfHeight: 0.2 }, preSolveEvents: true }); // 若需拦截高速刚体连续碰撞(CCD/TOI)，任一侧碰撞器需开启 preSolveEvents: true

world.onPreSolve((contact) => {
  const actor = contact.colliderA === platCol ? contact.colliderB.body : contact.colliderA.body;
  if (actor.linearVelocity.y > 0) {
    contact.setEnabled(false); // 向上跃起时无阻穿透，且 actor.isTouching(platform) 仍可查询（contact.enabled === false）
  } else {
    contact.setFriction(1.0);
    contact.setTangentSpeed(2.0);
  }
});

// 全帧累计法向冲量回调（跨多子步与软体/流体交错子步均保持完整帧冲量）
world.on('postSolve', (_contact, maxNormalImpulse) => {
  if (maxNormalImpulse > 5) console.log('landing impulse:', maxNormalImpulse);
});

// 2. >8 顶点凸/凹多边形自动分解（单碰撞器仍保持 3..8 顶点校验）与同步预步进质量读取
const cup = world.createBody({ type: 'dynamic', position: { x: -2, y: 2 } });
cup.addPolygonColliders(
  [
    { x: -1.2, y: 1.2 }, { x: -1.2, y: -0.6 }, { x: 1.2, y: -0.6 }, { x: 1.2, y: 1.2 },
    { x: 0.8, y: 1.2 }, { x: 0.8, y: -0.2 }, { x: -0.8, y: -0.2 }, { x: -0.8, y: 1.2 },
  ],
  { density: 2.0, friction: 0.5 },
);
// 无需等待 world.step()，添加或修改碰撞器后即可同步读取精确质量、局部质心与转动惯量
console.log('pre-step massData:', cup.getMassData(), 'localCenter:', cup.localCenter);

// 3. 原生滑轮关节（PulleyJoint）与 0Hz 松弛绳索关节（RopeJoint）
const counterweight = world.createBody({ type: 'dynamic', position: { x: 2, y: 2 } });
counterweight.addCollider({ geometry: { kind: 'circle', radius: 0.5 }, density: 4.0 });

const pulley = world.createPulleyJoint({
  bodyA: cup,
  bodyB: counterweight,
  groundAnchorA: { x: -2, y: 6 },
  groundAnchorB: { x: 2, y: 6 },
  ratio: 1.5,
});
// ratio 须在 0.001–1000 之间，锚点坐标与 lengthA / lengthB 不超过 100000 米，超出抛 RangeError
world.createRopeJoint({ bodyA: platform, bodyB: counterweight, maxLength: 5.0 });

world.step(1 / 60, 4);
console.log('pulley lengths:', pulley.lengthA, pulley.lengthB, 'touching:', cup.isTouching(platform));
world.destroy();
```

### 关节零位与齿轮齿条

- 转动副在 `bodyB.angle + localAngleB == bodyA.angle + localAngleA` 时读数为 0，`limit` 以此为起点。移动副按此式锁定两体相对角度，两个锚点在轴上的投影重合时位移为 0。
- v1.7.0 新增：`preserveInitialAngle: true` 以创建时的姿态为零位（移动副同时把 `localAnchorA` 移到 B 端锚点处，使初始位移为 0）；`referenceAngle` 指定零位时的 `bodyB.angle - bodyA.angle`。两者都占用 B 端坐标系，不能与 `localAngleB` / `localFrameB` 同时使用。
- 齿轮齿条：`createJoint({ type: 'gear', jointA: 转动副, jointB: 移动副, ratio })` 保持 `转角 + ratio × 位移` 不变。这里的转角是累计值，`joint.angle` 会在 ±π 处回绕。

### 8. Web 便利层：`@labolado/box2d-web/extras`（Canvas 渲染、鼠标拖拽、SVG 路径与预设）

如果希望像 Matter.js 那样几行代码快速搭建可交互网页原型，可按需引入独立子入口 `@labolado/box2d-web/extras`（不引入则不会打进业务产物）：

```ts
import { createBox2DWorld, FixedStepScheduler } from '@labolado/box2d-web';
import {
  createCanvasRenderer,
  createPointerDrag,
  createWalls,
  createPyramid,
  createCar,
  addSvgPathColliders,
} from '@labolado/box2d-web/extras';

const { world } = await createBox2DWorld({
  runtimeUrl: '/runtime/cb2v2.js',
  wasmUrl: '/runtime/cb2v2.wasm',
  gravity: { x: 0, y: -9.8 },
});

createWalls(world, { minX: -8, minY: 0, maxX: 8, maxY: 10 }, { openTop: true });
createPyramid(world, { position: { x: 3, y: 0 }, rows: 5 });
createCar(world, { position: { x: -3.5, y: 1.5 }, motorSpeed: -8 });

// 直接把凹多边形 SVG <path d="..."> 导入为刚体碰撞器
const star = world.createBody({ type: 'dynamic', position: { x: 0, y: 6 } });
addSvgPathColliders(
  star,
  'M 0 -40 L 12 -12 L 42 -12 L 18 6 L 28 36 L 0 18 L -28 36 L -18 6 L -42 -12 L -12 -12 Z',
  { scale: 0.02, density: 1 },
);

const canvas = document.querySelector('canvas')!;
const renderer = createCanvasRenderer(canvas, world, { center: { x: 0, y: 4.5 }, pixelsPerMeter: 50 });
const drag = createPointerDrag(canvas, world, renderer, { zoomOnWheel: true, panOnEmpty: true });
renderer.pointerDrag = drag;

const scheduler = new FixedStepScheduler(1 / 60, 4, 5);
renderer.start((dt) => {
  const { steps } = scheduler.advance(dt);
  for (let i = 0; i < steps; i++) world.step(scheduler.dt, scheduler.subSteps);
});
```

## 版本演进摘要

- **v1.7.10：刚体实时 `worldCenter` / 步前冲量速度同步与 Continuum2D 运行时材质/无过冲去塑性 API**。修复偏心刚体 `body.worldCenter` 缓存与步前 `applyLinearImpulse` / `applyAngularImpulse` / 质心偏移后的即时速度读回，并在刚体与软体接触事件派发前排空变换同步；新增软体运行时 `setFriction` / `setPressureStiffness` / `setAdhesionStrength`、按材质摩擦与粘附覆盖、稠密或按索引 `setTriangleMaterials`（支持碰撞回调内即时读回），以及二阶段欧拉等容偏应变率阻尼 `resetPlasticity(rateHz)` 无过冲弹性恢复。
- **v1.7.9：授权协议变更为 PolyForm Noncommercial 1.0.0**。自 `1.7.9` 起，`@labolado/box2d-web` 的分发包及公开仓库切换为 `PolyForm-Noncommercial-1.0.0`（仅限个人学习、研究、非营利与非商业用途，禁止第三方商用；商业授权请联系 Labo Lado）。运行时功能与 `1.7.8` 完全一致，上游 Box2D v3.2.0 MIT 声明保持保留。
- **v1.7.8：Continuum2D 橡皮泥塑形、可断裂钉子遥测与持久粘附键（`#73`）及方形粒子区域（`#72`）**。新增高 `pressureStiffness` 等体积深凹塑形、`soft.createPin` 的 `breakForce` / `maxStretch` + 实时遥测 `pin.telemetry()` / `world.on('pinBreak')`、软-软/软-刚体持久粘附键 + 零拷贝 `adhesionBondsView()`，以及 `ParticleShape` 的 `{ kind: 'box', halfWidth, halfHeight }` 形状支持。
- **v1.7.7：新增可选 Web 便利层子入口 `@labolado/box2d-web/extras`**。提供开箱即用的 Canvas 2D 渲染器（含刚体、关节、Flux2D 粒子、Continuum2D 软体网格与精灵贴图）、鼠标/触控弹性拖拽（`createPointerDrag`，支持刚体/软体/流体及滚轮缩放平移）、完整 SVG Path 采点与凹多边形导入（`svgPathToVertices` / `svgPathToContours` / `addSvgPathColliders`），以及常用场景预设（`createWalls` / `createStack` / `createPyramid` / `createChain` / `createBridge` / `createCar` / `createNewtonsCradle`）；主入口与 WASM 零增量。
- **v1.7.6：清理未生效的粒子选项与自适应流体步进**。删除了 Flux2D 从未生效过的 8 个粒子系统选项（`strictContactCheck`、`pressureStrength`、`repulsiveStrength`、`ejectionStrength`、`staticPressureStrength`、`staticPressureRelaxation`、`staticPressureIterations`、`rotatingBoundaryCCD`）及 `staticPressureIterations` 属性，流体运动与此前完全一致；传入未实现的 4 个粒子标志位（屏障、静压、排斥、粒子接触过滤）现在会直接报错。同时合入自 1.7.2 以来的核心增强（1.7.3–1.7.5 未发布网页版）：`AdaptiveQuality` 自适应降载控制器、`FixedStepScheduler.advance(frameSeconds, maxSteps)` 单帧步数上限覆盖、`ParticleSystem.radius` 只读半径属性，以及更快且结果逐位一致的 Flux2D 粒子求解循环。
- **v1.7.2：低端手机上的流体**。`system.setFluidSubstepPolicy(2)` 让流体每两个刚体子步才计算一次，计算量约减半；代价是水面会一直轻微晃动，静不下来，所以默认不开启，只建议给低端设备使用。本版没有功能变化，1.7.1 未发布网页版。
- **v1.7.0：流体性能**。水体范围内的碰撞体超过 128 个（或软体边超过 192 条）时，流体不再让每个粒子逐个检查它们，结果不变。约 4400 个粒子加 150 个浮体的场景，每帧从 165 ms 降到 19 ms（Apple 芯片，Node.js）。
- **v1.7.0：同步 Box2D 上游 `1b7aa84`**。以下行为有变化：
  - 转动副的 `torque` 现在包含弹簧扭矩，所以同时用了弹簧和 `breakTorque` 的转动副可能更早断开。
  - `applyWind` 会限幅，单个碰撞体不会被吹得比风还快；世界走第一步之前不起作用。限幅按碰撞体分别计算，同一刚体上有多个碰撞体且密度很低时仍可能过冲。
  - `setPreSolve` 的接触点已修正：此前刚体 A 带旋转时坐标是错的。
- **v1.7.0 新增**：
  - 全帧接触冲量累加（含 Continuum2D + Flux2D 三相交错子步）、批量接触导出 `backend.contactsDump(world.native)` 与 `world.on('postSolve', ...)`（`#65`）。
  - 跨 WASM / SIMD / Pthreads-SIMD / 原生 JSB 的 `world.onPreSolve` 接触修改（`setEnabled` / `setFriction` / `setTangentSpeed` / `setRestitution`，自动联动与恢复 `contactRecycleDistance`）（`#66`）。
  - PreSolve 禁用态接触跨唤醒与休眠复合刚体追踪（`ContactData.enabled`、`body.contacts({ includeDisabled })`、`body.isTouching`），以及步进前同步质量计算（`body.localCenter`、`getMassData`、`resetMassData`）与交错子步中途休眠 `body.awake` 即时同步（`#67`）。
  - 原生 C17 `PulleyJoint`（`createPulleyJoint` / `createJoint({ type: 'pulley' })`）、0Hz 松弛 `RopeJoint`（`createRopeJoint` / `createJoint({ type: 'rope' })`）与 `>8` 顶点凸/凹多边形自动分解 `body.addPolygonColliders` / `decomposePolygon`（`#68`）。局部厚度小于约 1 cm（2 倍 `linearSlop`）的细节 Box2D 无法表示；这类细节占比过大时抛 `RangeError`，不会生成走样的碰撞体。
- **v1.6.4（Issues `#1`–`#23`）**：
  - 离线 `wasmBinary` 零网络请求实例化、原生 `GearJoint`、Continuum2D 弹性恢复 `restitution` / 在线缝合 `weld` / 区域异质材料 / 软体精确三角网空间查询、Flux2D 颗粒内摩擦角 `frictionAngle` / 黏聚力 `cohesion` 与独立 `surfaceBuffers()` 水面各向异性缓冲（`#1`–`#23`）。
- **v1.6.3**：同步 Flux2D `43710a6` 求解器稳定性加固、`prev_x/y` 写回优化、高压水炮射线首击追踪与喷射雾化隔离，以及核心粒子默认参数对齐。

## 注意事项

- **单位制**：核心 API 统一使用 **米（m）、秒（s）、m/s、弧度（rad）**，不做像素换算。
- **浏览器加载**：常规部署请通过 HTTP(S) 提供服务并确保 `.wasm` 响应头为 `application/wasm`；单 HTML / 离线场景请传入 `wasmBinary`。
- **连续碰撞（CCD）与 `onPreSolve`**：Box2D v3 的高速连续碰撞（TOI 子碰撞）仅在碰撞对中至少一侧碰撞器设置了 `preSolveEvents: true` 时才会咨询 `onPreSolve`；若需让高速弹体通过 `setEnabled(false)` 穿透薄平台，请在平台或弹体碰撞器上开启 `preSolveEvents: true`。
- **内存释放**：不再使用物理世界时调用 `world.destroy()` 释放底层 C/WASM 内存与世界槽位。
- **与 Cocos SDK 的边界**：本包不依赖 Cocos Creator，也不包含 Cocos 组件、渲染器或原生 JSB 绑定。

## 授权协议（License）

> Required Notice: Copyright (c) 2026 Labo Lado (https://github.com/laboladoapp/box2d-web)

本软件包（`@labolado/box2d-web`）自 `1.7.9` 起采用 **[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)**（SPDX: `PolyForm-Noncommercial-1.0.0`），详见根目录 `LICENSE`：

- **允许**：个人学习、学术研究、业余/非营利项目及非商业评估使用。
- **禁止**：未经许可用于任何商业用途（包括商业游戏、商业产品、SaaS 或付费服务）。
- **商业授权**：如需在商业项目中使用，请联系 Labo Lado（`laboladoapp@gmail.com`）获取商业许可。版权所有者（Labo Lado）自身的商业使用不受此限。
- **第三方声明**：上游 Box2D v3.2.0（MIT）及其他构建/运行时声明完整保留在 `THIRD_PARTY_NOTICES` 与 `licenses/BOX2D-MIT.txt` 中。
