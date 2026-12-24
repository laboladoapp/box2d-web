// v2/gen/l1-wire.ts
var ZERO_VEC2 = { x: 0, y: 0 };
var ZERO_TRANSFORM = { p: ZERO_VEC2, q: 0 };
var ZERO_HANDLE = { world: 0, type: 0, slot: 0, generation: 0 };
var L1_VEC2_ARRAY_MAX = 360;
var L1_CHAIN_MATERIALS_MAX = 360;
var L1ByteWriter = class {
  bytes = new Uint8Array(1024);
  position = 0;
  view = new DataView(this.bytes.buffer);
  reserve(size) {
    if (this.position + size <= this.bytes.length) return;
    let cap = this.bytes.length;
    while (cap < this.position + size) cap *= 2;
    const g = new Uint8Array(cap);
    g.set(this.bytes.subarray(0, this.position));
    this.bytes = g;
    this.view = new DataView(g.buffer);
  }
  pos() {
    return this.position;
  }
  rewind(to) {
    this.position = to;
  }
  reset() {
    this.position = 0;
  }
  patchU32(at, value) {
    this.view.setUint32(at, value, true);
  }
  readU32(at) {
    return this.view.getUint32(at, true);
  }
  subarray(start, end = this.position) {
    return this.bytes.subarray(start, end);
  }
  u32(v) {
    this.reserve(4);
    this.view.setUint32(this.position, v, true);
    this.position += 4;
  }
  u64(v) {
    this.reserve(8);
    this.view.setBigUint64(this.position, v, true);
    this.position += 8;
  }
  f64(v) {
    this.reserve(8);
    this.view.setFloat64(this.position, v, true);
    this.position += 8;
  }
  bool(v) {
    this.reserve(1);
    this.bytes[this.position++] = v ? 1 : 0;
  }
  present(v) {
    this.bool(v);
  }
  handle(v) {
    this.reserve(16);
    const o = this.position;
    this.view.setUint32(o, v.world, true);
    this.view.setUint32(o + 4, v.type, true);
    this.view.setUint32(o + 8, v.slot, true);
    this.view.setUint32(o + 12, v.generation, true);
    this.position = o + 16;
  }
  vec2(v) {
    this.reserve(16);
    const o = this.position;
    this.view.setFloat64(o, v.x, true);
    this.view.setFloat64(o + 8, v.y, true);
    this.position = o + 16;
  }
  rot(v) {
    if (typeof v === "number") {
      this.u32(0);
      this.f64(v);
      this.f64(0);
      this.f64(0);
    } else {
      this.u32(1);
      this.f64(0);
      this.f64(v.c);
      this.f64(v.s);
    }
  }
  transform(v) {
    this.vec2(v.p);
    this.rot(v.q);
  }
  surfaceMaterial(v) {
    this.f64(v?.friction ?? 0.6);
    this.f64(v?.restitution ?? 0);
    this.f64(v?.rollingResistance ?? 0);
    this.f64(v?.tangentSpeed ?? 0);
    this.u64(v?.userMaterialId ?? 0n);
    this.u32(v?.customColor ?? 0);
  }
  surfaceMaterials(values) {
    const list = values ?? [];
    if (list.length > L1_CHAIN_MATERIALS_MAX) throw new RangeError("too many chain materials");
    this.u32(list.length);
    for (let i = 0; i < list.length; i++) this.surfaceMaterial(list[i]);
  }
  vec2Array(values) {
    const list = values ?? [];
    if (list.length > L1_VEC2_ARRAY_MAX) throw new RangeError("array exceeds " + L1_VEC2_ARRAY_MAX);
    this.u32(list.length);
    for (let i = 0; i < list.length; i++) this.vec2(list[i]);
  }
  raw(v) {
    this.reserve(v.length);
    this.bytes.set(v, this.position);
    this.position += v.length;
  }
  finish() {
    return this.bytes.slice(0, this.position);
  }
};
var L1CommandBuffer = class {
  out = new L1ByteWriter();
  _count = 0;
  get length() {
    return this._count;
  }
  begin(opcode, handle) {
    const start = this.out.pos();
    this.out.u32(opcode);
    this.out.handle(handle);
    this.out.u32(0);
    return start;
  }
  end(start) {
    const sizeAt = start + 20;
    this.out.patchU32(sizeAt, this.out.pos() - sizeAt - 4);
    this._count++;
  }
  rawRecord(framed) {
    this.out.raw(framed);
    this._count++;
  }
  append(other) {
    if (other._count) {
      this.out.raw(other.view());
      this._count += other._count;
    }
  }
  record(opcode, handle, payload) {
    this.out.u32(opcode);
    this.out.handle(handle);
    this.out.u32(payload.byteLength);
    this.out.raw(payload);
    this._count++;
  }
  view() {
    return this.out.subarray(0);
  }
  reset() {
    this.out.reset();
    this._count = 0;
  }
  finish() {
    return this.out.finish();
  }
};
var L1_GEOMETRY_KIND = { circle: 0, capsule: 1, segment: 2, box: 3, polygon: 4, chain: 5, chainSegment: 6 };
var L1_JOINT_PARAMS_KIND = { revolute: 0, prismatic: 1, distance: 2, weld: 3, wheel: 4, motor: 5, filter: 6 };
function putGeometry(p, g) {
  p.u32(L1_GEOMETRY_KIND[g.kind]);
  p.present(g.center !== void 0);
  p.vec2(g.center ?? ZERO_VEC2);
  p.present(g.radius !== void 0);
  p.f64(g.radius ?? 0);
  p.present(g.p1 !== void 0);
  p.vec2(g.p1 ?? ZERO_VEC2);
  p.present(g.p2 !== void 0);
  p.vec2(g.p2 ?? ZERO_VEC2);
  p.present(g.halfWidth !== void 0);
  p.f64(g.halfWidth ?? 0);
  p.present(g.halfHeight !== void 0);
  p.f64(g.halfHeight ?? 0);
  p.present(g.angle !== void 0);
  p.f64(g.angle ?? 0);
  p.present(g.points !== void 0);
  p.vec2Array(g.points);
  p.present(g.vertices !== void 0);
  p.vec2Array(g.vertices);
  p.present(g.normals !== void 0);
  p.vec2Array(g.normals);
  p.present(g.centroid !== void 0);
  p.vec2(g.centroid ?? ZERO_VEC2);
  p.present(g.loop !== void 0);
  p.bool(g.loop ?? false);
  p.present(g.ghost1 !== void 0);
  p.vec2(g.ghost1 ?? ZERO_VEC2);
  p.present(g.ghost2 !== void 0);
  p.vec2(g.ghost2 ?? ZERO_VEC2);
  p.present(g.materials !== void 0);
  p.surfaceMaterials(g.materials);
}
function putJointParams(p, g) {
  p.u32(L1_JOINT_PARAMS_KIND[g.kind]);
  p.present(g.limit !== void 0);
  p.vec2(g.limit ?? ZERO_VEC2);
  p.present(g.motorSpeed !== void 0);
  p.f64(g.motorSpeed ?? 0);
  p.present(g.maxMotorTorque !== void 0);
  p.f64(g.maxMotorTorque ?? 0);
  p.present(g.springHertz !== void 0);
  p.f64(g.springHertz ?? 0);
  p.present(g.springDampingRatio !== void 0);
  p.f64(g.springDampingRatio ?? 0);
  p.present(g.springTargetAngle !== void 0);
  p.f64(g.springTargetAngle ?? 0);
  p.present(g.enableSpring !== void 0);
  p.bool(g.enableSpring ?? false);
  p.present(g.enableLimit !== void 0);
  p.bool(g.enableLimit ?? false);
  p.present(g.enableMotor !== void 0);
  p.bool(g.enableMotor ?? false);
  p.present(g.axis !== void 0);
  p.vec2(g.axis ?? ZERO_VEC2);
  p.present(g.maxMotorForce !== void 0);
  p.f64(g.maxMotorForce ?? 0);
  p.present(g.springTargetTranslation !== void 0);
  p.f64(g.springTargetTranslation ?? 0);
  p.present(g.length !== void 0);
  p.f64(g.length ?? 0);
  p.present(g.minLength !== void 0);
  p.f64(g.minLength ?? 0);
  p.present(g.maxLength !== void 0);
  p.f64(g.maxLength ?? 0);
  p.present(g.lowerSpringForce !== void 0);
  p.f64(g.lowerSpringForce ?? 0);
  p.present(g.upperSpringForce !== void 0);
  p.f64(g.upperSpringForce ?? 0);
  p.present(g.linearHertz !== void 0);
  p.f64(g.linearHertz ?? 0);
  p.present(g.angularHertz !== void 0);
  p.f64(g.angularHertz ?? 0);
  p.present(g.linearDampingRatio !== void 0);
  p.f64(g.linearDampingRatio ?? 0);
  p.present(g.angularDampingRatio !== void 0);
  p.f64(g.angularDampingRatio ?? 0);
  p.present(g.linearOffset !== void 0);
  p.vec2(g.linearOffset ?? ZERO_VEC2);
  p.present(g.angularOffset !== void 0);
  p.f64(g.angularOffset ?? 0);
  p.present(g.linearVelocity !== void 0);
  p.vec2(g.linearVelocity ?? ZERO_VEC2);
  p.present(g.angularVelocity !== void 0);
  p.f64(g.angularVelocity ?? 0);
  p.present(g.maxVelocityForce !== void 0);
  p.f64(g.maxVelocityForce ?? 0);
  p.present(g.maxVelocityTorque !== void 0);
  p.f64(g.maxVelocityTorque ?? 0);
  p.present(g.maxSpringForce !== void 0);
  p.f64(g.maxSpringForce ?? 0);
  p.present(g.maxSpringTorque !== void 0);
  p.f64(g.maxSpringTorque ?? 0);
}
function encode_Body_addCollider(buf, handle, args) {
  const p = buf.out, m = buf.begin(1 /* Body_addCollider */, handle);
  try {
    p.handle(args.colliderHandle);
    putGeometry(p, args.geometry);
    p.present(args.density !== void 0);
    p.f64(args.density ?? 0);
    p.present(args.friction !== void 0);
    p.f64(args.friction ?? 0);
    p.present(args.restitution !== void 0);
    p.f64(args.restitution ?? 0);
    p.present(args.rollingResistance !== void 0);
    p.f64(args.rollingResistance ?? 0);
    p.present(args.tangentSpeed !== void 0);
    p.f64(args.tangentSpeed ?? 0);
    p.present(args.filterCategory !== void 0);
    p.u64(args.filterCategory ?? 0n);
    p.present(args.filterMask !== void 0);
    p.u64(args.filterMask ?? 0n);
    p.present(args.filterGroup !== void 0);
    p.f64(args.filterGroup ?? 0);
    p.present(args.isSensor !== void 0);
    p.bool(args.isSensor ?? false);
    p.present(args.sensorEvents !== void 0);
    p.bool(args.sensorEvents ?? false);
    p.present(args.contactEvents !== void 0);
    p.bool(args.contactEvents ?? false);
    p.present(args.hitEvents !== void 0);
    p.bool(args.hitEvents ?? false);
    p.present(args.updateBodyMass !== void 0);
    p.bool(args.updateBodyMass ?? false);
    p.present(args.enableCustomFiltering !== void 0);
    p.bool(args.enableCustomFiltering ?? false);
    p.present(args.preSolveEvents !== void 0);
    p.bool(args.preSolveEvents ?? false);
    p.present(args.invokeContactCreation !== void 0);
    p.bool(args.invokeContactCreation ?? false);
    p.present(args.userMaterialId !== void 0);
    p.u64(args.userMaterialId ?? 0n);
    p.present(args.customColor !== void 0);
    p.u32(args.customColor ?? 0);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_angularDamping(buf, handle, args) {
  const p = buf.out, m = buf.begin(2 /* Body_angularDamping */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_applyAngularImpulse(buf, handle, args) {
  const p = buf.out, m = buf.begin(3 /* Body_applyAngularImpulse */, handle);
  try {
    p.f64(args.i);
    p.present(args.wake !== void 0);
    p.bool(args.wake ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_applyForce(buf, handle, args) {
  const p = buf.out, m = buf.begin(4 /* Body_applyForce */, handle);
  try {
    p.vec2(args.f);
    p.present(args.point !== void 0);
    p.vec2(args.point ?? ZERO_VEC2);
    p.present(args.wake !== void 0);
    p.bool(args.wake ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_applyLinearImpulse(buf, handle, args) {
  const p = buf.out, m = buf.begin(5 /* Body_applyLinearImpulse */, handle);
  try {
    p.vec2(args.i);
    p.present(args.point !== void 0);
    p.vec2(args.point ?? ZERO_VEC2);
    p.present(args.wake !== void 0);
    p.bool(args.wake ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_applyTorque(buf, handle, args) {
  const p = buf.out, m = buf.begin(6 /* Body_applyTorque */, handle);
  try {
    p.f64(args.t);
    p.present(args.wake !== void 0);
    p.bool(args.wake ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_awake(buf, handle, args) {
  const p = buf.out, m = buf.begin(7 /* Body_awake */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_bullet(buf, handle, args) {
  const p = buf.out, m = buf.begin(8 /* Body_bullet */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_destroy(buf, handle) {
  const m = buf.begin(10 /* Body_destroy */, handle);
  buf.end(m);
}
function encode_Body_enabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(11 /* Body_enabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_gravityScale(buf, handle, args) {
  const p = buf.out, m = buf.begin(12 /* Body_gravityScale */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_linearDamping(buf, handle, args) {
  const p = buf.out, m = buf.begin(13 /* Body_linearDamping */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_motionLocks(buf, handle, args) {
  const p = buf.out, m = buf.begin(14 /* Body_motionLocks */, handle);
  try {
    p.bool(args.x);
    p.bool(args.y);
    p.bool(args.rotation);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_moveTo(buf, handle, args) {
  const p = buf.out, m = buf.begin(15 /* Body_moveTo */, handle);
  try {
    p.vec2(args.p);
    p.f64(args.angle);
    p.f64(args.dt);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_setTransform(buf, handle, args) {
  const p = buf.out, m = buf.begin(16 /* Body_setTransform */, handle);
  try {
    p.vec2(args.p);
    p.f64(args.angle);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_sleepEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(17 /* Body_sleepEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_sleepThreshold(buf, handle, args) {
  const p = buf.out, m = buf.begin(18 /* Body_sleepThreshold */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_type(buf, handle, args) {
  const p = buf.out, m = buf.begin(19 /* Body_type */, handle);
  try {
    p.u32(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_contactEvents(buf, handle, args) {
  const p = buf.out, m = buf.begin(20 /* Collider_contactEvents */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_density(buf, handle, args) {
  const p = buf.out, m = buf.begin(21 /* Collider_density */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_destroy(buf, handle) {
  const m = buf.begin(22 /* Collider_destroy */, handle);
  buf.end(m);
}
function encode_Collider_filter(buf, handle, args) {
  const p = buf.out, m = buf.begin(23 /* Collider_filter */, handle);
  try {
    p.u64(args.category);
    p.u64(args.mask);
    p.f64(args.group);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_friction(buf, handle, args) {
  const p = buf.out, m = buf.begin(24 /* Collider_friction */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_hitEvents(buf, handle, args) {
  const p = buf.out, m = buf.begin(25 /* Collider_hitEvents */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_restitution(buf, handle, args) {
  const p = buf.out, m = buf.begin(26 /* Collider_restitution */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_rollingResistance(buf, handle, args) {
  const p = buf.out, m = buf.begin(27 /* Collider_rollingResistance */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_sensorEvents(buf, handle, args) {
  const p = buf.out, m = buf.begin(28 /* Collider_sensorEvents */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_setGeometry(buf, handle, args) {
  const p = buf.out, m = buf.begin(30 /* Collider_setGeometry */, handle);
  try {
    putGeometry(p, args.geometry);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_tangentSpeed(buf, handle, args) {
  const p = buf.out, m = buf.begin(31 /* Collider_tangentSpeed */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_updateBodyMass(buf, handle) {
  const m = buf.begin(33 /* Collider_updateBodyMass */, handle);
  buf.end(m);
}
function encode_Joint_angularHertz(buf, handle, args) {
  const p = buf.out, m = buf.begin(35 /* Joint_angularHertz */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_angularOffset(buf, handle, args) {
  const p = buf.out, m = buf.begin(36 /* Joint_angularOffset */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_collideConnected(buf, handle, args) {
  const p = buf.out, m = buf.begin(37 /* Joint_collideConnected */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_destroy(buf, handle) {
  const m = buf.begin(39 /* Joint_destroy */, handle);
  buf.end(m);
}
function encode_Joint_length(buf, handle, args) {
  const p = buf.out, m = buf.begin(40 /* Joint_length */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_limit(buf, handle, args) {
  const p = buf.out, m = buf.begin(41 /* Joint_limit */, handle);
  try {
    p.f64(args.lower);
    p.f64(args.upper);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_limitEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(42 /* Joint_limitEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_linearHertz(buf, handle, args) {
  const p = buf.out, m = buf.begin(43 /* Joint_linearHertz */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_linearOffset(buf, handle, args) {
  const p = buf.out, m = buf.begin(44 /* Joint_linearOffset */, handle);
  try {
    p.vec2(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_maxSpringForce(buf, handle, args) {
  const p = buf.out, m = buf.begin(45 /* Joint_maxSpringForce */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_maxMotorForce(buf, handle, args) {
  const p = buf.out, m = buf.begin(46 /* Joint_maxMotorForce */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_maxMotorTorque(buf, handle, args) {
  const p = buf.out, m = buf.begin(47 /* Joint_maxMotorTorque */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_maxSpringTorque(buf, handle, args) {
  const p = buf.out, m = buf.begin(48 /* Joint_maxSpringTorque */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_motorEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(49 /* Joint_motorEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_motorSpeed(buf, handle, args) {
  const p = buf.out, m = buf.begin(50 /* Joint_motorSpeed */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_setConstraintTuning(buf, handle, args) {
  const p = buf.out, m = buf.begin(51 /* Joint_setConstraintTuning */, handle);
  try {
    p.f64(args.hertz);
    p.f64(args.dampingRatio);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_springDampingRatio(buf, handle, args) {
  const p = buf.out, m = buf.begin(52 /* Joint_springDampingRatio */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_springEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(53 /* Joint_springEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_springHertz(buf, handle, args) {
  const p = buf.out, m = buf.begin(54 /* Joint_springHertz */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_springTarget(buf, handle, args) {
  const p = buf.out, m = buf.begin(55 /* Joint_springTarget */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_wakeBodies(buf, handle) {
  const m = buf.begin(56 /* Joint_wakeBodies */, handle);
  buf.end(m);
}
function encode_Query_overlapShape(buf, handle, args) {
  const p = buf.out, m = buf.begin(58 /* Query_overlapShape */, handle);
  try {
    putGeometry(p, args.geometry);
    p.vec2(args.p);
    p.f64(args.angle);
    p.present(args.filterCategory !== void 0);
    p.u64(args.filterCategory ?? 0n);
    p.present(args.filterMask !== void 0);
    p.u64(args.filterMask ?? 0n);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Query_shapeCast(buf, handle, args) {
  const p = buf.out, m = buf.begin(62 /* Query_shapeCast */, handle);
  try {
    putGeometry(p, args.geometry);
    p.vec2(args.p);
    p.f64(args.angle);
    p.vec2(args.translation);
    p.present(args.filterCategory !== void 0);
    p.u64(args.filterCategory ?? 0n);
    p.present(args.filterMask !== void 0);
    p.u64(args.filterMask ?? 0n);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Rules_clear(buf, handle, args) {
  const p = buf.out, m = buf.begin(63 /* Rules_clear */, handle);
  try {
    p.present(args.collider !== void 0);
    p.handle(args.collider ?? ZERO_HANDLE);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Rules_disablePair(buf, handle, args) {
  const p = buf.out, m = buf.begin(64 /* Rules_disablePair */, handle);
  try {
    p.handle(args.a);
    p.handle(args.b);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Rules_frictionMix(buf, handle, args) {
  const p = buf.out, m = buf.begin(65 /* Rules_frictionMix */, handle);
  try {
    p.u32(args.mode);
    p.f64(args.constant);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Rules_oneWayPlatform(buf, handle, args) {
  const p = buf.out, m = buf.begin(66 /* Rules_oneWayPlatform */, handle);
  try {
    p.handle(args.collider);
    p.vec2(args.up);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Rules_restitutionMix(buf, handle, args) {
  const p = buf.out, m = buf.begin(67 /* Rules_restitutionMix */, handle);
  try {
    p.u32(args.mode);
    p.f64(args.constant);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_contactTuning(buf, handle, args) {
  const p = buf.out, m = buf.begin(68 /* World_contactTuning */, handle);
  try {
    p.f64(args.hertz);
    p.f64(args.dampingRatio);
    p.f64(args.pushMaxSpeed);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_continuousEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(69 /* World_continuousEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_createBody(buf, handle, args) {
  const p = buf.out, m = buf.begin(70 /* World_createBody */, handle);
  try {
    p.u32(args.type);
    p.present(args.position !== void 0);
    p.vec2(args.position ?? ZERO_VEC2);
    p.present(args.angle !== void 0);
    p.f64(args.angle ?? 0);
    p.present(args.linearVelocity !== void 0);
    p.vec2(args.linearVelocity ?? ZERO_VEC2);
    p.present(args.angularVelocity !== void 0);
    p.f64(args.angularVelocity ?? 0);
    p.present(args.linearDamping !== void 0);
    p.f64(args.linearDamping ?? 0);
    p.present(args.angularDamping !== void 0);
    p.f64(args.angularDamping ?? 0);
    p.present(args.gravityScale !== void 0);
    p.f64(args.gravityScale ?? 0);
    p.present(args.awake !== void 0);
    p.bool(args.awake ?? false);
    p.present(args.sleepEnabled !== void 0);
    p.bool(args.sleepEnabled ?? false);
    p.present(args.sleepThreshold !== void 0);
    p.f64(args.sleepThreshold ?? 0);
    p.present(args.enabled !== void 0);
    p.bool(args.enabled ?? false);
    p.present(args.bullet !== void 0);
    p.bool(args.bullet ?? false);
    p.present(args.rotation !== void 0);
    p.rot(args.rotation ?? 0);
    p.present(args.motionLockX !== void 0);
    p.bool(args.motionLockX ?? false);
    p.present(args.motionLockY !== void 0);
    p.bool(args.motionLockY ?? false);
    p.present(args.motionLockAngular !== void 0);
    p.bool(args.motionLockAngular ?? false);
    p.present(args.allowFastRotation !== void 0);
    p.bool(args.allowFastRotation ?? false);
    p.present(args.safetyFactor !== void 0);
    p.f64(args.safetyFactor ?? 0);
    p.present(args.contactRecycling !== void 0);
    p.bool(args.contactRecycling ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_createJoint(buf, handle, args) {
  const p = buf.out, m = buf.begin(71 /* World_createJoint */, handle);
  try {
    p.u32(args.jointType);
    p.handle(args.jointHandle);
    p.handle(args.bodyA);
    p.handle(args.bodyB);
    p.present(args.localAnchorA !== void 0);
    p.vec2(args.localAnchorA ?? ZERO_VEC2);
    p.present(args.localAnchorB !== void 0);
    p.vec2(args.localAnchorB ?? ZERO_VEC2);
    p.present(args.localAngleA !== void 0);
    p.f64(args.localAngleA ?? 0);
    p.present(args.localAngleB !== void 0);
    p.f64(args.localAngleB ?? 0);
    p.present(args.collideConnected !== void 0);
    p.bool(args.collideConnected ?? false);
    p.present(args.constraintHertz !== void 0);
    p.f64(args.constraintHertz ?? 0);
    p.present(args.constraintDampingRatio !== void 0);
    p.f64(args.constraintDampingRatio ?? 0);
    p.present(args.breakForce !== void 0);
    p.f64(args.breakForce ?? 0);
    p.present(args.breakTorque !== void 0);
    p.f64(args.breakTorque ?? 0);
    putJointParams(p, args.jointParams);
    p.present(args.localRotationA !== void 0);
    p.rot(args.localRotationA ?? 0);
    p.present(args.localRotationB !== void 0);
    p.rot(args.localRotationB ?? 0);
    p.present(args.localFrameA !== void 0);
    p.transform(args.localFrameA ?? ZERO_TRANSFORM);
    p.present(args.localFrameB !== void 0);
    p.transform(args.localFrameB ?? ZERO_TRANSFORM);
    p.present(args.forceThreshold !== void 0);
    p.f64(args.forceThreshold ?? 0);
    p.present(args.torqueThreshold !== void 0);
    p.f64(args.torqueThreshold ?? 0);
    p.present(args.drawScale !== void 0);
    p.f64(args.drawScale ?? 0);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_explode(buf, handle, args) {
  const p = buf.out, m = buf.begin(73 /* World_explode */, handle);
  try {
    p.vec2(args.position);
    p.f64(args.radius);
    p.f64(args.falloff);
    p.f64(args.impulsePerLength);
    p.present(args.mask !== void 0);
    p.u64(args.mask ?? 0n);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_gravity(buf, handle, args) {
  const p = buf.out, m = buf.begin(74 /* World_gravity */, handle);
  try {
    p.vec2(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_hitEventThreshold(buf, handle, args) {
  const p = buf.out, m = buf.begin(75 /* World_hitEventThreshold */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_maxLinearSpeed(buf, handle, args) {
  const p = buf.out, m = buf.begin(77 /* World_maxLinearSpeed */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_restitutionThreshold(buf, handle, args) {
  const p = buf.out, m = buf.begin(78 /* World_restitutionThreshold */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_sleepEnabled(buf, handle, args) {
  const p = buf.out, m = buf.begin(79 /* World_sleepEnabled */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_breakForce(buf, handle, args) {
  const p = buf.out, m = buf.begin(81 /* Joint_breakForce */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_breakTorque(buf, handle, args) {
  const p = buf.out, m = buf.begin(82 /* Joint_breakTorque */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_angularVelocity(buf, handle, args) {
  const p = buf.out, m = buf.begin(83 /* Body_angularVelocity */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_linearVelocity(buf, handle, args) {
  const p = buf.out, m = buf.begin(84 /* Body_linearVelocity */, handle);
  try {
    p.vec2(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_contactRecycleDistance(buf, handle, args) {
  const p = buf.out, m = buf.begin(85 /* World_contactRecycleDistance */, handle);
  try {
    p.f64(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_restitutionIterations(buf, handle, args) {
  const p = buf.out, m = buf.begin(86 /* World_restitutionIterations */, handle);
  try {
    p.u32(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_World_restitutionPropagation(buf, handle, args) {
  const p = buf.out, m = buf.begin(87 /* World_restitutionPropagation */, handle);
  try {
    p.bool(args.value);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Body_setMassData(buf, handle, args) {
  const p = buf.out, m = buf.begin(88 /* Body_setMassData */, handle);
  try {
    p.f64(args.mass);
    p.vec2(args.center);
    p.f64(args.rotationalInertia);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Collider_applyWind(buf, handle, args) {
  const p = buf.out, m = buf.begin(89 /* Collider_applyWind */, handle);
  try {
    p.vec2(args.wind);
    p.f64(args.drag);
    p.f64(args.lift);
    p.present(args.wake !== void 0);
    p.bool(args.wake ?? false);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_setLocalFrameA(buf, handle, args) {
  const p = buf.out, m = buf.begin(90 /* Joint_setLocalFrameA */, handle);
  try {
    p.transform(args.frame);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}
function encode_Joint_setLocalFrameB(buf, handle, args) {
  const p = buf.out, m = buf.begin(91 /* Joint_setLocalFrameB */, handle);
  try {
    p.transform(args.frame);
    buf.end(m);
  } catch (e) {
    p.rewind(m);
    throw e;
  }
}

// v2/packages/core/src/errors.ts
var DestroyedError = class extends Error {
  /** Create an instance. */
  constructor() {
    super("Object has been destroyed");
    this.name = "DestroyedError";
  }
};
var UnsupportedError = class extends Error {
  /** Create an instance. */
  constructor(property) {
    super(`Unsupported joint property: ${property}`);
    this.name = "UnsupportedError";
  }
};
var UnsupportedFeatureError = class extends Error {
  constructor(feature) {
    super(`Physics feature is unavailable: ${feature}`);
    this.name = "UnsupportedFeatureError";
  }
};
var L1ContactError = class extends Error {
  constructor() {
    super("Contact is no longer valid");
    this.name = "L1ContactError";
  }
};
var PhysicsBatchError = class extends Error {
  /** Create an instance. */
  constructor(failedIndex, status) {
    super(
      `Physics batch rejected at command ${failedIndex} (status ${status})`
    );
    this.failedIndex = failedIndex;
    this.status = status;
    this.name = "PhysicsBatchError";
  }
};

// v2/packages/core/src/cache.ts
var WORLD = 0;
var BODY = 1;
var COLLIDER = 2;
var JOINT = 3;
var copy = (v) => ({ ...v });
var rot = (a) => ({ c: Math.cos(a), s: Math.sin(a) });
var f32 = Math.fround;
var b2Atan2 = (y0, x0) => {
  const y = f32(y0), x = f32(x0);
  if (x === 0 && y === 0) return 0;
  const ax = f32(Math.abs(x)), ay = f32(Math.abs(y));
  const mx = ay > ax ? ay : ax, mn = ay < ax ? ay : ax;
  const a = f32(mn / mx), s = f32(a * a), c = f32(s * a), q = f32(s * s);
  let r = f32(f32(f32(0.024840285) * q) + f32(0.18681418));
  const t = f32(f32(f32(-0.094097948) * q) - f32(0.33213072));
  r = f32(f32(r * s) + t);
  r = f32(f32(r * c) + a);
  if (ay > ax) r = f32(f32(1.57079637) - r);
  if (x < 0) r = f32(f32(3.14159274) - r);
  if (y < 0) r = f32(-r);
  return r;
};
var rotAngle = (value) => typeof value === "number" ? value : b2Atan2(value.s, value.c);
var toL1Geometry = (g) => g;
var handleFrom = (a) => ({ world: a[0], type: a[1], slot: a[2], generation: a[3] });
var worldHandle = (world) => ({ world, type: WORLD, slot: 0, generation: 0 });
var bodyType = (t) => t === "static" ? 0 : t === "kinematic" ? 1 : 2;
var jointType = { revolute: 0, prismatic: 1, distance: 2, weld: 3, wheel: 4, motor: 5, filter: 6 };
var key = (h) => `${h.world}:${h.type}:${h.slot}:${h.generation}`;
var BaseObject = class {
  constructor(world, handle) {
    this.world = world;
    this.handle = handle;
  }
  _alive = true;
  get alive() {
    return this._alive;
  }
  set alive(v) {
    this._alive = v;
  }
  _isAliveRaw() {
    return this._alive;
  }
  check() {
    this.world._assert();
    if (!this._alive) throw new DestroyedError();
  }
  invalidate() {
    this._alive = false;
  }
};
function encodeInto(buf, encoder, handle, args) {
  encoder(buf, handle, args);
}
var UndoLog = class {
  actions = [];
  push(action) {
    this.actions.push(action);
  }
  clear() {
    this.actions.length = 0;
  }
  rollback() {
    for (let i = this.actions.length - 1; i >= 0; i--) this.actions[i]();
  }
};
var ALLOWED_FILTER_KEYS = /* @__PURE__ */ new Set(["category", "mask", "group", "categoryBits", "maskBits", "groupIndex"]);
var FILTER_STR_RE = /^(?:0x[0-9a-f]+|\d+)$/i;
var toFilterU64 = (v, name) => {
  let b;
  if (typeof v === "bigint") {
    b = v;
  } else if (typeof v === "number" && Number.isInteger(v)) {
    b = BigInt(v);
  } else if (typeof v === "string" && FILTER_STR_RE.test(v.trim())) {
    b = BigInt(v.trim());
  } else {
    throw new TypeError(`${name} must be an integer number, bigint, or uint64 hex/decimal string`);
  }
  if (b < 0n || b > 0xffffffffffffffffn) throw new RangeError(`${name} must be a uint64 bitmask`);
  return b;
};
var toFilterI32 = (v, name) => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < -2147483648 || v > 2147483647) {
    throw new RangeError(`${name} must be a 32-bit signed integer`);
  }
  return v;
};
function normalizeFilter(input, defaults = { category: 1n, mask: 0xffffffffffffffffn, group: 0 }, strictObjectKeys = true) {
  if (input === void 0) return { ...defaults };
  if (input === null || typeof input !== "object") throw new TypeError("filter must be an object");
  if (strictObjectKeys) {
    for (const k of Object.keys(input)) {
      if (!ALLOWED_FILTER_KEYS.has(k)) {
        throw new TypeError(`Unknown filter property "${k}"; expected category, mask, group (or categoryBits, maskBits, groupIndex)`);
      }
    }
  }
  const rec = input;
  const hasCat = rec.category !== void 0, hasCatBits = rec.categoryBits !== void 0;
  const hasMask = rec.mask !== void 0, hasMaskBits = rec.maskBits !== void 0;
  const hasGrp = rec.group !== void 0, hasGrpIdx = rec.groupIndex !== void 0;
  const cat = hasCat ? toFilterU64(rec.category, "filter.category") : void 0;
  const catB = hasCatBits ? toFilterU64(rec.categoryBits, "filter.categoryBits") : void 0;
  if (cat !== void 0 && catB !== void 0 && cat !== catB) throw new TypeError("Conflicting category and categoryBits in filter");
  const msk = hasMask ? toFilterU64(rec.mask, "filter.mask") : void 0;
  const mskB = hasMaskBits ? toFilterU64(rec.maskBits, "filter.maskBits") : void 0;
  if (msk !== void 0 && mskB !== void 0 && msk !== mskB) throw new TypeError("Conflicting mask and maskBits in filter");
  const grp = hasGrp ? toFilterI32(rec.group, "filter.group") : void 0;
  const grpI = hasGrpIdx ? toFilterI32(rec.groupIndex, "filter.groupIndex") : void 0;
  if (grp !== void 0 && grpI !== void 0 && grp !== grpI) throw new TypeError("Conflicting group and groupIndex in filter");
  return {
    category: cat ?? catB ?? defaults.category,
    mask: msk ?? mskB ?? defaults.mask,
    group: grp ?? grpI ?? defaults.group
  };
}
var VALIDATED_QUERY_FILTERS = /* @__PURE__ */ new WeakSet();
var qfHasCat = false;
var qfCat = 0n;
var qfHasMask = false;
var qfMask = 0n;
function readQueryFilter(input) {
  if (input === void 0) {
    qfHasCat = false;
    qfHasMask = false;
    return false;
  }
  if (input === null || typeof input !== "object") throw new TypeError("query filter must be an object");
  if (!VALIDATED_QUERY_FILTERS.has(input)) {
    for (const k in input) {
      if (k !== "category" && k !== "mask" && k !== "categoryBits" && k !== "maskBits" && Object.prototype.hasOwnProperty.call(input, k)) {
        throw new TypeError(`Unknown query filter property "${k}"; expected category, mask (or categoryBits, maskBits)`);
      }
    }
    VALIDATED_QUERY_FILTERS.add(input);
  }
  const c0 = input.category, c1 = input.categoryBits;
  const cat = c0 !== void 0 ? toFilterU64(c0, "filter.category") : void 0;
  const catB = c1 !== void 0 ? toFilterU64(c1, "filter.categoryBits") : void 0;
  if (cat !== void 0 && catB !== void 0 && cat !== catB) throw new TypeError("Conflicting category and categoryBits in query filter");
  const m0 = input.mask, m1 = input.maskBits;
  const msk = m0 !== void 0 ? toFilterU64(m0, "filter.mask") : void 0;
  const mskB = m1 !== void 0 ? toFilterU64(m1, "filter.maskBits") : void 0;
  if (msk !== void 0 && mskB !== void 0 && msk !== mskB) throw new TypeError("Conflicting mask and maskBits in query filter");
  const effCat = cat ?? catB;
  const effMask = msk ?? mskB;
  qfHasCat = effCat !== void 0;
  qfCat = effCat ?? 0n;
  qfHasMask = effMask !== void 0;
  qfMask = effMask ?? 0n;
  return qfHasCat || qfHasMask;
}

// v2/packages/core/src/contact.ts
var ContactImpl = class {
  constructor(world, id) {
    this.world = world;
    this.id = id.slice();
  }
  id;
  isValid() {
    return this.world.backend.contactIsValid(this.id);
  }
  getData() {
    if (!this.isValid()) throw new L1ContactError();
    const data = this.world.backend.contactData(this.world.native, this.id);
    const colliderA = this.world.colliders.get(key(handleFrom(data.colliderA)));
    const colliderB = this.world.colliders.get(key(handleFrom(data.colliderB)));
    if (!colliderA || !colliderB) throw new L1ContactError();
    const points = Array.from({ length: Math.min(data.pointCount, 2) }, (_, i) => ({
      point: { x: data.points[i * 2], y: data.points[i * 2 + 1] },
      separation: data.separations[i],
      normalImpulse: data.impulses[i],
      tangentImpulse: data.tangentImpulses ? data.tangentImpulses[i] : 0,
      totalNormalImpulse: data.totalNormalImpulses ? data.totalNormalImpulses[i] : data.impulses[i],
      normalVelocity: data.normalVelocities ? data.normalVelocities[i] : 0
    }));
    return { colliderA, colliderB, contact: this, normal: { x: data.normal[0], y: data.normal[1] }, points };
  }
};

// v2/packages/core/src/collider.ts
var ColliderImpl = class extends BaseObject {
  constructor(body, h, d) {
    super(body.world, h);
    this.body = body;
    this.s = {
      geometry: d.geometry,
      density: d.density ?? 1,
      friction: d.friction ?? 0.6,
      restitution: d.restitution ?? 0,
      rollingResistance: d.rollingResistance ?? 0,
      tangentSpeed: d.tangentSpeed ?? 0,
      filter: normalizeFilter(d.filter),
      sensor: d.isSensor ?? false,
      sensorEvents: d.sensorEvents ?? false,
      contactEvents: d.contactEvents ?? false,
      hitEvents: d.hitEvents ?? false,
      userData: d.userData
    };
  }
  s;
  set(k, method, value, args) {
    this.check();
    const old = this.s[k];
    this.s[k] = value;
    this.world._pushCmd(method, this.handle, args, () => {
      this.s[k] = old;
    });
  }
  get geometry() {
    this.check();
    return this.s.geometry;
  }
  setGeometry(g) {
    this.world._markBodyMassDirty(this.body);
    this.set("geometry", encode_Collider_setGeometry, g, { geometry: toL1Geometry(g) });
  }
  get density() {
    this.check();
    return this.s.density;
  }
  set density(v) {
    this.world._markBodyMassDirty(this.body);
    this.set("density", encode_Collider_density, v, { value: v });
  }
  get friction() {
    this.check();
    return this.s.friction;
  }
  set friction(v) {
    this.set("friction", encode_Collider_friction, v, { value: v });
  }
  get restitution() {
    this.check();
    return this.s.restitution;
  }
  set restitution(v) {
    this.set("restitution", encode_Collider_restitution, v, { value: v });
  }
  get rollingResistance() {
    this.check();
    return this.s.rollingResistance;
  }
  set rollingResistance(v) {
    this.set("rollingResistance", encode_Collider_rollingResistance, v, { value: v });
  }
  get tangentSpeed() {
    this.check();
    return this.s.tangentSpeed;
  }
  set tangentSpeed(v) {
    this.set("tangentSpeed", encode_Collider_tangentSpeed, v, { value: v });
  }
  get filter() {
    this.check();
    return { ...this.s.filter };
  }
  set filter(v) {
    const nf = normalizeFilter(v, this.s.filter);
    this.set("filter", encode_Collider_filter, nf, { category: nf.category, mask: nf.mask, group: nf.group });
  }
  get isSensor() {
    this.check();
    return this.s.sensor;
  }
  get sensorEvents() {
    this.check();
    return this.s.sensorEvents;
  }
  set sensorEvents(v) {
    this.set("sensorEvents", encode_Collider_sensorEvents, v, { value: v });
  }
  get contactEvents() {
    this.check();
    return this.s.contactEvents;
  }
  set contactEvents(v) {
    this.set("contactEvents", encode_Collider_contactEvents, v, { value: v });
  }
  get hitEvents() {
    this.check();
    return this.s.hitEvents;
  }
  set hitEvents(v) {
    this.set("hitEvents", encode_Collider_hitEvents, v, { value: v });
  }
  get aabb() {
    this.check();
    const g = this.s.geometry;
    let pts;
    let r = 0;
    if (g.kind === "box") {
      const cx = g.center?.x ?? 0, cy = g.center?.y ?? 0;
      const ang = typeof g.angle === "number" ? g.angle : g.angle ? Math.atan2(g.angle.s, g.angle.c) : 0;
      const c = Math.cos(ang), s = Math.sin(ang);
      const hx = g.halfWidth, hy = g.halfHeight;
      const corners = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
      pts = corners.map(([lx, ly]) => ({ x: cx + c * lx - s * ly, y: cy + s * lx + c * ly }));
      r = g.radius ?? 0;
    } else if (g.kind === "circle") {
      pts = [g.center ?? { x: 0, y: 0 }];
      r = g.radius;
    } else if (g.kind === "capsule") {
      pts = [g.p1, g.p2];
      r = g.radius;
    } else if (g.kind === "polygon") {
      pts = "points" in g ? g.points : g.vertices;
      r = g.radius ?? 0;
    } else if (g.kind === "segment") {
      pts = [g.p1, g.p2];
      r = 0;
    } else {
      pts = g.points.length > 0 ? g.points : [{ x: 0, y: 0 }];
      r = 0;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = this.body.worldPoint(pts[i]);
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { lower: { x: minX - r, y: minY - r }, upper: { x: maxX + r, y: maxY + r } };
  }
  sensorOverlaps() {
    this.check();
    return this.world.query.overlapShape(this.geometry, this.body.transform).filter((c) => c !== this);
  }
  testPoint(p) {
    this.check();
    return this.world.query.pointQuery(p).includes(this);
  }
  getContactData() {
    this.check();
    const ids = this.world.backend.colliderContacts(this.world.native, new Uint32Array([this.handle.world, this.handle.type, this.handle.slot, this.handle.generation]));
    const result = [];
    for (let i = 0; i < ids.length; i += 4) {
      const contact = new ContactImpl(this.world, ids.slice(i, i + 4));
      if (contact.isValid()) result.push(contact.getData());
    }
    return result;
  }
  updateBodyMass() {
    this.check();
    this.world._markBodyMassDirty(this.body);
    this.world._pushCmd(encode_Collider_updateBodyMass, this.handle);
  }
  applyWind(wind, drag, lift, wake = true) {
    this.check();
    this.world._pushCmd(encode_Collider_applyWind, this.handle, { wind, drag, lift, wake });
  }
  invalidate() {
    super.invalidate();
    this.world._unregisterColliderSlot(this);
  }
  destroy() {
    this.check();
    this.world._markBodyMassDirty(this.body);
    const removedIdx = this.body._removeCollider(this);
    this.world._pushCmd(encode_Collider_destroy, this.handle, void 0, () => {
      this.alive = true;
      this.world._registerCollider(this);
      this.body._restoreCollider(this, removedIdx);
    });
    this.invalidate();
  }
  get userData() {
    this.check();
    return this.s.userData;
  }
  set userData(v) {
    this.check();
    this.s.userData = v;
  }
};

// v2/packages/core/src/body.ts
var BodyImpl = class extends BaseObject {
  s;
  _colliders = [];
  localCenterX = 0;
  localCenterY = 0;
  _massDirty = false;
  _movedStep = 0;
  _cocosSync;
  previousTransform;
  constructor(w, h, d) {
    super(w, h);
    const q = d.rotation ?? d.angle ?? 0, qAngle = rotAngle(q);
    this.s = {
      type: d.type ?? "static",
      p: copy(d.position ?? { x: 0, y: 0 }),
      angle: qAngle,
      rotation: typeof q === "number" ? rot(q) : { c: q.c, s: q.s },
      vx: copy(d.linearVelocity ?? { x: 0, y: 0 }),
      av: d.angularVelocity ?? 0,
      linearDamping: d.linearDamping ?? 0,
      angularDamping: d.angularDamping ?? 0,
      gravityScale: d.gravityScale ?? 1,
      awake: d.awake ?? true,
      sleepEnabled: d.sleepEnabled ?? true,
      sleepThreshold: d.sleepThreshold ?? 0.05,
      enabled: d.enabled ?? true,
      motionLocks: { x: d.motionLocks?.x ?? false, y: d.motionLocks?.y ?? false, rotation: d.motionLocks?.rotation ?? false },
      bullet: d.bullet ?? false,
      name: d.name ?? "",
      userData: d.userData,
      mass: 0,
      inertia: 0,
      worldCenter: copy(d.position ?? { x: 0, y: 0 })
    };
    this.previousTransform = this.transform;
  }
  get _rawPos() {
    return this.s.p;
  }
  get _rawAngle() {
    return this.s.angle;
  }
  get type() {
    this.check();
    return this.s.type;
  }
  set type(v) {
    this.check();
    const o = this.s.type;
    this.s.type = v;
    this.world._markBodyMassDirty(this);
    this.cmd(encode_Body_type, { value: bodyType(v) }, () => {
      this.s.type = o;
    });
  }
  get position() {
    this.check();
    return copy(this.s.p);
  }
  get angle() {
    this.check();
    return this.s.angle;
  }
  get rotation() {
    this.check();
    return { ...this.s.rotation };
  }
  get transform() {
    this.check();
    return { p: copy(this.s.p), q: this.s.angle };
  }
  setTransform(p, a) {
    this.check();
    const op = this.s.p, oa = this.s.angle, orot = this.s.rotation, owc = this.s.worldCenter;
    this.s.p = copy(p);
    this.s.angle = a;
    this.s.rotation = rot(a);
    this.s.worldCenter = this.localCenterX === 0 && this.localCenterY === 0 ? copy(p) : this.worldPoint({ x: this.localCenterX, y: this.localCenterY });
    this._cocosSync?._markPoseDirty();
    this.cmd(encode_Body_setTransform, { p, angle: a }, () => {
      this.s.p = op;
      this.s.angle = oa;
      this.s.rotation = orot;
      this.s.worldCenter = owc;
      this._cocosSync?._markPoseDirty();
    });
  }
  moveTo(t, dt) {
    this.check();
    this.cmd(encode_Body_moveTo, { p: t.p, angle: rotAngle(t.q), dt });
  }
  get linearVelocity() {
    this.check();
    return copy(this.s.vx);
  }
  set linearVelocity(v) {
    this.check();
    const o = this.s.vx;
    this.s.vx = copy(v);
    this.cmd(encode_Body_linearVelocity, { value: v }, () => {
      this.s.vx = o;
    });
  }
  get angularVelocity() {
    this.check();
    return this.s.av;
  }
  set angularVelocity(v) {
    this.check();
    const o = this.s.av;
    this.s.av = v;
    this.cmd(encode_Body_angularVelocity, { value: v }, () => {
      this.s.av = o;
    });
  }
  num(name, encoder, args, value) {
    const old = this.s[name];
    this.s[name] = value;
    this.cmd(encoder, args, () => {
      this.s[name] = old;
    });
  }
  cmd(encoder, args, undo) {
    this.world._pushCmd(encoder, this.handle, args, undo);
  }
  get linearDamping() {
    this.check();
    return this.s.linearDamping;
  }
  set linearDamping(v) {
    this.check();
    this.num("linearDamping", encode_Body_linearDamping, { value: v }, v);
  }
  get angularDamping() {
    this.check();
    return this.s.angularDamping;
  }
  set angularDamping(v) {
    this.check();
    this.num("angularDamping", encode_Body_angularDamping, { value: v }, v);
  }
  get gravityScale() {
    this.check();
    return this.s.gravityScale;
  }
  set gravityScale(v) {
    this.check();
    this.num("gravityScale", encode_Body_gravityScale, { value: v }, v);
  }
  get awake() {
    this.check();
    return this.s.awake;
  }
  set awake(v) {
    this.check();
    this.num("awake", encode_Body_awake, { value: v }, v);
  }
  get sleepEnabled() {
    this.check();
    return this.s.sleepEnabled;
  }
  set sleepEnabled(v) {
    this.check();
    this.num("sleepEnabled", encode_Body_sleepEnabled, { value: v }, v);
  }
  get sleepThreshold() {
    this.check();
    return this.s.sleepThreshold;
  }
  set sleepThreshold(v) {
    this.check();
    this.num("sleepThreshold", encode_Body_sleepThreshold, { value: v }, v);
  }
  get enabled() {
    this.check();
    return this.s.enabled;
  }
  set enabled(v) {
    this.check();
    this.num("enabled", encode_Body_enabled, { value: v }, v);
  }
  get motionLocks() {
    this.check();
    return { ...this.s.motionLocks };
  }
  set motionLocks(v) {
    this.check();
    const o = this.s.motionLocks;
    this.s.motionLocks = { ...v };
    this.cmd(encode_Body_motionLocks, v, () => {
      this.s.motionLocks = o;
    });
  }
  get bullet() {
    this.check();
    return this.s.bullet;
  }
  set bullet(v) {
    this.check();
    this.num("bullet", encode_Body_bullet, { value: v }, v);
  }
  get mass() {
    this.check();
    return this.s.mass;
  }
  updateMassSnapshot(mass, inertia, lcx, lcy, wcx, wcy) {
    this.s.mass = mass;
    this.s.inertia = inertia;
    if (lcx !== void 0 && lcy !== void 0) {
      this.localCenterX = lcx;
      this.localCenterY = lcy;
    }
    if (wcx !== void 0 && wcy !== void 0) {
      this.s.worldCenter = { x: wcx, y: wcy };
    }
    if (this._massDirty) this.world._clearBodyMassDirty(this);
  }
  get inertia() {
    this.check();
    return this.s.inertia;
  }
  get worldCenter() {
    this.check();
    return copy(this.s.worldCenter);
  }
  setMassData(data) {
    this.check();
    const old = { mass: this.s.mass, inertia: this.s.inertia, worldCenter: this.s.worldCenter, lcx: this.localCenterX, lcy: this.localCenterY };
    this.s.mass = data.mass;
    this.s.inertia = data.rotationalInertia;
    this.localCenterX = data.center.x;
    this.localCenterY = data.center.y;
    this.s.worldCenter = this.worldPoint(data.center);
    this.world._markBodyMassDirty(this);
    this.cmd(encode_Body_setMassData, data, () => {
      this.s.mass = old.mass;
      this.s.inertia = old.inertia;
      this.localCenterX = old.lcx;
      this.localCenterY = old.lcy;
      this.s.worldCenter = old.worldCenter;
    });
  }
  applyForce(f, p, wake) {
    this.check();
    this.cmd(encode_Body_applyForce, { f, point: p, wake });
  }
  applyTorque(t, wake) {
    this.check();
    this.cmd(encode_Body_applyTorque, { t, wake });
  }
  applyLinearImpulse(i, p, wake) {
    this.check();
    this.cmd(encode_Body_applyLinearImpulse, { i, point: p, wake });
  }
  applyAngularImpulse(i, wake) {
    this.check();
    this.cmd(encode_Body_applyAngularImpulse, { i, wake });
  }
  localPoint(p) {
    this.check();
    const q = this.s.rotation, c = Math.fround(q.c), s = Math.fround(q.s);
    const x = Math.fround(p.x - Math.fround(this.s.p.x)), y = Math.fround(p.y - Math.fround(this.s.p.y));
    return { x: Math.fround(Math.fround(c * x) + Math.fround(s * y)), y: Math.fround(Math.fround(-s * x) + Math.fround(c * y)) };
  }
  worldPoint(p) {
    this.check();
    const q = this.s.rotation, c = Math.fround(q.c), s = Math.fround(q.s), x = Math.fround(p.x), y = Math.fround(p.y);
    return {
      x: Math.fround(Math.fround(Math.fround(c * x) - Math.fround(s * y)) + this.s.p.x),
      y: Math.fround(Math.fround(Math.fround(s * x) + Math.fround(c * y)) + this.s.p.y)
    };
  }
  localVector(v) {
    this.check();
    const q = this.s.rotation, c = Math.fround(q.c), s = Math.fround(q.s), x = Math.fround(v.x), y = Math.fround(v.y);
    return { x: Math.fround(Math.fround(c * x) + Math.fround(s * y)), y: Math.fround(Math.fround(-s * x) + Math.fround(c * y)) };
  }
  worldVector(v) {
    this.check();
    const q = this.s.rotation, c = Math.fround(q.c), s = Math.fround(q.s), x = Math.fround(v.x), y = Math.fround(v.y);
    return { x: Math.fround(Math.fround(c * x) - Math.fround(s * y)), y: Math.fround(Math.fround(s * x) + Math.fround(c * y)) };
  }
  addCollider(d) {
    this.check();
    const nf = d.filter !== void 0 ? normalizeFilter(d.filter) : void 0;
    const h = this.world._reserve(COLLIDER), c = new ColliderImpl(this, h, d);
    this._colliders.push(c);
    this.world._registerCollider(c);
    if (d.updateBodyMass !== false) this.world._markBodyMassDirty(this);
    this.world._pushCmd(encode_Body_addCollider, this.handle, {
      colliderHandle: h,
      geometry: toL1Geometry(d.geometry),
      density: d.density,
      friction: d.friction,
      restitution: d.restitution,
      rollingResistance: d.rollingResistance,
      tangentSpeed: d.tangentSpeed,
      filterCategory: nf?.category,
      filterMask: nf?.mask,
      filterGroup: nf?.group,
      isSensor: d.isSensor,
      sensorEvents: d.sensorEvents,
      contactEvents: d.contactEvents,
      hitEvents: d.hitEvents,
      updateBodyMass: d.updateBodyMass,
      enableCustomFiltering: d.enableCustomFiltering,
      preSolveEvents: d.preSolveEvents,
      invokeContactCreation: d.invokeContactCreation,
      userMaterialId: d.userMaterialId,
      customColor: d.customColor
    }, void 0, c);
    return c;
  }
  _removeCollider(c) {
    const idx = this._colliders.indexOf(c);
    if (idx >= 0) this._colliders.splice(idx, 1);
    return idx;
  }
  _restoreCollider(c, idx) {
    if (this._colliders.includes(c)) return;
    if (idx >= 0 && idx <= this._colliders.length) this._colliders.splice(idx, 0, c);
    else this._colliders.push(c);
  }
  get colliders() {
    this.check();
    return this._colliders.filter((c) => c.alive);
  }
  contacts() {
    this.check();
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (let i = 0; i < this._colliders.length; i++) {
      const c = this._colliders[i];
      if (!c.alive) continue;
      const list = c.getContactData();
      for (let j = 0; j < list.length; j++) {
        const d = list[j];
        const id = d.contact.id;
        const k = id ? `${id[0]}:${id[1]}:${id[2]}:${id[3]}` : `${out.length}`;
        if (!seen.has(k)) {
          seen.add(k);
          out.push(d);
        }
      }
    }
    return out;
  }
  destroy() {
    this.check();
    const affected = [this, ...this._colliders];
    const carrierSet = /* @__PURE__ */ new Set();
    for (const j of this.world.joints.values()) {
      if (j.alive && (j.bodyA === this || j.bodyB === this)) {
        affected.push(j);
        carrierSet.add(j);
      }
    }
    for (const j of this.world.joints.values()) {
      if (j.alive && j.type === "gear" && "jointA" in j && (carrierSet.has(j.jointA) || carrierSet.has(j.jointB)) && !affected.includes(j)) {
        affected.push(j);
      }
    }
    const wasDirty = this._massDirty;
    if (wasDirty) this.world._clearBodyMassDirty(this);
    const state = affected.map((o) => [o, o.alive]);
    this.cmd(encode_Body_destroy, void 0, () => {
      for (const [o, alive] of state) {
        o.alive = alive;
        if (alive && o instanceof ColliderImpl) this.world._registerCollider(o);
      }
      if (wasDirty) this.world._markBodyMassDirty(this);
    });
    for (const o of affected) o.invalidate();
  }
  invalidate() {
    super.invalidate();
    if (this._massDirty) this.world._clearBodyMassDirty(this);
  }
  get name() {
    this.check();
    return this.s.name;
  }
  set name(v) {
    this.check();
    this.s.name = v;
  }
  get userData() {
    this.check();
    return this.s.userData;
  }
  set userData(v) {
    this.check();
    this.s.userData = v;
  }
  _syncPreviousToCurrent() {
    this.previousTransform.p.x = this.s.p.x;
    this.previousTransform.p.y = this.s.p.y;
    this.previousTransform.q = this.s.angle;
  }
  _applySnapshot(x, y, angle, vx, vy, av, awake, rc, rs) {
    const s = this.s;
    this.previousTransform.p.x = s.p.x;
    this.previousTransform.p.y = s.p.y;
    this.previousTransform.q = s.angle;
    s.p.x = x;
    s.p.y = y;
    s.angle = angle;
    s.rotation.c = rc;
    s.rotation.s = rs;
    s.vx.x = vx;
    s.vx.y = vy;
    s.av = av;
    s.awake = awake;
    if (this.localCenterX === 0 && this.localCenterY === 0) {
      s.worldCenter.x = x;
      s.worldCenter.y = y;
    } else {
      const c = Math.fround(rc), sn = Math.fround(rs), lx = Math.fround(this.localCenterX), ly = Math.fround(this.localCenterY);
      s.worldCenter.x = Math.fround(Math.fround(Math.fround(c * lx) - Math.fround(sn * ly)) + x);
      s.worldCenter.y = Math.fround(Math.fround(Math.fround(sn * lx) + Math.fround(c * ly)) + y);
    }
  }
  updateFromSnapshot(t, v, av, awake, rotation) {
    this._applySnapshot(t.p.x, t.p.y, rotAngle(t.q), v.x, v.y, av, awake, rotation ? rotation.c : this.s.rotation.c, rotation ? rotation.s : this.s.rotation.s);
  }
  interpolatedTransform(alpha) {
    this.check();
    const p = this.previousTransform.p, pq = rotAngle(this.previousTransform.q);
    return {
      p: { x: p.x + (this.s.p.x - p.x) * alpha, y: p.y + (this.s.p.y - p.y) * alpha },
      q: pq + (this.s.angle - pq) * alpha
    };
  }
};

// v2/packages/core/src/joint.ts
var JOINT_CAPS = {
  revolute: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "limitEnabled", "limit", "motorEnabled", "motorSpeed", "maxMotorTorque", "motorTorque", "springEnabled", "springHertz", "springDampingRatio", "springTarget", "angle", "speed"]),
  prismatic: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "limitEnabled", "limit", "motorEnabled", "motorSpeed", "maxMotorForce", "motorForce", "springEnabled", "springHertz", "springDampingRatio", "springTarget", "translation", "speed"]),
  distance: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "limitEnabled", "limit", "motorEnabled", "motorSpeed", "maxMotorForce", "motorForce", "springEnabled", "springHertz", "springDampingRatio", "length", "currentLength"]),
  weld: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "linearHertz", "angularHertz"]),
  wheel: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "limitEnabled", "limit", "motorEnabled", "motorSpeed", "maxMotorTorque", "motorTorque", "springEnabled", "springHertz", "springDampingRatio", "translation", "speed"]),
  motor: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque", "linearHertz", "angularHertz", "linearOffset", "angularOffset", "maxSpringForce", "maxSpringTorque"]),
  filter: /* @__PURE__ */ new Set(["collideConnected", "breakForce", "breakTorque"])
};
var JointImpl = class extends BaseObject {
  s;
  springExplicitOff;
  springImplicit;
  constructor(w, h, d) {
    super(w, h);
    const motor = "motor" in d ? d.motor : void 0, spring = "spring" in d ? d.spring : void 0;
    const isDist = d.type === "distance";
    const hasDistLimits = isDist && (d.minLength !== void 0 || d.maxLength !== void 0);
    const effLimitEnabled = d.enableLimit !== void 0 ? d.enableLimit : !!("limit" in d && d.limit) || hasDistLimits;
    const effMotorEnabled = d.enableMotor !== void 0 ? d.enableMotor : !!motor;
    this.springExplicitOff = d.enableSpring === false;
    const explicitSpringOn = d.enableSpring === true || d.enableSpring === void 0 && !!spring;
    this.springImplicit = isDist && !explicitSpringOn && !this.springExplicitOff && (effMotorEnabled || effLimitEnabled);
    const effSpringEnabled = d.enableSpring !== void 0 ? d.enableSpring : !!spring || isDist && (effMotorEnabled || effLimitEnabled);
    this.s = {
      kind: d.type,
      a: d.bodyA,
      b: d.bodyB,
      anchorA: copy(d.localFrameA?.p ?? d.localAnchorA ?? { x: 0, y: 0 }),
      anchorB: copy(d.localFrameB?.p ?? d.localAnchorB ?? { x: 0, y: 0 }),
      collide: d.collideConnected ?? false,
      breakForce: d.breakForce ?? Infinity,
      breakTorque: d.breakTorque ?? Infinity,
      limitEnabled: effLimitEnabled,
      limit: "limit" in d && d.limit ? [...d.limit] : isDist ? [d.minLength ?? 0, d.maxLength ?? d.length ?? 0] : [0, 0],
      motorEnabled: effMotorEnabled,
      motorSpeed: motor?.speed ?? 0,
      maxMotorTorque: motor && "maxTorque" in motor ? Number(motor.maxTorque) : 0,
      maxMotorForce: motor && "maxForce" in motor ? Number(motor.maxForce) : 0,
      springEnabled: effSpringEnabled,
      springHertz: spring?.hertz ?? 0,
      springDamping: spring?.dampingRatio ?? 0,
      springTarget: spring && "targetAngle" in spring ? Number(spring.targetAngle ?? 0) : spring && "targetTranslation" in spring ? Number(spring.targetTranslation ?? 0) : 0,
      angle: 0,
      translation: 0,
      speed: 0,
      length: "length" in d ? d.length ?? 0 : 0,
      currentLength: "length" in d ? d.length ?? 0 : 0,
      force: { x: 0, y: 0 },
      torque: 0,
      motorTorque: 0,
      motorForce: 0,
      linearHertz: "linearHertz" in d ? d.linearHertz ?? 0 : 0,
      angularHertz: "angularHertz" in d ? d.angularHertz ?? 0 : 0,
      linearOffset: "linearOffset" in d ? d.linearOffset ?? { x: 0, y: 0 } : { x: 0, y: 0 },
      angularOffset: "angularOffset" in d ? d.angularOffset ?? 0 : 0,
      maxSpringForce: "maxSpringForce" in d ? d.maxSpringForce ?? 0 : 0,
      maxSpringTorque: "maxSpringTorque" in d ? d.maxSpringTorque ?? 0 : 0
    };
  }
  supports(p) {
    this.check();
    if (!JOINT_CAPS[this.s.kind].has(p)) throw new UnsupportedError(p);
  }
  setLocalFrameA(frame) {
    this.check();
    const old = this.s.anchorA;
    this.s.anchorA = copy(frame.p);
    this.world._pushCmd(encode_Joint_setLocalFrameA, this.handle, { frame }, () => {
      this.s.anchorA = old;
    });
  }
  setLocalFrameB(frame) {
    this.check();
    const old = this.s.anchorB;
    this.s.anchorB = copy(frame.p);
    this.world._pushCmd(encode_Joint_setLocalFrameB, this.handle, { frame }, () => {
      this.s.anchorB = old;
    });
  }
  set(k, prop, method, v, args) {
    this.supports(prop);
    const o = this.s[k];
    this.s[k] = v;
    this.world._pushCmd(method, this.handle, args, () => {
      this.s[k] = o;
    });
  }
  get type() {
    this.check();
    return this.s.kind;
  }
  get bodyA() {
    this.check();
    return this.s.a;
  }
  get bodyB() {
    this.check();
    return this.s.b;
  }
  get localAnchorA() {
    this.check();
    return copy(this.s.anchorA);
  }
  get localAnchorB() {
    this.check();
    return copy(this.s.anchorB);
  }
  get collideConnected() {
    this.check();
    return this.s.collide;
  }
  set collideConnected(v) {
    this.set("collide", "collideConnected", encode_Joint_collideConnected, v, { value: v });
  }
  get constraintForce() {
    this.check();
    this.world._ensureJointSnapshot();
    return copy(this.s.force);
  }
  get constraintTorque() {
    this.check();
    this.world._ensureJointSnapshot();
    return this.s.torque;
  }
  setConstraintTuning(h, d) {
    this.check();
    this.world._pushCmd(encode_Joint_setConstraintTuning, this.handle, { hertz: h, dampingRatio: d });
  }
  wakeBodies() {
    this.check();
    this.world._pushCmd(encode_Joint_wakeBodies, this.handle);
  }
  get breakForce() {
    this.check();
    return this.s.breakForce;
  }
  set breakForce(v) {
    if (Number.isFinite(v)) this.world._markBreakableJoint();
    this.set("breakForce", "breakForce", encode_Joint_breakForce, v, { value: v });
  }
  get breakTorque() {
    this.check();
    return this.s.breakTorque;
  }
  set breakTorque(v) {
    if (Number.isFinite(v)) this.world._markBreakableJoint();
    this.set("breakTorque", "breakTorque", encode_Joint_breakTorque, v, { value: v });
  }
  get limitEnabled() {
    this.supports("limitEnabled");
    return this.s.limitEnabled;
  }
  set limitEnabled(v) {
    this.supports("limitEnabled");
    const prevSpring = this.s.springEnabled;
    const prevImplicit = this.springImplicit;
    if (this.s.kind === "distance") {
      if (v) {
        if (!this.springExplicitOff && !this.s.springEnabled) {
          this.s.springEnabled = true;
          this.springImplicit = true;
        }
      } else if (this.springImplicit && !this.s.motorEnabled) {
        this.s.springEnabled = false;
        this.springImplicit = false;
      }
    }
    const o = this.s.limitEnabled;
    this.s.limitEnabled = v;
    this.world._pushCmd(encode_Joint_limitEnabled, this.handle, { value: v }, () => {
      this.s.limitEnabled = o;
      this.s.springEnabled = prevSpring;
      this.springImplicit = prevImplicit;
    });
  }
  get limit() {
    this.supports("limit");
    return [...this.s.limit];
  }
  set limit(v) {
    this.set("limit", "limit", encode_Joint_limit, [v[0], v[1]], { lower: v[0], upper: v[1] });
  }
  get motorEnabled() {
    this.supports("motorEnabled");
    return this.s.motorEnabled;
  }
  set motorEnabled(v) {
    this.supports("motorEnabled");
    const prevSpring = this.s.springEnabled;
    const prevImplicit = this.springImplicit;
    if (this.s.kind === "distance") {
      if (v) {
        if (!this.springExplicitOff && !this.s.springEnabled) {
          this.s.springEnabled = true;
          this.springImplicit = true;
        }
      } else if (this.springImplicit && !this.s.limitEnabled) {
        this.s.springEnabled = false;
        this.springImplicit = false;
      }
    }
    const o = this.s.motorEnabled;
    this.s.motorEnabled = v;
    this.world._pushCmd(encode_Joint_motorEnabled, this.handle, { value: v }, () => {
      this.s.motorEnabled = o;
      this.s.springEnabled = prevSpring;
      this.springImplicit = prevImplicit;
    });
  }
  get motorSpeed() {
    this.supports("motorSpeed");
    return this.s.motorSpeed;
  }
  set motorSpeed(v) {
    this.set("motorSpeed", "motorSpeed", encode_Joint_motorSpeed, v, { value: v });
  }
  get maxMotorTorque() {
    this.supports("maxMotorTorque");
    return this.s.maxMotorTorque;
  }
  set maxMotorTorque(v) {
    this.set("maxMotorTorque", "maxMotorTorque", encode_Joint_maxMotorTorque, v, { value: v });
  }
  get maxMotorForce() {
    this.supports("maxMotorForce");
    return this.s.maxMotorForce;
  }
  set maxMotorForce(v) {
    this.set("maxMotorForce", "maxMotorForce", encode_Joint_maxMotorForce, v, { value: v });
  }
  get motorTorque() {
    this.supports("motorTorque");
    this.world._ensureJointSnapshot();
    return this.s.motorTorque;
  }
  get motorForce() {
    this.supports("motorForce");
    this.world._ensureJointSnapshot();
    return this.s.motorForce;
  }
  get springEnabled() {
    this.supports("springEnabled");
    return this.s.springEnabled;
  }
  set springEnabled(v) {
    this.supports("springEnabled");
    const prevOff = this.springExplicitOff;
    const prevImplicit = this.springImplicit;
    if (this.s.kind === "distance") {
      this.springExplicitOff = !v;
      this.springImplicit = false;
    }
    const o = this.s.springEnabled;
    this.s.springEnabled = v;
    this.world._pushCmd(encode_Joint_springEnabled, this.handle, { value: v }, () => {
      this.s.springEnabled = o;
      this.springExplicitOff = prevOff;
      this.springImplicit = prevImplicit;
    });
  }
  get springHertz() {
    this.supports("springHertz");
    return this.s.springHertz;
  }
  set springHertz(v) {
    this.supports("springHertz");
    const o = this.s.springHertz;
    const prevImplicit = this.springImplicit;
    this.s.springHertz = v;
    if (this.s.kind === "distance" && v > 0) this.springImplicit = false;
    this.world._pushCmd(encode_Joint_springHertz, this.handle, { value: v }, () => {
      this.s.springHertz = o;
      this.springImplicit = prevImplicit;
    });
  }
  get springDampingRatio() {
    this.supports("springDampingRatio");
    return this.s.springDamping;
  }
  set springDampingRatio(v) {
    this.supports("springDampingRatio");
    const o = this.s.springDamping;
    const prevImplicit = this.springImplicit;
    this.s.springDamping = v;
    if (this.s.kind === "distance" && v > 0) this.springImplicit = false;
    this.world._pushCmd(encode_Joint_springDampingRatio, this.handle, { value: v }, () => {
      this.s.springDamping = o;
      this.springImplicit = prevImplicit;
    });
  }
  get springTarget() {
    this.supports("springTarget");
    return this.s.springTarget;
  }
  set springTarget(v) {
    this.set("springTarget", "springTarget", encode_Joint_springTarget, v, { value: v });
  }
  get angle() {
    this.supports("angle");
    this.world._ensureJointSnapshot();
    return this.s.angle;
  }
  get translation() {
    this.supports("translation");
    this.world._ensureJointSnapshot();
    return this.s.translation;
  }
  get speed() {
    this.supports("speed");
    this.world._ensureJointSnapshot();
    return this.s.speed;
  }
  get length() {
    this.supports("length");
    return this.s.length;
  }
  set length(v) {
    this.set("length", "length", encode_Joint_length, v, { value: v });
  }
  get currentLength() {
    this.supports("currentLength");
    this.world._ensureJointSnapshot();
    return this.s.currentLength;
  }
  get linearHertz() {
    this.supports("linearHertz");
    return this.s.linearHertz;
  }
  set linearHertz(v) {
    this.set("linearHertz", "linearHertz", encode_Joint_linearHertz, v, { value: v });
  }
  get angularHertz() {
    this.supports("angularHertz");
    return this.s.angularHertz;
  }
  set angularHertz(v) {
    this.set("angularHertz", "angularHertz", encode_Joint_angularHertz, v, { value: v });
  }
  get linearOffset() {
    this.supports("linearOffset");
    return copy(this.s.linearOffset);
  }
  set linearOffset(v) {
    this.set("linearOffset", "linearOffset", encode_Joint_linearOffset, v, { value: v });
  }
  get angularOffset() {
    this.supports("angularOffset");
    return this.s.angularOffset;
  }
  set angularOffset(v) {
    this.set("angularOffset", "angularOffset", encode_Joint_angularOffset, v, { value: v });
  }
  get maxSpringForce() {
    this.supports("maxSpringForce");
    return this.s.maxSpringForce;
  }
  set maxSpringForce(v) {
    this.set("maxSpringForce", "maxSpringForce", encode_Joint_maxSpringForce, v, { value: v });
  }
  get maxSpringTorque() {
    this.supports("maxSpringTorque");
    return this.s.maxSpringTorque;
  }
  set maxSpringTorque(v) {
    this.set("maxSpringTorque", "maxSpringTorque", encode_Joint_maxSpringTorque, v, { value: v });
  }
  destroy() {
    this.check();
    const depGears = [];
    for (const g of this.world.joints.values()) {
      if (g.alive && g.type === "gear" && "jointA" in g && (g.jointA === this || g.jointB === this)) depGears.push(g);
    }
    this.world._pushCmd(encode_Joint_destroy, this.handle, void 0, () => {
      this.alive = true;
      for (const g of depGears) g.alive = true;
    });
    this.invalidate();
    for (const g of depGears) g.invalidate();
  }
  updateJointSnapshotAt(v, o) {
    const s = this.s;
    s.force.x = v[o];
    s.force.y = v[o + 1];
    s.torque = v[o + 2];
    const a = v[o + 3], tr = v[o + 4], sp = v[o + 5], cl = v[o + 6], mt = v[o + 7], mf = v[o + 8];
    if (Number.isFinite(a)) s.angle = a;
    if (Number.isFinite(tr)) s.translation = tr;
    if (Number.isFinite(sp)) s.speed = sp;
    if (Number.isFinite(cl)) s.currentLength = cl;
    if (Number.isFinite(mt)) s.motorTorque = mt;
    if (Number.isFinite(mf)) s.motorForce = mf;
  }
  updateJointSnapshot(v) {
    this.updateJointSnapshotAt(v, 0);
  }
};
var GEAR_OPCODE = {
  CREATE: 2560,
  SET_RATIO: 2561,
  SET_MAX_TORQUE: 2562
};
function encodeGearRecord(opcode, handle, payload) {
  const out = new Uint8Array(24 + payload.byteLength);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, opcode, true);
  dv.setUint32(4, handle.world, true);
  dv.setUint32(8, handle.type, true);
  dv.setUint32(12, handle.slot, true);
  dv.setUint32(16, handle.generation, true);
  dv.setUint32(20, payload.byteLength, true);
  out.set(payload, 24);
  return out;
}
function encodeGearCreateRecord(worldHandle2, jointHandle, jointA, jointB, ratio, maxTorque, hertz, dampingRatio, breakForce, breakTorque, collideConnected) {
  const p = new Uint8Array(88);
  const dv = new DataView(p.buffer);
  const putH = (off, h) => {
    dv.setUint32(off, h.world, true);
    dv.setUint32(off + 4, h.type, true);
    dv.setUint32(off + 8, h.slot, true);
    dv.setUint32(off + 12, h.generation, true);
  };
  putH(0, jointHandle);
  putH(16, jointA);
  putH(32, jointB);
  dv.setFloat64(48, ratio, true);
  dv.setFloat64(56, maxTorque, true);
  dv.setFloat32(64, hertz, true);
  dv.setFloat32(68, dampingRatio, true);
  dv.setFloat32(72, breakForce, true);
  dv.setFloat32(76, breakTorque, true);
  dv.setUint32(80, collideConnected ? 1 : 0, true);
  dv.setUint32(84, 0, true);
  return encodeGearRecord(GEAR_OPCODE.CREATE, worldHandle2, p);
}
var encodeGearF64 = (opcode, handle, value) => {
  const p = new Uint8Array(8);
  new DataView(p.buffer).setFloat64(0, value, true);
  return encodeGearRecord(opcode, handle, p);
};
var GearJointImpl = class extends BaseObject {
  type = "gear";
  jointA;
  jointB;
  bodyA;
  bodyB;
  _ratio;
  _maxTorque;
  _collide;
  _breakForce;
  _breakTorque;
  _force = { x: 0, y: 0 };
  _torque = 0;
  _coordA = 0;
  _coordB = 0;
  _speed = 0;
  constructor(w, h, d) {
    super(w, h);
    this.jointA = d.jointA;
    this.jointB = d.jointB;
    const pickCarrierBody = (j) => j.bodyB.type === "static" && j.bodyA.type !== "static" ? j.bodyA : j.bodyB;
    this.bodyA = pickCarrierBody(this.jointA);
    this.bodyB = pickCarrierBody(this.jointB);
    this._ratio = d.ratio ?? 1;
    this._maxTorque = d.maxTorque ?? Infinity;
    this._collide = d.collideConnected ?? false;
    this._breakForce = d.breakForce ?? Infinity;
    this._breakTorque = d.breakTorque ?? Infinity;
  }
  get ratio() {
    this.check();
    return this._ratio;
  }
  set ratio(v) {
    this.check();
    if (!Number.isFinite(v) || !Number.isFinite(Math.fround(v))) throw new RangeError("ratio must be finite float32");
    const o = this._ratio;
    this._ratio = v;
    this.world._push(encodeGearF64(GEAR_OPCODE.SET_RATIO, this.handle, v), () => {
      this._ratio = o;
    });
  }
  get maxTorque() {
    this.check();
    return this._maxTorque;
  }
  set maxTorque(v) {
    this.check();
    if (Number.isNaN(v) || v < 0) throw new RangeError("maxTorque must be >= 0 or Infinity");
    const o = this._maxTorque;
    this._maxTorque = v;
    this.world._push(encodeGearF64(GEAR_OPCODE.SET_MAX_TORQUE, this.handle, v), () => {
      this._maxTorque = o;
    });
  }
  get collideConnected() {
    this.check();
    return this._collide;
  }
  set collideConnected(v) {
    this.check();
    const o = this._collide;
    this._collide = v;
    this.world._pushCmd(encode_Joint_collideConnected, this.handle, { value: v }, () => {
      this._collide = o;
    });
  }
  get breakForce() {
    this.check();
    return this._breakForce;
  }
  set breakForce(v) {
    this.check();
    if (Number.isFinite(v)) this.world._markBreakableJoint();
    const o = this._breakForce;
    this._breakForce = v;
    this.world._pushCmd(encode_Joint_breakForce, this.handle, { value: v }, () => {
      this._breakForce = o;
    });
  }
  get breakTorque() {
    this.check();
    return this._breakTorque;
  }
  set breakTorque(v) {
    this.check();
    if (Number.isFinite(v)) this.world._markBreakableJoint();
    const o = this._breakTorque;
    this._breakTorque = v;
    this.world._pushCmd(encode_Joint_breakTorque, this.handle, { value: v }, () => {
      this._breakTorque = o;
    });
  }
  get constraintForce() {
    this.check();
    this.world._ensureJointSnapshot();
    return copy(this._force);
  }
  get constraintTorque() {
    this.check();
    this.world._ensureJointSnapshot();
    return this._torque;
  }
  get coordA() {
    this.check();
    this.world._ensureJointSnapshot();
    return this._coordA;
  }
  get coordB() {
    this.check();
    this.world._ensureJointSnapshot();
    return this._coordB;
  }
  get speed() {
    this.check();
    this.world._ensureJointSnapshot();
    return this._speed;
  }
  setConstraintTuning(hertz, dampingRatio) {
    this.check();
    this.world._pushCmd(encode_Joint_setConstraintTuning, this.handle, { hertz, dampingRatio });
  }
  wakeBodies() {
    this.check();
    this.world._pushCmd(encode_Joint_wakeBodies, this.handle);
  }
  destroy() {
    this.check();
    this.world._pushCmd(encode_Joint_destroy, this.handle, void 0, () => {
      this.alive = true;
    });
    this.invalidate();
  }
  updateJointSnapshotAt(v, o) {
    this._force.x = v[o];
    this._force.y = v[o + 1];
    this._torque = v[o + 2];
    const ca = v[o + 3], cb = v[o + 4], sp = v[o + 5];
    if (Number.isFinite(ca)) this._coordA = ca;
    if (Number.isFinite(cb)) this._coordB = cb;
    if (Number.isFinite(sp)) this._speed = sp;
  }
};

// v2/packages/core/src/events.ts
var EVENT_BIT = {
  contactBegin: 1 << 0,
  contactEnd: 1 << 1,
  contactHit: 1 << 2,
  sensorBegin: 1 << 3,
  sensorEnd: 1 << 4,
  jointBreak: 1 << 5,
  bodyMove: 1 << 6
};
var EVENT_STRIDE = 184;
var EventsImpl = class {
  constructor(world) {
    this.world = world;
  }
  listeners = /* @__PURE__ */ new Map();
  activeCount = 0;
  mask = 0;
  hasListeners() {
    return this.activeCount > 0;
  }
  listenerMask() {
    return this.mask;
  }
  hasSoftBodyHitListeners() {
    return (this.listeners.get("softBodyHit")?.size ?? 0) > 0;
  }
  on(type, cb) {
    this.world._assert();
    let set = this.listeners.get(type);
    if (!set) this.listeners.set(type, set = /* @__PURE__ */ new Set());
    const listener = cb;
    if (!set.has(listener)) {
      const wasEmpty = set.size === 0;
      set.add(listener);
      this.activeCount++;
      if (wasEmpty) this.mask |= EVENT_BIT[type] ?? 0;
    }
    return () => {
      if (set.delete(listener)) {
        this.activeCount--;
        if (set.size === 0) this.mask &= ~(EVENT_BIT[type] ?? 0);
      }
    };
  }
  dispatch(bytes) {
    this.world._assert();
    if (bytes.byteLength < EVENT_STRIDE) return;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const contactBeginSet = this.listeners.get("contactBegin");
    const contactEndSet = this.listeners.get("contactEnd");
    const contactHitSet = this.listeners.get("contactHit");
    const sensorBeginSet = this.listeners.get("sensorBegin");
    const sensorEndSet = this.listeners.get("sensorEnd");
    const jointBreakSet = this.listeners.get("jointBreak");
    const bodyMoveSet = this.listeners.get("bodyMove");
    const m = this.mask;
    const hasContactBegin = (m & 1) !== 0, hasContactEnd = (m & 2) !== 0, hasContactHit = (m & 4) !== 0;
    const hasSensorBegin = (m & 8) !== 0, hasSensorEnd = (m & 16) !== 0, hasJointBreak = (m & 32) !== 0, hasBodyMove = (m & 64) !== 0;
    const w = this.world;
    const prevDispatching = w.dispatching;
    w.dispatching = true;
    let breaks;
    try {
      for (let p = 0; p + EVENT_STRIDE <= bytes.length; p += EVENT_STRIDE) {
        const type = v.getUint32(p, true);
        if (type === 6) {
          if (!hasBodyMove) continue;
          const body = this.world._bodyBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          if (!body) continue;
          const t = { p: { x: v.getFloat64(p + 136, true), y: v.getFloat64(p + 144, true) }, q: { c: v.getFloat32(p + 36, true), s: v.getFloat32(p + 40, true) } };
          const fellAsleep = v.getUint32(p + 48, true) !== 0;
          for (const cb of bodyMoveSet) Reflect.apply(cb, void 0, [body, t, fellAsleep]);
          continue;
        }
        if (type === 7) {
          const body = this.world._bodyBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          if (body) {
            body.updateMassSnapshot(
              v.getFloat32(p + 152, true),
              v.getFloat32(p + 156, true),
              v.getFloat32(p + 36, true),
              v.getFloat32(p + 40, true),
              v.getFloat64(p + 136, true),
              v.getFloat64(p + 144, true)
            );
          }
          continue;
        }
        if (type === 5) {
          const j = this.world._jointBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          if (j) {
            if (hasJointBreak) {
              const f = Math.hypot(v.getFloat32(p + 152, true), v.getFloat32(p + 156, true)), tq = v.getFloat32(p + 160, true);
              for (const cb of jointBreakSet) Reflect.apply(cb, void 0, [j, f, tq]);
            }
            (breaks ??= []).push(j.handle);
          }
          continue;
        }
        if (type === 0) {
          if (!hasContactBegin) continue;
          const a = this.world._colliderBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          const b = this.world._colliderBySlot(v.getUint32(p + 28, true), v.getUint32(p + 32, true), v.getUint32(p + 20, true));
          if (!a || !b) continue;
          const count = Math.min(v.getUint32(p + 48, true), 2), points = [];
          for (let i = 0; i < count; i++) {
            const q = p + 56 + i * 40;
            points.push({
              point: { x: v.getFloat64(q, true), y: v.getFloat64(q + 8, true) },
              separation: v.getFloat32(q + 16, true),
              normalImpulse: v.getFloat32(q + 20, true),
              tangentImpulse: v.getFloat32(q + 24, true),
              totalNormalImpulse: v.getFloat32(q + 28, true),
              normalVelocity: v.getFloat32(q + 32, true)
            });
          }
          const contact = new ContactImpl(this.world, new Uint32Array([v.getUint32(p + 164, true), v.getUint32(p + 168, true), v.getUint32(p + 172, true), v.getUint32(p + 176, true)]));
          const data = { colliderA: a, colliderB: b, contact, normal: { x: v.getFloat32(p + 36, true), y: v.getFloat32(p + 40, true) }, points };
          for (const cb of contactBeginSet) Reflect.apply(cb, void 0, [a, b, data]);
        } else if (type === 1) {
          if (!hasContactEnd) continue;
          const a = this.world._colliderBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          const b = this.world._colliderBySlot(v.getUint32(p + 28, true), v.getUint32(p + 32, true), v.getUint32(p + 20, true));
          if (!a || !b) continue;
          for (const cb of contactEndSet) Reflect.apply(cb, void 0, [a, b]);
        } else if (type === 2) {
          if (!hasContactHit) continue;
          const a = this.world._colliderBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          const b = this.world._colliderBySlot(v.getUint32(p + 28, true), v.getUint32(p + 32, true), v.getUint32(p + 20, true));
          if (!a || !b) continue;
          const pt = { x: v.getFloat64(p + 136, true), y: v.getFloat64(p + 144, true) };
          const nm = { x: v.getFloat32(p + 36, true), y: v.getFloat32(p + 40, true) }, spd = v.getFloat32(p + 44, true);
          for (const cb of contactHitSet) Reflect.apply(cb, void 0, [a, b, pt, nm, spd]);
        } else if (type === 3 || type === 4) {
          const set = type === 3 ? sensorBeginSet : sensorEndSet;
          if (!(type === 3 ? hasSensorBegin : hasSensorEnd)) continue;
          const a = this.world._colliderBySlot(v.getUint32(p + 12, true), v.getUint32(p + 16, true), v.getUint32(p + 4, true));
          const b = this.world._colliderBySlot(v.getUint32(p + 28, true), v.getUint32(p + 32, true), v.getUint32(p + 20, true));
          if (!a || !b) continue;
          const info = { shapeOrderA: v.getUint32(p + 164, true), shapeOrderB: v.getUint32(p + 168, true) };
          for (const cb of set) Reflect.apply(cb, void 0, [a, b, info]);
        }
      }
    } finally {
      w.dispatching = prevDispatching;
    }
    if (breaks) for (let i = 0; i < breaks.length; i++) this.world._invalidateJoint(breaks[i]);
  }
  _emitSoftBodyTear(parent, result) {
    const set = this.listeners.get("softBodyTear");
    if (!set || set.size === 0) return;
    const w = this.world;
    const prev = w.dispatching;
    w.dispatching = true;
    try {
      for (const cb of set) Reflect.apply(cb, void 0, [parent, result]);
    } finally {
      w.dispatching = prev;
    }
  }
  _emitSoftBodyWeld(into, from, result) {
    const set = this.listeners.get("softBodyWeld");
    if (!set || set.size === 0) return;
    const w = this.world;
    const prev = w.dispatching;
    w.dispatching = true;
    try {
      for (const cb of set) Reflect.apply(cb, void 0, [into, from, result]);
    } finally {
      w.dispatching = prev;
    }
  }
  _emitSoftBodyHit(softBody, other, hit) {
    const set = this.listeners.get("softBodyHit");
    if (!set || set.size === 0) return;
    const w = this.world;
    const prev = w.dispatching;
    w.dispatching = true;
    try {
      for (const cb of set) Reflect.apply(cb, void 0, [softBody, other, hit]);
    } finally {
      w.dispatching = prev;
    }
  }
};

// v2/packages/core/src/rules.ts
var MIX_CODE = { geometric: 0, min: 1, max: 2, mul: 3, avg: 4 };
var mixCode = (m) => typeof m === "object" ? { mode: 5, constant: m.constant } : { mode: MIX_CODE[m], constant: 0 };
var RulesImpl = class {
  constructor(world) {
    this.world = world;
  }
  oneWayPlatform(c, u) {
    this.world._pushCmd(encode_Rules_oneWayPlatform, this.world.handle, { collider: c.handle, up: u });
  }
  disablePair(a, b) {
    this.world._pushCmd(encode_Rules_disablePair, this.world.handle, { a: a.handle, b: b.handle });
  }
  frictionMix(m) {
    this.world._pushCmd(encode_Rules_frictionMix, this.world.handle, mixCode(m));
  }
  restitutionMix(m) {
    this.world._pushCmd(encode_Rules_restitutionMix, this.world.handle, mixCode(m));
  }
  clear(c) {
    this.world._pushCmd(encode_Rules_clear, this.world.handle, { collider: c ? c.handle : void 0 });
  }
};

// v2/packages/core/src/query.ts
var QueryImpl = class {
  constructor(world) {
    this.world = world;
  }
  qBuf = new L1CommandBuffer();
  fast = new Uint8Array(64);
  fastDv = new DataView(this.fast.buffer);
  v38 = this.fast.subarray(0, 38);
  v54 = this.fast.subarray(0, 54);
  v59 = this.fast.subarray(0, 59);
  cachedBuf = null;
  cachedView = null;
  sbFilterScratch = new Uint32Array(4);
  run(payload) {
    return this.world.backend.queryView ? this.world.backend.queryView(this.world.native, payload) : this.world.backend.query(this.world.native, payload);
  }
  exec(method, args) {
    this.world._assert();
    this.qBuf.reset();
    encodeInto(this.qBuf, method, this.world.handle, args);
    const w = this.qBuf.out, opcode = w.readU32(0), size = w.readU32(20);
    w.patchU32(20, opcode);
    return this.run(w.subarray(20, 24 + size));
  }
  putFilter(at, f) {
    readQueryFilter(f);
    const dv = this.fastDv;
    this.fast[at] = qfHasCat ? 1 : 0;
    dv.setBigUint64(at + 1, qfCat, true);
    this.fast[at + 9] = qfHasMask ? 1 : 0;
    dv.setBigUint64(at + 10, qfMask, true);
  }
  put2VecFilter(op, a, b, f) {
    this.world._assert();
    const dv = this.fastDv;
    dv.setUint32(0, op, true);
    dv.setFloat64(4, a.x, true);
    dv.setFloat64(12, a.y, true);
    dv.setFloat64(20, b.x, true);
    dv.setFloat64(28, b.y, true);
    this.putFilter(36, f);
  }
  viewOf(bytes) {
    if (bytes.buffer !== this.cachedBuf) {
      this.cachedBuf = bytes.buffer;
      this.cachedView = new DataView(bytes.buffer);
    }
    return this.cachedView;
  }
  decodeHits(bytes) {
    const out = [];
    if (bytes.byteLength < 48) return out;
    const v = this.viewOf(bytes), base = bytes.byteOffset, end = base + bytes.byteLength;
    for (let p = base; p + 48 <= end; p += 48) {
      const c = this.world._colliderBySlot(v.getUint32(p + 8, true), v.getUint32(p + 12, true), v.getUint32(p, true));
      if (c) out.push({
        collider: c,
        point: { x: v.getFloat64(p + 16, true), y: v.getFloat64(p + 24, true) },
        normal: { x: v.getFloat32(p + 32, true), y: v.getFloat32(p + 36, true) },
        fraction: v.getFloat32(p + 40, true)
      });
    }
    return out;
  }
  decodeColliders(bytes) {
    const out = [];
    if (bytes.byteLength < 48) return out;
    const v = this.viewOf(bytes), base = bytes.byteOffset, end = base + bytes.byteLength;
    for (let p = base; p + 48 <= end; p += 48) {
      const c = this.world._colliderBySlot(v.getUint32(p + 8, true), v.getUint32(p + 12, true), v.getUint32(p, true));
      if (c) out.push(c);
    }
    return out;
  }
  rayCastClosest(o, t, f) {
    this.put2VecFilter(61 /* Query_rayCastClosest */, o, t, f);
    const bytes = this.run(this.v54);
    if (bytes.byteLength < 48) return null;
    const v = this.viewOf(bytes), base = bytes.byteOffset, end = base + bytes.byteLength;
    for (let p = base; p + 48 <= end; p += 48) {
      const c = this.world._colliderBySlot(v.getUint32(p + 8, true), v.getUint32(p + 12, true), v.getUint32(p, true));
      if (c) return {
        collider: c,
        point: { x: v.getFloat64(p + 16, true), y: v.getFloat64(p + 24, true) },
        normal: { x: v.getFloat32(p + 32, true), y: v.getFloat32(p + 36, true) },
        fraction: v.getFloat32(p + 40, true)
      };
    }
    return null;
  }
  rayCastAll(o, t, f, max) {
    this.put2VecFilter(60 /* Query_rayCastAll */, o, t, f);
    this.fast[54] = max !== void 0 ? 1 : 0;
    this.fastDv.setUint32(55, max ?? 0, true);
    return this.decodeHits(this.run(this.v59));
  }
  overlapAABB(l, u, f) {
    this.put2VecFilter(57 /* Query_overlapAABB */, l, u, f);
    return this.decodeColliders(this.run(this.v54));
  }
  overlapShape(g, xf, f) {
    readQueryFilter(f);
    return this.decodeColliders(this.exec(encode_Query_overlapShape, { geometry: toL1Geometry(g), p: xf.p, angle: rotAngle(xf.q), filterCategory: qfHasCat ? qfCat : void 0, filterMask: qfHasMask ? qfMask : void 0 }));
  }
  shapeCast(g, xf, t, f) {
    readQueryFilter(f);
    return this.decodeHits(this.exec(encode_Query_shapeCast, { geometry: toL1Geometry(g), p: xf.p, angle: rotAngle(xf.q), translation: t, filterCategory: qfHasCat ? qfCat : void 0, filterMask: qfHasMask ? qfMask : void 0 }));
  }
  pointQuery(p, f) {
    this.world._assert();
    this.fastDv.setUint32(0, 59 /* Query_pointQuery */, true);
    this.fastDv.setFloat64(4, p.x, true);
    this.fastDv.setFloat64(12, p.y, true);
    this.putFilter(20, f);
    return this.decodeColliders(this.run(this.v38));
  }
  encodeSbFilter(f) {
    if (!readQueryFilter(f)) return null;
    const cat = qfHasCat ? qfCat : 0xffffffffffffffffn;
    const mask = qfHasMask ? qfMask : 0xffffffffffffffffn;
    const out = this.sbFilterScratch;
    out[0] = Number(cat & 0xffffffffn) >>> 0;
    out[1] = Number(cat >> 32n & 0xffffffffn) >>> 0;
    out[2] = Number(mask & 0xffffffffn) >>> 0;
    out[3] = Number(mask >> 32n & 0xffffffffn) >>> 0;
    return out;
  }
  resolveSoftBody(handleArr) {
    return this.world._softBodyBySlot(handleArr[2], handleArr[3], handleArr[0]);
  }
  rayCastSoftBodyClosest(o, t, f) {
    this.world._assert();
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 0, o.x, o.y, t.x, t.y, this.encodeSbFilter(f), null);
    if (!hits || hits.length === 0) return null;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      const sb = this.resolveSoftBody(h.softBodyHandle);
      if (sb) {
        return {
          softBody: sb,
          point: { x: h.pointX, y: h.pointY },
          normal: { x: h.normalX, y: h.normalY },
          fraction: h.fraction,
          triangleIndex: h.triangleIndex,
          barycentric: [h.w0, h.w1, h.w2]
        };
      }
    }
    return null;
  }
  rayCastSoftBodyAll(o, t, f, max) {
    this.world._assert();
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 1, o.x, o.y, t.x, t.y, this.encodeSbFilter(f), null);
    const out = [];
    if (!hits || hits.length === 0) return out;
    const cap = max !== void 0 && max > 0 ? max : hits.length;
    for (let i = 0; i < hits.length && out.length < cap; i++) {
      const h = hits[i];
      const sb = this.resolveSoftBody(h.softBodyHandle);
      if (sb) {
        out.push({
          softBody: sb,
          point: { x: h.pointX, y: h.pointY },
          normal: { x: h.normalX, y: h.normalY },
          fraction: h.fraction,
          triangleIndex: h.triangleIndex,
          barycentric: [h.w0, h.w1, h.w2]
        });
      }
    }
    return out;
  }
  pointQuerySoftBody(p, f) {
    this.world._assert();
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 2, p.x, p.y, 0, 0, this.encodeSbFilter(f), null);
    const out = [];
    if (!hits || hits.length === 0) return out;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      const sb = this.resolveSoftBody(h.softBodyHandle);
      if (sb) {
        out.push({
          softBody: sb,
          point: { x: h.pointX, y: h.pointY },
          triangleIndex: h.triangleIndex,
          barycentric: [h.w0, h.w1, h.w2]
        });
      }
    }
    return out;
  }
  overlapAABBSoftBody(l, u, f) {
    this.world._assert();
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 3, l.x, l.y, u.x, u.y, this.encodeSbFilter(f), null);
    const out = [];
    if (!hits || hits.length === 0) return out;
    for (let i = 0; i < hits.length; i++) {
      const sb = this.resolveSoftBody(hits[i].softBodyHandle);
      if (sb) out.push(sb);
    }
    return out;
  }
};

// v2/gen/particle_wire.ts
var PARTICLE_OPCODE = {
  SYSTEM_CREATE: 2048,
  SYSTEM_DESTROY: 2049,
  SYSTEM_SET_PAUSED: 2050,
  SYSTEM_SET_MAX_COUNT: 2051,
  SYSTEM_SET_DENSITY: 2052,
  SYSTEM_SET_GRAVITY_SCALE: 2053,
  SYSTEM_SET_DAMPING: 2054,
  SYSTEM_SET_STATIC_PRESSURE_ITERATIONS: 2055,
  PARTICLE_CREATE: 2056,
  PARTICLE_DESTROY: 2057,
  PARTICLE_SET_FLAGS: 2058,
  PARTICLE_SET_VELOCITY: 2059,
  GROUP_CREATE: 2060,
  GROUP_DESTROY: 2061,
  GROUP_SET_FLAGS: 2062,
  DESTROY_PARTICLES_IN_SHAPE: 2063,
  SYSTEM_APPLY_FORCE: 2064,
  SYSTEM_APPLY_IMPULSE: 2065,
  GROUP_APPLY_FORCE: 2066,
  GROUP_APPLY_IMPULSE: 2067,
  SYSTEM_SET_DESTROY_BY_AGE: 2068,
  PARTICLE_SET_COLOR: 2069,
  PARTICLE_SET_LIFETIME: 2070,
  SYSTEM_SET_PHASE_DEF: 2071,
  SYSTEM_SET_PHASE_IMMISCIBILITY: 2072,
  PARTICLE_SET_PHASE: 2073,
  GROUP_SET_PHASE: 2074,
  SYSTEM_SET_EFFECTOR: 2075,
  SYSTEM_SET_SENSOR: 2076,
  SYSTEM_RESET_SENSORS: 2077,
  SYSTEM_SET_FLUID_SUBSTEP_POLICY: 2078,
  SYSTEM_SET_GRANULAR_PARAMS: 2079
};
var PARTICLE_HANDLE_TYPE = { "particle_system": 4, "particle_group": 5, "particle": 6 };
var PARTICLE_FEATURE = { "liquid_particles": 1 };
var PARTICLE_LAYOUT = { "system_create": { "opcode": 2048, "fixedBytes": 112, "variableOffset": null, "fields": [{ "name": "strict_contact_check", "type": "u32", "offset": 0, "size": 4 }, { "name": "paused", "type": "u32", "offset": 4, "size": 4 }, { "name": "destroy_by_age", "type": "u32", "offset": 8, "size": 4 }, { "name": "category_bits", "type": "u64", "offset": 12, "size": 8 }, { "name": "mask_bits", "type": "u64", "offset": 20, "size": 8 }, { "name": "group_index", "type": "i32", "offset": 28, "size": 4 }, { "name": "density", "type": "f32", "offset": 32, "size": 4 }, { "name": "gravity_scale", "type": "f32", "offset": 36, "size": 4 }, { "name": "radius", "type": "f32", "offset": 40, "size": 4 }, { "name": "max_count", "type": "i32", "offset": 44, "size": 4 }, { "name": "pressure_strength", "type": "f32", "offset": 48, "size": 4 }, { "name": "damping_strength", "type": "f32", "offset": 52, "size": 4 }, { "name": "elastic_strength", "type": "f32", "offset": 56, "size": 4 }, { "name": "spring_strength", "type": "f32", "offset": 60, "size": 4 }, { "name": "viscous_strength", "type": "f32", "offset": 64, "size": 4 }, { "name": "surface_tension_pressure_strength", "type": "f32", "offset": 68, "size": 4 }, { "name": "surface_tension_normal_strength", "type": "f32", "offset": 72, "size": 4 }, { "name": "repulsive_strength", "type": "f32", "offset": 76, "size": 4 }, { "name": "powder_strength", "type": "f32", "offset": 80, "size": 4 }, { "name": "ejection_strength", "type": "f32", "offset": 84, "size": 4 }, { "name": "static_pressure_strength", "type": "f32", "offset": 88, "size": 4 }, { "name": "static_pressure_relaxation", "type": "f32", "offset": 92, "size": 4 }, { "name": "static_pressure_iterations", "type": "i32", "offset": 96, "size": 4 }, { "name": "color_mixing_strength", "type": "f32", "offset": 100, "size": 4 }, { "name": "lifetime_granularity", "type": "f32", "offset": 104, "size": 4 }, { "name": "rotating_boundary_ccd", "type": "u32", "offset": 108, "size": 4 }] }, "system_destroy": { "opcode": 2049, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "system_set_paused": { "opcode": 2050, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "u32", "offset": 0, "size": 4 }] }, "system_set_max_count": { "opcode": 2051, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "i32", "offset": 0, "size": 4 }] }, "system_set_density": { "opcode": 2052, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "f32", "offset": 0, "size": 4 }] }, "system_set_gravity_scale": { "opcode": 2053, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "f32", "offset": 0, "size": 4 }] }, "system_set_damping": { "opcode": 2054, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "f32", "offset": 0, "size": 4 }] }, "system_set_static_pressure_iterations": { "opcode": 2055, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "i32", "offset": 0, "size": 4 }] }, "particle_create": { "opcode": 2056, "fixedBytes": 64, "variableOffset": null, "fields": [{ "name": "system", "type": "handle16", "offset": 0, "size": 16 }, { "name": "flags", "type": "u32", "offset": 16, "size": 4 }, { "name": "position", "type": "vec2f32", "offset": 20, "size": 8 }, { "name": "velocity", "type": "vec2f32", "offset": 28, "size": 8 }, { "name": "color", "type": "rgba8", "offset": 36, "size": 4 }, { "name": "lifetime", "type": "f32", "offset": 40, "size": 4 }, { "name": "group_present", "type": "u32", "offset": 44, "size": 4 }, { "name": "group_or_zero", "type": "handle16", "offset": 48, "size": 16 }] }, "particle_destroy": { "opcode": 2057, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "particle_set_flags": { "opcode": 2058, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "u32", "offset": 0, "size": 4 }] }, "particle_set_velocity": { "opcode": 2059, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "value", "type": "vec2f32", "offset": 0, "size": 8 }] }, "group_create": { "opcode": 2060, "fixedBytes": 72, "variableOffset": 72, "fields": [{ "name": "system", "type": "handle16", "offset": 0, "size": 16 }, { "name": "particle_flags", "type": "u32", "offset": 16, "size": 4 }, { "name": "group_flags", "type": "u32", "offset": 20, "size": 4 }, { "name": "position", "type": "vec2f32", "offset": 24, "size": 8 }, { "name": "angle", "type": "f32", "offset": 32, "size": 4 }, { "name": "linear_velocity", "type": "vec2f32", "offset": 36, "size": 8 }, { "name": "angular_velocity", "type": "f32", "offset": 44, "size": 4 }, { "name": "color", "type": "rgba8", "offset": 48, "size": 4 }, { "name": "strength", "type": "f32", "offset": 52, "size": 4 }, { "name": "stride", "type": "f32", "offset": 56, "size": 4 }, { "name": "lifetime", "type": "f32", "offset": 60, "size": 4 }, { "name": "shape_kind", "type": "u32", "offset": 64, "size": 4 }, { "name": "shape_count", "type": "u32", "offset": 68, "size": 4 }, { "name": "shape_data", "type": "shape_data", "offset": 72, "size": null }] }, "group_destroy": { "opcode": 2061, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "group_set_flags": { "opcode": 2062, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "u32", "offset": 0, "size": 4 }] }, "destroy_particles_in_shape": { "opcode": 2063, "fixedBytes": 20, "variableOffset": 20, "fields": [{ "name": "position", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "angle", "type": "f32", "offset": 8, "size": 4 }, { "name": "shape_kind", "type": "u32", "offset": 12, "size": 4 }, { "name": "shape_count", "type": "u32", "offset": 16, "size": 4 }, { "name": "shape_data", "type": "shape_data", "offset": 20, "size": null }] }, "system_apply_force": { "opcode": 2064, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "value", "type": "vec2f32", "offset": 0, "size": 8 }] }, "system_apply_impulse": { "opcode": 2065, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "value", "type": "vec2f32", "offset": 0, "size": 8 }] }, "group_apply_force": { "opcode": 2066, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "value", "type": "vec2f32", "offset": 0, "size": 8 }] }, "group_apply_impulse": { "opcode": 2067, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "value", "type": "vec2f32", "offset": 0, "size": 8 }] }, "system_set_destroy_by_age": { "opcode": 2068, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "u32", "offset": 0, "size": 4 }] }, "particle_set_color": { "opcode": 2069, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "rgba8", "offset": 0, "size": 4 }] }, "particle_set_lifetime": { "opcode": 2070, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "value", "type": "f32", "offset": 0, "size": 4 }] }, "system_set_phase_def": { "opcode": 2071, "fixedBytes": 24, "variableOffset": null, "fields": [{ "name": "phase_id", "type": "u32", "offset": 0, "size": 4 }, { "name": "density_ratio", "type": "f32", "offset": 4, "size": 4 }, { "name": "viscosity", "type": "f32", "offset": 8, "size": 4 }, { "name": "surface_tension", "type": "f32", "offset": 12, "size": 4 }, { "name": "gravity_scale", "type": "f32", "offset": 16, "size": 4 }, { "name": "base_color", "type": "rgba8", "offset": 20, "size": 4 }] }, "system_set_phase_immiscibility": { "opcode": 2072, "fixedBytes": 12, "variableOffset": null, "fields": [{ "name": "phase_a", "type": "u32", "offset": 0, "size": 4 }, { "name": "phase_b", "type": "u32", "offset": 4, "size": 4 }, { "name": "repulsion_strength", "type": "f32", "offset": 8, "size": 4 }] }, "particle_set_phase": { "opcode": 2073, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "phase_id", "type": "u32", "offset": 0, "size": 4 }] }, "group_set_phase": { "opcode": 2074, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "phase_id", "type": "u32", "offset": 0, "size": 4 }, { "name": "apply_phase_color", "type": "u32", "offset": 4, "size": 4 }] }, "system_set_effector": { "opcode": 2075, "fixedBytes": 44, "variableOffset": null, "fields": [{ "name": "slot", "type": "u32", "offset": 0, "size": 4 }, { "name": "kind", "type": "u32", "offset": 4, "size": 4 }, { "name": "position", "type": "vec2f32", "offset": 8, "size": 8 }, { "name": "direction", "type": "vec2f32", "offset": 16, "size": 8 }, { "name": "radius", "type": "f32", "offset": 24, "size": 4 }, { "name": "strength", "type": "f32", "offset": 28, "size": 4 }, { "name": "radial_pull", "type": "f32", "offset": 32, "size": 4 }, { "name": "phase_mask", "type": "u32", "offset": 36, "size": 4 }, { "name": "enabled", "type": "u32", "offset": 40, "size": 4 }] }, "system_set_sensor": { "opcode": 2076, "fixedBytes": 32, "variableOffset": null, "fields": [{ "name": "slot", "type": "u32", "offset": 0, "size": 4 }, { "name": "p1", "type": "vec2f32", "offset": 4, "size": 8 }, { "name": "p2", "type": "vec2f32", "offset": 12, "size": 8 }, { "name": "half_width", "type": "f32", "offset": 20, "size": 4 }, { "name": "phase_mask", "type": "u32", "offset": 24, "size": 4 }, { "name": "enabled", "type": "u32", "offset": 28, "size": 4 }] }, "system_reset_sensors": { "opcode": 2077, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "system_set_fluid_substep_policy": { "opcode": 2078, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "divider", "type": "u32", "offset": 0, "size": 4 }, { "name": "max_fluid_substeps", "type": "u32", "offset": 4, "size": 4 }] }, "system_set_granular_params": { "opcode": 2079, "fixedBytes": 12, "variableOffset": null, "fields": [{ "name": "target_phase", "type": "u32", "offset": 0, "size": 4 }, { "name": "powder_friction", "type": "f32", "offset": 4, "size": 4 }, { "name": "cohesion", "type": "f32", "offset": 8, "size": 4 }] } };
var u32 = (value, label) => {
  if (!Number.isInteger(value) || value < 0 || value > 4294967295) throw new RangeError(`${label} must be uint32`);
};
function encodeParticlePayload(name, values) {
  const layout = PARTICLE_LAYOUT[name];
  let length = layout.fixedBytes;
  if (layout.variableOffset !== null) {
    const tail = values.shape_data;
    if (!(tail instanceof Uint8Array)) throw new TypeError(`${name}.shape_data must be Uint8Array`);
    length += tail.byteLength;
  }
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  for (const field of layout.fields) {
    const value = values[field.name];
    if (field.type === "shape_data" || field.type === "vec2f32" || field.type === "rgba8" || field.type === "handle16") {
      const expected = field.size ?? (field.type === "shape_data" ? length - field.offset : 0);
      if (!(value instanceof Uint8Array) || field.type !== "shape_data" && value.byteLength !== expected) throw new TypeError(`${name}.${field.name} must be ${expected} encoded bytes`);
      bytes.set(value, field.offset);
      continue;
    }
    if (typeof value !== "number" && typeof value !== "bigint") throw new TypeError(`${name}.${field.name} has the wrong wire type`);
    switch (field.type) {
      case "u32":
        u32(value, `${name}.${field.name}`);
        view.setUint32(field.offset, value, true);
        break;
      case "i32":
        if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) throw new RangeError(`${name}.${field.name} must be int32`);
        view.setInt32(field.offset, value, true);
        break;
      case "f32":
        if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value))) throw new RangeError(`${name}.${field.name} must be finite float32`);
        view.setFloat32(field.offset, value, true);
        break;
      case "u64":
        if (typeof value !== "bigint" || value < 0n || value > 0xffffffffffffffffn) throw new TypeError(`${name}.${field.name} must be bigint uint64`);
        view.setBigUint64(field.offset, value, true);
        break;
    }
  }
  return bytes;
}
function encodeParticleRecord(opcode, handle, payload) {
  u32(opcode, "opcode");
  u32(handle.world, "world");
  u32(handle.type, "type");
  u32(handle.slot, "slot");
  u32(handle.generation, "generation");
  u32(payload.byteLength, "payload size");
  const bytes = new Uint8Array(24 + payload.byteLength);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, opcode, true);
  view.setUint32(4, handle.world, true);
  view.setUint32(8, handle.type, true);
  view.setUint32(12, handle.slot, true);
  view.setUint32(16, handle.generation, true);
  view.setUint32(20, payload.byteLength, true);
  bytes.set(payload, 24);
  return bytes;
}

// v2/packages/core/src/particle.ts
var PARTICLE_MAX_PHASES = 16;
var PARTICLE_MAX_EFFECTORS = 16;
var PARTICLE_MAX_SENSORS = 16;
var PARTICLE_EFFECTOR_KIND = {
  radial: 0,
  vortex: 1,
  jet: 2,
  drag: 3,
  drain: 4
};
var HALF_PI = Math.PI * 0.5;
function validateParticleFrictionAngle(rad, label = "frictionAngle") {
  if (typeof rad !== "number" || !Number.isFinite(rad) || rad < 0 || rad >= HALF_PI) {
    throw new RangeError(`${label} must be finite radians in [0, pi/2)`);
  }
  const mu = Math.tan(rad);
  if (!Number.isFinite(mu) || mu < 0) throw new RangeError(`${label} tangent out of range`);
  return rad;
}
function validateParticleCohesion(v, label = "cohesion") {
  const fv = f322(v, label);
  if (fv < 0 || fv > 20) throw new RangeError(`${label} must be in [0, 20]`);
  return fv;
}
var vecBytes = (v) => {
  f322(v.x, "vector.x");
  f322(v.y, "vector.y");
  const b = new Uint8Array(8), d = new DataView(b.buffer);
  d.setFloat32(0, v.x, true);
  d.setFloat32(4, v.y, true);
  return b;
};
var handleBytes = (h) => {
  const b = new Uint8Array(16), d = new DataView(b.buffer);
  d.setUint32(0, h.world, true);
  d.setUint32(4, h.type, true);
  d.setUint32(8, h.slot, true);
  d.setUint32(12, h.generation, true);
  return b;
};
var rgba = (c) => {
  if (c.length !== 4 || c.some((v) => !Number.isInteger(v) || v < 0 || v > 255)) throw new RangeError("particle color channels must be uint8");
  return new Uint8Array(c);
};
var record = (op, h, name, values) => encodeParticleRecord(op, h, encodeParticlePayload(name, values));
var readHandle = (values, index) => {
  const i4 = index << 2;
  return { world: values[i4], type: values[i4 + 1], slot: values[i4 + 2], generation: values[i4 + 3] };
};
var f322 = (v, label) => {
  if (!Number.isFinite(v) || !Number.isFinite(Math.fround(v))) throw new RangeError(`${label} must be finite float32`);
  return v;
};
var u322 = (v, label) => {
  if (!Number.isInteger(v) || v < 0 || v > 4294967295) throw new RangeError(`${label} must be uint32`);
  return v;
};
var maskedFlags = (v, mask, label) => {
  u322(v, label);
  if ((v & ~mask) !== 0) throw new RangeError(`${label} contains unsupported bits`);
  return v;
};
var bool = (v) => v ? 1 : 0;
var warnedStaticPressure = false;
function warnUnsupportedStaticPressure(source) {
  if (warnedStaticPressure) return;
  warnedStaticPressure = true;
  if (typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(
      `[@labolado/box2d-web] ${source} is unsupported in Flux2D 1.6.x (CB2V2_UNSUPPORTED). Remove staticPressure / staticPressureIterations from your ParticleSystem configuration.`
    );
  }
}
var ParticleSystemImpl = class extends BaseObject {
  particles = /* @__PURE__ */ new Map();
  groups = /* @__PURE__ */ new Map();
  pendingParticleDestroy = /* @__PURE__ */ new Set();
  pendingGroupDestroy = /* @__PURE__ */ new Set();
  _paused;
  _maxCount;
  _density;
  _gravityScale;
  _dampingStrength;
  _staticPressureIterations;
  _destroyByAge;
  _frictionAngle;
  _cohesion;
  _phaseGranular = /* @__PURE__ */ new Map();
  userData;
  pendingCreate = true;
  particlesDirty = true;
  groupsDirty = true;
  cachedBatch = null;
  constructor(world, handle, def) {
    super(world, handle);
    this._paused = def.paused ?? false;
    this._maxCount = def.maxCount ?? 0;
    this._density = def.density ?? 1;
    this._gravityScale = def.gravityScale ?? 1;
    this._dampingStrength = def.dampingStrength ?? 1;
    this._staticPressureIterations = def.staticPressureIterations ?? 8;
    if (def.staticPressureStrength !== void 0 || def.staticPressureRelaxation !== void 0 || def.staticPressureIterations !== void 0) {
      warnUnsupportedStaticPressure("ParticleSystemDef.staticPressure*");
    }
    this._destroyByAge = def.destroyByAge ?? true;
    this._frictionAngle = def.frictionAngle !== void 0 ? validateParticleFrictionAngle(def.frictionAngle) : Math.atan(Math.min(20, Math.max(0, def.powderStrength ?? 0.5)));
    this._cohesion = def.cohesion !== void 0 ? validateParticleCohesion(def.cohesion) : 0;
    this.userData = def.userData;
    this.handleArr = new Uint32Array([handle.world, handle.type, handle.slot, handle.generation]);
  }
  setLive(old, next, opcode, field, name, value) {
    this.check();
    const bytes = record(opcode, this.handle, name, { value });
    this.world._push(bytes, () => {
      this[field] = old;
    });
    this[field] = next;
  }
  get paused() {
    this.check();
    return this._paused;
  }
  set paused(v) {
    this.setLive(this._paused, v, PARTICLE_OPCODE.SYSTEM_SET_PAUSED, "_paused", "system_set_paused", bool(v));
  }
  get maxCount() {
    this.check();
    return this._maxCount;
  }
  set maxCount(v) {
    if (!Number.isInteger(v) || v < 0) throw new RangeError("maxCount must be a nonnegative integer");
    this.setLive(this._maxCount, v, PARTICLE_OPCODE.SYSTEM_SET_MAX_COUNT, "_maxCount", "system_set_max_count", v);
  }
  get density() {
    this.check();
    return this._density;
  }
  set density(v) {
    f322(v, "density");
    if (v <= 0) throw new RangeError("density must be positive");
    this.setLive(this._density, v, PARTICLE_OPCODE.SYSTEM_SET_DENSITY, "_density", "system_set_density", v);
  }
  get gravityScale() {
    this.check();
    return this._gravityScale;
  }
  set gravityScale(v) {
    this.setLive(this._gravityScale, f322(v, "gravityScale"), PARTICLE_OPCODE.SYSTEM_SET_GRAVITY_SCALE, "_gravityScale", "system_set_gravity_scale", v);
  }
  get dampingStrength() {
    this.check();
    return this._dampingStrength;
  }
  set dampingStrength(v) {
    this.setLive(this._dampingStrength, f322(v, "dampingStrength"), PARTICLE_OPCODE.SYSTEM_SET_DAMPING, "_dampingStrength", "system_set_damping", v);
  }
  /** @deprecated Unsupported in Flux2D 1.6.x (returns CB2V2_UNSUPPORTED in native/WASM). */
  get staticPressureIterations() {
    this.check();
    return this._staticPressureIterations;
  }
  /** @deprecated Unsupported in Flux2D 1.6.x (returns CB2V2_UNSUPPORTED in native/WASM). */
  set staticPressureIterations(v) {
    warnUnsupportedStaticPressure("ParticleSystem.staticPressureIterations");
    if (!Number.isInteger(v) || v < 1 || v > 100) throw new RangeError("staticPressureIterations must be in [1,100]");
    this.setLive(this._staticPressureIterations, v, PARTICLE_OPCODE.SYSTEM_SET_STATIC_PRESSURE_ITERATIONS, "_staticPressureIterations", "system_set_static_pressure_iterations", v);
  }
  get destroyByAge() {
    this.check();
    return this._destroyByAge;
  }
  set destroyByAge(v) {
    this.setLive(this._destroyByAge, v, PARTICLE_OPCODE.SYSTEM_SET_DESTROY_BY_AGE, "_destroyByAge", "system_set_destroy_by_age", bool(v));
  }
  get frictionAngle() {
    this.check();
    return this._frictionAngle;
  }
  set frictionAngle(rad) {
    this.check();
    const validRad = validateParticleFrictionAngle(rad, "frictionAngle");
    const mu = Math.min(20, Math.tan(validRad));
    const prev = this._frictionAngle;
    const bytes = record(PARTICLE_OPCODE.SYSTEM_SET_GRANULAR_PARAMS, this.handle, "system_set_granular_params", {
      target_phase: 4294967295,
      powder_friction: mu,
      cohesion: this._cohesion
    });
    this.world._push(bytes, () => {
      this._frictionAngle = prev;
    });
    this._frictionAngle = validRad;
  }
  get cohesion() {
    this.check();
    return this._cohesion;
  }
  set cohesion(v) {
    this.check();
    const validCoh = validateParticleCohesion(v, "cohesion");
    const prev = this._cohesion;
    const bytes = record(PARTICLE_OPCODE.SYSTEM_SET_GRANULAR_PARAMS, this.handle, "system_set_granular_params", {
      target_phase: 4294967295,
      powder_friction: Math.min(20, Math.tan(this._frictionAngle)),
      cohesion: validCoh
    });
    this.world._push(bytes, () => {
      this._cohesion = prev;
    });
    this._cohesion = validCoh;
  }
  setGranularParams(params) {
    this.check();
    const isPhase = params.phaseId !== void 0;
    const targetPhase = isPhase ? u322(params.phaseId, "phaseId") : 4294967295;
    if (isPhase && targetPhase >= PARTICLE_MAX_PHASES) {
      throw new RangeError(`phaseId must be in [0, ${PARTICLE_MAX_PHASES - 1}]`);
    }
    const prevPhase = isPhase ? this._phaseGranular.get(targetPhase) : void 0;
    let mu = isPhase ? prevPhase?.mu ?? -1 : Math.min(20, Math.tan(this._frictionAngle));
    let nextAngle = this._frictionAngle;
    if (params.frictionAngle !== void 0) {
      if (isPhase && params.frictionAngle === -1) {
        mu = -1;
      } else {
        nextAngle = validateParticleFrictionAngle(params.frictionAngle, "frictionAngle");
        mu = Math.min(20, Math.tan(nextAngle));
      }
    }
    let coh = isPhase ? prevPhase?.cohesion ?? -1 : this._cohesion;
    let nextCoh = this._cohesion;
    if (params.cohesion !== void 0) {
      if (isPhase && params.cohesion === -1) {
        coh = -1;
      } else {
        nextCoh = validateParticleCohesion(params.cohesion, "cohesion");
        coh = nextCoh;
      }
    }
    const prevAngle = this._frictionAngle;
    const prevCoh = this._cohesion;
    const bytes = record(PARTICLE_OPCODE.SYSTEM_SET_GRANULAR_PARAMS, this.handle, "system_set_granular_params", {
      target_phase: targetPhase,
      powder_friction: mu,
      cohesion: coh
    });
    this.world._push(bytes, isPhase ? () => {
      if (prevPhase) this._phaseGranular.set(targetPhase, prevPhase);
      else this._phaseGranular.delete(targetPhase);
    } : () => {
      this._frictionAngle = prevAngle;
      this._cohesion = prevCoh;
    });
    if (isPhase) {
      this._phaseGranular.set(targetPhase, { mu, cohesion: coh });
    } else {
      this._frictionAngle = nextAngle;
      this._cohesion = nextCoh;
    }
  }
  createParticle(def) {
    this.check();
    if (def.group && def.group.system !== this) throw new TypeError("particle group belongs to another system");
    const color = rgba(def.color ?? [255, 255, 255, 255]);
    const group = def.group?.handle ?? { world: 0, type: 0, slot: 0, generation: 0 };
    const values = {
      system: handleBytes(this.handle),
      flags: maskedFlags(def.flags ?? 0, 208380, "flags"),
      position: vecBytes(def.position),
      velocity: vecBytes(def.velocity ?? { x: 0, y: 0 }),
      color,
      lifetime: f322(def.lifetime ?? 0, "lifetime"),
      group_present: bool(!!def.group),
      group_or_zero: handleBytes(group)
    };
    const payload = encodeParticlePayload("particle_create", values);
    const h = this.world._reserve(PARTICLE_HANDLE_TYPE.particle);
    const bytes = encodeParticleRecord(PARTICLE_OPCODE.PARTICLE_CREATE, h, payload);
    const p = new ParticleImpl(this.world, h, this, def.userData, def);
    this.particles.set(key(h), p);
    this.world._push(bytes, void 0, p);
    return p;
  }
  createGroup(def) {
    this.check();
    const shape = encodeShape(def.shape);
    const values = {
      system: handleBytes(this.handle),
      particle_flags: maskedFlags(def.particleFlags ?? 0, 208380, "particleFlags"),
      group_flags: maskedFlags(def.groupFlags ?? 0, 7, "groupFlags"),
      position: vecBytes(def.position ?? { x: 0, y: 0 }),
      angle: f322(def.angle ?? 0, "angle"),
      linear_velocity: vecBytes(def.linearVelocity ?? { x: 0, y: 0 }),
      angular_velocity: f322(def.angularVelocity ?? 0, "angularVelocity"),
      color: rgba(def.color ?? [255, 255, 255, 255]),
      strength: f322(def.strength ?? 1, "strength"),
      stride: f322(def.stride ?? 0, "stride"),
      lifetime: f322(def.lifetime ?? 0, "lifetime"),
      shape_kind: shape.kind,
      shape_count: shape.count,
      shape_data: shape.bytes
    };
    const payload = encodeParticlePayload("group_create", values);
    const h = this.world._reserve(PARTICLE_HANDLE_TYPE.particle_group);
    const bytes = encodeParticleRecord(PARTICLE_OPCODE.GROUP_CREATE, h, payload);
    const g = new ParticleGroupImpl(this.world, h, this, def.userData, def.groupFlags ?? 0);
    this.groups.set(key(h), g);
    this.world._push(bytes, void 0, g);
    return g;
  }
  selected(op, shape, position = { x: 0, y: 0 }, angle = 0) {
    this.check();
    if (!shape) throw new TypeError("shape is required");
    const encoded = encodeShape(shape);
    if (encoded.kind === 0) throw new TypeError("position lists are not supported for shape destruction");
    const p = new Uint8Array(20 + encoded.bytes.length), d = new DataView(p.buffer);
    d.setFloat32(0, f322(position.x, "position.x"), true);
    d.setFloat32(4, f322(position.y, "position.y"), true);
    d.setFloat32(8, f322(angle, "angle"), true);
    d.setUint32(12, encoded.kind, true);
    d.setUint32(16, encoded.count, true);
    p.set(encoded.bytes, 20);
    this.world._push(encodeParticleRecord(PARTICLE_OPCODE.DESTROY_PARTICLES_IN_SHAPE, this.handle, p));
  }
  destroyParticlesInShape(shape, position = { x: 0, y: 0 }, angle = 0) {
    this.selected(PARTICLE_OPCODE.DESTROY_PARTICLES_IN_SHAPE, shape, position, angle);
  }
  applyForce(force) {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_APPLY_FORCE, this.handle, "system_apply_force", { value: vecBytes(force) }));
  }
  applyLinearImpulse(impulse) {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_APPLY_IMPULSE, this.handle, "system_apply_impulse", { value: vecBytes(impulse) }));
  }
  setPhaseDef(phaseId, def) {
    this.check();
    const ph = u322(phaseId, "phaseId");
    if (ph >= PARTICLE_MAX_PHASES) throw new RangeError(`phaseId must be in [0, ${PARTICLE_MAX_PHASES - 1}]`);
    const dr = f322(def.densityRatio ?? 1, "densityRatio");
    const visc = f322(def.viscosity ?? -1, "viscosity");
    const st = f322(def.surfaceTension ?? -1, "surfaceTension");
    const gs = f322(def.gravityScale ?? 1, "gravityScale");
    if (dr <= 0 || visc < 0 && visc !== -1 || st < 0 && st !== -1) throw new RangeError("invalid ParticlePhaseDef parameter");
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_SET_PHASE_DEF, this.handle, "system_set_phase_def", {
      phase_id: ph,
      density_ratio: dr,
      viscosity: visc,
      surface_tension: st,
      gravity_scale: gs,
      base_color: rgba(def.baseColor ?? [255, 255, 255, 255])
    }));
    if (def.frictionAngle !== void 0 || def.cohesion !== void 0) {
      this.setGranularParams({
        phaseId: ph,
        frictionAngle: def.frictionAngle ?? -1,
        cohesion: def.cohesion ?? -1
      });
    }
  }
  setPhaseImmiscibility(phaseA, phaseB, repulsionStrength) {
    this.check();
    const pa = u322(phaseA, "phaseA");
    const pb = u322(phaseB, "phaseB");
    const rep = f322(repulsionStrength, "repulsionStrength");
    if (pa >= PARTICLE_MAX_PHASES || pb >= PARTICLE_MAX_PHASES || rep < 0) {
      throw new RangeError("invalid phase immiscibility parameter");
    }
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_SET_PHASE_IMMISCIBILITY, this.handle, "system_set_phase_immiscibility", {
      phase_a: pa,
      phase_b: pb,
      repulsion_strength: rep
    }));
  }
  setEffector(slot, def) {
    this.check();
    const sl = u322(slot, "slot");
    if (sl >= PARTICLE_MAX_EFFECTORS) throw new RangeError(`effector slot must be in [0, ${PARTICLE_MAX_EFFECTORS - 1}]`);
    const kindNum = typeof def.kind === "string" ? PARTICLE_EFFECTOR_KIND[def.kind] : u322(def.kind, "kind");
    if (kindNum === void 0 || kindNum > 4) throw new RangeError("invalid effector kind");
    const enabled = def.enabled === false ? 0 : 1;
    const rad = f322(def.radius, "radius");
    if (rad < 0 || enabled !== 0 && rad <= 0) throw new RangeError("effector radius must be positive when enabled");
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_SET_EFFECTOR, this.handle, "system_set_effector", {
      slot: sl,
      kind: kindNum,
      position: vecBytes(def.position),
      direction: vecBytes(def.direction ?? { x: 1, y: 0 }),
      radius: rad,
      strength: f322(def.strength, "strength"),
      radial_pull: f322(def.radialPull ?? 0, "radialPull"),
      phase_mask: u322(def.phaseMask ?? 0, "phaseMask"),
      enabled
    }));
  }
  setSensor(slot, def) {
    this.check();
    const sl = u322(slot, "slot");
    if (sl >= PARTICLE_MAX_SENSORS) throw new RangeError(`sensor slot must be in [0, ${PARTICLE_MAX_SENSORS - 1}]`);
    const hw = f322(def.halfWidth ?? 0, "halfWidth");
    if (hw < 0) throw new RangeError("halfWidth must be nonnegative");
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_SET_SENSOR, this.handle, "system_set_sensor", {
      slot: sl,
      p1: vecBytes(def.p1),
      p2: vecBytes(def.p2),
      half_width: hw,
      phase_mask: u322(def.phaseMask ?? 0, "phaseMask"),
      enabled: def.enabled === false ? 0 : 1
    }));
  }
  resetSensors() {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_RESET_SENSORS, this.handle, "system_reset_sensors", {}));
  }
  /**
   * Configure how frequently Flux2D solves fluids relative to Box2D rigid substeps
   * for this world's coupled fluid solver.
   *
   * - `divider`: `0` or `1` solves fluid on every rigid substep; `2` solves every other substep, etc.
   * - `maxFluidSubsteps`: `0` leaves fluid solves uncapped per outer step; `> 0` caps solves per step.
   */
  setFluidSubstepPolicy(divider, maxFluidSubsteps = 0) {
    this.check();
    const div = u322(divider, "divider");
    const cap = u322(maxFluidSubsteps, "maxFluidSubsteps");
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_SET_FLUID_SUBSTEP_POLICY, this.handle, "system_set_fluid_substep_policy", {
      divider: div,
      max_fluid_substeps: cap
    }));
  }
  readSensor(slot) {
    this.check();
    const sl = u322(slot, "slot");
    if (sl >= PARTICLE_MAX_SENSORS) throw new RangeError(`sensor slot must be in [0, ${PARTICLE_MAX_SENSORS - 1}]`);
    if (this.pendingCreate || !this.world.backend.particleSensorRead) {
      return {
        signedMassFlux: 0,
        instantaneousFluxRate: 0,
        signedCrossingCount: 0,
        bandParticleCount: 0,
        bandMass: 0,
        meanSpeed: 0,
        phaseCounts: new Uint32Array(16)
      };
    }
    return this.world.backend.particleSensorRead(this.world.native, this.handleArr, sl);
  }
  handleArr;
  /**
   * Zero-copy particle render buffers (`count`, `positions`, `colors`).
   * On WASM backends, the returned typed-array views borrow WASM linear memory and remain valid only
   * until the next backend call that may allocate or grow WASM memory (such as `surfaceBuffers()`,
   * another system's `renderBuffers()`, `world.step()`, or `world.flush()`).
   */
  renderBuffers() {
    this.check();
    if (this.pendingCreate) return { count: 0, positions: new Float32Array(0), colors: new Uint8Array(0) };
    if (this.world.backend.particleRenderView) {
      return this.world.backend.particleRenderView(this.world.native, this.handleArr);
    }
    const b = this.buffers(), n = b.flags.length, pos = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      pos[i * 2] = b.values[i * 5];
      pos[i * 2 + 1] = b.values[i * 5 + 1];
    }
    return { count: n, positions: pos, colors: b.colors };
  }
  /**
   * Zero-copy fluid surface rendering attributes (`count`, `anisotropy`, `foam`) aligned 1:1 with `renderBuffers()`.
   *
   * - `anisotropy` (`Float32Array`, `length = count * 3`): `[cosTheta, sinTheta, stretchRatio]` per particle
   *   (unit major-axis direction `(cosθ, sinθ)` and elongation ratio in `[1.0, 3.0]`; `[1, 0, 1]` when isotropic — **not** a 2x2 matrix).
   * - `foam` (`Float32Array`, `length = count`): scalar whitecap intensity in `[0.0, 1.0]`.
   *
   * On WASM backends, the returned views borrow WASM linear memory and remain valid only until the
   * next backend call that may grow WASM memory. Upload or consume `renderBuffers()` before calling `surfaceBuffers()`.
   */
  surfaceBuffers() {
    this.check();
    if (this.pendingCreate) return { count: 0, anisotropy: new Float32Array(0), foam: new Float32Array(0) };
    if (this.world.backend.particleSurfaceView) {
      return this.world.backend.particleSurfaceView(this.world.native, this.handleArr);
    }
    const n = this.buffers().flags.length;
    const aniso = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      aniso[i * 3] = 1;
      aniso[i * 3 + 2] = 1;
    }
    return { count: n, anisotropy: aniso, foam: new Float32Array(n) };
  }
  /** Read raw SoA particle snapshot without allocating per-particle JS wrapper objects. */
  buffers() {
    this.check();
    if (this.pendingCreate) {
      return { handles: new Uint32Array(0), groups: new Uint32Array(0), values: new Float32Array(0), flags: new Uint32Array(0), colors: new Uint8Array(0) };
    }
    if (!this.particlesDirty && this.cachedBatch) return this.cachedBatch;
    this.cachedBatch = this.world.backend.particleSystemSnapshot(this.world.native, handleArray(this.handle));
    return this.cachedBatch;
  }
  snapshot() {
    this.check();
    if (this.pendingCreate) return [];
    const batch = this.buffers();
    this.particlesDirty = false;
    return this.refresh(batch);
  }
  queryRegion(bounds) {
    this.check();
    if (this.pendingCreate) return [];
    return this.refresh(this.world.backend.particleQueryRegion(this.world.native, handleArray(this.handle), new Float32Array([bounds.lower.x, bounds.lower.y, bounds.upper.x, bounds.upper.y])), false);
  }
  rayCast(from, to) {
    this.check();
    if (this.pendingCreate) return void 0;
    const hit = this.world.backend.particleRayCast(this.world.native, handleArray(this.handle), new Float32Array([from.x, from.y, to.x, to.y]));
    if (!hit) return void 0;
    const particle = this.particles.get(key(handleFrom(hit.handle))) ?? this.refresh(this.world.backend.particleSystemSnapshot(this.world.native, handleArray(this.handle))).find((x) => key(x.particle.handle) === key(handleFrom(hit.handle)))?.particle;
    if (!particle) return void 0;
    return { particle, point: { x: hit.point[0], y: hit.point[1] }, normal: { x: hit.normal[0], y: hit.normal[1] }, fraction: hit.fraction };
  }
  refresh(batch, prune = true) {
    const live = /* @__PURE__ */ new Set(), rows = [];
    const n = batch.flags.length;
    for (let i = 0; i < n; i++) {
      const h = readHandle(batch.handles, i), k = key(h);
      if (this.pendingParticleDestroy.has(k)) continue;
      live.add(k);
      let particle = this.particles.get(k);
      if (!particle) {
        particle = new ParticleImpl(this.world, h, this, void 0, void 0, false);
        this.particles.set(k, particle);
      }
      const i5 = i * 5, i4 = i << 2;
      const px = batch.values[i5], py = batch.values[i5 + 1], vx = batch.values[i5 + 2], vy = batch.values[i5 + 3], lt = batch.values[i5 + 4], fl = batch.flags[i];
      const col = [batch.colors[i4], batch.colors[i4 + 1], batch.colors[i4 + 2], batch.colors[i4 + 3]];
      particle._update({ x: px, y: py }, { x: vx, y: vy }, lt, fl, col);
      const gh = readHandle(batch.groups, i), group = gh.type === PARTICLE_HANDLE_TYPE.particle_group && !this.pendingGroupDestroy.has(key(gh)) ? this.groups.get(key(gh)) : void 0;
      rows.push({ particle, group, position: { x: px, y: py }, velocity: { x: vx, y: vy }, lifetime: lt, flags: fl, color: col });
    }
    if (prune) {
      for (const [k, particle] of Array.from(this.particles)) if (!live.has(k) && !particle._isPendingCreate()) {
        particle.invalidate();
        this.particles.delete(k);
      }
    }
    return rows;
  }
  _ensureParticlesSynced() {
    if (!this.particlesDirty || !this._alive || this.pendingCreate) return;
    this.particlesDirty = false;
    const batch = this.world.backend.particleSystemSnapshot(this.world.native, handleArray(this.handle));
    this.cachedBatch = batch;
    this.refresh(batch);
  }
  _ensureGroupsSynced() {
    if (!this.groupsDirty || !this._alive || this.pendingCreate) return;
    this.groupsDirty = false;
    const gBatch = this.world.backend.particleGroupSnapshot(this.world.native, handleArray(this.handle));
    const live = /* @__PURE__ */ new Set();
    for (let i = 0; i < gBatch.flags.length; i++) {
      const h = readHandle(gBatch.handles, i), k = key(h);
      if (this.pendingGroupDestroy.has(k)) continue;
      live.add(k);
      let group = this.groups.get(k);
      if (!group) {
        group = new ParticleGroupImpl(this.world, h, this, void 0, gBatch.flags[i], false);
        this.groups.set(k, group);
      }
      group._updateFlags(gBatch.flags[i]);
    }
    for (const [k, group] of Array.from(this.groups)) if (!live.has(k) && !group._isPendingCreate()) group.invalidate();
  }
  _refresh() {
    if (!this._alive || this.pendingCreate) return;
    this.particlesDirty = true;
    this.groupsDirty = true;
    this.cachedBatch = null;
  }
  _commandsCommitted() {
    this.pendingCreate = false;
    this.pendingParticleDestroy.clear();
    this.pendingGroupDestroy.clear();
    for (const particle of Array.from(this.particles.values())) particle._commandsCommitted();
    for (const group of Array.from(this.groups.values())) group._commandsCommitted();
  }
  destroy() {
    this.check();
    const children = [...Array.from(this.particles.values()), ...Array.from(this.groups.values())], wasAlive = children.map((x) => x._isAliveRaw());
    this.world._push(record(PARTICLE_OPCODE.SYSTEM_DESTROY, this.handle, "system_destroy", {}), () => {
      this.alive = true;
      this.world.particleSystems.set(key(this.handle), this);
      children.forEach((x, i) => {
        x.alive = wasAlive[i];
        this._restoreChild(x);
      });
    });
    this.invalidate();
  }
  invalidate() {
    super.invalidate();
    this.world.backend.releaseSlotBuffers?.(this.world.native, this.handle.type, this.handle.slot);
    this.world.particleSystems.delete(key(this.handle));
    for (const p of Array.from(this.particles.values())) p.invalidate();
    for (const g of Array.from(this.groups.values())) g.invalidate();
  }
  _forgetParticle(p) {
    this.particles.delete(key(p.handle));
  }
  _forgetGroup(g) {
    this.groups.delete(key(g.handle));
  }
  _restoreParticle(p) {
    this.particles.set(key(p.handle), p);
  }
  _restoreGroup(g) {
    this.groups.set(key(g.handle), g);
  }
  _markParticleDestroy(p) {
    this.pendingParticleDestroy.add(key(p.handle));
  }
  _markGroupDestroy(g) {
    this.pendingGroupDestroy.add(key(g.handle));
  }
  _undoParticleDestroy(p) {
    this.pendingParticleDestroy.delete(key(p.handle));
    this._restoreParticle(p);
  }
  _undoGroupDestroy(g) {
    this.pendingGroupDestroy.delete(key(g.handle));
    this._restoreGroup(g);
  }
  _restoreChild(child) {
    if (child instanceof ParticleImpl) this._restoreParticle(child);
    else this._restoreGroup(child);
  }
};
var ParticleImpl = class extends BaseObject {
  constructor(world, handle, system, userData, def = { position: { x: 0, y: 0 } }, pendingCreate = true) {
    super(world, handle);
    this.system = system;
    this._flags = def.flags ?? 0;
    this._velocity = { ...def.velocity ?? { x: 0, y: 0 } };
    this._position = { ...def.position };
    this._color = [...def.color ?? [255, 255, 255, 255]];
    this._lifetime = def.lifetime ?? 0;
    this.userData = userData;
    this.pendingCreate = pendingCreate;
  }
  _position = { x: 0, y: 0 };
  _flags;
  _velocity;
  _color = [255, 255, 255, 255];
  _lifetime = 0;
  queued = /* @__PURE__ */ new Set();
  pendingCreate;
  userData;
  _update(position, velocity, lifetime, flags, color) {
    if (!this.queued.has("position")) this._position = position;
    if (!this.queued.has("velocity")) this._velocity = velocity;
    if (!this.queued.has("lifetime")) this._lifetime = lifetime;
    if (!this.queued.has("flags")) this._flags = flags;
    if (!this.queued.has("color")) this._color = color;
  }
  _commandsCommitted() {
    this.pendingCreate = false;
    this.queued.clear();
  }
  _isPendingCreate() {
    return this.pendingCreate;
  }
  get alive() {
    if (this._alive && !this.pendingCreate) this.system._ensureParticlesSynced();
    return this._alive;
  }
  set alive(v) {
    this._alive = v;
  }
  get position() {
    this.system._ensureParticlesSynced();
    this.check();
    return { ...this._position };
  }
  get flags() {
    this.system._ensureParticlesSynced();
    this.check();
    return this._flags;
  }
  set flags(v) {
    this.system._ensureParticlesSynced();
    this.check();
    const next = maskedFlags(v, 208380, "flags"), old = this._flags, queued = this.queued.has("flags");
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_SET_FLAGS, this.handle, "particle_set_flags", { value: next }), () => {
      this._flags = old;
      if (!queued) this.queued.delete("flags");
    });
    this._flags = next;
    this.queued.add("flags");
  }
  get velocity() {
    this.system._ensureParticlesSynced();
    this.check();
    return { ...this._velocity };
  }
  set velocity(v) {
    this.system._ensureParticlesSynced();
    this.check();
    const next = { x: f322(v.x, "velocity.x"), y: f322(v.y, "velocity.y") }, old = this._velocity, queued = this.queued.has("velocity");
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_SET_VELOCITY, this.handle, "particle_set_velocity", { value: vecBytes(next) }), () => {
      this._velocity = old;
      if (!queued) this.queued.delete("velocity");
    });
    this._velocity = next;
    this.queued.add("velocity");
  }
  get color() {
    this.system._ensureParticlesSynced();
    this.check();
    return [...this._color];
  }
  set color(v) {
    this.system._ensureParticlesSynced();
    this.check();
    const next = rgba(v), old = this._color, queued = this.queued.has("color");
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_SET_COLOR, this.handle, "particle_set_color", { value: next }), () => {
      this._color = old;
      if (!queued) this.queued.delete("color");
    });
    this._color = [...v];
    this.queued.add("color");
  }
  get lifetime() {
    this.system._ensureParticlesSynced();
    this.check();
    return this._lifetime;
  }
  set lifetime(v) {
    this.system._ensureParticlesSynced();
    this.check();
    f322(v, "lifetime");
    const old = this._lifetime, queued = this.queued.has("lifetime");
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_SET_LIFETIME, this.handle, "particle_set_lifetime", { value: v }), () => {
      this._lifetime = old;
      if (!queued) this.queued.delete("lifetime");
    });
    this._lifetime = v;
    this.queued.add("lifetime");
  }
  setPhase(phaseId) {
    this.check();
    const ph = u322(phaseId, "phaseId");
    if (ph >= PARTICLE_MAX_PHASES) throw new RangeError(`phaseId must be in [0, ${PARTICLE_MAX_PHASES - 1}]`);
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_SET_PHASE, this.handle, "particle_set_phase", { phase_id: ph }));
  }
  destroy() {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.PARTICLE_DESTROY, this.handle, "particle_destroy", {}), () => {
      this.alive = true;
      this.system._undoParticleDestroy(this);
    });
    this.system._markParticleDestroy(this);
    this.invalidate();
  }
  invalidate() {
    super.invalidate();
    this.system._forgetParticle(this);
  }
};
var ParticleGroupImpl = class extends BaseObject {
  constructor(world, handle, system, userData, groupFlags = 0, pendingCreate = true) {
    super(world, handle);
    this.system = system;
    this._flags = groupFlags;
    this.userData = userData;
    this.pendingCreate = pendingCreate;
  }
  _flags;
  queued = /* @__PURE__ */ new Set();
  pendingCreate;
  userData;
  get alive() {
    if (this._alive && !this.pendingCreate) this.system._ensureGroupsSynced();
    return this._alive;
  }
  set alive(v) {
    this._alive = v;
  }
  get flags() {
    this.system._ensureGroupsSynced();
    this.check();
    return this._flags;
  }
  set flags(v) {
    this.system._ensureGroupsSynced();
    this.check();
    const next = maskedFlags(v, 7, "group flags"), old = this._flags, queued = this.queued.has("flags");
    this.world._push(record(PARTICLE_OPCODE.GROUP_SET_FLAGS, this.handle, "group_set_flags", { value: next }), () => {
      this._flags = old;
      if (!queued) this.queued.delete("flags");
    });
    this._flags = next;
    this.queued.add("flags");
  }
  _updateFlags(flags) {
    if (!this.queued.has("flags")) this._flags = flags;
  }
  _commandsCommitted() {
    this.pendingCreate = false;
    this.queued.clear();
  }
  _isPendingCreate() {
    return this.pendingCreate;
  }
  applyForce(force) {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.GROUP_APPLY_FORCE, this.handle, "group_apply_force", { value: vecBytes(force) }));
  }
  applyLinearImpulse(impulse) {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.GROUP_APPLY_IMPULSE, this.handle, "group_apply_impulse", { value: vecBytes(impulse) }));
  }
  setPhase(phaseId, applyPhaseColor = true) {
    this.check();
    const ph = u322(phaseId, "phaseId");
    if (ph >= PARTICLE_MAX_PHASES) throw new RangeError(`phaseId must be in [0, ${PARTICLE_MAX_PHASES - 1}]`);
    this.world._push(record(PARTICLE_OPCODE.GROUP_SET_PHASE, this.handle, "group_set_phase", { phase_id: ph, apply_phase_color: bool(applyPhaseColor) }));
  }
  destroy() {
    this.check();
    this.world._push(record(PARTICLE_OPCODE.GROUP_DESTROY, this.handle, "group_destroy", {}), () => {
      this.alive = true;
      this.system._undoGroupDestroy(this);
    });
    this.system._markGroupDestroy(this);
    this.invalidate();
  }
  invalidate() {
    super.invalidate();
    this.system._forgetGroup(this);
  }
};
function handleArray(handle) {
  return new Uint32Array([handle.world, handle.type, handle.slot, handle.generation]);
}
function encodeShape(shape) {
  if (!shape) throw new TypeError("particle group requires exactly one shape or positions list");
  if (shape.kind === "positions" || shape.kind === "polygon") {
    const points = shape.points;
    const min = shape.kind === "polygon" ? 3 : 1, max = shape.kind === "polygon" ? 8 : 65535;
    if (!Array.isArray(points) || points.length < min || points.length > max) throw new RangeError("particle point count is outside supported bounds");
    if (shape.kind === "polygon" && !isConvexPolygon(points)) throw new RangeError("particle polygon must be finite, nondegenerate, and convex");
    const bytes2 = new Uint8Array(points.length * 8), view2 = new DataView(bytes2.buffer);
    points.forEach((p, i) => {
      bounded(p.x, "point.x");
      bounded(p.y, "point.y");
      view2.setFloat32(i * 8, p.x, true);
      view2.setFloat32(i * 8 + 4, p.y, true);
    });
    return { kind: shape.kind === "positions" ? 0 : 3, count: points.length, bytes: bytes2 };
  }
  if (shape.kind === "circle") {
    const bytes2 = new Uint8Array(12), view2 = new DataView(bytes2.buffer), center = shape.center ?? { x: 0, y: 0 };
    const cx = bounded(center.x, "center.x"), cy = bounded(center.y, "center.y");
    if (f322(shape.radius, "radius") <= 0) throw new RangeError("particle radius must be positive");
    if (Math.abs(cx) + shape.radius > 1e7 || Math.abs(cy) + shape.radius > 1e7) throw new RangeError("circle exceeds the supported particle bounds");
    view2.setFloat32(0, cx, true);
    view2.setFloat32(4, cy, true);
    view2.setFloat32(8, shape.radius, true);
    return { kind: 1, count: 1, bytes: bytes2 };
  }
  const bytes = new Uint8Array(20), view = new DataView(bytes.buffer);
  const p1x = bounded(shape.p1.x, "p1.x"), p1y = bounded(shape.p1.y, "p1.y");
  const p2x = bounded(shape.p2.x, "p2.x"), p2y = bounded(shape.p2.y, "p2.y");
  if (f322(shape.radius, "radius") <= 0) throw new RangeError("particle radius must be positive");
  if (Math.abs(p1x) + shape.radius > 1e7 || Math.abs(p1y) + shape.radius > 1e7 || Math.abs(p2x) + shape.radius > 1e7 || Math.abs(p2y) + shape.radius > 1e7) throw new RangeError("capsule exceeds the supported particle bounds");
  view.setFloat32(0, p1x, true);
  view.setFloat32(4, p1y, true);
  view.setFloat32(8, p2x, true);
  view.setFloat32(12, p2y, true);
  view.setFloat32(16, shape.radius, true);
  return { kind: 2, count: 1, bytes };
}
function bounded(v, label) {
  f322(v, label);
  if (Math.abs(v) > 1e7) throw new RangeError(`${label} exceeds the supported particle bounds`);
  return v;
}
function isConvexPolygon(points) {
  const n = points.length;
  let orientation = 0;
  for (const point of points) {
    bounded(point.x, "polygon.x");
    bounded(point.y, "polygon.y");
  }
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    if (a.x === b.x && a.y === b.y) return false;
    let edgeOrientation = 0;
    for (let j = 0; j < n; j++) {
      if (j === i || j === (i + 1) % n) continue;
      const p = points[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const px = p.x - a.x, py = p.y - a.y;
      const value = cross(dx, dy, px, py);
      const tolerance = 1e-12 * Math.max(1, Math.abs(dx * py) + Math.abs(dy * px));
      if (Math.abs(value) <= tolerance) return false;
      const side = value > 0 ? 1 : -1;
      if (edgeOrientation && edgeOrientation !== side) return false;
      edgeOrientation = side;
    }
    if (orientation && orientation !== edgeOrientation) return false;
    orientation = edgeOrientation;
  }
  return orientation !== 0;
}
function solveHydroJetBallistics(input) {
  const g = Math.max(0.05, input.gravityMS2 ?? 9.81);
  const rhoRatio = Math.max(0.08, input.densityRatio ?? 1);
  const cv = Math.min(1, Math.max(0.05, input.dischargeCoeff ?? 0.96));
  const drop = input.elevationDropM ?? 0;
  let dirSignX = 1;
  let pitch = input.pitchRad ?? 0.44;
  if (input.pitchRad === void 0 && (input.dirX !== void 0 || input.dirY !== void 0)) {
    const dx = input.dirX ?? 1;
    const dy = input.dirY ?? 0;
    dirSignX = dx < 0 ? -1 : 1;
    pitch = Math.atan2(dy, Math.abs(dx));
  } else if ((input.dirX ?? 1) < 0) {
    dirSignX = -1;
  }
  pitch = Math.min(1.5, Math.max(-1.5, pitch));
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  let v0 = 6;
  let pKPa = 0;
  if ((input.pressureKPa ?? 0) > 0) {
    pKPa = input.pressureKPa;
    v0 = cv * Math.sqrt(2 * pKPa / rhoRatio);
  } else if ((input.targetRangeM ?? 0) > 1e-4 && cp > 1e-4) {
    const R = input.targetRangeM;
    const dropTerm = R * sp + drop * cp;
    if (dropTerm > 1e-5) {
      v0 = Math.sqrt(g * R * R / (2 * cp * dropTerm));
    }
    const vIdeal = v0 / cv;
    pKPa = 0.5 * rhoRatio * vIdeal * vIdeal;
  } else {
    const vIdeal = v0 / cv;
    pKPa = 0.5 * rhoRatio * vIdeal * vIdeal;
  }
  const vxAbs = v0 * cp;
  const vy0 = v0 * sp;
  const disc = vy0 * vy0 + 2 * g * drop;
  const tFlight = disc >= 0 ? Math.max(0, (vy0 + Math.sqrt(disc)) / g) : 0;
  const predictedRangeM = vxAbs * tFlight;
  const apexHeightM = vy0 > 0 ? vy0 * vy0 / (2 * g) : 0;
  const hydraulicHeadM = pKPa / (rhoRatio * g);
  return {
    exitSpeedMS: v0,
    vxMS: dirSignX * vxAbs,
    vyMS: vy0,
    pressureKPa: pKPa,
    hydraulicHeadM,
    predictedRangeM,
    apexHeightM,
    flightTimeSec: tFlight
  };
}
function createHydroStreamEmitterState() {
  return { accumSec: 0, row: 0 };
}
function stepHydroStreamEmitter(dt, state, opts, spawn) {
  const mode = opts.mode ?? "weir";
  const radiusM = Math.max(1e-3, opts.radiusM);
  let resolvedSpeed = opts.speedMS ?? (mode === "weir" ? 2.45 : 6);
  if ((opts.pressureKPa ?? 0) > 0 || (opts.targetRangeM ?? 0) > 0) {
    const sol = solveHydroJetBallistics({
      pressureKPa: opts.pressureKPa,
      targetRangeM: opts.targetRangeM,
      elevationDropM: opts.elevationDropM,
      dirX: opts.dirX,
      dirY: opts.dirY,
      gravityMS2: opts.gravityMS2,
      densityRatio: opts.densityRatio
    });
    resolvedSpeed = sol.exitSpeedMS;
  }
  const speedMS = Math.max(0.05, resolvedSpeed);
  const lanes = Math.max(1, Math.round(opts.lanes ?? 3));
  const strideRatio = opts.strideRatio ?? (mode === "weir" ? 1.96 : 1.6);
  const staggerRatio = opts.staggerRatio ?? 0.46;
  const spreadRad = Math.min(0.75, Math.max(0, opts.spreadRad ?? 0));
  const dM = radiusM * strideRatio;
  const dtRow = Math.max(1e-3, dM / speedMS);
  const dLen = Math.hypot(opts.dirX, opts.dirY) || 1;
  const tx = opts.dirX / dLen;
  const ty = opts.dirY / dLen;
  const nx = -ty;
  const ny = tx;
  const flags = opts.flags ?? 1 << 7 | 1 << 5;
  const maxRows = Math.max(1, opts.maxRowsPerFrame ?? 8);
  const halfSpan = 0.5 * (lanes - 1);
  state.accumSec += Math.max(0, dt);
  let emitted = 0;
  let guard = 0;
  while (state.accumSec >= dtRow && guard < maxRows) {
    state.accumSec -= dtRow;
    state.row++;
    guard++;
    const tauM = state.accumSec * speedMS;
    const stagger = (state.row & 1) !== 0 ? staggerRatio * dM : 0;
    for (let k = 0; k < lanes; k++) {
      const lat = (k - halfSpan) * dM + stagger;
      const x = opts.x + tx * tauM + nx * lat;
      const y = opts.y + ty * tauM + ny * lat;
      let vx = tx * speedMS;
      let vy = ty * speedMS;
      if (spreadRad > 0) {
        const uLat = halfSpan > 0 ? (k - halfSpan) / halfSpan : 0;
        const h = Math.sin((state.row * 13 + k * 37) * 12.9898) * 43758.5453;
        const rnd = (h - Math.floor(h)) * 2 - 1;
        const ang = (uLat * 0.78 + rnd * 0.32) * spreadRad;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const spd = speedMS * (1 - 0.035 * uLat * uLat + rnd * 0.25 * spreadRad);
        vx = (tx * ca - ty * sa) * spd;
        vy = (tx * sa + ty * ca) * spd;
      }
      spawn(x, y, vx, vy, flags, k, state.row);
      emitted++;
    }
  }
  return emitted;
}

// v2/gen/softbody_wire.ts
var SOFTBODY_OPCODE = {
  SOFTBODY_CREATE: 3072,
  SOFTBODY_DESTROY: 3073,
  SOFTBODY_PIN_CREATE: 3074,
  SOFTBODY_PIN_DESTROY: 3075,
  SOFTBODY_PIN_SET_TARGET: 3076,
  SOFTBODY_APPLY_IMPULSE: 3077,
  SOFTBODY_SET_VERTEX_INV_MASS: 3078,
  SOFTBODY_CUT_SEGMENT: 3079,
  SOFTBODY_EXCLUDE_RIGID_BODY: 3080,
  SOFTBODY_SET_NO_COLLIDE: 3081,
  SOFTBODY_WAKE: 3082,
  SOFTBODY_SET_MATERIAL_DEF: 3083,
  SOFTBODY_SET_BODY_MATERIAL: 3084,
  SOFTBODY_RESET_PLASTICITY: 3085,
  SOFTBODY_SET_REGION_FIBERS: 3086,
  SOFTBODY_SET_CHANNEL_ACTIVATION: 3087,
  SOFTBODY_SET_CHANNEL_CPG: 3088,
  SOFTBODY_SET_REGION_REST_SCALE: 3089,
  SOFTBODY_SET_REGION_MATERIAL: 3090,
  SOFTBODY_SET_HIT_EVENTS: 3091,
  SOFTBODY_SET_RESTITUTION: 3092
};
var SOFTBODY_HANDLE_TYPE = { "softbody": 7, "softbody_pin": 8 };
var SOFTBODY_FEATURE = { "continuum_softbody": 2 };
var SOFTBODY_LAYOUT = { "softbody_create": { "opcode": 3072, "fixedBytes": 140, "variableOffset": 140, "fields": [{ "name": "youngs_modulus", "type": "f32", "offset": 0, "size": 4 }, { "name": "poisson_ratio", "type": "f32", "offset": 4, "size": 4 }, { "name": "mu", "type": "f32", "offset": 8, "size": 4 }, { "name": "lambda", "type": "f32", "offset": 12, "size": 4 }, { "name": "density", "type": "f32", "offset": 16, "size": 4 }, { "name": "rayleigh_damping", "type": "f32", "offset": 20, "size": 4 }, { "name": "velocity_damping", "type": "f32", "offset": 24, "size": 4 }, { "name": "pressure_stiffness", "type": "f32", "offset": 28, "size": 4 }, { "name": "rest_area_scale", "type": "f32", "offset": 32, "size": 4 }, { "name": "friction", "type": "f32", "offset": 36, "size": 4 }, { "name": "proxy_spacing", "type": "f32", "offset": 40, "size": 4 }, { "name": "position_offset", "type": "vec2f32", "offset": 44, "size": 8 }, { "name": "initial_velocity", "type": "vec2f32", "offset": 52, "size": 8 }, { "name": "initial_angle", "type": "f32", "offset": 60, "size": 4 }, { "name": "substeps", "type": "u32", "offset": 64, "size": 4 }, { "name": "solver_iterations", "type": "u32", "offset": 68, "size": 4 }, { "name": "vertex_count", "type": "u32", "offset": 72, "size": 4 }, { "name": "triangle_count", "type": "u32", "offset": 76, "size": 4 }, { "name": "category_bits", "type": "u64", "offset": 80, "size": 8 }, { "name": "mask_bits", "type": "u64", "offset": 88, "size": 8 }, { "name": "group_index", "type": "i32", "offset": 96, "size": 4 }, { "name": "tear_stretch_threshold", "type": "f32", "offset": 100, "size": 4 }, { "name": "tear_consecutive_steps", "type": "u32", "offset": 104, "size": 4 }, { "name": "adhesion_strength", "type": "f32", "offset": 108, "size": 4 }, { "name": "default_material_id", "type": "u32", "offset": 112, "size": 4 }, { "name": "has_initial_positions", "type": "u32", "offset": 116, "size": 4 }, { "name": "has_initial_velocities", "type": "u32", "offset": 120, "size": 4 }, { "name": "has_triangle_materials", "type": "u32", "offset": 124, "size": 4 }, { "name": "hit_events_enabled", "type": "u32", "offset": 128, "size": 4 }, { "name": "hit_event_threshold", "type": "f32", "offset": 132, "size": 4 }, { "name": "restitution", "type": "f32", "offset": 136, "size": 4 }, { "name": "mesh_data", "type": "mesh_data", "offset": 140, "size": null }] }, "softbody_destroy": { "opcode": 3073, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "softbody_pin_create": { "opcode": 3074, "fixedBytes": 96, "variableOffset": null, "fields": [{ "name": "softbody", "type": "handle16", "offset": 0, "size": 16 }, { "name": "tri_idx", "type": "u32", "offset": 16, "size": 4 }, { "name": "w0", "type": "f32", "offset": 20, "size": 4 }, { "name": "w1", "type": "f32", "offset": 24, "size": 4 }, { "name": "w2", "type": "f32", "offset": 28, "size": 4 }, { "name": "target", "type": "vec2f32", "offset": 32, "size": 8 }, { "name": "compliance", "type": "f32", "offset": 40, "size": 4 }, { "name": "enable_target", "type": "u32", "offset": 44, "size": 4 }, { "name": "rigid_present", "type": "u32", "offset": 48, "size": 4 }, { "name": "rigid_body", "type": "handle16", "offset": 52, "size": 16 }, { "name": "local_anchor", "type": "vec2f32", "offset": 68, "size": 8 }, { "name": "collide_connected", "type": "u32", "offset": 76, "size": 4 }, { "name": "enable_rotation", "type": "u32", "offset": 80, "size": 4 }, { "name": "angular_compliance", "type": "f32", "offset": 84, "size": 4 }, { "name": "reference_angle", "type": "f32", "offset": 88, "size": 4 }, { "name": "has_reference_angle", "type": "u32", "offset": 92, "size": 4 }] }, "softbody_pin_destroy": { "opcode": 3075, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "softbody_pin_set_target": { "opcode": 3076, "fixedBytes": 12, "variableOffset": null, "fields": [{ "name": "target", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "enable_target", "type": "u32", "offset": 8, "size": 4 }] }, "softbody_apply_impulse": { "opcode": 3077, "fixedBytes": 24, "variableOffset": null, "fields": [{ "name": "tri_idx", "type": "u32", "offset": 0, "size": 4 }, { "name": "w0", "type": "f32", "offset": 4, "size": 4 }, { "name": "w1", "type": "f32", "offset": 8, "size": 4 }, { "name": "w2", "type": "f32", "offset": 12, "size": 4 }, { "name": "impulse", "type": "vec2f32", "offset": 16, "size": 8 }] }, "softbody_set_vertex_inv_mass": { "opcode": 3078, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "vertex_idx", "type": "u32", "offset": 0, "size": 4 }, { "name": "inv_mass", "type": "f32", "offset": 4, "size": 4 }] }, "softbody_cut_segment": { "opcode": 3079, "fixedBytes": 16, "variableOffset": null, "fields": [{ "name": "a", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "b", "type": "vec2f32", "offset": 8, "size": 8 }] }, "softbody_exclude_rigid_body": { "opcode": 3080, "fixedBytes": 20, "variableOffset": null, "fields": [{ "name": "rigid_body", "type": "handle16", "offset": 0, "size": 16 }, { "name": "exclude", "type": "u32", "offset": 16, "size": 4 }] }, "softbody_set_no_collide": { "opcode": 3081, "fixedBytes": 20, "variableOffset": null, "fields": [{ "name": "other_softbody", "type": "handle16", "offset": 0, "size": 16 }, { "name": "no_collide", "type": "u32", "offset": 16, "size": 4 }] }, "softbody_wake": { "opcode": 3082, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "softbody_set_material_def": { "opcode": 3083, "fixedBytes": 32, "variableOffset": null, "fields": [{ "name": "mat_id", "type": "u32", "offset": 0, "size": 4 }, { "name": "youngs_modulus", "type": "f32", "offset": 4, "size": 4 }, { "name": "poisson_ratio", "type": "f32", "offset": 8, "size": 4 }, { "name": "yield_strain", "type": "f32", "offset": 12, "size": 4 }, { "name": "creep_rate", "type": "f32", "offset": 16, "size": 4 }, { "name": "recovery_rate", "type": "f32", "offset": 20, "size": 4 }, { "name": "max_plastic_strain", "type": "f32", "offset": 24, "size": 4 }, { "name": "tear_stretch_threshold", "type": "f32", "offset": 28, "size": 4 }] }, "softbody_set_body_material": { "opcode": 3084, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "mat_id", "type": "u32", "offset": 0, "size": 4 }] }, "softbody_reset_plasticity": { "opcode": 3085, "fixedBytes": 0, "variableOffset": null, "fields": [] }, "softbody_set_region_fibers": { "opcode": 3086, "fixedBytes": 40, "variableOffset": null, "fields": [{ "name": "rest_min", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "rest_max", "type": "vec2f32", "offset": 8, "size": 8 }, { "name": "direction", "type": "vec2f32", "offset": 16, "size": 8 }, { "name": "stiffness", "type": "f32", "offset": 24, "size": 4 }, { "name": "max_contraction", "type": "f32", "offset": 28, "size": 4 }, { "name": "motor_channel", "type": "u32", "offset": 32, "size": 4 }, { "name": "passive_tension_only", "type": "u32", "offset": 36, "size": 4 }] }, "softbody_set_channel_activation": { "opcode": 3087, "fixedBytes": 12, "variableOffset": null, "fields": [{ "name": "channel", "type": "u32", "offset": 0, "size": 4 }, { "name": "activation", "type": "f32", "offset": 4, "size": 4 }, { "name": "max_slew_rate", "type": "f32", "offset": 8, "size": 4 }] }, "softbody_set_channel_cpg": { "opcode": 3088, "fixedBytes": 32, "variableOffset": null, "fields": [{ "name": "channel", "type": "u32", "offset": 0, "size": 4 }, { "name": "frequency_hz", "type": "f32", "offset": 4, "size": 4 }, { "name": "phase_rad", "type": "f32", "offset": 8, "size": 4 }, { "name": "amplitude", "type": "f32", "offset": 12, "size": 4 }, { "name": "bias", "type": "f32", "offset": 16, "size": 4 }, { "name": "min_output", "type": "f32", "offset": 20, "size": 4 }, { "name": "max_output", "type": "f32", "offset": 24, "size": 4 }, { "name": "enabled", "type": "u32", "offset": 28, "size": 4 }] }, "softbody_set_region_rest_scale": { "opcode": 3089, "fixedBytes": 36, "variableOffset": null, "fields": [{ "name": "rest_min", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "rest_max", "type": "vec2f32", "offset": 8, "size": 8 }, { "name": "axis", "type": "vec2f32", "offset": 16, "size": 8 }, { "name": "scale_along", "type": "f32", "offset": 24, "size": 4 }, { "name": "scale_across", "type": "f32", "offset": 28, "size": 4 }, { "name": "rate", "type": "f32", "offset": 32, "size": 4 }] }, "softbody_set_region_material": { "opcode": 3090, "fixedBytes": 20, "variableOffset": null, "fields": [{ "name": "rest_min", "type": "vec2f32", "offset": 0, "size": 8 }, { "name": "rest_max", "type": "vec2f32", "offset": 8, "size": 8 }, { "name": "mat_id", "type": "u32", "offset": 16, "size": 4 }] }, "softbody_set_hit_events": { "opcode": 3091, "fixedBytes": 8, "variableOffset": null, "fields": [{ "name": "enabled", "type": "u32", "offset": 0, "size": 4 }, { "name": "threshold", "type": "f32", "offset": 4, "size": 4 }] }, "softbody_set_restitution": { "opcode": 3092, "fixedBytes": 4, "variableOffset": null, "fields": [{ "name": "restitution", "type": "f32", "offset": 0, "size": 4 }] } };
var u323 = (value, label) => {
  if (!Number.isInteger(value) || value < 0 || value > 4294967295) throw new RangeError(`${label} must be uint32`);
};
function encodeSoftbodyPayload(name, values) {
  const layout = SOFTBODY_LAYOUT[name];
  let length = layout.fixedBytes;
  if (layout.variableOffset !== null) {
    const tail = values.mesh_data;
    if (!(tail instanceof Uint8Array)) throw new TypeError(`${name}.mesh_data must be Uint8Array`);
    length += tail.byteLength;
  }
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  const fields = layout.fields;
  for (const field of fields) {
    const value = values[field.name];
    if (field.type === "mesh_data" || field.type === "vec2f32" || field.type === "rgba8" || field.type === "handle16") {
      const expected = field.size ?? (field.type === "mesh_data" ? length - field.offset : 0);
      if (!(value instanceof Uint8Array) || field.type !== "mesh_data" && value.byteLength !== expected) throw new TypeError(`${name}.${field.name} must be ${expected} encoded bytes`);
      bytes.set(value, field.offset);
      continue;
    }
    if (typeof value !== "number" && typeof value !== "bigint") throw new TypeError(`${name}.${field.name} has the wrong wire type`);
    switch (field.type) {
      case "u32":
        u323(value, `${name}.${field.name}`);
        view.setUint32(field.offset, value, true);
        break;
      case "i32":
        if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) throw new RangeError(`${name}.${field.name} must be int32`);
        view.setInt32(field.offset, value, true);
        break;
      case "f32":
        if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value))) throw new RangeError(`${name}.${field.name} must be finite float32`);
        view.setFloat32(field.offset, value, true);
        break;
      case "u64":
        if (typeof value !== "bigint" || value < 0n || value > 0xffffffffffffffffn) throw new TypeError(`${name}.${field.name} must be bigint uint64`);
        view.setBigUint64(field.offset, value, true);
        break;
    }
  }
  return bytes;
}
function encodeSoftbodyRecord(opcode, handle, payload) {
  u323(opcode, "opcode");
  u323(handle.world, "world");
  u323(handle.type, "type");
  u323(handle.slot, "slot");
  u323(handle.generation, "generation");
  u323(payload.byteLength, "payload size");
  const bytes = new Uint8Array(24 + payload.byteLength);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, opcode, true);
  view.setUint32(4, handle.world, true);
  view.setUint32(8, handle.type, true);
  view.setUint32(12, handle.slot, true);
  view.setUint32(16, handle.generation, true);
  view.setUint32(20, payload.byteLength, true);
  bytes.set(payload, 24);
  return bytes;
}

// v2/packages/core/src/softbody.ts
var CONTINUUM_MAX_MATERIALS = 16;
var CONTINUUM_MAX_ACT_CHANNELS = 32;
var CONTINUUM_NO_CHANNEL = 255;
var f323 = (v, label) => {
  if (!Number.isFinite(v) || !Number.isFinite(Math.fround(v))) throw new RangeError(`${label} must be finite float32`);
  return v;
};
var u324 = (v, label) => {
  if (!Number.isInteger(v) || v < 0 || v > 4294967295) throw new RangeError(`${label} must be uint32`);
  return v;
};
var vecBytes2 = (v, label = "vector") => {
  f323(v.x, `${label}.x`);
  f323(v.y, `${label}.y`);
  const b = new Uint8Array(8), d = new DataView(b.buffer);
  d.setFloat32(0, v.x, true);
  d.setFloat32(4, v.y, true);
  return b;
};
var handleBytes2 = (h) => {
  const b = new Uint8Array(16), d = new DataView(b.buffer);
  d.setUint32(0, h.world, true);
  d.setUint32(4, h.type, true);
  d.setUint32(8, h.slot, true);
  d.setUint32(12, h.generation, true);
  return b;
};
var record2 = (op, h, name, values) => encodeSoftbodyRecord(op, h, encodeSoftbodyPayload(name, values));
function encodeContinuumCreatePayload(def) {
  let vertexCount = 0;
  let vFloat;
  if (def.vertices instanceof Float32Array) {
    if (def.vertices.length < 6 || (def.vertices.length & 1) !== 0) {
      throw new RangeError("vertices Float32Array must hold at least 3 (x, y) pairs");
    }
    vertexCount = def.vertices.length >>> 1;
    vFloat = def.vertices;
  } else {
    if (!Array.isArray(def.vertices) || def.vertices.length < 3) {
      throw new RangeError("continuum softbody requires at least 3 vertices");
    }
    vertexCount = def.vertices.length;
    vFloat = new Float32Array(vertexCount * 2);
    for (let i = 0; i < vertexCount; i++) {
      const pt = def.vertices[i];
      vFloat[i * 2] = f323(pt.x, "vertex.x");
      vFloat[i * 2 + 1] = f323(pt.y, "vertex.y");
    }
  }
  if (vertexCount > 16384) throw new RangeError("vertexCount exceeds 16384 limit");
  let triangleCount = 0;
  let tUint;
  if (def.triangles instanceof Uint32Array) {
    if (def.triangles.length < 3 || def.triangles.length % 3 !== 0) {
      throw new RangeError("triangles Uint32Array length must be a positive multiple of 3");
    }
    triangleCount = def.triangles.length / 3;
    tUint = def.triangles;
  } else {
    if (!Array.isArray(def.triangles) || def.triangles.length < 1) {
      throw new RangeError("continuum softbody requires at least 1 triangle");
    }
    triangleCount = def.triangles.length;
    tUint = new Uint32Array(triangleCount * 3);
    for (let t = 0; t < triangleCount; t++) {
      const tri = def.triangles[t];
      tUint[t * 3] = u324(tri[0], "tri[0]");
      tUint[t * 3 + 1] = u324(tri[1], "tri[1]");
      tUint[t * 3 + 2] = u324(tri[2], "tri[2]");
    }
  }
  if (triangleCount > 32768) throw new RangeError("triangleCount exceeds 32768 limit");
  let initPosF32 = null;
  if (def.initialPositions !== void 0) {
    if (def.initialPositions instanceof Float32Array) {
      if (def.initialPositions.length !== vertexCount * 2) throw new RangeError("initialPositions Float32Array length must equal vertexCount * 2");
      initPosF32 = def.initialPositions;
    } else {
      if (!Array.isArray(def.initialPositions) || def.initialPositions.length !== vertexCount) throw new RangeError("initialPositions length must equal vertexCount");
      initPosF32 = new Float32Array(vertexCount * 2);
      for (let i = 0; i < vertexCount; i++) {
        initPosF32[i * 2] = f323(def.initialPositions[i].x, "initialPositions.x");
        initPosF32[i * 2 + 1] = f323(def.initialPositions[i].y, "initialPositions.y");
      }
    }
    for (let i = 0; i < initPosF32.length; i++) f323(initPosF32[i], "initialPositions");
  }
  let initVelF32 = null;
  if (def.initialVelocities !== void 0) {
    if (def.initialVelocities instanceof Float32Array) {
      if (def.initialVelocities.length !== vertexCount * 2) throw new RangeError("initialVelocities Float32Array length must equal vertexCount * 2");
      initVelF32 = def.initialVelocities;
    } else {
      if (!Array.isArray(def.initialVelocities) || def.initialVelocities.length !== vertexCount) throw new RangeError("initialVelocities length must equal vertexCount");
      initVelF32 = new Float32Array(vertexCount * 2);
      for (let i = 0; i < vertexCount; i++) {
        initVelF32[i * 2] = f323(def.initialVelocities[i].x, "initialVelocities.x");
        initVelF32[i * 2 + 1] = f323(def.initialVelocities[i].y, "initialVelocities.y");
      }
    }
    for (let i = 0; i < initVelF32.length; i++) f323(initVelF32[i], "initialVelocities");
  }
  let triMatsU8 = null;
  if (def.triangleMaterials !== void 0) {
    if (def.triangleMaterials instanceof Uint8Array) {
      if (def.triangleMaterials.length !== triangleCount) throw new RangeError("triangleMaterials length must equal triangleCount");
      triMatsU8 = def.triangleMaterials;
    } else {
      if (!Array.isArray(def.triangleMaterials) || def.triangleMaterials.length !== triangleCount) throw new RangeError("triangleMaterials length must equal triangleCount");
      triMatsU8 = new Uint8Array(triangleCount);
      for (let i = 0; i < triangleCount; i++) {
        const m = u324(def.triangleMaterials[i], "triangleMaterials[i]");
        if (m >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`triangle materialId must be < ${CONTINUUM_MAX_MATERIALS}`);
        triMatsU8[i] = m;
      }
    }
    for (let i = 0; i < triMatsU8.length; i++) {
      if (triMatsU8[i] >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`triangle materialId must be < ${CONTINUUM_MAX_MATERIALS}`);
    }
  }
  const extraBytes = (initPosF32 ? vertexCount * 8 : 0) + (initVelF32 ? vertexCount * 8 : 0) + (triMatsU8 ? triangleCount : 0);
  const meshBytes = new Uint8Array(vertexCount * 8 + triangleCount * 12 + extraBytes);
  const view = new DataView(meshBytes.buffer);
  for (let i = 0; i < vertexCount * 2; i++) {
    const val = vFloat[i];
    if (!Number.isFinite(val) || Math.abs(val) > 1e7) throw new RangeError("vertex coordinate out of bounds");
    view.setFloat32(i * 4, val, true);
  }
  const tBase = vertexCount * 8;
  for (let t = 0; t < triangleCount; t++) {
    const i0 = tUint[t * 3], i1 = tUint[t * 3 + 1], i2 = tUint[t * 3 + 2];
    if (i0 >= vertexCount || i1 >= vertexCount || i2 >= vertexCount || i0 === i1 || i1 === i2 || i0 === i2) {
      throw new RangeError(`triangle ${t} contains invalid vertex index`);
    }
    const x0 = vFloat[i0 * 2], y0 = vFloat[i0 * 2 + 1];
    const x1 = vFloat[i1 * 2], y1 = vFloat[i1 * 2 + 1];
    const x2 = vFloat[i2 * 2], y2 = vFloat[i2 * 2 + 1];
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (!Number.isFinite(det) || Math.abs(det) <= 1e-10) {
      throw new RangeError(`triangle ${t} is degenerate in rest configuration`);
    }
    view.setUint32(tBase + t * 12, i0, true);
    view.setUint32(tBase + t * 12 + 4, i1, true);
    view.setUint32(tBase + t * 12 + 8, i2, true);
  }
  let tailOff = tBase + triangleCount * 12;
  if (initPosF32) {
    for (let i = 0; i < vertexCount * 2; i++) view.setFloat32(tailOff + i * 4, initPosF32[i], true);
    tailOff += vertexCount * 8;
  }
  if (initVelF32) {
    for (let i = 0; i < vertexCount * 2; i++) view.setFloat32(tailOff + i * 4, initVelF32[i], true);
    tailOff += vertexCount * 8;
  }
  if (triMatsU8) {
    meshBytes.set(triMatsU8, tailOff);
    tailOff += triangleCount;
  }
  const youngs = f323(def.youngsModulus ?? 45e3, "youngsModulus");
  const poisson = f323(def.poissonRatio ?? 0.43, "poissonRatio");
  const mu = f323(def.mu ?? 0, "mu");
  const lambda = f323(def.lambda ?? 0, "lambda");
  const density = f323(def.density ?? 200, "density");
  const rayleigh = f323(def.rayleighDamping ?? 2e-3, "rayleighDamping");
  const vdamp = f323(def.velocityDamping ?? 0.15, "velocityDamping");
  const pressure = f323(def.pressureStiffness ?? 25e3, "pressureStiffness");
  const areaScale = f323(def.restAreaScale ?? 1, "restAreaScale");
  const friction = f323(def.friction ?? 0.5, "friction");
  const restitution = f323(def.restitution ?? 0, "restitution");
  if (restitution < 0 || restitution > 1) throw new RangeError("restitution must be in [0, 1]");
  const proxySpacing = f323(def.proxySpacing ?? 0.06, "proxySpacing");
  const substeps = u324(def.substeps ?? 6, "substeps");
  const iters = u324(def.solverIterations ?? 1, "solverIterations");
  const baseFilter = normalizeFilter({
    category: def.category,
    mask: def.mask,
    group: def.group,
    categoryBits: def.categoryBits,
    maskBits: def.maskBits,
    groupIndex: def.groupIndex
  }, { category: 1n, mask: 0xffffffffffffffffn, group: 0 }, false);
  const nf = def.filter !== void 0 ? normalizeFilter(def.filter, baseFilter, true) : baseFilter;
  const categoryBits = nf.category;
  const maskBits = nf.mask;
  const groupIndex = nf.group;
  const tearStretchThreshold = f323(def.tearStretchThreshold ?? 0, "tearStretchThreshold");
  const tearConsecutiveSteps = u324(def.tearConsecutiveSteps ?? 0, "tearConsecutiveSteps");
  const adhesionStrength = f323(def.adhesionStrength ?? 0, "adhesionStrength");
  const defaultMaterialId = u324(def.defaultMaterialId ?? 0, "defaultMaterialId");
  if (defaultMaterialId >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`defaultMaterialId must be < ${CONTINUUM_MAX_MATERIALS}`);
  const hitEventThreshold = f323(def.hitEventThreshold ?? 0.5, "hitEventThreshold");
  if (hitEventThreshold < 0) throw new RangeError("hitEventThreshold must be >= 0");
  if (density <= 0 || areaScale <= 0 || friction < 0 || proxySpacing <= 1e-4 || rayleigh < 0 || vdamp < 0 || pressure < 0 || tearStretchThreshold < 0 || adhesionStrength < 0) {
    throw new RangeError("invalid continuum material parameter");
  }
  if (mu <= 0 && youngs <= 0) throw new RangeError("either youngsModulus or mu must be positive");
  if (poisson < 0 || poisson >= 0.499) throw new RangeError("poissonRatio must be in [0, 0.499)");
  if (substeps > 64 || iters > 32) throw new RangeError("substeps/solverIterations out of bounds");
  const payload = encodeSoftbodyPayload("softbody_create", {
    youngs_modulus: youngs,
    poisson_ratio: poisson,
    mu,
    lambda,
    density,
    rayleigh_damping: rayleigh,
    velocity_damping: vdamp,
    pressure_stiffness: pressure,
    rest_area_scale: areaScale,
    friction,
    proxy_spacing: proxySpacing,
    position_offset: vecBytes2(def.positionOffset ?? { x: 0, y: 0 }, "positionOffset"),
    initial_velocity: vecBytes2(def.initialVelocity ?? { x: 0, y: 0 }, "initialVelocity"),
    initial_angle: f323(def.initialAngle ?? 0, "initialAngle"),
    substeps,
    solver_iterations: iters,
    vertex_count: vertexCount,
    triangle_count: triangleCount,
    category_bits: categoryBits,
    mask_bits: maskBits,
    group_index: groupIndex,
    tear_stretch_threshold: tearStretchThreshold,
    tear_consecutive_steps: tearConsecutiveSteps,
    adhesion_strength: adhesionStrength,
    default_material_id: defaultMaterialId,
    has_initial_positions: initPosF32 ? 1 : 0,
    has_initial_velocities: initVelF32 ? 1 : 0,
    has_triangle_materials: triMatsU8 ? 1 : 0,
    hit_events_enabled: def.hitEvents ? 1 : 0,
    hit_event_threshold: hitEventThreshold,
    restitution,
    mesh_data: meshBytes
  });
  return { payload, vertexCount, triangleCount };
}
function encodeContinuumCreateRecord(handle, def) {
  const { payload, vertexCount, triangleCount } = encodeContinuumCreatePayload(def);
  return {
    bytes: encodeSoftbodyRecord(SOFTBODY_OPCODE.SOFTBODY_CREATE, handle, payload),
    vertexCount,
    triangleCount
  };
}
function encodeContinuumMaterialDefRecord(handle, materialId, def) {
  const matId = u324(materialId, "materialId");
  if (matId >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`materialId must be in [0, ${CONTINUUM_MAX_MATERIALS - 1}]`);
  const youngs = f323(def.youngsModulus ?? 0, "youngsModulus");
  const poisson = f323(def.poissonRatio ?? 0.42, "poissonRatio");
  const yieldStrain = f323(def.yieldStrain ?? 0, "yieldStrain");
  const creepRate = f323(def.creepRate ?? 0, "creepRate");
  const recoveryRate = f323(def.recoveryRate ?? 0, "recoveryRate");
  const maxPlastic = f323(def.maxPlasticStrain ?? 0.85, "maxPlasticStrain");
  const tearStretch = f323(def.tearStretchThreshold ?? 0, "tearStretchThreshold");
  if (youngs < 0 || poisson < 0 || poisson >= 0.499 || yieldStrain < 0 || creepRate < 0 || recoveryRate < 0 || maxPlastic < 0 || tearStretch < 0) {
    throw new RangeError("invalid ContinuumMaterialDef parameter");
  }
  return record2(SOFTBODY_OPCODE.SOFTBODY_SET_MATERIAL_DEF, handle, "softbody_set_material_def", {
    mat_id: matId,
    youngs_modulus: youngs,
    poisson_ratio: poisson,
    yield_strain: yieldStrain,
    creep_rate: creepRate,
    recovery_rate: recoveryRate,
    max_plastic_strain: maxPlastic,
    tear_stretch_threshold: tearStretch
  });
}
function encodeContinuumChannelActivationRecord(handle, channel, activation, maxSlewRate = -1) {
  const ch = u324(channel, "channel");
  if (ch >= CONTINUUM_MAX_ACT_CHANNELS) throw new RangeError(`channel must be in [0, ${CONTINUUM_MAX_ACT_CHANNELS - 1}]`);
  return record2(SOFTBODY_OPCODE.SOFTBODY_SET_CHANNEL_ACTIVATION, handle, "softbody_set_channel_activation", {
    channel: ch,
    activation: f323(activation, "activation"),
    max_slew_rate: f323(maxSlewRate, "maxSlewRate")
  });
}
function encodeContinuumChannelCpgRecord(handle, channel, def) {
  const ch = u324(channel, "channel");
  if (ch >= CONTINUUM_MAX_ACT_CHANNELS) throw new RangeError(`channel must be in [0, ${CONTINUUM_MAX_ACT_CHANNELS - 1}]`);
  const freq = f323(def.frequencyHz, "frequencyHz");
  const phase = f323(def.phaseRad ?? 0, "phaseRad");
  const amp = f323(def.amplitude ?? 0.5, "amplitude");
  const bias = f323(def.bias ?? 0.5, "bias");
  const minOut = f323(def.minOutput ?? 0, "minOutput");
  const maxOut = f323(def.maxOutput ?? 1, "maxOutput");
  if (freq < 0 || amp < 0 || minOut > maxOut) throw new RangeError("invalid ContinuumChannelCpgDef parameter");
  return record2(SOFTBODY_OPCODE.SOFTBODY_SET_CHANNEL_CPG, handle, "softbody_set_channel_cpg", {
    channel: ch,
    frequency_hz: freq,
    phase_rad: phase,
    amplitude: amp,
    bias,
    min_output: minOut,
    max_output: maxOut,
    enabled: def.enabled === false ? 0 : 1
  });
}
var ContinuumSoftBodyImpl = class _ContinuumSoftBodyImpl extends BaseObject {
  userData;
  handleArr;
  pins = /* @__PURE__ */ new Map();
  pendingCreate = true;
  _initialVertexCount;
  _initialTriangleCount;
  _restitution;
  constructor(world, handle, vertexCount, triangleCount, userData, restitution = 0) {
    super(world, handle);
    this._initialVertexCount = vertexCount;
    this._initialTriangleCount = triangleCount;
    this._restitution = restitution;
    this.userData = userData;
    this.handleArr = new Uint32Array([handle.world, handle.type, handle.slot, handle.generation]);
  }
  get initialVertexCount() {
    this.check();
    return this._initialVertexCount;
  }
  get initialTriangleCount() {
    this.check();
    return this._initialTriangleCount;
  }
  get restitution() {
    this.check();
    return this._restitution;
  }
  setRestitution(restitution) {
    this.check();
    const r = f323(restitution, "restitution");
    if (r < 0 || r > 1) throw new RangeError("restitution must be in [0, 1]");
    const prev = this._restitution;
    this._restitution = r;
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_RESTITUTION, this.handle, "softbody_set_restitution", {
      restitution: r
    }), () => {
      this._restitution = prev;
    });
  }
  createPin(def) {
    this.check();
    const triIdx = u324(def.triangleIndex, "triangleIndex");
    const maxTris = this.pendingCreate ? this._initialTriangleCount : this.metrics().triangleCount;
    if (triIdx >= maxTris) throw new RangeError(`triangleIndex ${triIdx} >= ${maxTris}`);
    const bary = def.barycentric ?? [1 / 3, 1 / 3, 1 / 3];
    const w0 = f323(bary[0], "w0"), w1 = f323(bary[1], "w1"), w2 = f323(bary[2], "w2");
    if (Math.abs(w0 + w1 + w2 - 1) > 1e-3) throw new RangeError("barycentric weights must sum to 1");
    const compliance = f323(def.compliance ?? 0, "compliance");
    if (compliance < 0) throw new RangeError("compliance must be nonnegative");
    const angularCompliance = f323(def.angularCompliance ?? 0, "angularCompliance");
    if (angularCompliance < 0) throw new RangeError("angularCompliance must be nonnegative");
    const hasReferenceAngle = def.referenceAngle !== void 0;
    const referenceAngle = hasReferenceAngle ? f323(def.referenceAngle, "referenceAngle") : 0;
    const rigid = def.rigidBody;
    if (rigid && rigid.world !== this.world) throw new TypeError("rigidBody belongs to a different world");
    const zeroHandle = { world: 0, type: 0, slot: 0, generation: 0 };
    const payload = encodeSoftbodyPayload("softbody_pin_create", {
      softbody: handleBytes2(this.handle),
      tri_idx: triIdx,
      w0,
      w1,
      w2,
      target: vecBytes2(def.target ?? { x: 0, y: 0 }, "target"),
      compliance,
      enable_target: def.enabled === false ? 0 : 1,
      rigid_present: rigid ? 1 : 0,
      rigid_body: handleBytes2(rigid ? rigid.handle : zeroHandle),
      local_anchor: vecBytes2(def.localAnchor ?? { x: 0, y: 0 }, "localAnchor"),
      collide_connected: def.collideConnected ? 1 : 0,
      enable_rotation: def.enableRotation ? 1 : 0,
      angular_compliance: angularCompliance,
      reference_angle: referenceAngle,
      has_reference_angle: hasReferenceAngle ? 1 : 0
    });
    const h = this.world._reserve(SOFTBODY_HANDLE_TYPE.softbody_pin);
    const bytes = encodeSoftbodyRecord(SOFTBODY_OPCODE.SOFTBODY_PIN_CREATE, h, payload);
    const pin = new ContinuumSoftBodyPinImpl(this.world, h, this, def.userData);
    this.pins.set(key(h), pin);
    this.world._push(bytes, void 0, pin);
    return pin;
  }
  addExcludedRigidBody(body) {
    this.check();
    if (body.world !== this.world) throw new TypeError("rigidBody belongs to a different world");
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_EXCLUDE_RIGID_BODY, this.handle, "softbody_exclude_rigid_body", {
      rigid_body: handleBytes2(body.handle),
      exclude: 1
    }));
  }
  removeExcludedRigidBody(body) {
    this.check();
    if (body.world !== this.world) throw new TypeError("rigidBody belongs to a different world");
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_EXCLUDE_RIGID_BODY, this.handle, "softbody_exclude_rigid_body", {
      rigid_body: handleBytes2(body.handle),
      exclude: 0
    }));
  }
  setNoCollide(other, noCollide = true) {
    this.check();
    if (other.world !== this.world) throw new TypeError("other softBody belongs to a different world");
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_NO_COLLIDE, this.handle, "softbody_set_no_collide", {
      other_softbody: handleBytes2(other.handle),
      no_collide: noCollide ? 1 : 0
    }));
  }
  wake() {
    this.check();
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_WAKE, this.handle, "softbody_wake", {}));
  }
  applyAnchorImpulse(triangleIndex, barycentric, impulse) {
    this.check();
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_APPLY_IMPULSE, this.handle, "softbody_apply_impulse", {
      tri_idx: u324(triangleIndex, "triangleIndex"),
      w0: f323(barycentric[0], "w0"),
      w1: f323(barycentric[1], "w1"),
      w2: f323(barycentric[2], "w2"),
      impulse: vecBytes2(impulse, "impulse")
    }));
  }
  setVertexInvMass(vertexIndex, invMass) {
    this.check();
    const im = f323(invMass, "invMass");
    if (im < 0) throw new RangeError("invMass must be nonnegative");
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_VERTEX_INV_MASS, this.handle, "softbody_set_vertex_inv_mass", {
      vertex_idx: u324(vertexIndex, "vertexIndex"),
      inv_mass: im
    }));
  }
  setMaterial(materialId) {
    this.check();
    const matId = u324(materialId, "materialId");
    if (matId >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`materialId must be in [0, ${CONTINUUM_MAX_MATERIALS - 1}]`);
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_BODY_MATERIAL, this.handle, "softbody_set_body_material", {
      mat_id: matId
    }));
  }
  resetPlasticity() {
    this.check();
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_RESET_PLASTICITY, this.handle, "softbody_reset_plasticity", {}));
  }
  setRegionFibers(def) {
    this.check();
    const stiff = f323(def.stiffness, "stiffness");
    const maxC = f323(def.maxContraction ?? 0.3, "maxContraction");
    const ch = u324(def.motorChannel ?? CONTINUUM_NO_CHANNEL, "motorChannel");
    if (stiff < 0 || maxC < 0 || maxC > 0.9) throw new RangeError("invalid fiber stiffness or maxContraction (expected [0, 0.9])");
    if (ch >= CONTINUUM_MAX_ACT_CHANNELS && ch !== CONTINUUM_NO_CHANNEL) {
      throw new RangeError("motorChannel must be in [0, 31] or CONTINUUM_NO_CHANNEL");
    }
    if (stiff > 0 && def.direction.x * def.direction.x + def.direction.y * def.direction.y <= 1e-12) {
      throw new RangeError("fiber direction must be nonzero when stiffness > 0");
    }
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_REGION_FIBERS, this.handle, "softbody_set_region_fibers", {
      rest_min: vecBytes2(def.restMin, "restMin"),
      rest_max: vecBytes2(def.restMax, "restMax"),
      direction: vecBytes2(def.direction, "direction"),
      stiffness: stiff,
      max_contraction: maxC,
      motor_channel: ch,
      passive_tension_only: def.passiveTensionOnly ? 1 : 0
    }));
  }
  setRegionRestScale(def) {
    this.check();
    const scaleAlong = f323(def.scaleAlong ?? 1, "scaleAlong");
    const scaleAcross = f323(def.scaleAcross ?? 1, "scaleAcross");
    const rate = f323(def.rate ?? 0, "rate");
    if (scaleAlong <= 0 || scaleAcross <= 0 || rate < 0) {
      throw new RangeError("scaleAlong/scaleAcross must be > 0 and rate >= 0");
    }
    if (def.axis.x * def.axis.x + def.axis.y * def.axis.y <= 1e-12) {
      throw new RangeError("rest scale axis must be nonzero");
    }
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_REGION_REST_SCALE, this.handle, "softbody_set_region_rest_scale", {
      rest_min: vecBytes2(def.restMin, "restMin"),
      rest_max: vecBytes2(def.restMax, "restMax"),
      axis: vecBytes2(def.axis, "axis"),
      scale_along: scaleAlong,
      scale_across: scaleAcross,
      rate
    }));
  }
  setRegionMaterial(def) {
    this.check();
    const matId = u324(def.materialId, "materialId");
    if (matId >= CONTINUUM_MAX_MATERIALS) throw new RangeError(`materialId must be in [0, ${CONTINUUM_MAX_MATERIALS - 1}]`);
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_REGION_MATERIAL, this.handle, "softbody_set_region_material", {
      rest_min: vecBytes2(def.restMin, "restMin"),
      rest_max: vecBytes2(def.restMax, "restMax"),
      mat_id: matId
    }));
  }
  setHitEvents(enabled, threshold = 0.5) {
    this.check();
    const th = f323(threshold, "threshold");
    if (th < 0) throw new RangeError("hitEventThreshold must be >= 0");
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_SET_HIT_EVENTS, this.handle, "softbody_set_hit_events", {
      enabled: enabled ? 1 : 0,
      threshold: th
    }));
  }
  triangleMaterials() {
    this.check();
    if (this.pendingCreate || this.world.commands.length > 0) this.world.flush();
    if (!this.world.backend.softbodyTriangleMaterials) return new Uint8Array(0);
    return this.world.backend.softbodyTriangleMaterials(this.world.native, this.handleArr);
  }
  weld(other, options = {}) {
    this.check();
    other.check();
    if (other.world !== this.world) throw new TypeError("other softBody belongs to a different world");
    if (other === this) throw new RangeError("cannot weld a softbody onto itself");
    const maxDistance = f323(options.maxDistance ?? 0.08, "maxDistance");
    if (maxDistance <= 0) throw new RangeError("maxDistance must be > 0");
    if (this.pendingCreate || other.pendingCreate || this.world.commands.length > 0) {
      this.world.flush();
    }
    if (!this.world.backend.softbodyWeld) {
      throw new UnsupportedFeatureError("continuum softbody weld");
    }
    const batch = this.world.backend.softbodyWeld(this.world.native, this.handleArr, other.handleArr, maxDistance, other.pins.size);
    const migratedPins = [];
    if (batch.weldedEdges > 0) {
      const migCount = batch.migratedPinHandles.length >>> 2;
      for (let i = 0; i < migCount; i++) {
        const ph = handleFrom(batch.migratedPinHandles.subarray(i * 4, i * 4 + 4));
        const pk = key(ph);
        const pin = other.pins.get(pk);
        if (pin) {
          other.pins.delete(pk);
          this._restorePin(pin);
          pin._setSoftBody(this);
          migratedPins.push(pin);
        }
      }
      other.invalidate();
      const res = {
        weldedVertices: batch.weldedVertices,
        weldedEdges: batch.weldedEdges,
        migratedPins,
        vertexMap: batch.vertexMap,
        triangleMap: batch.triangleMap
      };
      this.world.events._emitSoftBodyWeld(this, other, res);
      return res;
    }
    return {
      weldedVertices: batch.weldedVertices,
      weldedEdges: batch.weldedEdges,
      migratedPins,
      vertexMap: batch.vertexMap,
      triangleMap: batch.triangleMap
    };
  }
  _applyCutBatch(batch) {
    const childBodies = [];
    const childByKey = /* @__PURE__ */ new Map();
    const childCount = batch.childHandles.length >>> 2;
    for (let i = 0; i < childCount; i++) {
      const ch = handleFrom(batch.childHandles.subarray(i * 4, i * 4 + 4));
      const child = new _ContinuumSoftBodyImpl(this.world, ch, 0, 0, this.userData, this._restitution);
      child._commandsCommitted();
      this.world._registerSoftBody(child);
      childBodies.push(child);
      childByKey.set(key(ch), child);
    }
    const migratedPins = [];
    const selfKey = key(this.handle);
    const migCount = batch.migratedPinHandles.length >>> 2;
    for (let i = 0; i < migCount; i++) {
      const ph = handleFrom(batch.migratedPinHandles.subarray(i * 4, i * 4 + 4));
      const pk = key(ph);
      const pin = this.pins.get(pk);
      if (!pin) continue;
      const oh = handleFrom(batch.migratedPinOwners.subarray(i * 4, i * 4 + 4));
      const ok = key(oh);
      if (ok !== selfKey) {
        const newOwner = childByKey.get(ok);
        if (newOwner) {
          this.pins.delete(pk);
          newOwner._restorePin(pin);
          pin._setSoftBody(newOwner);
        }
      }
      migratedPins.push(pin);
    }
    const detachedPins = [];
    const detCount = batch.detachedPinHandles.length >>> 2;
    for (let i = 0; i < detCount; i++) {
      const ph = handleFrom(batch.detachedPinHandles.subarray(i * 4, i * 4 + 4));
      const pin = this.pins.get(key(ph));
      if (pin) {
        pin.invalidate();
        detachedPins.push(pin);
      }
    }
    const resolveMap = (bodies, indices) => {
      if (!bodies || !indices) return [];
      const n = Math.min(bodies.length, indices.length);
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        const bIdx = bodies[i], idx = indices[i];
        if (bIdx === 4294967295 || idx === 4294967295) {
          out[i] = null;
        } else if (bIdx === 0) {
          out[i] = { body: this, index: idx };
        } else {
          const child = childBodies[bIdx - 1];
          out[i] = child ? { body: child, index: idx } : null;
        }
      }
      return out;
    };
    return {
      createdSplits: batch.createdSplits,
      childBodies,
      migratedPins,
      detachedPins,
      vertexMap: resolveMap(batch.vertexMapBodies, batch.vertexMapIndices),
      triangleMap: resolveMap(batch.triangleMapBodies, batch.triangleMapIndices)
    };
  }
  cutSegment(a, b) {
    this.check();
    f323(a.x, "a.x");
    f323(a.y, "a.y");
    f323(b.x, "b.x");
    f323(b.y, "b.y");
    if (this.pendingCreate || this.world.commands.length > 0) {
      this.world.flush();
    }
    if (this.world.backend.softbodyCutSegment) {
      const batch = this.world.backend.softbodyCutSegment(this.world.native, this.handleArr, a.x, a.y, b.x, b.y, this.pins.size);
      return this._applyCutBatch(batch);
    }
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_CUT_SEGMENT, this.handle, "softbody_cut_segment", {
      a: vecBytes2(a, "a"),
      b: vecBytes2(b, "b")
    }));
    return { createdSplits: 0, childBodies: [], migratedPins: [], detachedPins: [], vertexMap: [], triangleMap: [] };
  }
  /** Zero-copy WASM view per ContinuumSoftBody instance; valid until the next meshView() call on THIS softbody, body/world destruction, or WASM heap growth. */
  meshView() {
    this.check();
    if (this.pendingCreate) {
      return { vertexCount: 0, positions: new Float32Array(0), velocities: new Float32Array(0) };
    }
    if (this.world.backend.softbodyMeshView) {
      return this.world.backend.softbodyMeshView(this.world.native, this.handleArr);
    }
    return this.meshSnapshot();
  }
  meshSnapshot() {
    this.check();
    if (this.pendingCreate) {
      return { vertexCount: 0, positions: new Float32Array(0), velocities: new Float32Array(0) };
    }
    if (!this.world.backend.softbodyMeshSnapshot) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    return this.world.backend.softbodyMeshSnapshot(this.world.native, this.handleArr);
  }
  triangles() {
    this.check();
    if (this.pendingCreate) return new Uint32Array(0);
    if (!this.world.backend.softbodyTriangles) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    return this.world.backend.softbodyTriangles(this.world.native, this.handleArr);
  }
  metrics() {
    this.check();
    if (this.pendingCreate) {
      return {
        vertexCount: this._initialVertexCount,
        triangleCount: this._initialTriangleCount,
        boundaryEdgeCount: 0,
        simdBackendId: 0,
        restArea: 0,
        currentArea: 0,
        minDetF: 1,
        totalEnergy: 0,
        momentumX: 0,
        momentumY: 0,
        awake: true
      };
    }
    if (!this.world.backend.softbodyMetrics) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    return this.world.backend.softbodyMetrics(this.world.native, this.handleArr);
  }
  triangleEnergy() {
    this.check();
    if (this.pendingCreate) {
      return { triangleCount: 0, energyDensity: new Float32Array(0), plasticStrain: new Float32Array(0) };
    }
    if (!this.world.backend.softbodyTriangleEnergy) {
      throw new UnsupportedFeatureError("continuum softbody triangle energy");
    }
    return this.world.backend.softbodyTriangleEnergy(this.world.native, this.handleArr);
  }
  _commandsCommitted() {
    this.pendingCreate = false;
  }
  _forgetPin(pin) {
    this.pins.delete(key(pin.handle));
  }
  _restorePin(pin) {
    this.pins.set(key(pin.handle), pin);
  }
  destroy() {
    this.check();
    const children = Array.from(this.pins.values());
    const wasAlive = children.map((x) => x._isAliveRaw());
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_DESTROY, this.handle, "softbody_destroy", {}), () => {
      this.alive = true;
      this.world._registerSoftBody(this);
      children.forEach((x, i) => {
        x.alive = wasAlive[i];
        this._restorePin(x);
      });
    });
    this.invalidate();
  }
  rayCast(origin, translation) {
    this.check();
    const ox = f323(origin.x, "origin.x"), oy = f323(origin.y, "origin.y");
    const tx = f323(translation.x, "translation.x"), ty = f323(translation.y, "translation.y");
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 0, ox, oy, tx, ty, null, this.handleArr);
    const h = hits?.[0];
    if (!h) return null;
    return {
      softBody: this,
      point: { x: h.pointX, y: h.pointY },
      normal: { x: h.normalX, y: h.normalY },
      fraction: h.fraction,
      triangleIndex: h.triangleIndex,
      barycentric: [h.w0, h.w1, h.w2]
    };
  }
  testPoint(point) {
    this.check();
    const px = f323(point.x, "point.x"), py = f323(point.y, "point.y");
    this.world.flush();
    const hits = this.world.backend.softbodyQuery?.(this.world.native, 2, px, py, 0, 0, null, this.handleArr);
    const h = hits?.[0];
    if (!h) return null;
    return {
      softBody: this,
      point: { x: h.pointX, y: h.pointY },
      triangleIndex: h.triangleIndex,
      barycentric: [h.w0, h.w1, h.w2]
    };
  }
  invalidate() {
    super.invalidate();
    this.world.backend.releaseSlotBuffers?.(this.world.native, this.handle.type, this.handle.slot);
    this.world.continuumSoftBodies.delete(key(this.handle));
    this.world._unregisterSoftBodySlot(this);
    for (const p of Array.from(this.pins.values())) p.invalidate();
  }
};
var ContinuumSoftBodyPinImpl = class extends BaseObject {
  userData;
  _softBody;
  constructor(world, handle, softBody, userData) {
    super(world, handle);
    this._softBody = softBody;
    this.userData = userData;
  }
  get softBody() {
    return this._softBody;
  }
  _setSoftBody(softBody) {
    this._softBody = softBody;
  }
  setTarget(target, enabled = true) {
    this.check();
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_PIN_SET_TARGET, this.handle, "softbody_pin_set_target", {
      target: vecBytes2(target, "target"),
      enable_target: enabled ? 1 : 0
    }));
  }
  destroy() {
    this.check();
    this.world._push(record2(SOFTBODY_OPCODE.SOFTBODY_PIN_DESTROY, this.handle, "softbody_pin_destroy", {}), () => {
      this.alive = true;
      this._softBody._restorePin(this);
    });
    this.invalidate();
  }
  invalidate() {
    super.invalidate();
    this._softBody._forgetPin(this);
  }
};

// v2/packages/core/src/world.ts
var WorldImpl = class {
  backend;
  native;
  handle;
  bodies = /* @__PURE__ */ new Map();
  colliders = /* @__PURE__ */ new Map();
  joints = /* @__PURE__ */ new Map();
  particleSystems = /* @__PURE__ */ new Map();
  continuumSoftBodies = /* @__PURE__ */ new Map();
  bodiesBySlot = [];
  collidersBySlot = [];
  jointsBySlot = [];
  softBodiesBySlot = [];
  _movedPrev = [];
  _movedCurr = [];
  _stepSeq = 0;
  massDirtyBodies = /* @__PURE__ */ new Set();
  hasBreakableJoints = false;
  jointSnapshotDirty = false;
  seed;
  commands = new L1CommandBuffer();
  pendingCommands = new L1CommandBuffer();
  flushBuf = new L1CommandBuffer();
  undo = new UndoLog();
  flushUndo = new UndoLog();
  created = [];
  flushCreated = [];
  dispatching = false;
  dead = false;
  _events;
  rules;
  query;
  _gravity;
  _sleep = true;
  _continuous = true;
  _contact;
  _joint;
  _restitutionThreshold = 1;
  _hitEventThreshold = 1;
  _maxLinearSpeed = 400;
  _contactRecycleDistance = 0.05;
  _restitutionIterations = 2;
  _restitutionPropagation = false;
  constructor(backend, def = {}) {
    this.backend = backend;
    this._gravity = copy(def.gravity ?? { x: 0, y: -10 });
    this.native = backend.createWorld(this._gravity.x, this._gravity.y, def.workerCount ?? 1);
    this.seed = handleFrom(backend.reserve(this.native, BODY));
    this.handle = worldHandle(this.seed.world);
    this._events = new EventsImpl(this);
    this.rules = new RulesImpl(this);
    this.query = new QueryImpl(this);
    this._contact = def.contactTuning;
    this._joint = def.jointTuning;
    if (def.sleepEnabled !== void 0) {
      this._sleep = def.sleepEnabled;
      this.pushWorld(encode_World_sleepEnabled, { value: def.sleepEnabled });
    }
    if (def.continuousEnabled !== void 0) {
      this._continuous = def.continuousEnabled;
      this.pushWorld(encode_World_continuousEnabled, { value: def.continuousEnabled });
    }
    if (def.contactTuning) this.pushWorld(encode_World_contactTuning, def.contactTuning);
    if (def.restitutionThreshold !== void 0) {
      this._restitutionThreshold = def.restitutionThreshold;
      this.pushWorld(encode_World_restitutionThreshold, { value: def.restitutionThreshold });
    }
    if (def.hitEventThreshold !== void 0) {
      this._hitEventThreshold = def.hitEventThreshold;
      this.pushWorld(encode_World_hitEventThreshold, { value: def.hitEventThreshold });
    }
    if (def.maxLinearSpeed !== void 0) {
      this._maxLinearSpeed = def.maxLinearSpeed;
      this.pushWorld(encode_World_maxLinearSpeed, { value: def.maxLinearSpeed });
    }
    if (def.contactRecycleDistance !== void 0) {
      this._contactRecycleDistance = def.contactRecycleDistance;
      this.pushWorld(encode_World_contactRecycleDistance, { value: def.contactRecycleDistance });
    }
    if (def.restitutionIterations !== void 0) {
      this._restitutionIterations = def.restitutionIterations;
      this.pushWorld(encode_World_restitutionIterations, { value: def.restitutionIterations });
    }
    if (def.restitutionPropagation !== void 0) {
      this._restitutionPropagation = def.restitutionPropagation;
      this.pushWorld(encode_World_restitutionPropagation, { value: def.restitutionPropagation });
    }
  }
  check() {
    if (this.dead) throw new DestroyedError();
  }
  pushWorld(encoder, args, undo) {
    this._pushCmd(encoder, this.handle, args, undo);
  }
  get contactRecycleDistance() {
    this.check();
    return this._contactRecycleDistance;
  }
  set contactRecycleDistance(value) {
    this.check();
    if (!Number.isFinite(value) || value < 0) throw new RangeError("contactRecycleDistance must be finite and nonnegative");
    const old = this._contactRecycleDistance;
    this._contactRecycleDistance = value;
    this.pushWorld(encode_World_contactRecycleDistance, { value }, () => {
      this._contactRecycleDistance = old;
    });
  }
  get restitutionIterations() {
    this.check();
    return this._restitutionIterations;
  }
  set restitutionIterations(value) {
    this.check();
    if (!Number.isInteger(value) || value < 0) throw new RangeError("restitutionIterations must be a nonnegative integer");
    const old = this._restitutionIterations;
    this._restitutionIterations = value;
    this.pushWorld(encode_World_restitutionIterations, { value }, () => {
      this._restitutionIterations = old;
    });
  }
  get restitutionPropagation() {
    this.check();
    return this._restitutionPropagation;
  }
  set restitutionPropagation(value) {
    this.check();
    const old = this._restitutionPropagation;
    this._restitutionPropagation = value;
    this.pushWorld(encode_World_restitutionPropagation, { value }, () => {
      this._restitutionPropagation = old;
    });
  }
  get events() {
    this.check();
    return this._events;
  }
  on = (type, cb) => {
    this.check();
    return this._events.on(type, cb);
  };
  get awakeBodyCount() {
    this.check();
    let n = 0;
    for (const body of this.bodies.values()) if (body.alive && body.awake) n++;
    return n;
  }
  get gravity() {
    this.check();
    return copy(this._gravity);
  }
  set gravity(v) {
    this.check();
    const old = this._gravity;
    this._gravity = copy(v);
    this.pushWorld(encode_World_gravity, { value: v }, () => {
      this._gravity = old;
    });
  }
  get sleepEnabled() {
    this.check();
    return this._sleep;
  }
  set sleepEnabled(v) {
    this.check();
    const o = this._sleep;
    this._sleep = v;
    this.pushWorld(encode_World_sleepEnabled, { value: v }, () => {
      this._sleep = o;
    });
  }
  get continuousEnabled() {
    this.check();
    return this._continuous;
  }
  set continuousEnabled(v) {
    this.check();
    const o = this._continuous;
    this._continuous = v;
    this.pushWorld(encode_World_continuousEnabled, { value: v }, () => {
      this._continuous = o;
    });
  }
  get contactTuning() {
    this.check();
    return this._contact;
  }
  set contactTuning(v) {
    this.check();
    const o = this._contact;
    this._contact = v;
    if (v) this.pushWorld(encode_World_contactTuning, v, () => {
      this._contact = o;
    });
  }
  get jointTuning() {
    this.check();
    return this._joint;
  }
  set jointTuning(v) {
    this.check();
    const old = this._joint;
    this._joint = v;
    this.undo.push(() => {
      this._joint = old;
    });
    if (v) {
      for (const joint of this.joints.values()) if (joint.alive) joint.setConstraintTuning(v.hertz, v.dampingRatio);
    }
  }
  get restitutionThreshold() {
    this.check();
    return this._restitutionThreshold;
  }
  set restitutionThreshold(v) {
    this.check();
    const o = this._restitutionThreshold;
    this._restitutionThreshold = v;
    this.pushWorld(encode_World_restitutionThreshold, { value: v }, () => {
      this._restitutionThreshold = o;
    });
  }
  get hitEventThreshold() {
    this.check();
    return this._hitEventThreshold;
  }
  set hitEventThreshold(v) {
    this.check();
    const o = this._hitEventThreshold;
    this._hitEventThreshold = v;
    this.pushWorld(encode_World_hitEventThreshold, { value: v }, () => {
      this._hitEventThreshold = o;
    });
  }
  get maxLinearSpeed() {
    this.check();
    return this._maxLinearSpeed;
  }
  set maxLinearSpeed(v) {
    this.check();
    const o = this._maxLinearSpeed;
    this._maxLinearSpeed = v;
    this.pushWorld(encode_World_maxLinearSpeed, { value: v }, () => {
      this._maxLinearSpeed = o;
    });
  }
  createBody(def) {
    this.check();
    const h = this.seed ?? handleFrom(this.backend.reserve(this.native, BODY));
    this.seed = null;
    const b = new BodyImpl(this, h, def);
    this.bodies.set(key(h), b);
    this.bodiesBySlot[h.slot] = b;
    this._markBodyMassDirty(b);
    this._pushCmd(encode_World_createBody, h, {
      type: bodyType(def.type),
      position: def.position,
      angle: def.rotation === void 0 && typeof def.angle === "number" ? def.angle : void 0,
      linearVelocity: def.linearVelocity,
      angularVelocity: def.angularVelocity,
      linearDamping: def.linearDamping,
      angularDamping: def.angularDamping,
      gravityScale: def.gravityScale,
      awake: def.awake,
      sleepEnabled: def.sleepEnabled,
      sleepThreshold: def.sleepThreshold,
      enabled: def.enabled,
      bullet: def.bullet,
      rotation: def.rotation,
      motionLockX: def.motionLocks?.x,
      motionLockY: def.motionLocks?.y,
      motionLockAngular: def.motionLocks?.rotation,
      allowFastRotation: def.allowFastRotation,
      safetyFactor: def.safetyFactor,
      contactRecycling: def.contactRecycling
    }, void 0, b);
    return b;
  }
  createParticleSystem(def = {}) {
    this.check();
    if ((this.backend.featureMask() & PARTICLE_FEATURE.liquid_particles) === 0)
      throw new UnsupportedFeatureError("liquid particles");
    const values = {
      strict_contact_check: def.strictContactCheck ? 1 : 0,
      paused: def.paused ? 1 : 0,
      destroy_by_age: def.destroyByAge === false ? 0 : 1,
      ...(() => {
        const baseF = normalizeFilter({
          category: def.category,
          mask: def.mask,
          group: def.group,
          categoryBits: def.categoryBits,
          maskBits: def.maskBits,
          groupIndex: def.groupIndex
        }, { category: 1n, mask: 0xffffffffffffffffn, group: 0 }, false);
        const nf = def.filter !== void 0 ? normalizeFilter(def.filter, baseF, true) : baseF;
        return { category_bits: nf.category, mask_bits: nf.mask, group_index: nf.group };
      })(),
      density: def.density ?? 1,
      gravity_scale: def.gravityScale ?? 1,
      radius: def.radius ?? 1,
      max_count: def.maxCount ?? 0,
      pressure_strength: def.pressureStrength ?? 0.05,
      damping_strength: def.dampingStrength ?? 1,
      elastic_strength: def.elasticStrength ?? 0.25,
      spring_strength: def.springStrength ?? 0.25,
      viscous_strength: def.viscousStrength ?? 0.25,
      surface_tension_pressure_strength: def.surfaceTensionPressureStrength ?? 0.2,
      surface_tension_normal_strength: def.surfaceTensionNormalStrength ?? 0.2,
      repulsive_strength: def.repulsiveStrength ?? 1,
      powder_strength: def.frictionAngle !== void 0 ? Math.min(20, Math.tan(validateParticleFrictionAngle(def.frictionAngle))) : def.powderStrength ?? 0.5,
      ejection_strength: def.ejectionStrength ?? 0.5,
      static_pressure_strength: def.staticPressureStrength ?? 0.2,
      static_pressure_relaxation: def.staticPressureRelaxation ?? 0.2,
      static_pressure_iterations: def.staticPressureIterations ?? 8,
      color_mixing_strength: def.colorMixingStrength ?? 0.5,
      lifetime_granularity: def.lifetimeGranularity ?? 1 / 60,
      rotating_boundary_ccd: def.rotatingBoundaryCCD ? 1 : 0
    };
    if (values.density <= 0 || values.radius <= 0 || values.lifetime_granularity <= 0 || !Number.isInteger(values.max_count) || values.max_count < 0 || !Number.isInteger(values.static_pressure_iterations) || values.static_pressure_iterations < 1 || values.static_pressure_iterations > 100)
      throw new RangeError("invalid particle system creation parameters");
    const initCoh = def.cohesion !== void 0 ? validateParticleCohesion(def.cohesion) : 0;
    const payload = encodeParticlePayload("system_create", values);
    const handle = handleFrom(this.backend.reserve(this.native, PARTICLE_HANDLE_TYPE.particle_system));
    const bytes = encodeParticleRecord(PARTICLE_OPCODE.SYSTEM_CREATE, handle, payload);
    const system = new ParticleSystemImpl(this, handle, def);
    this.particleSystems.set(key(handle), system);
    this._push(bytes, void 0, system);
    if (def.cohesion !== void 0 || def.frictionAngle !== void 0) {
      const granPayload = encodeParticlePayload("system_set_granular_params", {
        target_phase: 4294967295,
        powder_friction: values.powder_strength,
        cohesion: initCoh
      });
      this._push(encodeParticleRecord(PARTICLE_OPCODE.SYSTEM_SET_GRANULAR_PARAMS, handle, granPayload));
    }
    return system;
  }
  hasContinuumSoftBodySupport() {
    this.check();
    return (this.backend.featureMask() & SOFTBODY_FEATURE.continuum_softbody) !== 0;
  }
  createContinuumSoftBody(def) {
    this.check();
    if ((this.backend.featureMask() & SOFTBODY_FEATURE.continuum_softbody) === 0) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    const { payload, vertexCount, triangleCount } = encodeContinuumCreatePayload(def);
    const handle = handleFrom(this.backend.reserve(this.native, SOFTBODY_HANDLE_TYPE.softbody));
    const bytes = encodeSoftbodyRecord(SOFTBODY_OPCODE.SOFTBODY_CREATE, handle, payload);
    const sb = new ContinuumSoftBodyImpl(this, handle, vertexCount, triangleCount, def.userData, def.restitution ?? 0);
    this._registerSoftBody(sb);
    this._push(bytes, void 0, sb);
    return sb;
  }
  setContinuumMaterialDef(materialId, def) {
    this.check();
    if ((this.backend.featureMask() & SOFTBODY_FEATURE.continuum_softbody) === 0) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    this._push(encodeContinuumMaterialDefRecord(this.handle, materialId, def));
  }
  setContinuumChannelActivation(channel, activation, maxSlewRate = -1) {
    this.check();
    if ((this.backend.featureMask() & SOFTBODY_FEATURE.continuum_softbody) === 0) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    this._push(encodeContinuumChannelActivationRecord(this.handle, channel, activation, maxSlewRate));
  }
  setContinuumChannelCpg(channel, def) {
    this.check();
    if ((this.backend.featureMask() & SOFTBODY_FEATURE.continuum_softbody) === 0) {
      throw new UnsupportedFeatureError("continuum softbody");
    }
    this._push(encodeContinuumChannelCpgRecord(this.handle, channel, def));
  }
  createJoint(def) {
    this.check();
    if (def.type === "gear") {
      const ja = def.jointA, jb = def.jointB;
      if (!ja || !jb || !(ja instanceof JointImpl) || !(jb instanceof JointImpl)) {
        throw new TypeError("gear joint requires revolute or prismatic jointA and jointB");
      }
      if (ja.world !== this || jb.world !== this) throw new TypeError("carrier joints belong to a different world");
      const h2 = handleFrom(this.backend.reserve(this.native, JOINT));
      const g = new GearJointImpl(this, h2, def);
      this.joints.set(key(h2), g);
      this.jointsBySlot[h2.slot] = g;
      if (def.breakForce !== void 0 && Number.isFinite(def.breakForce) || def.breakTorque !== void 0 && Number.isFinite(def.breakTorque)) {
        this.hasBreakableJoints = true;
      }
      const bytes = encodeGearCreateRecord(
        this.handle,
        h2,
        ja.handle,
        jb.handle,
        def.ratio ?? 1,
        def.maxTorque ?? Infinity,
        def.constraintHertz ?? this._joint?.hertz ?? 60,
        def.constraintDampingRatio ?? this._joint?.dampingRatio ?? 2,
        def.breakForce ?? Infinity,
        def.breakTorque ?? Infinity,
        def.collideConnected ?? false
      );
      this._push(bytes, void 0, g);
      return g;
    }
    const h = handleFrom(this.backend.reserve(this.native, JOINT));
    const j = new JointImpl(this, h, def);
    this.joints.set(key(h), j);
    this.jointsBySlot[h.slot] = j;
    if (def.breakForce !== void 0 && Number.isFinite(def.breakForce) || def.breakTorque !== void 0 && Number.isFinite(def.breakTorque))
      this.hasBreakableJoints = true;
    const jp = { kind: def.type };
    if ("axis" in def) jp.axis = def.axis;
    if ("limit" in def && def.limit) {
      if (def.type === "distance") {
        if (!("minLength" in def) || def.minLength === void 0) jp.minLength = def.limit[0];
        if (!("maxLength" in def) || def.maxLength === void 0) jp.maxLength = def.limit[1];
      } else {
        jp.limit = { x: def.limit[0], y: def.limit[1] };
      }
    }
    if ("motor" in def && def.motor) {
      jp.motorSpeed = def.motor.speed;
      if ("maxTorque" in def.motor) jp.maxMotorTorque = def.motor.maxTorque;
      if ("maxForce" in def.motor) jp.maxMotorForce = def.motor.maxForce;
    }
    if ("spring" in def && def.spring) {
      jp.springHertz = def.spring.hertz;
      jp.springDampingRatio = def.spring.dampingRatio;
      if ("targetAngle" in def.spring) jp.springTargetAngle = def.spring.targetAngle;
      if ("targetTranslation" in def.spring) jp.springTargetTranslation = def.spring.targetTranslation;
    }
    for (const k of [
      "length",
      "minLength",
      "maxLength",
      "linearOffset",
      "angularOffset",
      "linearVelocity",
      "angularVelocity",
      "maxVelocityForce",
      "maxVelocityTorque",
      "maxSpringForce",
      "maxSpringTorque",
      "lowerSpringForce",
      "upperSpringForce",
      "linearHertz",
      "angularHertz",
      "linearDampingRatio",
      "angularDampingRatio"
    ]) {
      if (k in def) jp[k] = def[k];
    }
    if (def.enableSpring !== void 0) jp.enableSpring = def.enableSpring;
    if (def.enableLimit !== void 0) jp.enableLimit = def.enableLimit;
    if (def.enableMotor !== void 0) jp.enableMotor = def.enableMotor;
    this._pushCmd(encode_World_createJoint, this.handle, {
      jointType: jointType[def.type],
      jointHandle: h,
      bodyA: def.bodyA.handle,
      bodyB: def.bodyB.handle,
      localAnchorA: def.localFrameA ? void 0 : def.localAnchorA,
      localAnchorB: def.localFrameB ? void 0 : def.localAnchorB,
      localAngleA: def.localFrameA || typeof def.localAngleA !== "number" ? void 0 : def.localAngleA,
      localAngleB: def.localFrameB || typeof def.localAngleB !== "number" ? void 0 : def.localAngleB,
      collideConnected: def.collideConnected,
      constraintHertz: def.constraintHertz ?? this._joint?.hertz,
      constraintDampingRatio: def.constraintDampingRatio ?? this._joint?.dampingRatio,
      breakForce: def.breakForce,
      breakTorque: def.breakTorque,
      jointParams: jp,
      localRotationA: def.localFrameA || typeof def.localAngleA === "number" ? void 0 : def.localAngleA,
      localRotationB: def.localFrameB || typeof def.localAngleB === "number" ? void 0 : def.localAngleB,
      localFrameA: def.localFrameA,
      localFrameB: def.localFrameB,
      forceThreshold: def.forceThreshold,
      torqueThreshold: def.torqueThreshold,
      drawScale: def.drawScale
    }, void 0, j);
    return j;
  }
  explode(def) {
    this.check();
    this.pushWorld(encode_World_explode, def);
  }
  debugDraw(flags = {}) {
    this.check();
    const bits = (flags.shapes ? 1 : 0) | (flags.joints ? 2 : 0) | (flags.aabbs ? 4 : 0) | (flags.contacts ? 8 : 0) | (flags.contactNormals ? 16 : 0) | (flags.mass ? 32 : 0) | (flags.islands ? 64 : 0);
    return this.backend.debugDraw(this.native, bits);
  }
  getProfile() {
    this.check();
    return this.backend.getProfile(this.native);
  }
  getCounters() {
    this.check();
    return this.backend.getCounters(this.native);
  }
  _ensureJointSnapshot() {
    if (!this.jointSnapshotDirty) return;
    this.jointSnapshotDirty = false;
    if (this.joints.size === 0) return;
    const js = this.backend.jointSnapshotView ? this.backend.jointSnapshotView(this.native) : this.backend.jointSnapshot(this.native);
    const jHandles = js.handles, jVals = js.values, jCount = js.types.length, jointsBySlot = this.jointsBySlot;
    for (let i = 0; i < jCount; i++) {
      const h4 = i << 2;
      const j = jointsBySlot[jHandles[h4 + 2]];
      if (j && j.handle.generation === jHandles[h4 + 3] && j.handle.world === jHandles[h4]) j.updateJointSnapshotAt(jVals, i * 9);
    }
  }
  step(dt, subSteps) {
    this.check();
    this.flush();
    const st = this.backend.step(this.native, dt, subSteps);
    if (st !== 0) throw new Error(`step failed (${st})`);
    const prev = this._movedCurr;
    this._movedCurr = this._movedPrev;
    this._movedPrev = prev;
    const curr = this._movedCurr;
    curr.length = 0;
    const seq = ++this._stepSeq, bodiesBySlot = this.bodiesBySlot;
    if (this.backend.snapshotColumns) {
      const cols = this.backend.snapshotColumns(this.native);
      const count = cols.count, handles = cols.handles;
      const xs = cols.x, ys = cols.y, as = cols.angle, vxs = cols.vx, vys = cols.vy, avs = cols.av, aw = cols.awake, rcs = cols.rc, rss = cols.rs;
      for (let i = 0; i < count; i++) {
        const h4 = i << 2;
        const b = bodiesBySlot[handles[h4 + 2]];
        if (!b || b.handle.generation !== handles[h4 + 3] || b.handle.world !== handles[h4]) continue;
        b._applySnapshot(xs[i], ys[i], as[i], vxs[i], vys[i], avs[i], aw[i] !== 0, rcs[i], rss[i]);
        b._movedStep = seq;
        curr.push(b);
      }
    } else {
      const snap = this.backend.snapshotView ? this.backend.snapshotView(this.native) : this.backend.snapshot(this.native);
      const handles = snap.handles, vals = snap.values, rots = snap.rotation, awake = snap.awake, count = handles.length >>> 2;
      for (let i = 0; i < count; i++) {
        const h4 = i << 2;
        const b = bodiesBySlot[handles[h4 + 2]];
        if (!b || b.handle.generation !== handles[h4 + 3] || b.handle.world !== handles[h4]) continue;
        const v = i * 6, r = i << 1;
        b._applySnapshot(vals[v], vals[v + 1], vals[v + 2], vals[v + 3], vals[v + 4], vals[v + 5], awake[i] !== 0, rots[r], rots[r + 1]);
        b._movedStep = seq;
        curr.push(b);
      }
    }
    for (let i = 0; i < prev.length; i++) {
      const b = prev[i];
      if (b._movedStep !== seq && b._isAliveRaw()) b._syncPreviousToCurrent();
    }
    this.jointSnapshotDirty = this.joints.size > 0;
    if (this.particleSystems.size > 0) {
      for (const system of this.particleSystems.values()) if (system.alive) system._refresh();
    }
    if (this.continuumSoftBodies.size > 0) {
      if (this.backend.softbodyTearEvents) {
        const tearEvents = this.backend.softbodyTearEvents(this.native);
        for (let i = 0; i < tearEvents.length; i++) {
          const ev = tearEvents[i];
          const ph = ev.parentHandle;
          const parent = this._softBodyBySlot(ph[2], ph[3], ph[0]);
          if (!parent || !parent.alive) continue;
          const res = parent._applyCutBatch(ev);
          this._events._emitSoftBodyTear(parent, res);
        }
      }
      if (this.backend.softbodyHitEvents) {
        const hitEvents = this.backend.softbodyHitEvents(this.native);
        if (hitEvents.length > 0 && this._events.hasSoftBodyHitListeners()) {
          for (let i = 0; i < hitEvents.length; i++) {
            const ev = hitEvents[i];
            const sh = ev.softBodyHandle;
            const sb = this._softBodyBySlot(sh[2], sh[3], sh[0]);
            if (!sb || !sb.alive) continue;
            const oh = handleFrom(ev.otherHandle);
            const other = ev.otherKind === 0 ? this._colliderBySlot(oh.slot, oh.generation, oh.world) : this._softBodyBySlot(oh.slot, oh.generation, oh.world);
            if (!other || !other.alive) continue;
            this._events._emitSoftBodyHit(sb, other, {
              point: { x: ev.pointX, y: ev.pointY },
              normal: { x: ev.normalX, y: ev.normalY },
              approachSpeed: ev.approachSpeed,
              impulse: ev.impulse,
              triangleIndex: ev.triangleIndex,
              barycentric: [ev.w0, ev.w1, ev.w2]
            });
          }
        }
      }
    }
    const eventMask = this._events.listenerMask() | (this.hasBreakableJoints && this.joints.size > 0 ? 32 : 0) | (this.massDirtyBodies.size > 0 ? 128 : 0);
    if (eventMask !== 0) {
      const events = this.backend.eventsView ? this.backend.eventsView(this.native, eventMask) : this.backend.events(this.native);
      const before = this.massDirtyBodies.size;
      if (events.byteLength >= 184) this._events.dispatch(events);
      if (this.massDirtyBodies.size > 0 && this.massDirtyBodies.size === before && this.pendingCommands.length === 0)
        this._clearAllMassDirty();
    }
    if (this.pendingCommands.length > 0) {
      if (this.commands.length === 0) {
        const tmp = this.commands;
        this.commands = this.pendingCommands;
        this.pendingCommands = tmp;
      } else {
        this.commands.append(this.pendingCommands);
      }
      this.pendingCommands.reset();
    }
  }
  flush() {
    this.check();
    if (this.commands.length === 0) return;
    const batch = this.commands;
    this.commands = this.flushBuf;
    this.commands.reset();
    this.flushBuf = batch;
    const undo = this.undo;
    this.undo = this.flushUndo;
    this.undo.clear();
    this.flushUndo = undo;
    const created = this.created;
    this.created = this.flushCreated;
    this.created.length = 0;
    this.flushCreated = created;
    const result = this.backend.submitDetailed(this.native, batch.view());
    if (result.status !== 0) {
      undo.rollback();
      for (let i = 0; i < created.length; i++) created[i].invalidate();
      batch.reset();
      undo.clear();
      created.length = 0;
      throw new PhysicsBatchError(result.failedIndex, result.status);
    }
    batch.reset();
    undo.clear();
    created.length = 0;
    if (this.particleSystems.size > 0) {
      for (const system of Array.from(this.particleSystems.values())) system._commandsCommitted();
    }
    if (this.continuumSoftBodies.size > 0) {
      for (const sb of Array.from(this.continuumSoftBodies.values())) sb._commandsCommitted();
    }
    if (this.massDirtyBodies.size > 0 && !this.dispatching && this.backend.eventsView) {
      while (this.massDirtyBodies.size > 0) {
        const before = this.massDirtyBodies.size;
        const events = this.backend.eventsView(this.native, 128);
        if (events.byteLength < 184) {
          this._clearAllMassDirty();
          break;
        }
        this._events.dispatch(events);
        if (this.massDirtyBodies.size >= before) {
          if (this.pendingCommands.length === 0) this._clearAllMassDirty();
          break;
        }
      }
    }
  }
  destroy() {
    this.check();
    for (const o of this.bodies.values()) o.invalidate();
    for (const o of this.colliders.values()) o.invalidate();
    for (const o of this.joints.values()) o.invalidate();
    for (const o of this.particleSystems.values()) o.invalidate();
    for (const o of this.continuumSoftBodies.values()) o.invalidate();
    this.dead = true;
    this.backend.destroyWorld(this.native);
  }
  _reserve(type) {
    return handleFrom(this.backend.reserve(this.native, type));
  }
  _push(bytes, undo, created) {
    this.check();
    (this.dispatching ? this.pendingCommands : this.commands).rawRecord(bytes);
    if (undo) this.undo.push(undo);
    if (created) this.created.push(created);
  }
  _pushCmd(encoder, handle, args, undo, created) {
    this.check();
    encodeInto(this.dispatching ? this.pendingCommands : this.commands, encoder, handle, args);
    if (undo) this.undo.push(undo);
    if (created) this.created.push(created);
  }
  _recordUndo(action) {
    this.check();
    this.undo.push(action);
  }
  _assert() {
    this.check();
  }
  _registerCollider(c) {
    this.colliders.set(key(c.handle), c);
    this.collidersBySlot[c.handle.slot] = c;
  }
  _unregisterColliderSlot(c) {
    if (this.collidersBySlot[c.handle.slot] === c) this.collidersBySlot[c.handle.slot] = void 0;
  }
  _registerSoftBody(sb) {
    this.continuumSoftBodies.set(key(sb.handle), sb);
    this.softBodiesBySlot[sb.handle.slot] = sb;
  }
  _unregisterSoftBodySlot(sb) {
    if (this.softBodiesBySlot[sb.handle.slot] === sb) this.softBodiesBySlot[sb.handle.slot] = void 0;
  }
  _softBodyBySlot(slot, gen, world) {
    const sb = this.softBodiesBySlot[slot];
    return sb && sb.handle.generation === gen && sb.handle.world === world ? sb : void 0;
  }
  _markBodyMassDirty(b) {
    b._massDirty = true;
    this.massDirtyBodies.add(b);
  }
  _clearBodyMassDirty(b) {
    b._massDirty = false;
    this.massDirtyBodies.delete(b);
  }
  _clearAllMassDirty() {
    for (const b of this.massDirtyBodies) b._massDirty = false;
    this.massDirtyBodies.clear();
  }
  _markBreakableJoint() {
    this.hasBreakableJoints = true;
  }
  _bodyBySlot(slot, gen, world) {
    const b = this.bodiesBySlot[slot];
    return b && b.handle.generation === gen && b.handle.world === world ? b : void 0;
  }
  _colliderAtSlot(slot) {
    const c = this.collidersBySlot[slot];
    return c && c._isAliveRaw() ? c : void 0;
  }
  _colliderBySlot(slot, gen, world) {
    const c = this.collidersBySlot[slot];
    return c && c.handle.generation === gen && c.handle.world === world ? c : void 0;
  }
  _jointBySlot(slot, gen, world) {
    const j = this.jointsBySlot[slot];
    return j && j.handle.generation === gen && j.handle.world === world ? j : void 0;
  }
  _invalidateJoint(h) {
    const j = this._jointBySlot(h.slot, h.generation, h.world);
    if (!j) return;
    for (const g of this.joints.values()) {
      if (g.alive && g instanceof GearJointImpl && (g.jointA === j || g.jointB === j)) g.invalidate();
    }
    j.invalidate();
  }
};
var createWorld = (backend, def = {}) => new WorldImpl(backend, def);

// v2/packages/backend-wasm/src/backend.ts
var STATUS_CAPACITY = 3;
function createBackend(module) {
  const alloc = (size) => {
    const ptr = module._malloc(Math.max(size, 1));
    if (!ptr) throw new Error(`WASM allocation failed (${size} bytes)`);
    return ptr;
  };
  const freeAll = (ptrs) => {
    for (const ptr of ptrs) module._free(ptr);
  };
  const u325 = () => alloc(4);
  let cachedBuf = null;
  let cachedU32 = null;
  let cachedDv = null;
  const syncViews = () => {
    const u8 = module.HEAPU8;
    if (u8.buffer !== cachedBuf) {
      cachedBuf = u8.buffer;
      cachedU32 = new Uint32Array(cachedBuf);
      cachedDv = new DataView(cachedBuf);
    }
    return { u32: cachedU32, f32: module.HEAPF32, u8, dv: cachedDv };
  };
  let cQueryHp = 0;
  let cQueryReq = 0;
  let cQueryA = 0;
  let cQueryB = 0;
  let cQueryPoints = 0;
  let cQueryOutPtr = 0;
  let cQueryOutCap = 0;
  const ensureContactScratch = (cap) => {
    if (!cQueryHp) {
      cQueryHp = alloc(16);
      cQueryReq = u325();
      cQueryA = alloc(16);
      cQueryB = alloc(16);
      cQueryPoints = alloc(96);
    }
    if (cap > cQueryOutCap) {
      if (cQueryOutPtr) module._free(cQueryOutPtr);
      cQueryOutCap = Math.max(cap, 32);
      cQueryOutPtr = alloc(cQueryOutCap * 16);
    }
  };
  let sbQFilterPtr = 0;
  let sbQTargetPtr = 0;
  let sbQReqPtr = 0;
  let sbQOutPtr = 0;
  let sbQOutCap = 0;
  const ensureSbQScratch = (cap) => {
    if (!sbQFilterPtr) sbQFilterPtr = alloc(16);
    if (!sbQTargetPtr) sbQTargetPtr = alloc(16);
    if (!sbQReqPtr) sbQReqPtr = alloc(4);
    if (cap > sbQOutCap) {
      if (sbQOutPtr) module._free(sbQOutPtr);
      sbQOutCap = Math.max(cap, 16);
      sbQOutPtr = alloc(sbQOutCap * 52);
    }
  };
  const EMPTY_U32 = new Uint32Array(0);
  const EMPTY_F32 = new Float32Array(0);
  const EMPTY_U8 = new Uint8Array(0);
  const EMPTY_COLS = {
    count: 0,
    handles: EMPTY_U32,
    x: EMPTY_F32,
    y: EMPTY_F32,
    angle: EMPTY_F32,
    vx: EMPTY_F32,
    vy: EMPTY_F32,
    av: EMPTY_F32,
    awake: EMPTY_U8,
    rc: EMPTY_F32,
    rs: EMPTY_F32
  };
  const liveCols = { ...EMPTY_COLS };
  const allocateSnapshotPtrs = (capacity) => Array.from({ length: 10 }, (_, i) => alloc(i === 0 ? capacity * 16 : i === 7 ? capacity : capacity * 4));
  let snapshotCapacity = 4096;
  let snapshotPtrs;
  let snapshotRequired;
  let snapshotOut;
  let snapValuesScratch = new Float32Array(0);
  let snapRotScratch = new Float32Array(0);
  const ensureSnapshotBuffers = () => {
    if (snapshotPtrs) return;
    snapshotPtrs = allocateSnapshotPtrs(snapshotCapacity);
    snapshotRequired = u325();
    snapshotOut = alloc(40);
  };
  const growSnapshotBuffers = (needed) => {
    const oldPtrs = snapshotPtrs;
    while (snapshotCapacity < needed) snapshotCapacity *= 2;
    snapshotPtrs = allocateSnapshotPtrs(snapshotCapacity);
    freeAll(oldPtrs);
  };
  const allocateJointPtrs = (capacity) => Array.from({ length: 11 }, (_, i) => alloc(capacity * (i === 0 ? 16 : 4)));
  let jointCapacity = 256;
  let jointPtrs;
  let jointRequired;
  let jointOut;
  let jointValuesScratch = new Float32Array(0);
  const ensureJointBuffers = () => {
    if (jointPtrs) return;
    jointPtrs = allocateJointPtrs(jointCapacity);
    jointRequired = u325();
    jointOut = alloc(44);
  };
  const growJointBuffers = (needed) => {
    const oldPtrs = jointPtrs;
    while (jointCapacity < needed) jointCapacity *= 2;
    jointPtrs = allocateJointPtrs(jointCapacity);
    freeAll(oldPtrs);
  };
  let eventsCapacity = 256, eventsPtr = 0, eventsRequired = 0;
  let eventsScratch = new Uint8Array(0);
  const ensureEventsBuffer = () => {
    if (eventsPtr) return;
    eventsPtr = alloc(eventsCapacity * 184);
    eventsRequired = u325();
  };
  let submitCapacity = 0, submitPtr = 0, submitFailed = 0;
  const ensureSubmitBuffer = (size) => {
    if (!submitFailed) submitFailed = u325();
    if (size > submitCapacity) {
      if (submitPtr) module._free(submitPtr);
      submitCapacity = Math.max(size, submitCapacity ? submitCapacity * 2 : 4096);
      submitPtr = alloc(submitCapacity);
    }
  };
  let queryInCap = 0, queryInPtr = 0, queryOutCap = 4096, queryOutPtr = 0, queryRequired = 0;
  let pRenderHp = 0, pRenderReq = 0;
  const pRenderSlots = /* @__PURE__ */ new Map();
  let pSurfHp = 0, pSurfReq = 0, pSensorPtr = 0;
  const pSurfSlots = /* @__PURE__ */ new Map();
  let sbHp = 0, sbReq = 0, sbMetricsPtr = 0;
  const sbMeshSlots = /* @__PURE__ */ new Map();
  const slotKey = (world, h) => `${world}:${h[1]}:${h[2]}`;
  const freeSlotKey = (k) => {
    const pr = pRenderSlots.get(k);
    if (pr) {
      freeAll([pr.xy, pr.rgba]);
      pRenderSlots.delete(k);
    }
    const ps = pSurfSlots.get(k);
    if (ps) {
      freeAll([ps.aniso, ps.foam]);
      pSurfSlots.delete(k);
    }
    const sm = sbMeshSlots.get(k);
    if (sm) {
      freeAll([sm.xy, sm.vel]);
      sbMeshSlots.delete(k);
    }
  };
  const freeWorldSlots = (world) => {
    const prefix = `${world}:`;
    for (const k of Array.from(pRenderSlots.keys())) if (k.startsWith(prefix)) freeSlotKey(k);
    for (const k of Array.from(pSurfSlots.keys())) if (k.startsWith(prefix)) freeSlotKey(k);
    for (const k of Array.from(sbMeshSlots.keys())) if (k.startsWith(prefix)) freeSlotKey(k);
  };
  let sbTriCap = 2048, sbTriPtr = 0, sbEnergyCap = 2048, sbEnergyPtr = 0, sbPlasticPtr = 0;
  const ensureQueryBuffers = (inSize) => {
    if (!queryRequired) {
      queryRequired = u325();
      queryOutPtr = alloc(queryOutCap * 48);
    }
    if (inSize > queryInCap) {
      if (queryInPtr) module._free(queryInPtr);
      queryInCap = Math.max(inSize, queryInCap ? queryInCap * 2 : 1024);
      queryInPtr = alloc(queryInCap);
    }
  };
  const writeHandle = (ptr, handle) => {
    if (handle.length !== 4) throw new TypeError("handle must contain four uint32 values");
    const { u32: heapU32 } = syncViews();
    const base = ptr >>> 2;
    heapU32[base] = handle[0];
    heapU32[base + 1] = handle[1];
    heapU32[base + 2] = handle[2];
    heapU32[base + 3] = handle[3];
  };
  const particleRows = (system, call) => {
    const hp = alloc(16), required = u325();
    let cap = 1, out = 0;
    try {
      out = alloc(cap * 60);
      writeHandle(hp, system);
      for (; ; ) {
        const status = call(hp, out, cap, required);
        const { u32: heapU32, f32: heapF32, u8: heapU8 } = syncViews();
        const n = heapU32[required >>> 2];
        if (status === STATUS_CAPACITY && n > cap) {
          const grown = alloc(n * 60);
          module._free(out);
          out = grown;
          cap = n;
          continue;
        }
        if (status) throw new Error(`particle read failed (${status})`);
        const handles = new Uint32Array(n * 4), groups = new Uint32Array(n * 4), values = new Float32Array(n * 5), flags = new Uint32Array(n), colors = new Uint8Array(n * 4);
        let u32Idx = out >>> 2, u8Idx = out;
        for (let i = 0; i < n; i++) {
          const i4 = i * 4, i5 = i * 5;
          handles[i4] = heapU32[u32Idx];
          handles[i4 + 1] = heapU32[u32Idx + 1];
          handles[i4 + 2] = heapU32[u32Idx + 2];
          handles[i4 + 3] = heapU32[u32Idx + 3];
          groups[i4] = heapU32[u32Idx + 4];
          groups[i4 + 1] = heapU32[u32Idx + 5];
          groups[i4 + 2] = heapU32[u32Idx + 6];
          groups[i4 + 3] = heapU32[u32Idx + 7];
          values[i5] = heapF32[u32Idx + 8];
          values[i5 + 1] = heapF32[u32Idx + 9];
          values[i5 + 2] = heapF32[u32Idx + 10];
          values[i5 + 3] = heapF32[u32Idx + 11];
          values[i5 + 4] = heapF32[u32Idx + 12];
          flags[i] = heapU32[u32Idx + 13];
          colors[i4] = heapU8[u8Idx + 56];
          colors[i4 + 1] = heapU8[u8Idx + 57];
          colors[i4 + 2] = heapU8[u8Idx + 58];
          colors[i4 + 3] = heapU8[u8Idx + 59];
          u32Idx += 15;
          u8Idx += 60;
        }
        return { handles, groups, values, flags, colors };
      }
    } finally {
      if (out) module._free(out);
      module._free(required);
      module._free(hp);
    }
  };
  const particleGroups = (system, call) => {
    const hp = alloc(16), required = u325();
    let cap = 1, out = 0;
    try {
      out = alloc(cap * 20);
      writeHandle(hp, system);
      for (; ; ) {
        const status = call(hp, out, cap, required);
        const { u32: heapU32 } = syncViews();
        const n = heapU32[required >>> 2];
        if (status === STATUS_CAPACITY && n > cap) {
          const grown = alloc(n * 20);
          module._free(out);
          out = grown;
          cap = n;
          continue;
        }
        if (status) throw new Error(`particle group read failed (${status})`);
        const handles = new Uint32Array(n * 4), flags = new Uint32Array(n);
        let u32Idx = out >>> 2;
        for (let i = 0; i < n; i++) {
          const i4 = i * 4;
          handles[i4] = heapU32[u32Idx];
          handles[i4 + 1] = heapU32[u32Idx + 1];
          handles[i4 + 2] = heapU32[u32Idx + 2];
          handles[i4 + 3] = heapU32[u32Idx + 3];
          flags[i] = heapU32[u32Idx + 4];
          u32Idx += 5;
        }
        return { handles, flags };
      }
    } finally {
      if (out) module._free(out);
      module._free(required);
      module._free(hp);
    }
  };
  const requireParticles = () => {
    if (typeof module._cb2v2_feature_mask !== "function" || (module._cb2v2_feature_mask() & 1) === 0)
      throw new Error("Flux2D particle support is unavailable in this runtime");
  };
  const requireSoftbody = () => {
    if (typeof module._cb2v2_feature_mask !== "function" || (module._cb2v2_feature_mask() & 2) === 0 || !module._cb2v2_softbody_mesh_buffers || !module._cb2v2_softbody_triangles_get || !module._cb2v2_softbody_metrics_get)
      throw new Error("continuum2d softbody support is unavailable in this runtime");
  };
  const ensureSoftbodyScratch = () => {
    if (sbHp) return;
    sbHp = alloc(16);
    sbReq = u325();
    sbTriPtr = alloc(sbTriCap * 12);
    sbMetricsPtr = alloc(44);
  };
  return {
    featureMask() {
      return typeof module._cb2v2_feature_mask === "function" ? module._cb2v2_feature_mask() : 0;
    },
    createWorld(gx, gy, workerCount = 1) {
      const w = module._cb2v2_world_create_with_workers(gx, gy, workerCount);
      if (!w) {
        throw new Error("Maximum concurrent Box2D world limit (127) reached; call world.destroy() on unused worlds before creating a new world.");
      }
      return w;
    },
    destroyWorld(world) {
      freeWorldSlots(world);
      module._cb2v2_world_destroy(world);
    },
    releaseSlotBuffers(world, type, slot) {
      freeSlotKey(`${world}:${type}:${slot}`);
    },
    reserve(world, type) {
      const hp = alloc(16);
      try {
        const status = module._cb2v2_reserve(world, type, hp);
        if (status) throw new Error(`reserve failed (${status})`);
        const { u32: heapU32 } = syncViews();
        const b = hp >>> 2;
        return new Uint32Array([heapU32[b], heapU32[b + 1], heapU32[b + 2], heapU32[b + 3]]);
      } finally {
        module._free(hp);
      }
    },
    submit(world, stream) {
      ensureSubmitBuffer(stream.byteLength);
      module.HEAPU8.set(stream, submitPtr);
      return module._cb2v2_submit(world, submitPtr, stream.byteLength, submitFailed);
    },
    submitDetailed(world, stream) {
      ensureSubmitBuffer(stream.byteLength);
      module.HEAPU8.set(stream, submitPtr);
      const status = module._cb2v2_submit(world, submitPtr, stream.byteLength, submitFailed);
      return { status, failedIndex: syncViews().u32[submitFailed >>> 2] };
    },
    step(world, dt, substeps) {
      return module._cb2v2_step(world, dt, substeps);
    },
    snapshotColumns(world) {
      ensureSnapshotBuffers();
      const required = snapshotRequired, out = snapshotOut;
      for (; ; ) {
        const ptrs = snapshotPtrs, outBase = out >>> 2;
        const { u32: heapU32 } = syncViews();
        for (let i = 0; i < 10; i++) heapU32[outBase + i] = ptrs[i];
        const status = module._cb2v2_snapshot_get(world, out, snapshotCapacity, required);
        const { u32: u32After, f32: f32After, u8: u8After } = syncViews();
        const n = u32After[required >>> 2];
        if (status === STATUS_CAPACITY && n > snapshotCapacity) {
          growSnapshotBuffers(n);
          continue;
        }
        if (status) throw new Error(`snapshot failed (${status})`);
        if (n === 0) return EMPTY_COLS;
        const hBase = ptrs[0] >>> 2, b1 = ptrs[1] >>> 2, b2 = ptrs[2] >>> 2, b3 = ptrs[3] >>> 2, b4 = ptrs[4] >>> 2, b5 = ptrs[5] >>> 2, b6 = ptrs[6] >>> 2, b8 = ptrs[8] >>> 2, b9 = ptrs[9] >>> 2;
        liveCols.count = n;
        liveCols.handles = u32After.subarray(hBase, hBase + (n << 2));
        liveCols.x = f32After.subarray(b1, b1 + n);
        liveCols.y = f32After.subarray(b2, b2 + n);
        liveCols.angle = f32After.subarray(b3, b3 + n);
        liveCols.vx = f32After.subarray(b4, b4 + n);
        liveCols.vy = f32After.subarray(b5, b5 + n);
        liveCols.av = f32After.subarray(b6, b6 + n);
        liveCols.awake = u8After.subarray(ptrs[7], ptrs[7] + n);
        liveCols.rc = f32After.subarray(b8, b8 + n);
        liveCols.rs = f32After.subarray(b9, b9 + n);
        return liveCols;
      }
    },
    snapshotView(world) {
      const cols = this.snapshotColumns(world), n = cols.count;
      if (n === 0) return { handles: EMPTY_U32, values: EMPTY_F32, rotation: EMPTY_F32, awake: EMPTY_U8 };
      if (snapValuesScratch.length < n * 6) {
        snapValuesScratch = new Float32Array(snapshotCapacity * 6);
        snapRotScratch = new Float32Array(snapshotCapacity * 2);
      }
      for (let i = 0; i < n; i++) {
        const v = i * 6, r = i << 1;
        snapValuesScratch[v] = cols.x[i];
        snapValuesScratch[v + 1] = cols.y[i];
        snapValuesScratch[v + 2] = cols.angle[i];
        snapValuesScratch[v + 3] = cols.vx[i];
        snapValuesScratch[v + 4] = cols.vy[i];
        snapValuesScratch[v + 5] = cols.av[i];
        snapRotScratch[r] = cols.rc[i];
        snapRotScratch[r + 1] = cols.rs[i];
      }
      return { handles: cols.handles, values: snapValuesScratch.subarray(0, n * 6), rotation: snapRotScratch.subarray(0, n << 1), awake: cols.awake };
    },
    snapshot(world) {
      const view = this.snapshotView(world);
      return view.handles.length === 0 ? { handles: new Uint32Array(0), values: new Float32Array(0), rotation: new Float32Array(0), awake: new Uint8Array(0) } : { handles: view.handles.slice(), values: view.values.slice(), rotation: view.rotation.slice(), awake: view.awake.slice() };
    },
    jointSnapshot(world) {
      const view = this.jointSnapshotView(world);
      return view.types.length === 0 ? { handles: new Uint32Array(0), types: new Uint32Array(0), values: new Float32Array(0) } : { handles: view.handles.slice(), types: view.types.slice(), values: view.values.slice() };
    },
    jointSnapshotView(world) {
      ensureJointBuffers();
      const required = jointRequired, out = jointOut;
      for (; ; ) {
        const ptrs = jointPtrs, outBase = out >>> 2;
        const { u32: heapU32 } = syncViews();
        for (let i = 0; i < 11; i++) heapU32[outBase + i] = ptrs[i];
        const status = module._cb2v2_joint_snapshot_get(world, out, jointCapacity, required);
        const { u32: u32After, f32: f32After } = syncViews();
        const n = u32After[required >>> 2];
        if (status === STATUS_CAPACITY && n > jointCapacity) {
          growJointBuffers(n);
          continue;
        }
        if (status) throw new Error(`joint snapshot failed (${status})`);
        if (n === 0) return { handles: EMPTY_U32, types: EMPTY_U32, values: EMPTY_F32 };
        if (jointValuesScratch.length < n * 9) jointValuesScratch = new Float32Array(jointCapacity * 9);
        const hBase = ptrs[0] >>> 2, tBase = ptrs[1] >>> 2, b2 = ptrs[2] >>> 2, b3 = ptrs[3] >>> 2, b4 = ptrs[4] >>> 2, b5 = ptrs[5] >>> 2, b6 = ptrs[6] >>> 2, b7 = ptrs[7] >>> 2, b8 = ptrs[8] >>> 2, b9 = ptrs[9] >>> 2, b10 = ptrs[10] >>> 2;
        for (let i = 0; i < n; i++) {
          const v = i * 9;
          jointValuesScratch[v] = f32After[b2 + i];
          jointValuesScratch[v + 1] = f32After[b3 + i];
          jointValuesScratch[v + 2] = f32After[b4 + i];
          jointValuesScratch[v + 3] = f32After[b5 + i];
          jointValuesScratch[v + 4] = f32After[b6 + i];
          jointValuesScratch[v + 5] = f32After[b7 + i];
          jointValuesScratch[v + 6] = f32After[b8 + i];
          jointValuesScratch[v + 7] = f32After[b9 + i];
          jointValuesScratch[v + 8] = f32After[b10 + i];
        }
        return { handles: u32After.subarray(hBase, hBase + (n << 2)), types: u32After.subarray(tBase, tBase + n), values: jointValuesScratch.subarray(0, n * 9) };
      }
    },
    events(world) {
      const view = this.eventsView(world, 255);
      return view.length === 0 ? new Uint8Array(0) : view.slice();
    },
    eventsView(world, mask = 255) {
      if (mask === 0) return EMPTY_U8;
      ensureEventsBuffer();
      const filtered = module._cb2v2_events_filtered;
      for (; ; ) {
        const status = filtered ? filtered(world, mask, eventsPtr, eventsCapacity, eventsRequired) : module._cb2v2_events(world, eventsPtr, eventsCapacity, eventsRequired);
        const { u32: heapU32, u8: heapU8 } = syncViews();
        const n = heapU32[eventsRequired >>> 2];
        if (status === STATUS_CAPACITY && n > eventsCapacity) {
          module._free(eventsPtr);
          while (eventsCapacity < n) eventsCapacity *= 2;
          eventsPtr = alloc(eventsCapacity * 184);
          continue;
        }
        if (status) throw new Error(`events failed (${status})`);
        if (n === 0) return EMPTY_U8;
        const bytes = n * 184;
        if ((mask & 127) === 0) return heapU8.subarray(eventsPtr, eventsPtr + bytes);
        if (eventsScratch.length < bytes) eventsScratch = new Uint8Array(eventsCapacity * 184);
        eventsScratch.set(heapU8.subarray(eventsPtr, eventsPtr + bytes), 0);
        return eventsScratch.subarray(0, bytes);
      }
    },
    queryView(world, payload) {
      ensureQueryBuffers(payload.byteLength);
      module.HEAPU8.set(payload, queryInPtr);
      for (; ; ) {
        const status = module._cb2v2_query(world, queryInPtr, payload.byteLength, queryOutPtr, queryOutCap, queryRequired);
        const { u32: heapU32, u8: heapU8 } = syncViews();
        const n = heapU32[queryRequired >>> 2];
        if (status === STATUS_CAPACITY && n > queryOutCap) {
          let nextCap = queryOutCap;
          while (nextCap < n) nextCap *= 2;
          const grown = alloc(nextCap * 48);
          module._free(queryOutPtr);
          queryOutPtr = grown;
          queryOutCap = nextCap;
          continue;
        }
        if (status) throw new Error(`query failed (${status})`);
        return n === 0 ? EMPTY_U8 : heapU8.subarray(queryOutPtr, queryOutPtr + n * 48);
      }
    },
    query(world, payload) {
      const view = this.queryView(world, payload);
      return view.length === 0 ? new Uint8Array(0) : view.slice();
    },
    debugDraw(world, flags, bounds) {
      let cap = 1 << 20, stringsCap = 1 << 20, values = alloc(cap * 4), strings = alloc(stringsCap);
      const required = u325(), stringsRequired = u325(), bp = bounds ? alloc(16) : 0;
      try {
        if (bounds && bp) module.HEAPF32.set(bounds, bp / 4);
        for (; ; ) {
          const status = module._cb2v2_debug_draw(world, flags, bp, values, cap, required, strings, stringsCap, stringsRequired);
          const dv = new DataView(module.HEAPU8.buffer), n = dv.getUint32(required, true), sn = dv.getUint32(stringsRequired, true);
          if (status === STATUS_CAPACITY && (n > cap || sn > stringsCap)) {
            if (n > cap) {
              const grown = alloc(n * 4);
              module._free(values);
              values = grown;
              cap = n;
            }
            if (sn > stringsCap) {
              const grown = alloc(sn);
              module._free(strings);
              strings = grown;
              stringsCap = sn;
            }
            continue;
          }
          if (status) throw new Error(`debug draw failed (${status})`);
          return { values: module.HEAPF32.slice(values / 4, values / 4 + n), strings: module.HEAPU8.slice(strings, strings + sn) };
        }
      } finally {
        freeAll([values, strings, required, stringsRequired, ...bp ? [bp] : []]);
      }
    },
    colliderContacts(world, collider) {
      ensureContactScratch(32);
      for (; ; ) {
        const { u32: hU32 } = syncViews();
        const hb = cQueryHp >>> 2;
        hU32[hb] = collider[0];
        hU32[hb + 1] = collider[1];
        hU32[hb + 2] = collider[2];
        hU32[hb + 3] = collider[3];
        const status = module._cb2v2_collider_contacts(world, cQueryHp, cQueryOutPtr, cQueryOutCap, cQueryReq);
        const { u32: u32After } = syncViews();
        const n = u32After[cQueryReq >>> 2];
        if (status === STATUS_CAPACITY && n > cQueryOutCap) {
          ensureContactScratch(n);
          continue;
        }
        if (status) throw new Error(`contact data failed (${status})`);
        if (n === 0) return EMPTY_U32;
        const ob = cQueryOutPtr >>> 2;
        return u32After.slice(ob, ob + (n << 2));
      }
    },
    contactIsValid(id) {
      ensureContactScratch(32);
      const { u32: hU32 } = syncViews();
      const hb = cQueryHp >>> 2;
      hU32[hb] = id[0];
      hU32[hb + 1] = id[1];
      hU32[hb + 2] = id[2];
      hU32[hb + 3] = id[3];
      const status = module._cb2v2_contact_is_valid(cQueryHp, cQueryReq);
      if (status) throw new Error(`contact validity failed (${status})`);
      return syncViews().u32[cQueryReq >>> 2] !== 0;
    },
    contactData(world, id) {
      ensureContactScratch(32);
      const { u32: hU32 } = syncViews();
      const hb = cQueryHp >>> 2;
      hU32[hb] = id[0];
      hU32[hb + 1] = id[1];
      hU32[hb + 2] = id[2];
      hU32[hb + 3] = id[3];
      const status = module._cb2v2_contact_data_get(world, cQueryHp, cQueryA, cQueryB, cQueryPoints);
      if (status) throw new Error(`contact data failed (${status})`);
      const { u32: u32After, f32: f32After, dv } = syncViews();
      const p = cQueryPoints, count = u32After[p + 8 >>> 2];
      const points = new Float64Array(4), separations = new Float32Array(2), impulses = new Float32Array(2);
      const tangentImpulses = new Float32Array(2), totalNormalImpulses = new Float32Array(2), normalVelocities = new Float32Array(2);
      const m = count < 2 ? count : 2;
      for (let i = 0; i < m; i++) {
        const q = p + 16 + i * 40, qf = q >>> 2;
        points[i * 2] = dv.getFloat64(q, true);
        points[i * 2 + 1] = dv.getFloat64(q + 8, true);
        separations[i] = f32After[qf + 4];
        impulses[i] = f32After[qf + 5];
        tangentImpulses[i] = f32After[qf + 6];
        totalNormalImpulses[i] = f32After[qf + 7];
        normalVelocities[i] = f32After[qf + 8];
      }
      const ab = cQueryA >>> 2, bb = cQueryB >>> 2, pb = p >>> 2;
      return {
        colliderA: u32After.slice(ab, ab + 4),
        colliderB: u32After.slice(bb, bb + 4),
        normal: f32After.slice(pb, pb + 2),
        pointCount: count,
        points,
        separations,
        impulses,
        tangentImpulses,
        totalNormalImpulses,
        normalVelocities
      };
    },
    getProfile(world) {
      const out = alloc(92);
      try {
        const status = module._cb2v2_world_profile_get(world, out);
        if (status) throw new Error(`profile read failed (${status})`);
        const names = ["step", "pairs", "collide", "solve", "solverSetup", "constraints", "prepareConstraints", "integrateVelocities", "warmStart", "solveImpulses", "integratePositions", "relaxImpulses", "restitution", "storeImpulses", "splitIslands", "transforms", "sensorHits", "jointEvents", "hitEvents", "refit", "bullets", "sleepIslands", "sensors"];
        return Object.fromEntries(names.map((name, i) => [name, module.HEAPF32[out / 4 + i]]));
      } finally {
        module._free(out);
      }
    },
    getCounters(world) {
      const out = alloc(148);
      try {
        const status = module._cb2v2_world_counters_get(world, out);
        if (status) throw new Error(`counters read failed (${status})`);
        const dv = new DataView(module.HEAPU8.buffer), names = ["bodyCount", "shapeCount", "contactCount", "jointCount", "islandCount", "stackUsed", "staticTreeHeight", "treeHeight", "taskCount"];
        const result = { byteCount: dv.getBigInt64(out, true) };
        for (let i = 0; i < names.length; i++) result[names[i]] = dv.getInt32(out + 8 + i * 4, true);
        result.colorCounts = Array.from({ length: 24 }, (_, i) => dv.getInt32(out + 44 + i * 4, true));
        result.awakeContactCount = dv.getInt32(out + 140, true);
        result.recycledContactCount = dv.getInt32(out + 144, true);
        return result;
      } finally {
        module._free(out);
      }
    },
    particleSystemSnapshot(world, system) {
      requireParticles();
      return particleRows(system, (hp, out, capacity, required) => module._cb2v2_particle_system_snapshot(world, hp, out, capacity, required));
    },
    particleRenderView(world, system) {
      requireParticles();
      if (!module._cb2v2_particle_render_buffers) {
        const b = this.particleSystemSnapshot(world, system), n = b.flags.length, pos = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
          pos[i * 2] = b.values[i * 5];
          pos[i * 2 + 1] = b.values[i * 5 + 1];
        }
        return { count: n, positions: pos, colors: b.colors };
      }
      if (!pRenderReq) {
        pRenderHp = alloc(16);
        pRenderReq = u325();
      }
      const sk = slotKey(world, system);
      let buf = pRenderSlots.get(sk);
      if (!buf) {
        const cap = 1024;
        buf = { cap, xy: alloc(cap * 8), rgba: alloc(cap * 4) };
        pRenderSlots.set(sk, buf);
      }
      writeHandle(pRenderHp, system);
      for (; ; ) {
        const status = module._cb2v2_particle_render_buffers(world, pRenderHp, buf.xy, buf.rgba, buf.cap, pRenderReq);
        const { u32: heapU32, f32: heapF32, u8: heapU8 } = syncViews();
        const n = heapU32[pRenderReq >>> 2];
        if (status === STATUS_CAPACITY && n > buf.cap) {
          let next = buf.cap;
          while (next < n) next *= 2;
          const xy = alloc(next * 8), rgba2 = alloc(next * 4);
          module._free(buf.xy);
          module._free(buf.rgba);
          buf.xy = xy;
          buf.rgba = rgba2;
          buf.cap = next;
          writeHandle(pRenderHp, system);
          continue;
        }
        if (status) throw new Error(`particle render read failed (${status})`);
        if (n === 0) return { count: 0, positions: EMPTY_F32, colors: EMPTY_U8 };
        const xyBase = buf.xy >>> 2;
        return { count: n, positions: heapF32.subarray(xyBase, xyBase + (n << 1)), colors: heapU8.subarray(buf.rgba, buf.rgba + (n << 2)) };
      }
    },
    particleSurfaceView(world, system) {
      requireParticles();
      if (!module._cb2v2_particle_surface_buffers) {
        return { count: 0, anisotropy: EMPTY_F32, foam: EMPTY_F32 };
      }
      if (!pSurfReq) {
        if (!pSurfHp) pSurfHp = alloc(16);
        pSurfReq = u325();
      }
      const sk = slotKey(world, system);
      let buf = pSurfSlots.get(sk);
      if (!buf) {
        const cap = 1024;
        buf = { cap, aniso: alloc(cap * 12), foam: alloc(cap * 4) };
        pSurfSlots.set(sk, buf);
      }
      writeHandle(pSurfHp, system);
      for (; ; ) {
        const status = module._cb2v2_particle_surface_buffers(world, pSurfHp, buf.aniso, buf.foam, buf.cap, pSurfReq);
        const { u32: heapU32, f32: heapF32 } = syncViews();
        const n = heapU32[pSurfReq >>> 2];
        if (status === STATUS_CAPACITY && n > buf.cap) {
          let next = buf.cap;
          while (next < n) next *= 2;
          const aniso = alloc(next * 12), foam = alloc(next * 4);
          module._free(buf.aniso);
          module._free(buf.foam);
          buf.aniso = aniso;
          buf.foam = foam;
          buf.cap = next;
          writeHandle(pSurfHp, system);
          continue;
        }
        if (status) throw new Error(`particle surface read failed (${status})`);
        if (n === 0) return { count: 0, anisotropy: EMPTY_F32, foam: EMPTY_F32 };
        const aBase = buf.aniso >>> 2, fBase = buf.foam >>> 2;
        return {
          count: n,
          anisotropy: heapF32.subarray(aBase, aBase + n * 3),
          foam: heapF32.subarray(fBase, fBase + n)
        };
      }
    },
    particleSensorRead(world, system, slot) {
      requireParticles();
      if (!module._cb2v2_particle_sensor_read) {
        return {
          signedMassFlux: 0,
          instantaneousFluxRate: 0,
          signedCrossingCount: 0,
          bandParticleCount: 0,
          bandMass: 0,
          meanSpeed: 0,
          phaseCounts: new Uint32Array(16)
        };
      }
      if (!pSurfHp) pSurfHp = alloc(16);
      if (!pSensorPtr) pSensorPtr = alloc(88);
      writeHandle(pSurfHp, system);
      const status = module._cb2v2_particle_sensor_read(world, pSurfHp, slot >>> 0, pSensorPtr);
      if (status) throw new Error(`particle sensor read failed (${status})`);
      const { u32: heapU32, f32: heapF32 } = syncViews();
      const b = pSensorPtr >>> 2;
      return {
        signedMassFlux: heapF32[b],
        instantaneousFluxRate: heapF32[b + 1],
        signedCrossingCount: heapU32[b + 2] | 0,
        bandParticleCount: heapU32[b + 3],
        bandMass: heapF32[b + 4],
        meanSpeed: heapF32[b + 5],
        phaseCounts: heapU32.slice(b + 6, b + 22)
      };
    },
    particleQueryRegion(world, system, bounds) {
      requireParticles();
      if (bounds.length !== 4 || Array.from(bounds).some((x) => !Number.isFinite(x))) throw new TypeError("particle region requires four finite bounds");
      return particleRows(system, (hp, out, capacity, required) => module._cb2v2_particle_query_region(world, hp, bounds[0], bounds[1], bounds[2], bounds[3], out, capacity, required));
    },
    particleRayCast(world, system, segment) {
      requireParticles();
      if (segment.length !== 4 || Array.from(segment).some((x) => !Number.isFinite(x))) throw new TypeError("particle ray requires four finite endpoints");
      const hp = alloc(16), required = u325(), out = alloc(36);
      try {
        writeHandle(hp, system);
        const status = module._cb2v2_particle_ray_cast(world, hp, segment[0], segment[1], segment[2], segment[3], 0, 0, required);
        const n = syncViews().u32[required >>> 2];
        if (status !== STATUS_CAPACITY && status !== 0) throw new Error(`particle ray read failed (${status})`);
        if (!n) return void 0;
        const finalStatus = module._cb2v2_particle_ray_cast(world, hp, segment[0], segment[1], segment[2], segment[3], out, 1, required);
        if (finalStatus) throw new Error(`particle ray read failed (${finalStatus})`);
        const { u32: heapU32, f32: heapF32 } = syncViews();
        const b = out >>> 2;
        return {
          handle: new Uint32Array([heapU32[b], heapU32[b + 1], heapU32[b + 2], heapU32[b + 3]]),
          point: new Float32Array([heapF32[b + 4], heapF32[b + 5]]),
          normal: new Float32Array([heapF32[b + 6], heapF32[b + 7]]),
          fraction: heapF32[b + 8]
        };
      } finally {
        freeAll([out, required, hp]);
      }
    },
    particleGroupSnapshot(world, system) {
      requireParticles();
      return particleGroups(system, (hp, out, capacity, required) => module._cb2v2_particle_group_snapshot(world, hp, out, capacity, required));
    },
    softbodyMeshView(world, softbody) {
      requireSoftbody();
      ensureSoftbodyScratch();
      const sk = slotKey(world, softbody);
      let buf = sbMeshSlots.get(sk);
      if (!buf) {
        const cap = 256;
        buf = { cap, xy: alloc(cap * 8), vel: alloc(cap * 8) };
        sbMeshSlots.set(sk, buf);
      }
      writeHandle(sbHp, softbody);
      for (; ; ) {
        const status = module._cb2v2_softbody_mesh_buffers(world, sbHp, buf.xy, buf.vel, buf.cap, sbReq);
        const { u32: heapU32, f32: heapF32 } = syncViews();
        const n = heapU32[sbReq >>> 2];
        if (status === STATUS_CAPACITY && n > buf.cap) {
          let next = buf.cap;
          while (next < n) next *= 2;
          const xy = alloc(next * 8), vel = alloc(next * 8);
          module._free(buf.xy);
          module._free(buf.vel);
          buf.xy = xy;
          buf.vel = vel;
          buf.cap = next;
          writeHandle(sbHp, softbody);
          continue;
        }
        if (status) throw new Error(`softbody mesh read failed (${status})`);
        if (n === 0) return { vertexCount: 0, positions: EMPTY_F32, velocities: EMPTY_F32 };
        const xyBase = buf.xy >>> 2, velBase = buf.vel >>> 2;
        return {
          vertexCount: n,
          positions: heapF32.subarray(xyBase, xyBase + (n << 1)),
          velocities: heapF32.subarray(velBase, velBase + (n << 1))
        };
      }
    },
    softbodyMeshSnapshot(world, softbody) {
      const view = this.softbodyMeshView(world, softbody);
      return view.vertexCount === 0 ? { vertexCount: 0, positions: new Float32Array(0), velocities: new Float32Array(0) } : { vertexCount: view.vertexCount, positions: view.positions.slice(), velocities: view.velocities.slice() };
    },
    softbodyTriangles(world, softbody) {
      requireSoftbody();
      ensureSoftbodyScratch();
      writeHandle(sbHp, softbody);
      for (; ; ) {
        const status = module._cb2v2_softbody_triangles_get(world, sbHp, sbTriPtr, sbTriCap, sbReq);
        const { u32: heapU32 } = syncViews();
        const n = heapU32[sbReq >>> 2];
        if (status === STATUS_CAPACITY && n > sbTriCap) {
          let next = sbTriCap;
          while (next < n) next *= 2;
          const grown = alloc(next * 12);
          module._free(sbTriPtr);
          sbTriPtr = grown;
          sbTriCap = next;
          writeHandle(sbHp, softbody);
          continue;
        }
        if (status) throw new Error(`softbody triangles read failed (${status})`);
        if (n === 0) return new Uint32Array(0);
        const base = sbTriPtr >>> 2;
        return heapU32.slice(base, base + n * 3);
      }
    },
    softbodyMetrics(world, softbody) {
      requireSoftbody();
      ensureSoftbodyScratch();
      writeHandle(sbHp, softbody);
      const status = module._cb2v2_softbody_metrics_get(world, sbHp, sbMetricsPtr);
      if (status) throw new Error(`softbody metrics read failed (${status})`);
      const { u32: heapU32, f32: heapF32 } = syncViews();
      const b = sbMetricsPtr >>> 2;
      return {
        vertexCount: heapU32[b],
        triangleCount: heapU32[b + 1],
        boundaryEdgeCount: heapU32[b + 2],
        simdBackendId: heapU32[b + 3],
        restArea: heapF32[b + 4],
        currentArea: heapF32[b + 5],
        minDetF: heapF32[b + 6],
        totalEnergy: heapF32[b + 7],
        momentumX: heapF32[b + 8],
        momentumY: heapF32[b + 9],
        awake: heapU32[b + 10] !== 0
      };
    },
    softbodyTriangleEnergy(world, softbody) {
      requireSoftbody();
      if (!module._cb2v2_softbody_triangle_energy_get) {
        return { triangleCount: 0, energyDensity: new Float32Array(0), plasticStrain: new Float32Array(0) };
      }
      ensureSoftbodyScratch();
      if (!sbEnergyPtr) {
        sbEnergyPtr = alloc(sbEnergyCap * 4);
        sbPlasticPtr = alloc(sbEnergyCap * 4);
      }
      writeHandle(sbHp, softbody);
      for (; ; ) {
        const status = module._cb2v2_softbody_triangle_energy_get(world, sbHp, sbEnergyPtr, sbPlasticPtr, sbEnergyCap, sbReq);
        const { u32: heapU32, f32: heapF32 } = syncViews();
        const n = heapU32[sbReq >>> 2];
        if (status === STATUS_CAPACITY && n > sbEnergyCap) {
          let next = sbEnergyCap;
          while (next < n) next *= 2;
          const ePtr = alloc(next * 4), pPtr = alloc(next * 4);
          module._free(sbEnergyPtr);
          module._free(sbPlasticPtr);
          sbEnergyPtr = ePtr;
          sbPlasticPtr = pPtr;
          sbEnergyCap = next;
          writeHandle(sbHp, softbody);
          continue;
        }
        if (status) throw new Error(`softbody triangle energy read failed (${status})`);
        if (n === 0) return { triangleCount: 0, energyDensity: new Float32Array(0), plasticStrain: new Float32Array(0) };
        const eBase = sbEnergyPtr >>> 2, pBase = sbPlasticPtr >>> 2;
        return {
          triangleCount: n,
          energyDensity: heapF32.slice(eBase, eBase + n),
          plasticStrain: heapF32.slice(pBase, pBase + n)
        };
      }
    },
    softbodyTriangleMaterials(world, softbody) {
      requireSoftbody();
      if (!module._cb2v2_softbody_triangle_materials_get) return new Uint8Array(0);
      ensureSoftbodyScratch();
      let cap = 256, out = alloc(cap);
      try {
        writeHandle(sbHp, softbody);
        for (; ; ) {
          const status = module._cb2v2_softbody_triangle_materials_get(world, sbHp, out, cap, sbReq);
          const { u32: heapU32, u8: heapU8 } = syncViews();
          const n = heapU32[sbReq >>> 2];
          if (status === STATUS_CAPACITY && n > cap) {
            const grown = alloc(n);
            module._free(out);
            out = grown;
            cap = n;
            writeHandle(sbHp, softbody);
            continue;
          }
          if (status) throw new Error(`softbody triangle materials read failed (${status})`);
          return n === 0 ? new Uint8Array(0) : heapU8.slice(out, out + n);
        }
      } finally {
        module._free(out);
      }
    },
    softbodyCutSegment(world, softbody, ax, ay, bx, by, minPinCap) {
      requireSoftbody();
      if (!module._cb2v2_softbody_cut_segment) {
        throw new Error("softbodyCutSegment is unavailable in this runtime");
      }
      ensureSoftbodyScratch();
      const maxChildren = 64, maxPins = Math.max(256, minPinCap ?? 0);
      const outChildren = alloc(maxChildren * 16);
      const outMigPins = alloc(maxPins * 16);
      const outMigOwners = alloc(maxPins * 16);
      const outDetPins = alloc(maxPins * 16);
      const outResult = alloc(24);
      try {
        writeHandle(sbHp, softbody);
        const status = module._cb2v2_softbody_cut_segment(
          world,
          sbHp,
          ax,
          ay,
          bx,
          by,
          outChildren,
          maxChildren,
          outMigPins,
          outMigOwners,
          maxPins,
          outDetPins,
          maxPins,
          outResult
        );
        if (status) throw new Error(`softbody cut failed (${status})`);
        let { u32: heapU32 } = syncViews();
        const rb = outResult >>> 2;
        const createdSplits = heapU32[rb];
        const childCount = Math.min(heapU32[rb + 1], maxChildren);
        const migCount = Math.min(heapU32[rb + 2], maxPins);
        const detCount = Math.min(heapU32[rb + 3], maxPins);
        const vMapCount = heapU32[rb + 4];
        const tMapCount = heapU32[rb + 5];
        const cb = outChildren >>> 2, mb = outMigPins >>> 2, ob = outMigOwners >>> 2, db = outDetPins >>> 2;
        const childHandles = heapU32.slice(cb, cb + childCount * 4);
        const migratedPinHandles = heapU32.slice(mb, mb + migCount * 4);
        const migratedPinOwners = heapU32.slice(ob, ob + migCount * 4);
        const detachedPinHandles = heapU32.slice(db, db + detCount * 4);
        let vertexMapBodies = new Uint32Array(0), vertexMapIndices = new Uint32Array(0);
        let triangleMapBodies = new Uint32Array(0), triangleMapIndices = new Uint32Array(0);
        if ((vMapCount > 0 || tMapCount > 0) && module._cb2v2_softbody_split_maps_get) {
          const vb = alloc(Math.max(1, vMapCount) * 4), vi = alloc(Math.max(1, vMapCount) * 4);
          const tb = alloc(Math.max(1, tMapCount) * 4), ti = alloc(Math.max(1, tMapCount) * 4);
          try {
            const mst = module._cb2v2_softbody_split_maps_get(world, 0, 0, vb, vi, vMapCount, tb, ti, tMapCount);
            if (mst === 0) {
              heapU32 = syncViews().u32;
              vertexMapBodies = heapU32.slice(vb >>> 2, (vb >>> 2) + vMapCount);
              vertexMapIndices = heapU32.slice(vi >>> 2, (vi >>> 2) + vMapCount);
              triangleMapBodies = heapU32.slice(tb >>> 2, (tb >>> 2) + tMapCount);
              triangleMapIndices = heapU32.slice(ti >>> 2, (ti >>> 2) + tMapCount);
            }
          } finally {
            freeAll([vb, vi, tb, ti]);
          }
        }
        return {
          createdSplits,
          childHandles,
          migratedPinHandles,
          migratedPinOwners,
          detachedPinHandles,
          vertexMapBodies,
          vertexMapIndices,
          triangleMapBodies,
          triangleMapIndices
        };
      } finally {
        freeAll([outChildren, outMigPins, outMigOwners, outDetPins, outResult]);
      }
    },
    softbodyWeld(world, intoSoftbody, fromSoftbody, maxDistance, minPinCap) {
      requireSoftbody();
      if (!module._cb2v2_softbody_weld) throw new Error("softbodyWeld is unavailable in this runtime");
      const hpInto = alloc(16), hpFrom = alloc(16), maxPins = Math.max(256, (minPinCap ?? 0) | 0);
      const outPins = alloc(maxPins * 16), outRes = alloc(20);
      let vCap = 1024, tCap = 2048;
      let outV = alloc(vCap * 4), outT = alloc(tCap * 4);
      try {
        writeHandle(hpInto, intoSoftbody);
        writeHandle(hpFrom, fromSoftbody);
        for (; ; ) {
          const status = module._cb2v2_softbody_weld(world, hpInto, hpFrom, maxDistance, outPins, maxPins, outV, vCap, outT, tCap, outRes);
          const { u32: heapU32, u8: heapU8 } = syncViews();
          const rb = outRes >>> 2;
          const reqV = heapU32[rb + 3], reqT = heapU32[rb + 4];
          if (status === STATUS_CAPACITY && (reqV > vCap || reqT > tCap)) {
            if (reqV > vCap) {
              module._free(outV);
              vCap = reqV;
              outV = alloc(vCap * 4);
            }
            if (reqT > tCap) {
              module._free(outT);
              tCap = reqT;
              outT = alloc(tCap * 4);
            }
            writeHandle(hpInto, intoSoftbody);
            writeHandle(hpFrom, fromSoftbody);
            continue;
          }
          if (status) throw new Error(`softbody weld failed (${status})`);
          const weldedVertices = heapU32[rb];
          const weldedEdges = heapU32[rb + 1];
          const migCount = Math.min(heapU32[rb + 2], maxPins);
          const i32 = new Int32Array(heapU8.buffer);
          return {
            weldedVertices,
            weldedEdges,
            migratedPinHandles: heapU32.slice(outPins >>> 2, (outPins >>> 2) + migCount * 4),
            vertexMap: i32.slice(outV >>> 2, (outV >>> 2) + reqV),
            triangleMap: i32.slice(outT >>> 2, (outT >>> 2) + reqT)
          };
        }
      } finally {
        freeAll([hpInto, hpFrom, outPins, outRes, outV, outT]);
      }
    },
    softbodyTearEvents(world) {
      if (typeof module._cb2v2_feature_mask !== "function" || (module._cb2v2_feature_mask() & 2) === 0 || !module._cb2v2_softbody_tear_events) {
        return [];
      }
      const EVENT_BYTES = 1840;
      const EVENT_U32 = EVENT_BYTES >>> 2;
      const required = u325();
      let cap = 16;
      let out = alloc(cap * EVENT_BYTES);
      try {
        for (; ; ) {
          const status = module._cb2v2_softbody_tear_events(world, out, cap, required);
          let { u32: heapU32 } = syncViews();
          const n = heapU32[required >>> 2];
          if (status === STATUS_CAPACITY && n > cap) {
            const grown = alloc(n * EVENT_BYTES);
            module._free(out);
            out = grown;
            cap = n;
            continue;
          }
          if (status) throw new Error(`softbody tear events failed (${status})`);
          if (n === 0) return [];
          const rawMeta = [];
          const base = out >>> 2;
          for (let i = 0; i < n; i++) {
            const u = base + i * EVENT_U32;
            const childCount = Math.min(heapU32[u + 5], 16);
            const totalMig = heapU32[u + 70];
            const totalDet = heapU32[u + 327];
            const inlineMig = Math.min(totalMig, 32);
            const inlineDet = Math.min(totalDet, 32);
            rawMeta.push({
              parentHandle: heapU32.slice(u, u + 4),
              createdSplits: heapU32[u + 4],
              childHandles: heapU32.slice(u + 6, u + 6 + childCount * 4),
              totalMig,
              totalDet,
              migratedPinHandles: heapU32.slice(u + 71, u + 71 + inlineMig * 4),
              migratedPinOwners: heapU32.slice(u + 199, u + 199 + inlineMig * 4),
              detachedPinHandles: heapU32.slice(u + 328, u + 328 + inlineDet * 4),
              vMapCount: heapU32[u + 457],
              tMapCount: heapU32[u + 459]
            });
          }
          const results = [];
          for (let i = 0; i < n; i++) {
            const m = rawMeta[i];
            let { migratedPinHandles, migratedPinOwners, detachedPinHandles } = m;
            if ((m.totalMig > 32 || m.totalDet > 32) && module._cb2v2_softbody_tear_pins_get) {
              const mp = alloc(Math.max(1, m.totalMig) * 16);
              const mo = alloc(Math.max(1, m.totalMig) * 16);
              const dp = alloc(Math.max(1, m.totalDet) * 16);
              try {
                const pst = module._cb2v2_softbody_tear_pins_get(world, i, mp, mo, m.totalMig, dp, m.totalDet);
                if (pst === 0) {
                  heapU32 = syncViews().u32;
                  migratedPinHandles = heapU32.slice(mp >>> 2, (mp >>> 2) + m.totalMig * 4);
                  migratedPinOwners = heapU32.slice(mo >>> 2, (mo >>> 2) + m.totalMig * 4);
                  detachedPinHandles = heapU32.slice(dp >>> 2, (dp >>> 2) + m.totalDet * 4);
                }
              } finally {
                freeAll([mp, mo, dp]);
              }
            }
            let vertexMapBodies = new Uint32Array(0), vertexMapIndices = new Uint32Array(0);
            let triangleMapBodies = new Uint32Array(0), triangleMapIndices = new Uint32Array(0);
            if ((m.vMapCount > 0 || m.tMapCount > 0) && module._cb2v2_softbody_split_maps_get) {
              const vb = alloc(Math.max(1, m.vMapCount) * 4), vi = alloc(Math.max(1, m.vMapCount) * 4);
              const tb = alloc(Math.max(1, m.tMapCount) * 4), ti = alloc(Math.max(1, m.tMapCount) * 4);
              try {
                const mst = module._cb2v2_softbody_split_maps_get(world, 1, i, vb, vi, m.vMapCount, tb, ti, m.tMapCount);
                if (mst === 0) {
                  heapU32 = syncViews().u32;
                  vertexMapBodies = heapU32.slice(vb >>> 2, (vb >>> 2) + m.vMapCount);
                  vertexMapIndices = heapU32.slice(vi >>> 2, (vi >>> 2) + m.vMapCount);
                  triangleMapBodies = heapU32.slice(tb >>> 2, (tb >>> 2) + m.tMapCount);
                  triangleMapIndices = heapU32.slice(ti >>> 2, (ti >>> 2) + m.tMapCount);
                }
              } finally {
                freeAll([vb, vi, tb, ti]);
              }
            }
            results.push({
              parentHandle: m.parentHandle,
              createdSplits: m.createdSplits,
              childHandles: m.childHandles,
              migratedPinHandles,
              migratedPinOwners,
              detachedPinHandles,
              vertexMapBodies,
              vertexMapIndices,
              triangleMapBodies,
              triangleMapIndices
            });
          }
          return results;
        }
      } finally {
        freeAll([out, required]);
      }
    },
    softbodyHitEvents(world) {
      if (typeof module._cb2v2_feature_mask !== "function" || (module._cb2v2_feature_mask() & 2) === 0 || !module._cb2v2_softbody_hit_events) {
        return [];
      }
      const EVENT_BYTES = 76;
      const EVENT_U32 = 19;
      const required = u325();
      let cap = 32;
      let out = alloc(cap * EVENT_BYTES);
      try {
        for (; ; ) {
          const status = module._cb2v2_softbody_hit_events(world, out, cap, required);
          const { u32: heapU32, f32: heapF32 } = syncViews();
          const n = heapU32[required >>> 2];
          if (status === STATUS_CAPACITY && n > cap) {
            const grown = alloc(n * EVENT_BYTES);
            module._free(out);
            out = grown;
            cap = n;
            continue;
          }
          if (status) throw new Error(`softbody hit events failed (${status})`);
          if (n === 0) return [];
          const results = [];
          const base = out >>> 2;
          for (let i = 0; i < n; i++) {
            const u = base + i * EVENT_U32;
            results.push({
              softBodyHandle: heapU32.slice(u, u + 4),
              otherKind: heapU32[u + 4],
              otherHandle: heapU32.slice(u + 5, u + 9),
              pointX: heapF32[u + 9],
              pointY: heapF32[u + 10],
              normalX: heapF32[u + 11],
              normalY: heapF32[u + 12],
              approachSpeed: heapF32[u + 13],
              impulse: heapF32[u + 14],
              triangleIndex: heapU32[u + 15],
              w0: heapF32[u + 16],
              w1: heapF32[u + 17],
              w2: heapF32[u + 18]
            });
          }
          return results;
        }
      } finally {
        freeAll([out, required]);
      }
    },
    softbodyQuery(world, queryKind, p0x, p0y, p1x, p1y, filterU32x4, targetSoftbody) {
      const fn = module._cb2v2_softbody_query;
      if (typeof fn !== "function") return [];
      ensureSbQScratch(16);
      let filterPtr = 0;
      let targetPtr = 0;
      if (filterU32x4 && filterU32x4.length >= 4) {
        const { u32: hU32 } = syncViews();
        const b = sbQFilterPtr >> 2;
        hU32[b] = filterU32x4[0];
        hU32[b + 1] = filterU32x4[1];
        hU32[b + 2] = filterU32x4[2];
        hU32[b + 3] = filterU32x4[3];
        filterPtr = sbQFilterPtr;
      }
      if (targetSoftbody && targetSoftbody.length >= 4) {
        const { u32: hU32 } = syncViews();
        const b = sbQTargetPtr >> 2;
        hU32[b] = targetSoftbody[0];
        hU32[b + 1] = targetSoftbody[1];
        hU32[b + 2] = targetSoftbody[2];
        hU32[b + 3] = targetSoftbody[3];
        targetPtr = sbQTargetPtr;
      }
      for (; ; ) {
        const status = fn(world, queryKind >>> 0, p0x, p0y, p1x, p1y, filterPtr, targetPtr, sbQOutPtr, sbQOutCap, sbQReqPtr);
        const { u32: heapU32, f32: heapF32 } = syncViews();
        const count = heapU32[sbQReqPtr >> 2];
        if (status === STATUS_CAPACITY && count > sbQOutCap) {
          ensureSbQScratch(count);
          continue;
        }
        if (status !== 0 || count === 0) return [];
        const out = new Array(count);
        for (let i = 0; i < count; i++) {
          const u = sbQOutPtr + i * 52 >> 2;
          out[i] = {
            softBodyHandle: heapU32.slice(u, u + 4),
            pointX: heapF32[u + 4],
            pointY: heapF32[u + 5],
            normalX: heapF32[u + 6],
            normalY: heapF32[u + 7],
            fraction: heapF32[u + 8],
            triangleIndex: heapU32[u + 9],
            w0: heapF32[u + 10],
            w1: heapF32[u + 11],
            w2: heapF32[u + 12]
          };
        }
        return out;
      }
    }
  };
}
function createCoreBackend(module) {
  const base = createBackend(module);
  let crossings = 0;
  const hit = (fn) => {
    crossings++;
    return fn();
  };
  return {
    featureMask: () => hit(() => base.featureMask()),
    get crossings() {
      return crossings;
    },
    resetCrossings() {
      crossings = 0;
    },
    createWorld: (gx, gy, workers) => hit(() => base.createWorld(gx, gy, workers)),
    destroyWorld: (world) => hit(() => base.destroyWorld(world)),
    reserve: (world, type) => hit(() => base.reserve(world, type)),
    submit: (world, stream) => hit(() => base.submit(world, stream)),
    submitDetailed: (world, stream) => hit(() => base.submitDetailed(world, stream)),
    step: (world, dt, substeps) => hit(() => base.step(world, dt, substeps)),
    snapshot: (world) => hit(() => base.snapshot(world)),
    snapshotView: (world) => hit(() => base.snapshotView(world)),
    snapshotColumns: (world) => hit(() => base.snapshotColumns(world)),
    jointSnapshot: (world) => hit(() => base.jointSnapshot(world)),
    jointSnapshotView: (world) => hit(() => base.jointSnapshotView(world)),
    events: (world) => hit(() => base.events(world)),
    eventsView: (world, mask) => hit(() => base.eventsView(world, mask)),
    query: (world, payload) => hit(() => base.query(world, payload)),
    queryView: (world, payload) => hit(() => base.queryView(world, payload)),
    debugDraw: (world, flags, bounds) => hit(() => base.debugDraw(world, flags, bounds)),
    colliderContacts: (world, collider) => hit(() => base.colliderContacts(world, collider)),
    contactIsValid: (id) => hit(() => base.contactIsValid(id)),
    contactData: (world, id) => hit(() => base.contactData(world, id)),
    getProfile: (world) => hit(() => base.getProfile(world)),
    getCounters: (world) => hit(() => base.getCounters(world)),
    particleSystemSnapshot: (world, system) => hit(() => base.particleSystemSnapshot(world, system)),
    particleRenderView: (world, system) => hit(() => base.particleRenderView(world, system)),
    particleSurfaceView: (world, system) => hit(() => base.particleSurfaceView(world, system)),
    particleSensorRead: (world, system, slot) => hit(() => base.particleSensorRead(world, system, slot)),
    particleQueryRegion: (world, system, bounds) => hit(() => base.particleQueryRegion(world, system, bounds)),
    particleRayCast: (world, system, segment) => hit(() => base.particleRayCast(world, system, segment)),
    particleGroupSnapshot: (world, system) => hit(() => base.particleGroupSnapshot(world, system)),
    softbodyMeshView: (world, softbody) => hit(() => base.softbodyMeshView(world, softbody)),
    softbodyMeshSnapshot: (world, softbody) => hit(() => base.softbodyMeshSnapshot(world, softbody)),
    softbodyTriangles: (world, softbody) => hit(() => base.softbodyTriangles(world, softbody)),
    softbodyMetrics: (world, softbody) => hit(() => base.softbodyMetrics(world, softbody)),
    softbodyTriangleEnergy: (world, softbody) => hit(() => base.softbodyTriangleEnergy(world, softbody)),
    softbodyCutSegment: (world, softbody, ax, ay, bx, by, minPinCap) => hit(() => base.softbodyCutSegment(world, softbody, ax, ay, bx, by, minPinCap)),
    softbodyTriangleMaterials: (world, softbody) => hit(() => base.softbodyTriangleMaterials(world, softbody)),
    softbodyWeld: (world, into, from, maxDist, minPinCap) => hit(() => base.softbodyWeld(world, into, from, maxDist, minPinCap)),
    softbodyTearEvents: (world) => hit(() => base.softbodyTearEvents(world)),
    softbodyHitEvents: (world) => hit(() => base.softbodyHitEvents(world)),
    softbodyQuery: (world, kind, p0x, p0y, p1x, p1y, filter, target) => hit(() => base.softbodyQuery(world, kind, p0x, p0y, p1x, p1y, filter, target)),
    releaseSlotBuffers: (world, type, slot) => base.releaseSlotBuffers(world, type, slot)
  };
}

// v2/packages/core/src/scheduler.ts
var FixedStepScheduler = class {
  /** Access dt. */
  dt;
  /** Access subSteps. */
  subSteps;
  /** Access maxStepsPerFrame. */
  maxStepsPerFrame;
  /** Access droppedSteps. */
  droppedSteps = 0;
  accumulator = 0;
  /** Create an instance. */
  constructor(dt = 1 / 60, subSteps = 4, maxStepsPerFrame = 4) {
    if (!(dt > 0) || !Number.isFinite(dt) || subSteps < 1 || maxStepsPerFrame < 1)
      throw new RangeError("invalid scheduler settings");
    this.dt = dt;
    this.subSteps = subSteps;
    this.maxStepsPerFrame = maxStepsPerFrame;
  }
  /** Access advance. */
  advance(frameSeconds) {
    if (!(frameSeconds >= 0) || !Number.isFinite(frameSeconds))
      throw new RangeError("frameSeconds must be finite and nonnegative");
    this.accumulator += frameSeconds;
    const available = Math.floor(
      (this.accumulator + this.dt * 1e-10) / this.dt
    );
    const steps = Math.min(available, this.maxStepsPerFrame);
    if (available > steps) {
      this.droppedSteps += available - steps;
      this.accumulator -= (available - steps) * this.dt;
    }
    this.accumulator -= steps * this.dt;
    if (this.accumulator < 0 && this.accumulator > -this.dt * 1e-8)
      this.accumulator = 0;
    return { steps, alpha: this.accumulator / this.dt };
  }
};

// v2/packages/web/src/index.ts
function defaultRuntimeHref() {
  return new URL("./runtime/cb2v2.js", import.meta.url).href;
}
function defaultWasmHref() {
  return new URL("./runtime/cb2v2.wasm", import.meta.url).href;
}
async function initBox2DWeb(options = {}) {
  let factory = options.moduleFactory;
  if (!factory) {
    const runtimeHref = options.runtimeUrl ? String(options.runtimeUrl) : defaultRuntimeHref();
    const imported = await import(
      /* @vite-ignore */
      runtimeHref
    );
    if (typeof imported.default !== "function") {
      throw new TypeError(`Expected default Emscripten module factory from ${runtimeHref}`);
    }
    factory = imported.default;
  }
  const wasmHref = options.wasmUrl ? String(options.wasmUrl) : options.runtimeUrl ? void 0 : defaultWasmHref();
  const locateFile = options.locateFile ?? ((path, scriptDirectory) => {
    if (path.endsWith(".wasm") && wasmHref) return wasmHref;
    return `${scriptDirectory}${path}`;
  });
  const binaryBytes = options.wasmBinary ? options.wasmBinary instanceof Uint8Array ? options.wasmBinary : ArrayBuffer.isView(options.wasmBinary) ? new Uint8Array(options.wasmBinary.buffer, options.wasmBinary.byteOffset, options.wasmBinary.byteLength) : new Uint8Array(options.wasmBinary) : void 0;
  const module = await factory({
    ...binaryBytes ? { wasmBinary: binaryBytes } : {},
    ...options.instantiateWasm ? { instantiateWasm: options.instantiateWasm } : {},
    locateFile
  });
  const backend = createCoreBackend(module);
  return {
    module,
    backend,
    createWorld: (def = {}) => createWorld(backend, def)
  };
}
async function createBox2DWorld(options = {}) {
  const {
    runtimeUrl,
    wasmUrl,
    wasmBinary,
    instantiateWasm,
    locateFile,
    moduleFactory,
    ...worldDef
  } = options;
  const runtime = await initBox2DWeb({ runtimeUrl, wasmUrl, wasmBinary, instantiateWasm, locateFile, moduleFactory });
  const world = runtime.createWorld(worldDef);
  return { ...runtime, world };
}
export {
  BodyImpl,
  CONTINUUM_MAX_ACT_CHANNELS,
  CONTINUUM_MAX_MATERIALS,
  CONTINUUM_NO_CHANNEL,
  ColliderImpl,
  ContactImpl,
  ContinuumSoftBodyImpl,
  ContinuumSoftBodyPinImpl,
  DestroyedError,
  EventsImpl,
  FixedStepScheduler,
  GEAR_OPCODE,
  GearJointImpl,
  JointImpl,
  L1ContactError,
  PARTICLE_EFFECTOR_KIND,
  PARTICLE_MAX_EFFECTORS,
  PARTICLE_MAX_PHASES,
  PARTICLE_MAX_SENSORS,
  ParticleGroupImpl,
  ParticleImpl,
  ParticleSystemImpl,
  PhysicsBatchError,
  QueryImpl,
  RulesImpl,
  SOFTBODY_FEATURE,
  SOFTBODY_HANDLE_TYPE,
  SOFTBODY_OPCODE,
  UnsupportedError,
  UnsupportedFeatureError,
  WorldImpl,
  createBackend,
  createBox2DWorld,
  createCoreBackend,
  createHydroStreamEmitterState,
  createWorld,
  encodeContinuumChannelActivationRecord,
  encodeContinuumChannelCpgRecord,
  encodeContinuumCreatePayload,
  encodeContinuumCreateRecord,
  encodeContinuumMaterialDefRecord,
  encodeGearCreateRecord,
  encodeGearRecord,
  initBox2DWeb,
  solveHydroJetBallistics,
  stepHydroStreamEmitter,
  validateParticleCohesion,
  validateParticleFrictionAngle
};
