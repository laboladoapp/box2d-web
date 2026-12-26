export type Vec2 = { x: number; y: number };

export type Rot = number | { c: number; s: number };

export interface Transform {
  p: Vec2;
  q: number;
}

export interface JointFrame {
  p: Vec2;
  q: Rot;
}

export type BodyType = 'static' | 'kinematic' | 'dynamic';

export interface WorldDef {
  gravity?: Vec2;
  sleepEnabled?: boolean;
  continuousEnabled?: boolean;
  contactTuning?: { hertz: number; dampingRatio: number; pushMaxSpeed: number };
  jointTuning?: { hertz: number; dampingRatio: number };
  restitutionThreshold?: number;
  hitEventThreshold?: number;
  maxLinearSpeed?: number;
  contactRecycleDistance?: number;
  workerCount?: number;
  capacity?: { bodies?: number; shapes?: number; joints?: number; contacts?: number };
  restitutionIterations?: number;
  restitutionPropagation?: boolean;
}

export interface World {
  gravity: Vec2;
  sleepEnabled: boolean;
  continuousEnabled: boolean;
  contactTuning: WorldDef['contactTuning'];
  jointTuning: WorldDef['jointTuning'];
  restitutionThreshold: number;
  hitEventThreshold: number;
  maxLinearSpeed: number;
  contactRecycleDistance: number;
  readonly awakeBodyCount: number;
  explode(def: { position: Vec2; radius: number; falloff: number; impulsePerLength: number; mask?: bigint }): void;
  step(dt: number, subSteps: number): void;
  createBody(def: BodyDef): Body;
  createJoint(def: GearJointDef): GearJoint;
  createJoint(def: PulleyJointDef): PulleyJoint;
  createJoint(def: RopeJointDef & { type: 'rope' }): Joint;
  createJoint(def: JointDef): Joint;
  createJoint(def: JointDef | GearJointDef | PulleyJointDef | (RopeJointDef & { type: 'rope' })): Joint | GearJoint | PulleyJoint;
  createPulleyJoint(def: Omit<PulleyJointDef, 'type'> & { type?: 'pulley' }): PulleyJoint;
  createRopeJoint(def: RopeJointDef): Joint;
  onPreSolve(callback?: (contact: PreSolveContact) => void): void;
  on(type: 'postSolve', cb: (contact: ContactData, maxNormalImpulse: number) => void): () => void;
  readonly events: WorldEvents;
  readonly rules: Rules;
  readonly query: Query;
  destroy(): void;
  restitutionIterations: number;
  restitutionPropagation: boolean;
}

export interface BodyDef {
  type?: BodyType;
  position?: Vec2;
  angle?: number;
  rotation?: Rot;
  linearVelocity?: Vec2;
  angularVelocity?: number;
  linearDamping?: number;
  angularDamping?: number;
  gravityScale?: number;
  awake?: boolean;
  sleepEnabled?: boolean;
  sleepThreshold?: number;
  enabled?: boolean;
  motionLocks?: { x?: boolean; y?: boolean; rotation?: boolean };
  bullet?: boolean;
  name?: string;
  userData?: unknown;
  allowFastRotation?: boolean;
  safetyFactor?: number;
  contactRecycling?: boolean;
}

