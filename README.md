# @labolado/box2d-web

独立于 Cocos Creator 的 **Box2D v3.2 + Flux2D + Continuum2D（SNH-XPBD 连续介质软体）** WebAssembly 物理包，可用于纯 Web 应用（Vite / Webpack / esbuild / 原生浏览器 ESM）与 Node.js（20+）无头物理仿真及测试。

## 包含内容

- `@labo/core`：面向对象的物理世界 API（`createWorld`、`FixedStepScheduler`、刚体、碰撞器、关节、空间查询、接触事件、Flux2D 流体粒子系统、Continuum2D 连续介质软体与刚柔双向铆接）。
- `@labo/backend-wasm`：`createCoreBackend` / `createBackend` WASM 桥接层（支持 WebAssembly SIMD128 与零拷贝网格视图）。
- `dist/runtime/cb2v2.js` 与 `dist/runtime/cb2v2.wasm`：由同一次构建产出的成对 Emscripten 运行时。
- `@labolado/box2d-web/l2`：进阶 L2 接口（`createCallbackApi`、`createCollisionApi`、`createDynamicTreeApi`、`createCharacterApi`、`createDeterminismApi`、`createQueryStatsApi`）。
- 完整 TypeScript 声明文件（`dist/index.d.ts`、`dist/l2.d.ts`）与上游许可证文本（`LICENSE`、`THIRD_PARTY_NOTICES`、`licenses/`）。

## 安装

从本地构建产物 `.tgz` 安装：

```sh
npm install /path/to/labolado-box2d-web-1.6.3.tgz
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

// 3. 固定步长循环
const scheduler = new FixedStepScheduler(1 / 60, 4, 5);
let last = performance.now();

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const { steps } = scheduler.advance(dt);
  for (let i = 0; i < steps; i++) {
    world.step(scheduler.dt, scheduler.subSteps);
  }
  // 使用 box.position / box.angle 更新 Canvas / WebGL / Three.js 渲染
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

> **提示**：如果你使用带 `?url` 资源导入的打包器，也可以直接传入 `wasmBinary` 或自定义 `locateFile`，确保 `cb2v2.js` 与 `cb2v2.wasm` 来自同一构建批次。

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

### 3. Flux2D 流体粒子示例

```ts
import { createBox2DWorld } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.8 } });
const water = world.createParticleSystem({
  radius: 0.115,
  density: 1,
  gravityScale: 1,
  maxCount: 2000,
});

water.createGroup({
  shape: { kind: 'circle', radius: 0.6 },
  position: { x: 0, y: 2 },
  color: [64, 176, 255, 220],
});

world.step(1 / 60, 4);
// 推荐渲染路径：直接读取 SoA 渲染缓冲（第 1 帧即有数据，无逐粒子 JS 包装分配）
const { count, positions, colors } = water.renderBuffers();
console.log('render count:', count, positions[0], positions[1], colors[0]);

// 如需访问逐粒子包装对象（如读取 lifetime / flags），调用 snapshot()
const particles = water.snapshot();
console.log('particle count:', particles.length, particles[0]?.position);
world.destroy();
```

> **Flux2D 迁移提示（#64）**：
> - `particles` 内部 Map 为惰性填充：调用 `snapshot()` 或 `queryRegion()` 前 `size === 0`，而 `renderBuffers()` / `surfaceBuffers()` / `buffers()` 从第 1 帧起即可直接读取。
> - `staticPressure`（`1024` / `F2D_PARTICLE_STATIC_PRESSURE`）与 `staticPressureIterations` 在 Flux2D 1.6.x 中已移除（原生/WASM 返回 `CB2V2_UNSUPPORTED`），迁移时请移除相关设置。

### 4. Continuum2D 连续介质软体与刚柔双向耦合

```ts
import { createBox2DWorld } from '@labolado/box2d-web';

const { world } = await createBox2DWorld({ gravity: { x: 0, y: -9.81 } });

const floor = world.createBody({ type: 'static', position: { x: 0, y: -0.25 } });
floor.addCollider({ geometry: { kind: 'box', halfWidth: 4, halfHeight: 0.25 }, friction: 0.7 });

// 创建 2x1 矩形三角网软体（4 顶点，2 个三角形）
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
  youngsModulus: 45000,
  poissonRatio: 0.43,
  density: 180,
  pressureStiffness: 25000,
  substeps: 6,
});

// 创建动态刚球下落砸向软体，自动发生双向接触反作用；也可通过 jelly.createPin({ triangleIndex, rigidBody, localAnchor }) 做双向铆接
const ball = world.createBody({ type: 'dynamic', position: { x: 0, y: 1.4 } });
ball.addCollider({ geometry: { kind: 'circle', radius: 0.18 }, density: 120 });

world.flush();
const triIndices = jelly.triangles();

for (let i = 0; i < 60; i++) world.step(1 / 60, 4);

// 零拷贝读取当前帧顶点位置（WASM HEAPF32 子视图）与诊断指标
const { vertexCount, positions } = jelly.meshView();
const metrics = jelly.metrics();
console.log({ vertexCount, triCount: triIndices.length / 3, minDetF: metrics.minDetF, ballY: ball.position.y });
world.destroy();
```

> 完整的参数表、材质预设、刚柔铆钉（`createPin`）、实时线段切割（`cutSegment`）与 Canvas 像素换算模板请参见仓库 `docs/continuum2d-softbody.md`。

### 5. 复用同一个 WASM 实例创建多个 World

如果需要先后创建或重置多个物理世界，建议用 `initBox2DWeb()` 只加载一次 WASM：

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
- **HTTP 服务要求**：在浏览器中使用时必须通过 HTTP(S) 提供服务，且 `.wasm` 响应头需为 `application/wasm`；不支持 `file://` 直接打开本地 HTML。
- **内存释放**：不再使用物理世界时调用 `world.destroy()` 释放底层 C/WASM 内存。
- **与 Cocos SDK 的边界**：本包不依赖 Cocos Creator，也不包含 Cocos 组件、渲染器或原生 iOS/Android/macOS/Windows JSB 绑定。
