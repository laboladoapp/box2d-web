export interface Vec2 {
    x: number;
    y: number;
}
export type L1Rot = number | {
    c: number;
    s: number;
};
export interface L1Transform {
    p: Vec2;
    q: L1Rot;
}
export interface L1Handle {
    world: number;
    type: number;
    slot: number;
    generation: number;
}
export declare const ZERO_VEC2: Vec2;
export declare const ZERO_TRANSFORM: L1Transform;
export declare const ZERO_HANDLE: L1Handle;
export interface L1SurfaceMaterial {
    friction?: number;
    restitution?: number;
    rollingResistance?: number;
    tangentSpeed?: number;
    userMaterialId?: bigint;
    customColor?: number;
}
export declare const L1_VEC2_ARRAY_MAX = 360;
export declare const L1_CHAIN_MATERIALS_MAX = 360;
export type L1GeometryKind = "circle" | "capsule" | "segment" | "box" | "polygon" | "chain" | "chainSegment";
export interface L1Geometry {
    kind: L1GeometryKind;
    center?: Vec2;
    radius?: number;
    p1?: Vec2;
    p2?: Vec2;
    halfWidth?: number;
    halfHeight?: number;
    angle?: number;
    points?: Vec2[];
    vertices?: Vec2[];
    normals?: Vec2[];
    centroid?: Vec2;
    loop?: boolean;
    ghost1?: Vec2;
    ghost2?: Vec2;
    materials?: L1SurfaceMaterial[];
}
export type L1JointParamsKind = "revolute" | "prismatic" | "distance" | "weld" | "wheel" | "motor" | "filter";
export interface L1JointParams {
    kind: L1JointParamsKind;
    limit?: Vec2;
    motorSpeed?: number;
    maxMotorTorque?: number;
    springHertz?: number;
    springDampingRatio?: number;
    springTargetAngle?: number;
    enableSpring?: boolean;
    enableLimit?: boolean;
    enableMotor?: boolean;
    axis?: Vec2;
    maxMotorForce?: number;
    springTargetTranslation?: number;
    length?: number;
    minLength?: number;
    maxLength?: number;
    lowerSpringForce?: number;
    upperSpringForce?: number;
    linearHertz?: number;
    angularHertz?: number;
    linearDampingRatio?: number;
    angularDampingRatio?: number;
    linearOffset?: Vec2;
    angularOffset?: number;
    linearVelocity?: Vec2;
    angularVelocity?: number;
    maxVelocityForce?: number;
    maxVelocityTorque?: number;
    maxSpringForce?: number;
    maxSpringTorque?: number;
}
export declare const enum L1Opcode {
    Body_addCollider = 1,
    Body_angularDamping = 2,
    Body_applyAngularImpulse = 3,
    Body_applyForce = 4,
    Body_applyLinearImpulse = 5,
    Body_applyTorque = 6,
    Body_awake = 7,
    Body_bullet = 8,
    Body_contacts = 9,
    Body_destroy = 10,
    Body_enabled = 11,
    Body_gravityScale = 12,
    Body_linearDamping = 13,
    Body_motionLocks = 14,
    Body_moveTo = 15,
    Body_setTransform = 16,
    Body_sleepEnabled = 17,
    Body_sleepThreshold = 18,
    Body_type = 19,
    Collider_contactEvents = 20,
    Collider_density = 21,
    Collider_destroy = 22,
    Collider_filter = 23,
    Collider_friction = 24,
    Collider_hitEvents = 25,
    Collider_restitution = 26,
    Collider_rollingResistance = 27,
    Collider_sensorEvents = 28,
    Collider_sensorOverlaps = 29,
    Collider_setGeometry = 30,
    Collider_tangentSpeed = 31,
    Collider_testPoint = 32,
    Collider_updateBodyMass = 33,
    DebugDraw_debugDraw = 34,
    Joint_angularHertz = 35,
    Joint_angularOffset = 36,
    Joint_collideConnected = 37,
    Joint_currentLength = 38,
    Joint_destroy = 39,
    Joint_length = 40,
    Joint_limit = 41,
    Joint_limitEnabled = 42,
    Joint_linearHertz = 43,
    Joint_linearOffset = 44,
    Joint_maxSpringForce = 45,
    Joint_maxMotorForce = 46,
    Joint_maxMotorTorque = 47,
    Joint_maxSpringTorque = 48,
    Joint_motorEnabled = 49,
    Joint_motorSpeed = 50,
    Joint_setConstraintTuning = 51,
    Joint_springDampingRatio = 52,
    Joint_springEnabled = 53,
    Joint_springHertz = 54,
    Joint_springTarget = 55,
    Joint_wakeBodies = 56,
    Query_overlapAABB = 57,
    Query_overlapShape = 58,
    Query_pointQuery = 59,
    Query_rayCastAll = 60,
    Query_rayCastClosest = 61,
    Query_shapeCast = 62,
    Rules_clear = 63,
    Rules_disablePair = 64,
    Rules_frictionMix = 65,
    Rules_oneWayPlatform = 66,
    Rules_restitutionMix = 67,
    World_contactTuning = 68,
    World_continuousEnabled = 69,
    World_createBody = 70,
    World_createJoint = 71,
    World_destroy = 72,
    World_explode = 73,
    World_gravity = 74,
    World_hitEventThreshold = 75,
    World_maxLinearSpeed = 77,
    World_restitutionThreshold = 78,
    World_sleepEnabled = 79,
    World_step = 80,
    Joint_breakForce = 81,
    Joint_breakTorque = 82,
    Body_angularVelocity = 83,
    Body_linearVelocity = 84,
    World_contactRecycleDistance = 85,
    World_restitutionIterations = 86,
    World_restitutionPropagation = 87,
    Body_setMassData = 88,
    Collider_applyWind = 89,
    Joint_setLocalFrameA = 90,
    Joint_setLocalFrameB = 91,
    Collider_getContactData = 92,
    Collider_applyBuoyancy = 93
}
export declare class L1ByteWriter {
    private bytes;
    private position;
    private view;
    private reserve;
    pos(): number;
    rewind(to: number): void;
    reset(): void;
    patchU32(at: number, value: number): void;
    readU32(at: number): number;
    subarray(start: number, end?: number): Uint8Array;
    u32(v: number): void;
    u64(v: bigint): void;
    f64(v: number): void;
    bool(v: boolean): void;
    present(v: boolean): void;
    handle(v: L1Handle): void;
    vec2(v: Vec2): void;
    rot(v: L1Rot): void;
    transform(v: L1Transform): void;
    surfaceMaterial(v: L1SurfaceMaterial | undefined): void;
    surfaceMaterials(values: readonly L1SurfaceMaterial[] | undefined): void;
    vec2Array(values: readonly Vec2[] | undefined): void;
    raw(v: Uint8Array): void;
    finish(): Uint8Array;
}
export declare class L1CommandBuffer {
    readonly out: L1ByteWriter;
    private _count;
    get length(): number;
    begin(opcode: L1Opcode, handle: L1Handle): number;
    end(start: number): void;
    rawRecord(framed: Uint8Array): void;
    append(other: L1CommandBuffer): void;
    record(opcode: L1Opcode, handle: L1Handle, payload: Uint8Array): void;
    view(): Uint8Array;
    reset(): void;
    finish(): Uint8Array;
}
export declare function encode_Body_addCollider(buf: L1CommandBuffer, handle: L1Handle, args: {
    colliderHandle: L1Handle;
    geometry: L1Geometry;
    density?: number;
    friction?: number;
    restitution?: number;
    rollingResistance?: number;
    tangentSpeed?: number;
    filterCategory?: bigint;
    filterMask?: bigint;
    filterGroup?: number;
    isSensor?: boolean;
    sensorEvents?: boolean;
    contactEvents?: boolean;
    hitEvents?: boolean;
    updateBodyMass?: boolean;
    enableCustomFiltering?: boolean;
    preSolveEvents?: boolean;
    invokeContactCreation?: boolean;
    userMaterialId?: bigint;
    customColor?: number;
}): void;
export declare function encode_Body_angularDamping(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_applyAngularImpulse(buf: L1CommandBuffer, handle: L1Handle, args: {
    i: number;
    wake?: boolean;
}): void;
export declare function encode_Body_applyForce(buf: L1CommandBuffer, handle: L1Handle, args: {
    f: Vec2;
    point?: Vec2;
    wake?: boolean;
}): void;
export declare function encode_Body_applyLinearImpulse(buf: L1CommandBuffer, handle: L1Handle, args: {
    i: Vec2;
    point?: Vec2;
    wake?: boolean;
}): void;
export declare function encode_Body_applyTorque(buf: L1CommandBuffer, handle: L1Handle, args: {
    t: number;
    wake?: boolean;
}): void;
export declare function encode_Body_awake(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Body_bullet(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Body_contacts(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Body_destroy(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Body_enabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Body_gravityScale(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_linearDamping(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_motionLocks(buf: L1CommandBuffer, handle: L1Handle, args: {
    x: boolean;
    y: boolean;
    rotation: boolean;
}): void;
export declare function encode_Body_moveTo(buf: L1CommandBuffer, handle: L1Handle, args: {
    p: Vec2;
    angle: number;
    dt: number;
}): void;
export declare function encode_Body_setTransform(buf: L1CommandBuffer, handle: L1Handle, args: {
    p: Vec2;
    angle: number;
}): void;
export declare function encode_Body_sleepEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Body_sleepThreshold(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_type(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_contactEvents(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Collider_density(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_destroy(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Collider_filter(buf: L1CommandBuffer, handle: L1Handle, args: {
    category: bigint;
    mask: bigint;
    group: number;
}): void;
export declare function encode_Collider_friction(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_hitEvents(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Collider_restitution(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_rollingResistance(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_sensorEvents(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Collider_sensorOverlaps(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Collider_setGeometry(buf: L1CommandBuffer, handle: L1Handle, args: {
    geometry: L1Geometry;
}): void;
export declare function encode_Collider_tangentSpeed(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Collider_testPoint(buf: L1CommandBuffer, handle: L1Handle, args: {
    p: Vec2;
}): void;
export declare function encode_Collider_updateBodyMass(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_DebugDraw_debugDraw(buf: L1CommandBuffer, handle: L1Handle, args: {
    shapes: boolean;
    joints: boolean;
    aabbs: boolean;
    contacts: boolean;
    contactNormals: boolean;
    mass: boolean;
    islands: boolean;
}): void;
export declare function encode_Joint_angularHertz(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_angularOffset(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_collideConnected(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Joint_currentLength(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_destroy(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Joint_length(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_limit(buf: L1CommandBuffer, handle: L1Handle, args: {
    lower: number;
    upper: number;
}): void;
export declare function encode_Joint_limitEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Joint_linearHertz(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_linearOffset(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: Vec2;
}): void;
export declare function encode_Joint_maxSpringForce(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_maxMotorForce(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_maxMotorTorque(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_maxSpringTorque(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_motorEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Joint_motorSpeed(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_setConstraintTuning(buf: L1CommandBuffer, handle: L1Handle, args: {
    hertz: number;
    dampingRatio: number;
}): void;
export declare function encode_Joint_springDampingRatio(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_springEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Joint_springHertz(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_springTarget(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_wakeBodies(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Query_overlapAABB(buf: L1CommandBuffer, handle: L1Handle, args: {
    lower: Vec2;
    upper: Vec2;
    filterCategory?: bigint;
    filterMask?: bigint;
}): void;
export declare function encode_Query_overlapShape(buf: L1CommandBuffer, handle: L1Handle, args: {
    geometry: L1Geometry;
    p: Vec2;
    angle: number;
    filterCategory?: bigint;
    filterMask?: bigint;
}): void;
export declare function encode_Query_pointQuery(buf: L1CommandBuffer, handle: L1Handle, args: {
    p: Vec2;
    filterCategory?: bigint;
    filterMask?: bigint;
}): void;
export declare function encode_Query_rayCastAll(buf: L1CommandBuffer, handle: L1Handle, args: {
    origin: Vec2;
    translation: Vec2;
    filterCategory?: bigint;
    filterMask?: bigint;
    max?: number;
}): void;
export declare function encode_Query_rayCastClosest(buf: L1CommandBuffer, handle: L1Handle, args: {
    origin: Vec2;
    translation: Vec2;
    filterCategory?: bigint;
    filterMask?: bigint;
}): void;
export declare function encode_Query_shapeCast(buf: L1CommandBuffer, handle: L1Handle, args: {
    geometry: L1Geometry;
    p: Vec2;
    angle: number;
    translation: Vec2;
    filterCategory?: bigint;
    filterMask?: bigint;
}): void;
export declare function encode_Rules_clear(buf: L1CommandBuffer, handle: L1Handle, args: {
    collider?: L1Handle;
}): void;
export declare function encode_Rules_disablePair(buf: L1CommandBuffer, handle: L1Handle, args: {
    a: L1Handle;
    b: L1Handle;
}): void;
export declare function encode_Rules_frictionMix(buf: L1CommandBuffer, handle: L1Handle, args: {
    mode: number;
    constant: number;
}): void;
export declare function encode_Rules_oneWayPlatform(buf: L1CommandBuffer, handle: L1Handle, args: {
    collider: L1Handle;
    up: Vec2;
}): void;
export declare function encode_Rules_restitutionMix(buf: L1CommandBuffer, handle: L1Handle, args: {
    mode: number;
    constant: number;
}): void;
export declare function encode_World_contactTuning(buf: L1CommandBuffer, handle: L1Handle, args: {
    hertz: number;
    dampingRatio: number;
    pushMaxSpeed: number;
}): void;
export declare function encode_World_continuousEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_World_createBody(buf: L1CommandBuffer, handle: L1Handle, args: {
    type: number;
    position?: Vec2;
    angle?: number;
    linearVelocity?: Vec2;
    angularVelocity?: number;
    linearDamping?: number;
    angularDamping?: number;
    gravityScale?: number;
    awake?: boolean;
    sleepEnabled?: boolean;
    sleepThreshold?: number;
    enabled?: boolean;
    bullet?: boolean;
    rotation?: L1Rot;
    motionLockX?: boolean;
    motionLockY?: boolean;
    motionLockAngular?: boolean;
    allowFastRotation?: boolean;
    safetyFactor?: number;
    contactRecycling?: boolean;
}): void;
export declare function encode_World_createJoint(buf: L1CommandBuffer, handle: L1Handle, args: {
    jointType: number;
    jointHandle: L1Handle;
    bodyA: L1Handle;
    bodyB: L1Handle;
    localAnchorA?: Vec2;
    localAnchorB?: Vec2;
    localAngleA?: number;
    localAngleB?: number;
    collideConnected?: boolean;
    constraintHertz?: number;
    constraintDampingRatio?: number;
    breakForce?: number;
    breakTorque?: number;
    jointParams: L1JointParams;
    localRotationA?: L1Rot;
    localRotationB?: L1Rot;
    localFrameA?: L1Transform;
    localFrameB?: L1Transform;
    forceThreshold?: number;
    torqueThreshold?: number;
    drawScale?: number;
}): void;
export declare function encode_World_destroy(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_World_explode(buf: L1CommandBuffer, handle: L1Handle, args: {
    position: Vec2;
    radius: number;
    falloff: number;
    impulsePerLength: number;
    mask?: bigint;
}): void;
export declare function encode_World_gravity(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: Vec2;
}): void;
export declare function encode_World_hitEventThreshold(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_World_maxLinearSpeed(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_World_restitutionThreshold(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_World_sleepEnabled(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_World_step(buf: L1CommandBuffer, handle: L1Handle, args: {
    dt: number;
    subSteps: number;
}): void;
export declare function encode_Joint_breakForce(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Joint_breakTorque(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_angularVelocity(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_Body_linearVelocity(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: Vec2;
}): void;
export declare function encode_World_contactRecycleDistance(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_World_restitutionIterations(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: number;
}): void;
export declare function encode_World_restitutionPropagation(buf: L1CommandBuffer, handle: L1Handle, args: {
    value: boolean;
}): void;
export declare function encode_Body_setMassData(buf: L1CommandBuffer, handle: L1Handle, args: {
    mass: number;
    center: Vec2;
    rotationalInertia: number;
}): void;
export declare function encode_Collider_applyWind(buf: L1CommandBuffer, handle: L1Handle, args: {
    wind: Vec2;
    drag: number;
    lift: number;
    wake?: boolean;
}): void;
export declare function encode_Joint_setLocalFrameA(buf: L1CommandBuffer, handle: L1Handle, args: {
    frame: L1Transform;
}): void;
export declare function encode_Joint_setLocalFrameB(buf: L1CommandBuffer, handle: L1Handle, args: {
    frame: L1Transform;
}): void;
export declare function encode_Collider_getContactData(buf: L1CommandBuffer, handle: L1Handle): void;
export declare function encode_Collider_applyBuoyancy(buf: L1CommandBuffer, handle: L1Handle, args: {
    normal: Vec2;
    point: Vec2;
    density: number;
    velocity: Vec2;
    linearDrag: number;
    angularDrag: number;
    wake?: boolean;
}): void;