export interface Body {
  type: BodyType;
  readonly position: Vec2;
  readonly angle: number;
  readonly rotation: { c: number; s: number };
  readonly transform: Transform;
  setTransform(p: Vec2, angle: number): void;
  moveTo(target: Transform, dt: number): void;
  setMassData(data: { mass: number; center: Vec2; rotationalInertia: number }): void;
  linearVelocity: Vec2;
  angularVelocity: number;
  linearDamping: number;
  angularDamping: number;
  gravityScale: number;
  awake: boolean;
  sleepEnabled: boolean;
  sleepThreshold: number;
  enabled: boolean;
  motionLocks: { x: boolean; y: boolean; rotation: boolean };
  bullet: boolean;
  readonly mass: number;
  readonly inertia: number;
  readonly worldCenter: Vec2;
  readonly localCenter: Vec2;
  getMassData(): MassData;
  resetMassData(): void;
  applyForce(f: Vec2, point?: Vec2, wake?: boolean): void;
  applyTorque(t: number, wake?: boolean): void;
  applyLinearImpulse(i: Vec2, point?: Vec2, wake?: boolean): void;
  applyAngularImpulse(i: number, wake?: boolean): void;
  localPoint(world: Vec2): Vec2;
  worldPoint(local: Vec2): Vec2;
  localVector(world: Vec2): Vec2;
  worldVector(local: Vec2): Vec2;
  addCollider(def: ColliderDef): Collider;
  addPolygonColliders(points: readonly Vec2[], def?: PolygonColliderDef): Collider[];
  readonly colliders: readonly Collider[];
  contacts(options?: ContactsOptions): ContactData[];
  isTouching(other?: Body | Collider, options?: ContactsOptions): boolean;
  destroy(): void;
  name: string;
  userData: unknown;
}

export type Geometry = | { kind: 'circle'; center?: Vec2; radius: number } | { kind: 'capsule'; p1: Vec2; p2: Vec2; radius: number } | { kind: 'segment'; p1: Vec2; p2: Vec2 } | { kind: 'box'; halfWidth: number; halfHeight: number; center?: Vec2; angle?: Rot; radius?: number } | { kind: 'polygon'; points: Vec2[]; radius?: number } | { kind: 'polygon'; vertices: Vec2[]; normals: Vec2[]; centroid: Vec2; radius?: number } | { kind: 'chain'; points: Vec2[]; loop?: boolean; ghost1?: Vec2; ghost2?: Vec2; materials?: SurfaceMaterial[] };

export interface Filter {
  category: bigint;
  mask: bigint;
  group: number;
}

export type FilterInput = { category?: bigint | number | string; mask?: bigint | number | string; group?: number; categoryBits?: bigint | number | string; maskBits?: bigint | number | string; groupIndex?: number };

export interface SurfaceMaterial {
  friction?: number;
  restitution?: number;
  rollingResistance?: number;
  tangentSpeed?: number;
  userMaterialId?: bigint;
  customColor?: number;
}

export interface ColliderDef {
  geometry: Geometry;
  density?: number;
  friction?: number;
  restitution?: number;
  rollingResistance?: number;
  tangentSpeed?: number;
  filter?: FilterInput;
  isSensor?: boolean;
  sensorEvents?: boolean;
  contactEvents?: boolean;
  hitEvents?: boolean;
  updateBodyMass?: boolean;
  userData?: unknown;
  enableCustomFiltering?: boolean;
  preSolveEvents?: boolean;
  invokeContactCreation?: boolean;
  userMaterialId?: bigint;
  customColor?: number;
}

export interface Collider {
  readonly body: Body;
  readonly geometry: Geometry;
  setGeometry(g: Geometry): void;
  density: number;
  friction: number;
  restitution: number;
  rollingResistance: number;
  tangentSpeed: number;
  filter: Filter;
  readonly isSensor: boolean;
  sensorEvents: boolean;
  contactEvents: boolean;
  hitEvents: boolean;
  readonly aabb: { lower: Vec2; upper: Vec2 };
  sensorOverlaps(): Collider[];
  testPoint(p: Vec2): boolean;
  updateBodyMass(): void;
  getContactData(options?: ContactsOptions): ContactData[];
  applyWind(wind: Vec2, drag: number, lift: number, wake?: boolean): void;
  /** Lift and drag from a flat water surface, for floating bodies without particles. Call it every step. `point` is any point on the surface, `normal` points out of the water (default up), `velocity` is the current. Drag is in 1/s, default 0; it is limited per collider, so keep it low on very light bodies made of many colliders. Circles, capsules and polygons only; it does nothing before the first step. */ applyBuoyancy(water: { point: Vec2; density: number; normal?: Vec2; velocity?: Vec2; linearDrag?: number; angularDrag?: number }, wake?: boolean): void;
  destroy(): void;
  userData: unknown;
}

