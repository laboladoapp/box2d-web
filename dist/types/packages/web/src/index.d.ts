import { type WorldImpl } from "../../core/src/world.js";
import type { ParticleWorld } from "../../core/src/particle.js";
import type { ContinuumSoftBodyWorld } from "../../core/src/softbody.js";
import type { Backend } from "../../core/src/backend-contract.js";
import { type WasmModule } from "../../backend-wasm/src/backend.js";
import type { CallbackWasmModule } from "../../core/src/l2/callbacks.js";
import type { CharacterWasmModule } from "../../core/src/l2/character.js";
import type { CollisionWasmModule } from "../../core/src/l2/collision.js";
import type { DeterminismWasmModule } from "../../core/src/l2/determinism.js";
import type { QueryStatsWasmModule } from "../../core/src/l2/query-stats.js";
import type * as L1 from "../../../gen/l1.js";
export * from "../../core/src/index.js";
export { createBackend, createCoreBackend, type WasmModule, type WasmBackend, type Snapshot, type SubmitResult, } from "../../backend-wasm/src/backend.js";
export type * as L1 from "../../../gen/l1.js";
export type { PulleyJoint, PulleyJointDef, RopeJointDef, PreSolveContact, MassData, ContactsOptions, PolygonColliderDef, } from "../../../gen/l1.js";
export type Box2DWebWasmModule = WasmModule & CallbackWasmModule & CharacterWasmModule & CollisionWasmModule & DeterminismWasmModule & QueryStatsWasmModule;
export type Box2DInstantiateWasm = (imports: WebAssembly.Imports, successCallback: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void) => WebAssembly.Exports | void;
export type Box2DWasmFactory = (moduleArg?: {
    wasmBinary?: ArrayBuffer | Uint8Array;
    instantiateWasm?: Box2DInstantiateWasm;
    locateFile?: (path: string, scriptDirectory: string) => string;
}) => Promise<Box2DWebWasmModule>;
export interface InitBox2DWebOptions {
    /** Custom URL or path to cb2v2.js. Defaults to package-local ./runtime/cb2v2.js. */
    runtimeUrl?: string | URL;
    /** Custom URL or path to cb2v2.wasm. Used by the default locateFile handler. */
    wasmUrl?: string | URL;
    /** Preloaded WebAssembly bytes (avoids fetch/fs lookup inside cb2v2.js). */
    wasmBinary?: ArrayBuffer | ArrayBufferView;
    /** Custom Emscripten instantiateWasm hook for precompiled WebAssembly.Module or custom streaming. */
    instantiateWasm?: Box2DInstantiateWasm;
    /** Custom Emscripten locateFile callback. Overrides wasmUrl when set. */
    locateFile?: (path: string, scriptDirectory: string) => string;
    /** Explicit Emscripten factory (for example, from a static asset import). */
    moduleFactory?: Box2DWasmFactory;
}
export interface Box2DWebRuntime {
    readonly module: Box2DWebWasmModule;
    readonly backend: Backend;
    createWorld(def?: L1.WorldDef): WorldImpl & ParticleWorld & ContinuumSoftBodyWorld;
}
export interface CreateBox2DWorldOptions extends InitBox2DWebOptions, L1.WorldDef {
}
export interface Box2DWebWorldResult extends Box2DWebRuntime {
    readonly world: WorldImpl & ParticleWorld & ContinuumSoftBodyWorld;
}
export declare function initBox2DWeb(options?: InitBox2DWebOptions): Promise<Box2DWebRuntime>;
export declare function createBox2DWorld(options?: CreateBox2DWorldOptions): Promise<Box2DWebWorldResult>;
