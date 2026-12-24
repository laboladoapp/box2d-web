# @labolado/box2d-web

独立于 Cocos Creator 的 **Box2D v3.2 + Flux2D + Continuum2D（SNH-XPBD 连续介质软体）** WebAssembly 物理包，可用于纯 Web 应用（Vite / Webpack / esbuild / 原生浏览器 ESM / 单 HTML 内联离线包）与 Node.js（20+）无头物理仿真及测试。

## 包含内容

- `@labo/core`：面向对象的物理世界 API（`createWorld`、`FixedStepScheduler`、刚体、碰撞器、关节含 `GearJoint`、空间查询含软体精确网格射线/点/AABB 查询、接触冲量与碰撞事件、Flux2D 多相流体/湿沙粘土颗粒系统、Continuum2D 连续介质软体与刚柔双向耦合）。
- `@labo/backend-wasm`：`createCoreBackend` / `createBackend` WASM 桥接层（支持 WebAssembly SIMD128、预加载 `wasmBinary` 零网络请求实例化与零拷贝网格/粒子视图）。
- `dist/runtime/cb2v2.js` 与 `dist/runtime/cb2v2.wasm`：由同一次构建产出的成对 Emscripten 运行时。
- `@labolado/box2d-web/l2`：进阶 L2 接口（`createCallbackApi`、`createCollisionApi`、`createDynamicTreeApi`、`createCharacterApi`、`createDeterminismApi`、`createQueryStatsApi`）。
- 完整 TypeScript 声明文件（`dist/index.d.ts`、`dist/l2.d.ts`）与上游许可证文本（`LICENSE`、`THIRD_PARTY_NOTICES`、`licenses/`）。

## 安装

从 Release 构建产物 `.tgz` 安装：

```sh
npm install /path/to/labolado-box2d-web-1.6.4.tgz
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

> **水面着色器与缓冲说明**：
> - `surfaceBuffers().anisotropy` 为与 `renderBuffers().positions` 1:1 对齐的 `Float32Array(count * 3)`，每粒子打包 `[cosTheta, sinTheta, stretchRatio]`（主轴单位向量 + `[1.0, 3.0]` 拉伸比）；`foam` 为 `[0.0, 1.0]` 浪花强度。完整物理布局及可直接拷贝运行的 ~60 行零依赖纯 WebGL2 屏幕空间水面渲染器见 `docs/water-rendering.md`。
> - `particles` 内部 Map 为惰性填充：调用 `snapshot()` 或 `queryRegion()` 前 `size === 0`，而 `renderBuffers()` / `surfaceBuffers()` 从第 1 帧起即可直接读取，且多粒子系统并发读取互不覆盖。
> - `staticPressure`（`1024`）与 `staticPressureIterations` 在 Flux2D 1.6.x 中已移除（返回 `CB2V2_UNSUPPORTED`）。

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

## 注意事项

- **单位制**：核心 API 统一使用 **米（m）、秒（s）、m/s、弧度（rad）**，不做像素换算。
- **浏览器加载**：常规部署请通过 HTTP(S) 提供服务并确保 `.wasm` 响应头为 `application/wasm`；单 HTML / 离线场景请传入 `wasmBinary`。
- **内存释放**：不再使用物理世界时调用 `world.destroy()` 释放底层 C/WASM 内存与世界槽位。
- **与 Cocos SDK 的边界**：本包不依赖 Cocos Creator，也不包含 Cocos 组件、渲染器或原生 JSB 绑定。
