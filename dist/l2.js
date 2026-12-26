// v2/packages/core/src/l2/callbacks.ts
var SET_PRE_SOLVE = 8192;
var SET_CUSTOM_FILTER = 8193;
var SET_PRE_CONTINUOUS = 8194;
function createCallbackApi(module) {
  return {
    attach(world, workerCount = 1) {
      const internal = world;
      let preSolvePointer = 0;
      let customFilterPointer = 0;
      let preContinuousPointer = 0;
      const resolve = (slotPlusOne) => {
        if (slotPlusOne <= 0) return void 0;
        const slot = slotPlusOne - 1;
        if (internal._colliderAtSlot) return internal._colliderAtSlot(slot);
        for (const collider of internal.colliders.values()) {
          if (collider.handle.slot === slot) return collider;
        }
        return void 0;
      };
      const set = (opcode, pointer) => {
        if (workerCount > 1) throw new Error("L2 callbacks require workerCount=1");
        const status = module._cb2v2_l2_callbacks_set(internal.native, opcode, pointer, workerCount);
        if (status !== 0) throw new Error(`L2 callback registration failed (${status})`);
      };
      const result = world;
      if (workerCount <= 1) {
        module._cb2v2_l2_callbacks_set(internal.native, SET_PRE_SOLVE, 0, 1);
        module._cb2v2_l2_callbacks_set(internal.native, SET_CUSTOM_FILTER, 0, 1);
        module._cb2v2_l2_callbacks_set(internal.native, SET_PRE_CONTINUOUS, 0, 1);
      }
      const destroy = world.destroy.bind(world);
      result.destroy = () => {
        module._cb2v2_l2_callbacks_set(internal.native, SET_PRE_SOLVE, 0, 1);
        module._cb2v2_l2_callbacks_set(internal.native, SET_CUSTOM_FILTER, 0, 1);
        module._cb2v2_l2_callbacks_set(internal.native, SET_PRE_CONTINUOUS, 0, 1);
        if (preSolvePointer) module.removeFunction(preSolvePointer);
        if (customFilterPointer) module.removeFunction(customFilterPointer);
        if (preContinuousPointer) module.removeFunction(preContinuousPointer);
        preSolvePointer = customFilterPointer = preContinuousPointer = 0;
        destroy();
      };
      result.setPreSolve = (callback) => {
        if (workerCount > 1) throw new Error("L2 callbacks require workerCount=1");
        const next = callback ? module.addFunction((a, b, pointCount, px, py, nx, ny, contactArea) => {
          const shapeA = resolve(a), shapeB = resolve(b);
          return !shapeA || !shapeB || callback(shapeA, shapeB, { x: px, y: py }, { x: nx, y: ny }, pointCount, contactArea) ? 1 : 0;
        }, "iiiifffff") : 0;
        set(SET_PRE_SOLVE, next);
        if (preSolvePointer) module.removeFunction(preSolvePointer);
        preSolvePointer = next;
      };
      result.setCustomFilter = (callback) => {
        if (workerCount > 1) throw new Error("L2 callbacks require workerCount=1");
        const next = callback ? module.addFunction((a, b) => {
          const shapeA = resolve(a), shapeB = resolve(b);
          return !shapeA || !shapeB || callback(shapeA, shapeB) ? 1 : 0;
        }, "iii") : 0;
        set(SET_CUSTOM_FILTER, next);
        if (customFilterPointer) module.removeFunction(customFilterPointer);
        customFilterPointer = next;
      };
      result.setPreContinuous = (callback) => {
        if (workerCount > 1) throw new Error("L2 callbacks require workerCount=1");
        const next = callback ? module.addFunction((a, b, px, py, nx, ny) => {
          const shapeA = resolve(a), shapeB = resolve(b);
          return !shapeA || !shapeB || callback(shapeA, shapeB, { x: px, y: py }, { x: nx, y: ny }) ? 1 : 0;
        }, "iiiffff") : 0;
        try {
          set(SET_PRE_CONTINUOUS, next);
        } catch (error) {
          if (next) module.removeFunction(next);
          throw error;
        }
        if (preContinuousPointer) module.removeFunction(preContinuousPointer);
        preContinuousPointer = next;
      };
      return result;
    }
  };
}

