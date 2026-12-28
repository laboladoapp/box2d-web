import type { World } from "../../../../gen/l1.js";
export interface DeterminismWasmModule {
    HEAPU8: Uint8Array;
    _malloc(size: number): number;
    _free(ptr: number): void;
    _cb2v2_determinism_snapshot(world: number, image: number, capacity: number): number;
    _cb2v2_determinism_restore(world: number, image: number, size: number): number;
    _cb2v2_determinism_hash(hash: number, data: number, count: number): number;
    _cb2v2_determinism_body_snapshot(world: number, out: number, capacity: number): number;
}
export interface DeterminismApi {
    snapshot(world: World): Uint8Array;
    restore(world: World, image: Uint8Array): void;
    hash(bytes: Uint8Array, seed?: number): number;
}
export declare function createDeterminismApi(module: DeterminismWasmModule): DeterminismApi;
