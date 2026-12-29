import type { ColliderImpl } from "../collider.js";
export interface CallbackWasmModule {
    addFunction(fn: (...args: number[]) => number, signature: string): number;
    removeFunction(pointer: number): void;
    _cb2v2_l2_callbacks_set(world: number, opcode: number, callback: number, workerCount: number): number;
}
export interface CallbackVec2 {
    x: number;
    y: number;
}
export type PreSolveCallback = (shapeA: ColliderImpl, shapeB: ColliderImpl, point: CallbackVec2, normal: CallbackVec2, pointCount: number, contactArea: number) => boolean;
export type PreContinuousCallback = (shapeA: ColliderImpl, shapeB: ColliderImpl, point: CallbackVec2, normal: CallbackVec2) => boolean;
export type CustomFilterCallback = (shapeA: ColliderImpl, shapeB: ColliderImpl) => boolean;
export interface CallbackWorld {
    setPreSolve(callback?: PreSolveCallback): void;
    setCustomFilter(callback?: CustomFilterCallback): void;
    setPreContinuous(callback?: PreContinuousCallback): void;
    destroy(): void;
}
export interface CallbackWorldHost {
    native: number;
    colliders: Map<string, ColliderImpl>;
    _colliderAtSlot?(slot: number): ColliderImpl | undefined;
    destroy(): void;
}
export interface CallbackApi {
    attach(world: CallbackWorldHost, workerCount?: number): CallbackWorld;
}
export declare function createCallbackApi(module: CallbackWasmModule): CallbackApi;