// v2/packages/core/src/l2/character.ts
var OP = { cast: 4353, collide: 4352, solve: 4354, clip: 4355, moverJoint: 4356, pogoJoint: 4357, setMoverVelocity: 4358, setMoverForce: 4359, pogoLength: 4360, pogoImpulse: 4361, pogoVelocity: 4362, destroy: 4363, bodyMass: 4364, jointForceTorque: 4365, motionLockJoint: 4366 };
function createCharacterApi(module) {
  const invoke = (op, put, size) => {
    const input = new Uint8Array(2048), v = new DataView(input.buffer), at = { value: 0 };
    v.setUint32(at.value, op, true);
    at.value += 4;
    put(v, at);
    const ip = module._malloc(at.value), out = module._malloc(size), req = module._malloc(4);
    if (!ip || !out || !req) throw new Error("L2 character WASM allocation failed");
    try {
      module.HEAPU8.set(input.subarray(0, at.value), ip);
      const rc = module._cb2v2_character(ip, at.value, out, size, req);
      if (rc !== 0) throw new Error(`L2 character call failed (${rc})`);
      const n = new DataView(module.HEAPU8.buffer).getUint32(req, true);
      return module.HEAPU8.slice(out, out + n);
    } finally {
      module._free(req);
      module._free(out);
      module._free(ip);
    }
  };
  const vec = (v, a, p) => {
    v.setFloat32(a.value, p.x, true);
    v.setFloat32(a.value + 4, p.y, true);
    a.value += 8;
  };
  const planeList = (v, a, ps) => {
    v.setUint32(a.value, ps.length, true);
    a.value += 4;
    for (const p of ps) {
      vec(v, a, p.plane.normal);
      v.setFloat32(a.value, p.plane.offset, true);
      v.setFloat32(a.value + 4, p.pushLimit, true);
      v.setFloat32(a.value + 8, p.push, true);
      v.setUint32(a.value + 12, p.clipVelocity ? 1 : 0, true);
      a.value += 16;
    }
  };
  const handle = (v, a, body) => {
    const h = body.handle;
    for (const n of [h.world, h.type, h.slot, h.generation]) {
      v.setUint32(a.value, n, true);
      a.value += 4;
    }
  };
  const point = (v, i) => ({ x: v.getFloat32(i, true), y: v.getFloat32(i + 4, true) });
  const query = (op, world, origin, c, extra, filter = { categoryBits: 1n, maskBits: 0xffffffffffffffffn }) => invoke(op, (v, a) => {
    v.setBigUint64(a.value, BigInt(world), true);
    a.value += 8;
    vec(v, a, origin);
    vec(v, a, c.center1);
    vec(v, a, c.center2);
    v.setFloat32(a.value, c.radius, true);
    a.value += 4;
    v.setBigUint64(a.value, filter.categoryBits, true);
    v.setBigUint64(a.value + 8, filter.maskBits, true);
    a.value += 16;
    if (extra) vec(v, a, extra);
  }, 65536);
  const joint = (op, id, value) => invoke(op, (v, a) => {
    v.setBigUint64(a.value, id, true);
    a.value += 8;
    if (value) vec(v, a, value);
  }, 4);
  return {
    destroyJoint(id) {
      joint(OP.destroy, id);
    },
    getBodyMass(world, body) {
      const b = invoke(OP.bodyMass, (v, a) => {
        v.setBigUint64(a.value, BigInt(world), true);
        a.value += 8;
        handle(v, a, body);
      }, 4);
      return new DataView(b.buffer, b.byteOffset).getFloat32(0, true);
    },
    getJointConstraintForceTorque(id) {
      const b = invoke(OP.jointForceTorque, (v2, a) => {
        v2.setBigUint64(a.value, id, true);
        a.value += 8;
      }, 12), v = new DataView(b.buffer, b.byteOffset);
      return { force: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, torque: v.getFloat32(8, true) };
    },
    setMoverJointLinearVelocity(id, velocity) {
      joint(OP.setMoverVelocity, id, velocity);
    },
    setMoverJointMaxVelocityForce(id, force) {
      joint(OP.setMoverForce, id, force);
    },
    getPogoJointLength(id) {
      const b = joint(OP.pogoLength, id);
      return new DataView(b.buffer, b.byteOffset).getFloat32(0, true);
    },
    getPogoJointImpulse(id) {
      const b = joint(OP.pogoImpulse, id);
      return new DataView(b.buffer, b.byteOffset).getFloat32(0, true);
    },
    getPogoJointVelocity(id) {
      const b = joint(OP.pogoVelocity, id);
      return new DataView(b.buffer, b.byteOffset).getFloat32(0, true);
    },
    createMoverJoint(world, bodyA, bodyB, velocity, maxVelocityForce) {
      const b = invoke(OP.moverJoint, (v, a) => {
        v.setBigUint64(a.value, BigInt(world), true);
        a.value += 8;
        handle(v, a, bodyA);
        handle(v, a, bodyB);
        vec(v, a, velocity);
        vec(v, a, maxVelocityForce);
      }, 8);
      return new DataView(b.buffer, b.byteOffset).getBigUint64(0, true);
    },
    createMotionLockJoint(world, bodyA, bodyB, def) {
      const b = invoke(OP.motionLockJoint, (v, a) => {
        v.setBigUint64(a.value, BigInt(world), true);
        a.value += 8;
        handle(v, a, bodyA);
        handle(v, a, bodyB);
        vec(v, a, def.localAnchorA ?? { x: 0, y: 0 });
        vec(v, a, def.localAnchorB ?? { x: 0, y: 0 });
        v.setUint32(a.value, def.collideConnected ? 1 : 0, true);
        v.setUint32(a.value + 4, def.lockLinearX ? 1 : 0, true);
        v.setUint32(a.value + 8, def.lockLinearY ? 1 : 0, true);
        a.value += 12;
      }, 8);
      return new DataView(b.buffer, b.byteOffset).getBigUint64(0, true);
    },
    createPogoJoint(world, bodyA, bodyB, def) {
      const b = invoke(OP.pogoJoint, (v, a) => {
        v.setBigUint64(a.value, BigInt(world), true);
        a.value += 8;
        handle(v, a, bodyA);
        handle(v, a, bodyB);
        vec(v, a, def.localAnchorA);
        vec(v, a, def.localAnchorB);
        vec(v, a, def.normal);
        for (const n of [def.hertz, def.dampingRatio, def.restLength, def.maxTensionForce, def.maxCompressionForce, def.impulse ?? 0, def.velocity ?? 0]) {
          v.setFloat32(a.value, n, true);
          a.value += 4;
        }
      }, 8);
      return new DataView(b.buffer, b.byteOffset).getBigUint64(0, true);
    },
    solvePlanes(target, planes) {
      const b = invoke(OP.solve, (v2, a) => {
        vec(v2, a, target);
        planeList(v2, a, planes);
      }, 12 + planes.length * 4), v = new DataView(b.buffer, b.byteOffset), pushes = [];
      for (let i = 0; i < planes.length; i++) pushes.push(v.getFloat32(12 + i * 4, true));
      return { delta: point(v, 0), iterationCount: v.getUint32(8, true), pushes };
    },
    clipVector(vector, planes) {
      const b = invoke(OP.clip, (v, a) => {
        vec(v, a, vector);
        planeList(v, a, planes);
      }, 8);
      return point(new DataView(b.buffer, b.byteOffset), 0);
    },
    castMover(world, origin, capsule, translation, filter) {
      const b = query(OP.cast, world, origin, capsule, translation, filter);
      return new DataView(b.buffer, b.byteOffset).getFloat32(0, true);
    },
    collideMover(world, origin, capsule, filter) {
      const b = query(OP.collide, world, origin, capsule, void 0, filter), v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(0, true), out = [];
      for (let i = 0; i < n; i++) {
        const at = 4 + i * 24;
        out.push({ plane: { normal: point(v, at), offset: v.getFloat32(at + 8, true) }, point: point(v, at + 12), hit: v.getUint32(at + 20, true) !== 0 });
      }
      return out;
    }
  };
}

