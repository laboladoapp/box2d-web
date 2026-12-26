export interface CharacterWasmModule {
    HEAPU8: Uint8Array;
    _malloc(size: number): number;
    _free(ptr: number): void;
    _cb2v2_character(input: number, size: number, output: number, capacity: number, required: number): number;
}
export interface CVec2 {
    x: number;
    y: number;
}
export interface CCapsule {
    center1: CVec2;
    center2: CVec2;
    radius: number;
}
export interface CPlane {
    normal: CVec2;
    offset: number;
}
export interface CCollisionPlane {
    plane: CPlane;
    pushLimit: number;
    push: number;
    clipVelocity: boolean;
}
export interface CharacterApi {
    solvePlanes(target: CVec2, planes: CCollisionPlane[]): {
        delta: CVec2;
        iterationCount: number;
        pushes: number[];
    };
    clipVector(vector: CVec2, planes: CCollisionPlane[]): CVec2;
    createMoverJoint(world: number, bodyA: object, bodyB: object, velocity: CVec2, maxVelocityForce: CVec2): bigint;
    createMotionLockJoint(world: number, bodyA: object, bodyB: object, def: {
        localAnchorA?: CVec2;
        localAnchorB?: CVec2;
        collideConnected?: boolean;
        lockLinearX: boolean;
        lockLinearY: boolean;
    }): bigint;
    createPogoJoint(world: number, bodyA: object, bodyB: object, def: {
        localAnchorA: CVec2;
        localAnchorB: CVec2;
        normal: CVec2;
        hertz: number;
        dampingRatio: number;
        restLength: number;
        maxTensionForce: number;
        maxCompressionForce: number;
        impulse?: number;
        velocity?: number;
    }): bigint;
    setMoverJointLinearVelocity(joint: bigint, velocity: CVec2): void;
    setMoverJointMaxVelocityForce(joint: bigint, force: CVec2): void;
    getPogoJointLength(joint: bigint): number;
    getPogoJointImpulse(joint: bigint): number;
    getPogoJointVelocity(joint: bigint): number;
    destroyJoint(joint: bigint): void;
    getBodyMass(world: number, body: object): number;
    getJointConstraintForceTorque(joint: bigint): {
        force: CVec2;
        torque: number;
    };
    castMover(world: number, origin: {
        x: number;
        y: number;
    }, capsule: CCapsule, translation: CVec2, filter?: {
        categoryBits: bigint;
        maskBits: bigint;
    }): number;
    collideMover(world: number, origin: {
        x: number;
        y: number;
    }, capsule: CCapsule, filter?: {
        categoryBits: bigint;
        maskBits: bigint;
    }): {
        plane: CPlane;
        point: CVec2;
        hit: boolean;
    }[];
}
export declare function createCharacterApi(module: CharacterWasmModule): CharacterApi;
