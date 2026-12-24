export declare class DestroyedError extends Error {
    /** Create an instance. */
    constructor();
}
export declare class UnsupportedError extends Error {
    /** Create an instance. */
    constructor(property: string);
}
export declare class UnsupportedFeatureError extends Error {
    constructor(feature: string);
}
export declare class L1ContactError extends Error {
    constructor();
}
export declare class PhysicsBatchError extends Error {
    readonly failedIndex: number;
    readonly status: number;
    /** Create an instance. */
    constructor(failedIndex: number, status: number);
}