// v2/packages/core/src/l2/collision.ts
var OP2 = {
  computeHull: 4097,
  validateHull: 4098,
  makePolygon: 4099,
  makeOffsetPolygon: 4100,
  makeOffsetRoundedPolygon: 4101,
  makeSquare: 4102,
  makeBox: 4103,
  makeRoundedBox: 4104,
  makeOffsetBox: 4105,
  makeOffsetRoundedBox: 4106,
  computeCircleMass: 4108,
  computeCapsuleMass: 4109,
  computePolygonMass: 4110,
  computeCircleAABB: 4111,
  computeCapsuleAABB: 4112,
  computePolygonAABB: 4113,
  computeSegmentAABB: 4114,
  pointInCircle: 4115,
  pointInCapsule: 4116,
  pointInPolygon: 4117,
  rayCastCircle: 4118,
  rayCastCapsule: 4119,
  rayCastSegment: 4120,
  rayCastPolygon: 4121,
  shapeCastCircle: 4122,
  shapeCastCapsule: 4123,
  shapeCastSegment: 4124,
  shapeCastPolygon: 4125,
  transformPolygon: 4107,
  isValidRay: 4096,
  segmentDistance: 4126,
  shapeDistance: 4127,
  shapeCastPair: 4128,
  makeProxy: 4129,
  makeOffsetProxy: 4130,
  sweepTransform: 4131,
  timeOfImpact: 4132,
  collideCircles: 4133,
  collideCapsuleCircle: 4134,
  collideSegmentCircle: 4135,
  collidePolygonCircle: 4136,
  collideCapsules: 4137,
  collideSegmentCapsule: 4138,
  collidePolygonCapsule: 4139,
  collidePolygons: 4140,
  collideSegmentPolygon: 4141,
  collideChainCircle: 4142,
  collideChainCapsule: 4143,
  collideChainPolygon: 4144,
  treeCreate: 4145,
  treeDestroy: 4146,
  treeCreateProxy: 4147,
  treeDestroyProxy: 4148,
  treeMoveProxy: 4149,
  treeSetCategory: 4150,
  treeGetCategory: 4151,
  treeQuery: 4152,
  treeQueryAll: 4153,
  treeCastRay: 4154,
  treeCastBox: 4155,
  treeHeight: 4156,
  treeAreaRatio: 4157,
  treeRootBounds: 4158,
  treeProxyCount: 4159,
  treeByteCount: 4160,
  treeUserData: 4161,
  treeAABB: 4162,
  treeValidate: 4163,
  computeChains: 4164
};
var MAX = 8;
function createCollisionApi(module) {
  function call(op, put, outputSize, exact = true) {
    const input = new Uint8Array(512);
    const iv = new DataView(input.buffer), at = { value: 0 };
    const u32 = (v) => {
      iv.setUint32(at.value, v, true);
      at.value += 4;
    };
    u32(op);
    put(iv, at);
    const inPtr = module._malloc(at.value), outPtr = module._malloc(Math.max(1, outputSize)), reqPtr = module._malloc(4);
    if (!inPtr || !outPtr || !reqPtr) throw new Error("L2 collision WASM allocation failed");
    try {
      module.HEAPU8.set(input.subarray(0, at.value), inPtr);
      const status = module._cb2v2_collision(inPtr, at.value, outPtr, outputSize, reqPtr);
      if (status !== 0) throw new Error(`L2 collision call failed (${status})`);
      const size = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset).getUint32(reqPtr, true);
      if (size > outputSize || exact && size !== outputSize) throw new Error(`L2 collision output length mismatch (${size})`);
      return module.HEAPU8.slice(outPtr, outPtr + size);
    } finally {
      module._free(reqPtr);
      module._free(outPtr);
      module._free(inPtr);
    }
  }
  function putHull(v, at, h) {
    if (h.points.length > MAX || h.count < 0 || h.count > MAX) throw new RangeError("invalid hull");
    v.setUint32(at.value, h.count, true);
    at.value += 4;
    for (let i = 0; i < MAX; i++) {
      const p = h.points[i] ?? { x: 0, y: 0 };
      v.setFloat32(at.value, p.x, true);
      v.setFloat32(at.value + 4, p.y, true);
      at.value += 8;
    }
  }
  function getHull(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), count = v.getUint32(0, true);
    return { count, points: Array.from({ length: count }, (_, i) => ({ x: v.getFloat32(4 + i * 8, true), y: v.getFloat32(8 + i * 8, true) })) };
  }
  function getPolygon(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const vecs = (base) => Array.from({ length: MAX }, (_, i) => ({ x: v.getFloat32(base + i * 8, true), y: v.getFloat32(base + i * 8 + 4, true) }));
    return { vertices: vecs(0), normals: vecs(64), centroid: { x: v.getFloat32(128, true), y: v.getFloat32(132, true) }, radius: v.getFloat32(136, true), count: v.getUint32(140, true) };
  }
  function polyCall(op, put) {
    return getPolygon(call(op, put, 144));
  }
  function putVec(v, at, p) {
    v.setFloat32(at.value, p.x, true);
    v.setFloat32(at.value + 4, p.y, true);
    at.value += 8;
  }
  function putRot(v, at, q) {
    v.setFloat32(at.value, q.c, true);
    v.setFloat32(at.value + 4, q.s, true);
    at.value += 8;
  }
  function putCircle(v, at, s) {
    putVec(v, at, s.center);
    v.setFloat32(at.value, s.radius, true);
    at.value += 4;
  }
  function putCapsule(v, at, s) {
    putVec(v, at, s.center1);
    putVec(v, at, s.center2);
    v.setFloat32(at.value, s.radius, true);
    at.value += 4;
  }
  function putSegment(v, at, s) {
    putVec(v, at, s.point1);
    putVec(v, at, s.point2);
  }
  function putPolygon(v, at, p) {
    for (let i = 0; i < MAX; i++) putVec(v, at, p.vertices[i] ?? { x: 0, y: 0 });
    for (let i = 0; i < MAX; i++) putVec(v, at, p.normals[i] ?? { x: 0, y: 0 });
    putVec(v, at, p.centroid);
    v.setFloat32(at.value, p.radius, true);
    at.value += 4;
    v.setUint32(at.value, p.count, true);
    at.value += 4;
  }
  function putTransform(v, at, t) {
    putVec(v, at, t.position);
    putRot(v, at, t.rotation);
  }
  function getMass(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset);
    return { mass: v.getFloat32(0, true), center: { x: v.getFloat32(4, true), y: v.getFloat32(8, true) }, rotationalInertia: v.getFloat32(12, true) };
  }
  function getAABB(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset);
    return { lowerBound: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, upperBound: { x: v.getFloat32(8, true), y: v.getFloat32(12, true) } };
  }
  function getCast(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset);
    return { normal: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, point: { x: v.getFloat32(8, true), y: v.getFloat32(12, true) }, fraction: v.getFloat32(16, true), iterations: v.getUint32(20, true), hit: v.getUint32(24, true) !== 0 };
  }
  function putRay(v, at, q) {
    putVec(v, at, q.origin);
    putVec(v, at, q.translation);
    v.setFloat32(at.value, q.maxFraction, true);
    at.value += 4;
  }
  function putProxy(v, at, p) {
    if (p.points.length > MAX || p.count < 1 || p.count > MAX) throw new RangeError("invalid shape proxy");
    v.setUint32(at.value, p.count, true);
    at.value += 4;
    for (let i = 0; i < MAX; i++) putVec(v, at, p.points[i] ?? { x: 0, y: 0 });
    v.setFloat32(at.value, p.radius, true);
    at.value += 4;
  }
  function putShapeCast(v, at, q) {
    putProxy(v, at, q.proxy);
    putVec(v, at, q.translation);
    v.setFloat32(at.value, q.maxFraction, true);
    at.value += 4;
    v.setUint32(at.value, q.canEncroach ? 1 : 0, true);
    at.value += 4;
  }
  function putCache(v, at, c) {
    v.setUint32(at.value, c.count, true);
    at.value += 4;
    for (let i = 0; i < 3; i++) {
      v.setUint32(at.value, c.indexA[i] ?? 0, true);
      at.value += 4;
    }
    for (let i = 0; i < 3; i++) {
      v.setUint32(at.value, c.indexB[i] ?? 0, true);
      at.value += 4;
    }
  }
  function putChain(v, at, s) {
    putVec(v, at, s.ghost1);
    putSegment(v, at, s.segment);
    putVec(v, at, s.ghost2);
    v.setUint32(at.value, s.chainId, true);
    at.value += 4;
  }
  function putSweep(v, at, s) {
    putVec(v, at, s.localCenter);
    putVec(v, at, s.c1);
    putVec(v, at, s.c2);
    putRot(v, at, s.q1);
    putRot(v, at, s.q2);
  }
  function getManifold(b) {
    const v = new DataView(b.buffer, b.byteOffset);
    const m = { normal: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, points: [0, 1].map((i) => ({ point: { x: v.getFloat32(8 + i * 16, true), y: v.getFloat32(12 + i * 16, true) }, separation: v.getFloat32(16 + i * 16, true), id: v.getUint32(20 + i * 16, true) })), pointCount: v.getUint32(40, true) };
    if (b.byteLength >= 72) m.cache = { count: v.getUint32(44, true), indexA: [v.getUint32(48, true), v.getUint32(52, true), v.getUint32(56, true)], indexB: [v.getUint32(60, true), v.getUint32(64, true), v.getUint32(68, true)] };
    return m;
  }
  function getProxy(b) {
    const v = new DataView(b.buffer, b.byteOffset);
    const count = v.getUint32(0, true);
    return { count, radius: v.getFloat32(68, true), points: Array.from({ length: count }, (_, i) => ({ x: v.getFloat32(4 + i * 8, true), y: v.getFloat32(8 + i * 8, true) })) };
  }
  function getDistance(b) {
    const v = new DataView(b.buffer, b.byteOffset);
    return { pointA: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, pointB: { x: v.getFloat32(8, true), y: v.getFloat32(12, true) }, normal: { x: v.getFloat32(16, true), y: v.getFloat32(20, true) }, distance: v.getFloat32(24, true), iterations: v.getUint32(28, true), simplexCount: v.getUint32(32, true), cache: { count: v.getUint32(36, true), indexA: [v.getUint32(40, true), v.getUint32(44, true), v.getUint32(48, true)], indexB: [v.getUint32(52, true), v.getUint32(56, true), v.getUint32(60, true)] } };
  }
  function putProxyPoints(v, at, pts, radius) {
    if (pts.length < 1 || pts.length > MAX) throw new RangeError("proxy point count must be 1..8");
    v.setUint32(at.value, pts.length, true);
    at.value += 4;
    for (const p of pts) putVec(v, at, p);
    v.setFloat32(at.value, radius, true);
    at.value += 4;
  }
  function putPair(v, at, a, b) {
    putProxy(v, at, a);
    putProxy(v, at, b);
  }
  const massCall = (op, put) => getMass(call(op, put, 16));
  const aabbCall = (op, put) => getAABB(call(op, put, 16));
  const boolCall = (op, put) => {
    const b = call(op, put, 4);
    return new DataView(b.buffer, b.byteOffset).getUint32(0, true) !== 0;
  };
  const castCall = (op, put) => getCast(call(op, put, 28));
  return {
    computeHull(points) {
      if (points.length > MAX) throw new RangeError("Box2D hull limit is 8 points");
      return getHull(call(OP2.computeHull, (v, at) => {
        v.setUint32(at.value, points.length, true);
        at.value += 4;
        for (const p of points) putVec(v, at, p);
      }, 68));
    },
    validateHull(hull) {
      const bytes = call(OP2.validateHull, (v, at) => putHull(v, at, hull), 4);
      return new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true) !== 0;
    },
    makePolygon(hull, radius) {
      return polyCall(OP2.makePolygon, (v, at) => {
        putHull(v, at, hull);
        v.setFloat32(at.value, radius, true);
        at.value += 4;
      });
    },
    makeOffsetPolygon(hull, position, rotation) {
      return polyCall(OP2.makeOffsetPolygon, (v, at) => {
        putHull(v, at, hull);
        putVec(v, at, position);
        putRot(v, at, rotation);
      });
    },
    makeOffsetRoundedPolygon(hull, radius, position, rotation) {
      return polyCall(OP2.makeOffsetRoundedPolygon, (v, at) => {
        putHull(v, at, hull);
        v.setFloat32(at.value, radius, true);
        at.value += 4;
        putVec(v, at, position);
        putRot(v, at, rotation);
      });
    },
    makeSquare(halfWidth) {
      return polyCall(OP2.makeSquare, (v, at) => {
        v.setFloat32(at.value, halfWidth, true);
        at.value += 4;
      });
    },
    makeBox(halfWidth, halfHeight) {
      return polyCall(OP2.makeBox, (v, at) => {
        v.setFloat32(at.value, halfWidth, true);
        v.setFloat32(at.value + 4, halfHeight, true);
        at.value += 8;
      });
    },
    makeRoundedBox(halfWidth, halfHeight, radius) {
      return polyCall(OP2.makeRoundedBox, (v, at) => {
        v.setFloat32(at.value, halfWidth, true);
        v.setFloat32(at.value + 4, halfHeight, true);
        v.setFloat32(at.value + 8, radius, true);
        at.value += 12;
      });
    },
    makeOffsetBox(halfWidth, halfHeight, center, rotation) {
      return polyCall(OP2.makeOffsetBox, (v, at) => {
        v.setFloat32(at.value, halfWidth, true);
        v.setFloat32(at.value + 4, halfHeight, true);
        at.value += 8;
        putVec(v, at, center);
        putRot(v, at, rotation);
      });
    },
    makeOffsetRoundedBox(halfWidth, halfHeight, radius, center, rotation) {
      return polyCall(OP2.makeOffsetRoundedBox, (v, at) => {
        v.setFloat32(at.value, halfWidth, true);
        v.setFloat32(at.value + 4, halfHeight, true);
        v.setFloat32(at.value + 8, radius, true);
        at.value += 12;
        putVec(v, at, center);
        putRot(v, at, rotation);
      });
    },
    computeCircleMass(shape, density) {
      return massCall(OP2.computeCircleMass, (v, at) => {
        putCircle(v, at, shape);
        v.setFloat32(at.value, density, true);
        at.value += 4;
      });
    },
    computeCapsuleMass(shape, density) {
      return massCall(OP2.computeCapsuleMass, (v, at) => {
        putCapsule(v, at, shape);
        v.setFloat32(at.value, density, true);
        at.value += 4;
      });
    },
    computePolygonMass(shape, density) {
      return massCall(OP2.computePolygonMass, (v, at) => {
        putPolygon(v, at, shape);
        v.setFloat32(at.value, density, true);
        at.value += 4;
      });
    },
    computeCircleAABB(shape, transform) {
      return aabbCall(OP2.computeCircleAABB, (v, at) => {
        putCircle(v, at, shape);
        putTransform(v, at, transform);
      });
    },
    computeCapsuleAABB(shape, transform) {
      return aabbCall(OP2.computeCapsuleAABB, (v, at) => {
        putCapsule(v, at, shape);
        putTransform(v, at, transform);
      });
    },
    computePolygonAABB(shape, transform) {
      return aabbCall(OP2.computePolygonAABB, (v, at) => {
        putPolygon(v, at, shape);
        putTransform(v, at, transform);
      });
    },
    computeSegmentAABB(shape, transform) {
      return aabbCall(OP2.computeSegmentAABB, (v, at) => {
        putSegment(v, at, shape);
        putTransform(v, at, transform);
      });
    },
    pointInCircle(shape, point) {
      return boolCall(OP2.pointInCircle, (v, at) => {
        putCircle(v, at, shape);
        putVec(v, at, point);
      });
    },
    pointInCapsule(shape, point) {
      return boolCall(OP2.pointInCapsule, (v, at) => {
        putCapsule(v, at, shape);
        putVec(v, at, point);
      });
    },
    pointInPolygon(shape, point) {
      return boolCall(OP2.pointInPolygon, (v, at) => {
        putPolygon(v, at, shape);
        putVec(v, at, point);
      });
    },
    rayCastCircle(shape, input) {
      return castCall(OP2.rayCastCircle, (v, at) => {
        putCircle(v, at, shape);
        putRay(v, at, input);
      });
    },
    rayCastCapsule(shape, input) {
      return castCall(OP2.rayCastCapsule, (v, at) => {
        putCapsule(v, at, shape);
        putRay(v, at, input);
      });
    },
    rayCastSegment(shape, input, oneSided) {
      return castCall(OP2.rayCastSegment, (v, at) => {
        putSegment(v, at, shape);
        putRay(v, at, input);
        v.setUint32(at.value, oneSided ? 1 : 0, true);
        at.value += 4;
      });
    },
    rayCastPolygon(shape, input) {
      return castCall(OP2.rayCastPolygon, (v, at) => {
        putPolygon(v, at, shape);
        putRay(v, at, input);
      });
    },
    shapeCastCircle(shape, input) {
      return castCall(OP2.shapeCastCircle, (v, at) => {
        putShapeCast(v, at, input);
        putCircle(v, at, shape);
      });
    },
    shapeCastCapsule(shape, input) {
      return castCall(OP2.shapeCastCapsule, (v, at) => {
        putShapeCast(v, at, input);
        putCapsule(v, at, shape);
      });
    },
    shapeCastSegment(shape, input) {
      return castCall(OP2.shapeCastSegment, (v, at) => {
        putShapeCast(v, at, input);
        putSegment(v, at, shape);
      });
    },
    shapeCastPolygon(shape, input) {
      return castCall(OP2.shapeCastPolygon, (v, at) => {
        putShapeCast(v, at, input);
        putPolygon(v, at, shape);
      });
    },
    transformPolygon(transform, polygon) {
      return polyCall(OP2.transformPolygon, (v, at) => {
        putTransform(v, at, transform);
        putPolygon(v, at, polygon);
      });
    },
    isValidRay(input) {
      return boolCall(OP2.isValidRay, (v, at) => putRay(v, at, input));
    },
    makeProxy(points, radius) {
      return getProxy(call(OP2.makeProxy, (v, at) => putProxyPoints(v, at, points, radius), 72));
    },
    makeOffsetProxy(points, radius, position, rotation) {
      return getProxy(call(OP2.makeOffsetProxy, (v, at) => {
        putProxyPoints(v, at, points, radius);
        putVec(v, at, position);
        putRot(v, at, rotation);
      }, 72));
    },
    segmentDistance(p1, q1, p2, q2) {
      const b = call(OP2.segmentDistance, (v2, at) => {
        putVec(v2, at, p1);
        putVec(v2, at, q1);
        putVec(v2, at, p2);
        putVec(v2, at, q2);
      }, 28), v = new DataView(b.buffer, b.byteOffset);
      return { closest1: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, closest2: { x: v.getFloat32(8, true), y: v.getFloat32(12, true) }, fraction1: v.getFloat32(16, true), fraction2: v.getFloat32(20, true), distanceSquared: v.getFloat32(24, true) };
    },
    shapeDistance(input, cache = { count: 0, indexA: [], indexB: [] }) {
      return getDistance(call(OP2.shapeDistance, (v, at) => {
        putPair(v, at, input.proxyA, input.proxyB);
        putTransform(v, at, input.transform);
        v.setUint32(at.value, input.useRadii ? 1 : 0, true);
        at.value += 4;
        putCache(v, at, cache);
      }, 64));
    },
    shapeCastPair(input) {
      return castCall(OP2.shapeCastPair, (v, at) => {
        putPair(v, at, input.proxyA, input.proxyB);
        putTransform(v, at, input.transform);
        putVec(v, at, input.translationB);
        v.setFloat32(at.value, input.maxFraction, true);
        at.value += 4;
        v.setUint32(at.value, input.canEncroach ? 1 : 0, true);
        at.value += 4;
      });
    },
    getSweepTransform(sweep, time) {
      const b = call(OP2.sweepTransform, (v2, at) => {
        putSweep(v2, at, sweep);
        v2.setFloat32(at.value, time, true);
        at.value += 4;
      }, 16), v = new DataView(b.buffer, b.byteOffset);
      return { position: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, rotation: { c: v.getFloat32(8, true), s: v.getFloat32(12, true) } };
    },
    timeOfImpact(input) {
      const b = call(OP2.timeOfImpact, (v2, at) => {
        putPair(v2, at, input.proxyA, input.proxyB);
        putSweep(v2, at, input.sweepA);
        putSweep(v2, at, input.sweepB);
        v2.setFloat32(at.value, input.maxFraction, true);
        at.value += 4;
      }, 24), v = new DataView(b.buffer, b.byteOffset);
      return { state: v.getUint32(0, true), point: { x: v.getFloat32(4, true), y: v.getFloat32(8, true) }, normal: { x: v.getFloat32(12, true), y: v.getFloat32(16, true) }, fraction: v.getFloat32(20, true) };
    },
    collideCircles(a, b, transform) {
      return getManifold(call(OP2.collideCircles, (v, at) => {
        putCircle(v, at, a);
        putCircle(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideCapsuleAndCircle(a, b, transform) {
      return getManifold(call(OP2.collideCapsuleCircle, (v, at) => {
        putCapsule(v, at, a);
        putCircle(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideSegmentAndCircle(a, b, transform) {
      return getManifold(call(OP2.collideSegmentCircle, (v, at) => {
        putSegment(v, at, a);
        putCircle(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collidePolygonAndCircle(a, b, transform) {
      return getManifold(call(OP2.collidePolygonCircle, (v, at) => {
        putPolygon(v, at, a);
        putCircle(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideCapsules(a, b, transform) {
      return getManifold(call(OP2.collideCapsules, (v, at) => {
        putCapsule(v, at, a);
        putCapsule(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideSegmentAndCapsule(a, b, transform) {
      return getManifold(call(OP2.collideSegmentCapsule, (v, at) => {
        putSegment(v, at, a);
        putCapsule(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collidePolygonAndCapsule(a, b, transform) {
      return getManifold(call(OP2.collidePolygonCapsule, (v, at) => {
        putPolygon(v, at, a);
        putCapsule(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collidePolygons(a, b, transform) {
      return getManifold(call(OP2.collidePolygons, (v, at) => {
        putPolygon(v, at, a);
        putPolygon(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideSegmentAndPolygon(a, b, transform) {
      return getManifold(call(OP2.collideSegmentPolygon, (v, at) => {
        putSegment(v, at, a);
        putPolygon(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideChainSegmentAndCircle(a, b, transform) {
      return getManifold(call(OP2.collideChainCircle, (v, at) => {
        putChain(v, at, a);
        putCircle(v, at, b);
        putTransform(v, at, transform);
      }, 44));
    },
    collideChainSegmentAndCapsule(a, b, transform, cache = { count: 0, indexA: [], indexB: [] }) {
      return getManifold(call(OP2.collideChainCapsule, (v, at) => {
        putChain(v, at, a);
        putCapsule(v, at, b);
        putTransform(v, at, transform);
        putCache(v, at, cache);
      }, 72));
    },
    collideChainSegmentAndPolygon(a, b, transform, cache = { count: 0, indexA: [], indexB: [] }) {
      return getManifold(call(OP2.collideChainPolygon, (v, at) => {
        putChain(v, at, a);
        putPolygon(v, at, b);
        putTransform(v, at, transform);
        putCache(v, at, cache);
      }, 72));
    },
    computeChains(polygons, weldTolerance) {
      const inBytes = 12 + polygons.length * 144;
      const outCap = Math.max(262144, polygons.length * 256);
      const input = new Uint8Array(inBytes), iv = new DataView(input.buffer), at = { value: 0 };
      iv.setUint32(0, OP2.computeChains, true);
      iv.setUint32(4, polygons.length, true);
      iv.setFloat32(8, weldTolerance, true);
      at.value = 12;
      for (const poly of polygons) putPolygon(iv, at, poly);
      const inPtr = module._malloc(inBytes), outPtr = module._malloc(outCap), reqPtr = module._malloc(4);
      if (!inPtr || !outPtr || !reqPtr) throw new Error("L2 computeChains WASM allocation failed");
      try {
        module.HEAPU8.set(input, inPtr);
        const status = module._cb2v2_collision(inPtr, inBytes, outPtr, outCap, reqPtr);
        if (status !== 0) throw new Error(`L2 computeChains failed (${status})`);
        const n = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset).getUint32(reqPtr, true);
        const dv = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset + outPtr, n);
        const chainStatus = dv.getUint32(0, true), chainCount = dv.getUint32(4, true), chains = [];
        let p = 8;
        for (let i = 0; i < chainCount; i++) {
          const count = dv.getUint32(p, true);
          p += 4;
          const pts = [];
          for (let j = 0; j < count; j++) {
            pts.push({ x: dv.getFloat32(p, true), y: dv.getFloat32(p + 4, true) });
            p += 8;
          }
          chains.push(pts);
        }
        return { status: chainStatus, chains };
      } finally {
        module._free(reqPtr);
        module._free(outPtr);
        module._free(inPtr);
      }
    }
  };
}
function createDynamicTreeApi(module) {
  const invoke = (op, put, size, exact = true) => {
    const input = new Uint8Array(128), v = new DataView(input.buffer), at = { value: 0 };
    v.setUint32(at.value, op, true);
    at.value += 4;
    put(v, at);
    const ip = module._malloc(at.value), out = module._malloc(Math.max(size, 262144)), req = module._malloc(4);
    if (!ip || !out || !req) throw new Error("L2 dynamic tree WASM allocation failed");
    try {
      module.HEAPU8.set(input.subarray(0, at.value), ip);
      const status = module._cb2v2_collision(ip, at.value, out, Math.max(size, 262144), req);
      if (status !== 0) throw new Error(`L2 dynamic tree call failed (${status})`);
      const dv = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset), n = dv.getUint32(req, true);
      if (n > Math.max(size, 262144) || exact && n !== size) throw new Error(`L2 dynamic tree output length mismatch (${n})`);
      return module.HEAPU8.slice(out, out + n);
    } finally {
      module._free(req);
      module._free(out);
      module._free(ip);
    }
  };
  const putAABB = (v, at, a) => {
    v.setFloat32(at.value, a.lowerBound.x, true);
    v.setFloat32(at.value + 4, a.lowerBound.y, true);
    v.setFloat32(at.value + 8, a.upperBound.x, true);
    v.setFloat32(at.value + 12, a.upperBound.y, true);
    at.value += 16;
  };
  const getAABB = (b) => {
    const v = new DataView(b.buffer, b.byteOffset);
    return { lowerBound: { x: v.getFloat32(0, true), y: v.getFloat32(4, true) }, upperBound: { x: v.getFloat32(8, true), y: v.getFloat32(12, true) } };
  };
  const putTree = (v, at, tree) => {
    v.setUint32(at.value, tree, true);
    at.value += 4;
  };
  const putU64 = (v, at, n) => {
    v.setBigUint64(at.value, n, true);
    at.value += 8;
  };
  const getU32 = (b) => new DataView(b.buffer, b.byteOffset).getUint32(0, true);
  const stats = (b) => {
    const v = new DataView(b.buffer, b.byteOffset), count = v.getUint32(8, true), proxies = [];
    for (let i = 0; i < count; i++) proxies.push({ id: v.getUint32(12 + i * 12, true), userData: v.getBigUint64(16 + i * 12, true) });
    return { nodeVisits: v.getUint32(0, true), leafVisits: v.getUint32(4, true), proxies };
  };
  return {
    createDynamicTree(capacity) {
      const b = invoke(OP2.treeCreate, (v, at) => {
        v.setUint32(at.value, capacity, true);
        at.value += 4;
      }, 4);
      return getU32(b);
    },
    destroyDynamicTree(tree) {
      invoke(OP2.treeDestroy, (v, at) => putTree(v, at, tree), 0);
    },
    createTreeProxy(tree, aabb, categoryBits, userData) {
      return getU32(invoke(OP2.treeCreateProxy, (v, at) => {
        putTree(v, at, tree);
        putAABB(v, at, aabb);
        putU64(v, at, categoryBits);
        putU64(v, at, userData);
      }, 4));
    },
    destroyTreeProxy(tree, proxy) {
      invoke(OP2.treeDestroyProxy, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
      }, 0);
    },
    moveTreeProxy(tree, proxy, aabb) {
      invoke(OP2.treeMoveProxy, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
        putAABB(v, at, aabb);
      }, 0);
    },
    setTreeCategoryBits(tree, proxy, bits) {
      invoke(OP2.treeSetCategory, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
        putU64(v, at, bits);
      }, 0);
    },
    getTreeCategoryBits(tree, proxy) {
      return new DataView(invoke(OP2.treeGetCategory, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
      }, 8).buffer).getBigUint64(0, true);
    },
    queryTree(tree, aabb, mask) {
      return stats(invoke(OP2.treeQuery, (v, at) => {
        putTree(v, at, tree);
        putAABB(v, at, aabb);
        putU64(v, at, mask);
      }, 262144, false));
    },
    queryTreeAll(tree, aabb) {
      return stats(invoke(OP2.treeQueryAll, (v, at) => {
        putTree(v, at, tree);
        putAABB(v, at, aabb);
      }, 262144, false));
    },
    castTreeRay(tree, input, mask) {
      return stats(invoke(OP2.treeCastRay, (v, at) => {
        putTree(v, at, tree);
        v.setFloat32(at.value, input.origin.x, true);
        v.setFloat32(at.value + 4, input.origin.y, true);
        v.setFloat32(at.value + 8, input.translation.x, true);
        v.setFloat32(at.value + 12, input.translation.y, true);
        v.setFloat32(at.value + 16, input.maxFraction, true);
        at.value += 20;
        putU64(v, at, mask);
      }, 262144, false));
    },
    castTreeBox(tree, input, mask) {
      return stats(invoke(OP2.treeCastBox, (v, at) => {
        putTree(v, at, tree);
        putAABB(v, at, input.box);
        v.setFloat32(at.value, input.translation.x, true);
        v.setFloat32(at.value + 4, input.translation.y, true);
        v.setFloat32(at.value + 8, input.maxFraction, true);
        at.value += 12;
        putU64(v, at, mask);
      }, 262144, false));
    },
    getTreeHeight(tree) {
      return getU32(invoke(OP2.treeHeight, (v, at) => putTree(v, at, tree), 4));
    },
    getTreeAreaRatio(tree) {
      return new DataView(invoke(OP2.treeAreaRatio, (v, at) => putTree(v, at, tree), 4).buffer).getFloat32(0, true);
    },
    getTreeRootBounds(tree) {
      return getAABB(invoke(OP2.treeRootBounds, (v, at) => putTree(v, at, tree), 16));
    },
    getTreeProxyCount(tree) {
      return getU32(invoke(OP2.treeProxyCount, (v, at) => putTree(v, at, tree), 4));
    },
    getTreeByteCount(tree) {
      return getU32(invoke(OP2.treeByteCount, (v, at) => putTree(v, at, tree), 4));
    },
    getTreeUserData(tree, proxy) {
      return new DataView(invoke(OP2.treeUserData, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
      }, 8).buffer).getBigUint64(0, true);
    },
    getTreeAABB(tree, proxy) {
      return getAABB(invoke(OP2.treeAABB, (v, at) => {
        putTree(v, at, tree);
        putTree(v, at, proxy);
      }, 16));
    },
    validateTree(tree) {
      invoke(OP2.treeValidate, (v, at) => putTree(v, at, tree), 0);
    }
  };
}

// v2/packages/core/src/l2/determinism.ts
var handleKey = (h, i) => `${h[i * 4]}:${h[i * 4 + 1]}:${h[i * 4 + 2]}:${h[i * 4 + 3]}`;
var assertDeterministic = (world) => {
  if (world.particleSystems && Array.from(world.particleSystems.values()).some((system) => system.alive))
    throw new Error("Liquid particle worlds do not support deterministic snapshot or restore");
};
function createDeterminismApi(module) {
  const previousTransforms = /* @__PURE__ */ new WeakMap();
  const alloc = (size) => {
    const ptr = module._malloc(Math.max(1, size));
    if (!ptr) throw new Error(`L2 determinism WASM allocation failed (${size} bytes)`);
    return ptr;
  };
  return {
    snapshot(world) {
      const native = world;
      assertDeterministic(native);
      const size = module._cb2v2_determinism_snapshot(native.native, 0, 0);
      if (size <= 0) throw new Error("L2 determinism snapshot failed");
      const ptr = alloc(size);
      try {
        const written = module._cb2v2_determinism_snapshot(native.native, ptr, size);
        if (written !== size) throw new Error("L2 determinism snapshot size changed");
        const image = module.HEAPU8.slice(ptr, ptr + size);
        previousTransforms.set(image, new Map(Array.from(native.bodies, ([key, body]) => [key, { p: { ...body.previousTransform.p }, q: body.previousTransform.q }])));
        return image;
      } finally {
        module._free(ptr);
      }
    },
    restore(world, image) {
      if (!image.length) throw new RangeError("snapshot image is empty");
      const native = world;
      assertDeterministic(native);
      const ptr = alloc(image.length);
      try {
        module.HEAPU8.set(image, ptr);
        if (module._cb2v2_determinism_restore(native.native, ptr, image.length) !== 1)
          throw new Error("L2 determinism restore failed");
      } finally {
        module._free(ptr);
      }
      const required = module._cb2v2_determinism_body_snapshot(native.native, 0, 0);
      if (required < 4) throw new Error("L2 determinism body cache refresh failed");
      const bodyPtr = alloc(required);
      let bytes;
      try {
        const written = module._cb2v2_determinism_body_snapshot(native.native, bodyPtr, required);
        if (written !== required) throw new Error("L2 determinism body cache size changed");
        bytes = module.HEAPU8.slice(bodyPtr, bodyPtr + required);
      } finally {
        module._free(bodyPtr);
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), count = view.getUint32(0, true), liveBodies = /* @__PURE__ */ new Set();
      for (let i = 0; i < count; i++) {
        const off = 4 + i * 52, key = `${view.getUint32(off, true)}:${view.getUint32(off + 4, true)}:${view.getUint32(off + 8, true)}:${view.getUint32(off + 12, true)}`, body = native.bodies.get(key);
        if (!body) continue;
        liveBodies.add(key);
        body.alive = true;
        const transform = { p: { x: view.getFloat32(off + 16, true), y: view.getFloat32(off + 20, true) }, q: view.getFloat32(off + 24, true) };
        body.updateFromSnapshot(
          transform,
          { x: view.getFloat32(off + 28, true), y: view.getFloat32(off + 32, true) },
          view.getFloat32(off + 36, true),
          !!view.getUint32(off + 48, true),
          { c: view.getFloat32(off + 40, true), s: view.getFloat32(off + 44, true) }
        );
        body.previousTransform = previousTransforms.get(image)?.get(key) ?? transform;
      }
      for (const [key, body] of native.bodies) if (!liveBodies.has(key)) body.alive = false;
      const joints = native.backend.jointSnapshot(native.native), liveJoints = /* @__PURE__ */ new Set();
      for (let i = 0; i < joints.types.length; i++) {
        const key = handleKey(joints.handles, i), joint = native.joints.get(key);
        if (!joint) continue;
        liveJoints.add(key);
        joint.alive = true;
        joint.updateJointSnapshot(joints.values.slice(i * 9, i * 9 + 9));
      }
      for (const [key, joint] of native.joints) if (!liveJoints.has(key)) joint.alive = false;
    },
    hash(bytes, seed = 5381) {
      const ptr = alloc(bytes.length);
      try {
        module.HEAPU8.set(bytes, ptr);
        return module._cb2v2_determinism_hash(seed >>> 0, ptr, bytes.length) >>> 0;
      } finally {
        module._free(ptr);
      }
    }
  };
}

// v2/packages/core/src/l2/query-stats.ts
function createQueryStatsApi(module) {
  return {
    readQueryVisitStats(world, reset = false) {
      const output = module._malloc(6 * 4);
      if (!output) throw new Error("L2 query statistics allocation failed");
      try {
        const status = module._cb2v2_l2_query_stats(world.native, reset ? 1 : 0, output);
        if (status !== 0) throw new Error(`L2 query statistics call failed (${status})`);
        const view = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset);
        return {
          ray: { nodeVisits: view.getUint32(output, true), leafVisits: view.getUint32(output + 4, true) },
          cast: { nodeVisits: view.getUint32(output + 8, true), leafVisits: view.getUint32(output + 12, true) },
          overlap: { nodeVisits: view.getUint32(output + 16, true), leafVisits: view.getUint32(output + 20, true) }
        };
      } finally {
        module._free(output);
      }
    },
    castCircleClosest(world, origin, translation, categoryOneOnly = false) {
      const output = module._malloc(3 * 4);
      if (!output) throw new Error("L2 query statistics allocation failed");
      try {
        const status = module._cb2v2_l2_query_circle_cast_closest(world.native, origin.x, origin.y, translation.x, translation.y, categoryOneOnly ? 1 : 0, output);
        if (status !== 0) throw new Error(`L2 closest circle cast failed (${status})`);
        const view = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset);
        return { hit: view.getUint32(output, true) !== 0, nodeVisits: view.getUint32(output + 4, true), leafVisits: view.getUint32(output + 8, true) };
      } finally {
        module._free(output);
      }
    },
    overlapAabbCount(world, origin, box, categoryOneOnly = false) {
      const output = module._malloc(3 * 4);
      if (!output) throw new Error("L2 query statistics allocation failed");
      try {
        const status = module._cb2v2_l2_query_overlap_aabb_count(
          world.native,
          origin.x,
          origin.y,
          box.lower.x,
          box.lower.y,
          box.upper.x,
          box.upper.y,
          categoryOneOnly ? 1 : 0,
          output
        );
        if (status !== 0) throw new Error(`L2 overlap AABB query failed (${status})`);
        const view = new DataView(module.HEAPU8.buffer, module.HEAPU8.byteOffset);
        return { count: view.getUint32(output, true), nodeVisits: view.getUint32(output + 4, true), leafVisits: view.getUint32(output + 8, true) };
      } finally {
        module._free(output);
      }
    }
  };
}
export {
  createCallbackApi,
  createCharacterApi,
  createCollisionApi,
  createDeterminismApi,
  createDynamicTreeApi,
  createQueryStatsApi
};