interface JointDefBase {
  bodyA: Body;
  bodyB: Body;
  localAnchorA?: Vec2;
  localAnchorB?: Vec2;
  /** Radians or {c, s}, relative to body A. A revolute joint reads zero when bodyB.angle + localAngleB == bodyA.angle + localAngleA. */ localAngleA?: Rot;
  /** Radians or {c, s}, relative to body B. A revolute joint reads zero when bodyB.angle + localAngleB == bodyA.angle + localAngleA. */ localAngleB?: Rot;
  collideConnected?: boolean;
  breakForce?: number;
  breakTorque?: number;
  constraintHertz?: number;
  constraintDampingRatio?: number;
  localFrameA?: JointFrame;
  localFrameB?: JointFrame;
  forceThreshold?: number;
  torqueThreshold?: number;
  drawScale?: number;
  enableSpring?: boolean;
  enableLimit?: boolean;
  enableMotor?: boolean;
  lowerSpringForce?: number;
  upperSpringForce?: number;
}

export type JointDef = | (JointDefBase & { type: 'revolute'; /** bodyB.angle - bodyA.angle at which the joint is in its zero pose; sets the frame of body B. */ referenceAngle?: number; /** Take the pose at creation as the zero pose (angle 0, and translation 0 for prismatic); `limit` is measured from it. */ preserveInitialAngle?: boolean; limit?: [number, number]; motor?: { speed: number; maxTorque: number }; spring?: { hertz: number; dampingRatio: number; targetAngle?: number; /** Largest torque the spring may apply; unlimited by default. */ maxTorque?: number } }) | (JointDefBase & { type: 'prismatic'; /** bodyB.angle - bodyA.angle at which the joint is in its zero pose; sets the frame of body B. */ referenceAngle?: number; /** Take the pose at creation as the zero pose (angle 0, and translation 0 for prismatic); `limit` is measured from it. */ preserveInitialAngle?: boolean; axis: Vec2; limit?: [number, number]; motor?: { speed: number; maxForce: number }; spring?: { hertz: number; dampingRatio: number; targetTranslation?: number } }) | (JointDefBase & { type: 'distance'; length: number; minLength?: number; maxLength?: number; limit?: [number, number]; spring?: { hertz: number; dampingRatio: number }; motor?: { speed: number; maxForce: number } }) | (JointDefBase & { type: 'weld'; linearHertz?: number; angularHertz?: number; linearDampingRatio?: number; angularDampingRatio?: number }) | (JointDefBase & { type: 'wheel'; axis: Vec2; limit?: [number, number]; motor?: { speed: number; maxTorque: number }; spring?: { hertz: number; dampingRatio: number } }) | (JointDefBase & { type: 'motor'; linearOffset?: Vec2; angularOffset?: number; linearVelocity?: Vec2; angularVelocity?: number; maxVelocityForce?: number; maxVelocityTorque?: number; linearHertz?: number; linearDampingRatio?: number; angularHertz?: number; angularDampingRatio?: number; maxSpringForce?: number; maxSpringTorque?: number }) | (JointDefBase & { type: 'filter' });

export interface Joint {
  readonly type: JointDef['type'];
  readonly bodyA: Body;
  readonly bodyB: Body;
  readonly localAnchorA: Vec2;
  readonly localAnchorB: Vec2;
  collideConnected: boolean;
  readonly constraintForce: Vec2;
  readonly constraintTorque: number;
  setLocalFrameA(frame: Transform): void;
  setLocalFrameB(frame: Transform): void;
  setConstraintTuning(hertz: number, dampingRatio: number): void;
  wakeBodies(): void;
  breakForce: number;
  breakTorque: number;
  destroy(): void;
  limitEnabled: boolean;
  limit: [number, number];
  motorEnabled: boolean;
  motorSpeed: number;
  maxMotorTorque: number;
  maxMotorForce: number;
  readonly motorTorque: number;
  readonly motorForce: number;
  springEnabled: boolean;
  springHertz: number;
  springDampingRatio: number;
  springTarget: number;
  readonly angle: number;
  readonly translation: number;
  readonly speed: number;
  length: number;
  readonly currentLength: number;
  linearHertz: number;
  angularHertz: number;
  linearOffset: Vec2;
  angularOffset: number;
  maxSpringForce: number;
  maxSpringTorque: number;
}

export interface GearJointDef {
  type: 'gear';
  jointA: Joint;
  jointB: Joint;
  ratio?: number;
  maxTorque?: number;
  collideConnected?: boolean;
  constraintHertz?: number;
  constraintDampingRatio?: number;
  breakForce?: number;
  breakTorque?: number;
}

export interface GearJoint {
  readonly type: 'gear';
  readonly bodyA: Body;
  readonly bodyB: Body;
  readonly jointA: Joint;
  readonly jointB: Joint;
  ratio: number;
  maxTorque: number;
  collideConnected: boolean;
  breakForce: number;
  breakTorque: number;
  readonly constraintForce: Vec2;
  readonly constraintTorque: number;
  readonly coordA: number;
  readonly coordB: number;
  readonly speed: number;
  setConstraintTuning(hertz: number, dampingRatio: number): void;
  wakeBodies(): void;
  destroy(): void;
}

export interface QueryFilter {
  category?: bigint | number | string;
  mask?: bigint | number | string;
  categoryBits?: bigint | number | string;
  maskBits?: bigint | number | string;
}

export interface RayHit {
  collider: Collider;
  point: Vec2;
  normal: Vec2;
  fraction: number;
}

export interface Query {
  rayCastClosest(origin: Vec2, translation: Vec2, filter?: QueryFilter): RayHit | null;
  rayCastAll(origin: Vec2, translation: Vec2, filter?: QueryFilter, max?: number): RayHit[];
  overlapAABB(lower: Vec2, upper: Vec2, filter?: QueryFilter): Collider[];
  overlapShape(g: Geometry, xf: Transform, filter?: QueryFilter): Collider[];
  shapeCast(g: Geometry, xf: Transform, translation: Vec2, filter?: QueryFilter): RayHit[];
  pointQuery(p: Vec2, filter?: QueryFilter): Collider[];
}

export interface ContactPoint {
  point: Vec2;
  separation: number;
  /** Single-substep normal impulse (`N·s = kg·m/s`) from the final substep; multiply by `subSteps / dt` to estimate instantaneous normal force, or use `totalNormalImpulse` for full-step impact detection. */
  normalImpulse: number;
  /** Single-substep friction (tangent) impulse (`N·s = kg·m/s`) from the final substep; multiply by `subSteps / dt` to estimate tangential friction force. */
  tangentImpulse: number;
  /** Total normal impulse (`N·s = kg·m/s`) accumulated across warm-starting, all substeps, and restitution in the step; prefer this for impact / fracture thresholds so early-substep hits are not missed. */
  totalNormalImpulse: number;
  /** Pre-solve relative normal velocity (`m/s`, negative when approaching); Box2D v3 only guarantees computing this when `hitEvents` is enabled on at least one of the two colliders. */
  normalVelocity: number;
}

export interface ContactData {
  colliderA: Collider;
  colliderB: Collider;
  contact: Contact;
  normal: Vec2;
  points: ContactPoint[];
  enabled?: boolean;
}

export interface Contact {
  isValid(): boolean;
  getData(): ContactData;
}

export interface WorldEvents {
  on(type: 'contactBegin', cb: (a: Collider, b: Collider, manifold: ContactData) => void): () => void;
  on(type: 'contactEnd', cb: (a: Collider, b: Collider) => void): () => void;
  on(type: 'contactHit', cb: (a: Collider, b: Collider, point: Vec2, normal: Vec2, approachSpeed: number) => void): () => void;
  on(type: 'sensorBegin' | 'sensorEnd', cb: (sensor: Collider, visitor: Collider) => void): () => void;
  on(type: 'jointBreak', cb: (j: Joint | GearJoint | PulleyJoint, force: number, torque: number) => void): () => void;
  on(type: 'bodyMove', cb: (body: Body, transform: Transform, fellAsleep: boolean) => void): () => void;
  on(type: 'postSolve', cb: (contact: ContactData, maxNormalImpulse: number) => void): () => void;
}

export interface Rules {
  oneWayPlatform(c: Collider, up: Vec2): void;
  disablePair(a: Collider, b: Collider): void;
  frictionMix(mode: 'geometric' | 'min' | 'max' | 'mul' | 'avg' | { constant: number }): void;
  restitutionMix(mode: 'max' | 'min' | 'mul' | 'avg' | { constant: number }): void;
  clear(c?: Collider): void;
}

export interface DebugDrawFlags {
  shapes?: boolean;
  joints?: boolean;
  aabbs?: boolean;
  contacts?: boolean;
  contactNormals?: boolean;
  mass?: boolean;
  islands?: boolean;
}

export declare function debugDraw(world: World, flags: DebugDrawFlags): Float32Array;

export declare function debugDrawEnabled(world: World): boolean;

export interface PreSolveContact {
  colliderA: Collider;
  colliderB: Collider;
  normal: Vec2;
  point: Vec2;
  pointCount: number;
  setEnabled(enabled: boolean): void;
  setFriction(friction: number): void;
  setTangentSpeed(speed: number): void;
  setRestitution(restitution: number): void;
}

export interface MassData {
  mass: number;
  center: Vec2;
  rotationalInertia: number;
}

export interface ContactsOptions {
  includeDisabled?: boolean;
}

export type PolygonColliderDef = Omit<ColliderDef, 'geometry'> & { maxVertices?: number; radius?: number };

export interface RopeJointDef {
  type?: 'rope';
  bodyA: Body;
  bodyB: Body;
  localAnchorA?: Vec2;
  localAnchorB?: Vec2;
  anchorA?: Vec2;
  anchorB?: Vec2;
  maxLength?: number;
  minLength?: number;
  collideConnected?: boolean;
  breakForce?: number;
  breakTorque?: number;
}

export interface PulleyJointDef {
  type: 'pulley';
  bodyA: Body;
  bodyB: Body;
  groundAnchorA: Vec2;
  groundAnchorB: Vec2;
  localAnchorA?: Vec2;
  localAnchorB?: Vec2;
  anchorA?: Vec2;
  anchorB?: Vec2;
  lengthA?: number;
  lengthB?: number;
  ratio?: number;
  bilateral?: boolean;
  collideConnected?: boolean;
  constraintHertz?: number;
  constraintDampingRatio?: number;
  breakForce?: number;
  breakTorque?: number;
}

export interface PulleyJoint {
  readonly type: 'pulley';
  readonly bodyA: Body;
  readonly bodyB: Body;
  readonly groundAnchorA: Vec2;
  readonly groundAnchorB: Vec2;
  readonly localAnchorA: Vec2;
  readonly localAnchorB: Vec2;
  ratio: number;
  totalLength: number;
  collideConnected: boolean;
  breakForce: number;
  breakTorque: number;
  readonly lengthA: number;
  readonly lengthB: number;
  readonly currentLength: number;
  readonly speed: number;
  readonly constraintForce: Vec2;
  readonly constraintTorque: number;
  setConstraintTuning(hertz: number, dampingRatio: number): void;
  wakeBodies(): void;
  destroy(): void;
}
