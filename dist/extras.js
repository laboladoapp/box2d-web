// v2/packages/web/src/extras/canvas-renderer.ts
var DRAW_POLYGON = 0;
var DRAW_SOLID_POLYGON = 1;
var DRAW_CIRCLE = 2;
var DRAW_SOLID_CIRCLE = 3;
var DRAW_CAPSULE = 4;
var DRAW_LINE = 5;
var DRAW_TRANSFORM = 6;
var DRAW_POINT = 7;
var DRAW_STRING = 8;
var DRAW_BOUNDS = 9;
var CanvasRenderer = class {
  canvas;
  ctx;
  world;
  center;
  pixelsPerMeter;
  background;
  showGrid;
  gridStep;
  gridColor;
  axisColor;
  showShapes;
  showJoints;
  showAabbs;
  showContacts;
  showContactNormals;
  showMass;
  wireframes;
  fillAlpha;
  lineWidth;
  showParticles;
  showSoftBodies;
  softBodyStyle;
  pointerDrag;
  dragTetherColor;
  useDevicePixelRatio;
  onAfterDraw;
  sprites = /* @__PURE__ */ new Map();
  softBodyStyles = /* @__PURE__ */ new Map();
  decoder = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
  cssWidth = 0;
  cssHeight = 0;
  dpr = 1;
  rafId = null;
  constructor(canvas, world, options = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not acquire 2D rendering context from canvas");
    this.canvas = canvas;
    this.ctx = ctx;
    this.world = world;
    this.center = { x: options.center?.x ?? 0, y: options.center?.y ?? 0 };
    this.pixelsPerMeter = options.pixelsPerMeter ?? 40;
    this.background = options.background === void 0 ? "#0f172a" : options.background;
    this.showGrid = options.showGrid ?? true;
    this.gridStep = options.gridStep ?? 1;
    this.gridColor = options.gridColor ?? "rgba(148, 163, 184, 0.12)";
    this.axisColor = options.axisColor ?? "rgba(148, 163, 184, 0.28)";
    this.showShapes = options.showShapes ?? true;
    this.showJoints = options.showJoints ?? true;
    this.showAabbs = options.showAabbs ?? false;
    this.showContacts = options.showContacts ?? false;
    this.showContactNormals = options.showContactNormals ?? false;
    this.showMass = options.showMass ?? false;
    this.wireframes = options.wireframes ?? false;
    this.fillAlpha = options.fillAlpha ?? 0.35;
    this.lineWidth = options.lineWidth ?? 1.5;
    this.showParticles = options.showParticles ?? true;
    this.showSoftBodies = options.showSoftBodies ?? true;
    this.softBodyStyle = {
      fillStyle: options.softBodyStyle?.fillStyle ?? "rgba(244, 114, 182, 0.72)",
      strokeStyle: options.softBodyStyle?.strokeStyle ?? "#fbcfe8",
      lineWidth: options.softBodyStyle?.lineWidth ?? 1.25,
      wireframe: options.softBodyStyle?.wireframe ?? false
    };
    this.pointerDrag = options.pointerDrag ?? null;
    this.dragTetherColor = options.dragTetherColor ?? "#38bdf8";
    this.useDevicePixelRatio = options.useDevicePixelRatio ?? true;
    this.onAfterDraw = options.onAfterDraw;
    this.syncSize();
  }
  /** Logical canvas width in CSS pixels. */
  get width() {
    return this.cssWidth;
  }
  /** Logical canvas height in CSS pixels. */
  get height() {
    return this.cssHeight;
  }
  /** Explicitly resize the canvas in CSS pixels (and scale backing store by DPR if enabled). */
  resize(width, height) {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const dpr = this.useDevicePixelRatio && typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    this.cssWidth = w;
    this.cssHeight = h;
    this.dpr = dpr;
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== bw) this.canvas.width = bw;
    if (this.canvas.height !== bh) this.canvas.height = bh;
  }
  /** Synchronize canvas dimensions with its CSS layout box (or explicit width/height attributes). */
  syncSize() {
    const rect = typeof this.canvas.getBoundingClientRect === "function" ? this.canvas.getBoundingClientRect() : null;
    const w = rect && rect.width > 0 ? rect.width : this.canvas.width || 800;
    const h = rect && rect.height > 0 ? rect.height : this.canvas.height || 600;
    this.resize(w, h);
  }
  /** Convert world coordinates (meters, Y-up) to canvas CSS pixels (Y-down). */
  worldToScreen(p) {
    return {
      x: (p.x - this.center.x) * this.pixelsPerMeter + this.cssWidth / 2,
      y: this.cssHeight / 2 - (p.y - this.center.y) * this.pixelsPerMeter
    };
  }
  /** Convert canvas CSS pixel coordinates (Y-down) to world meters (Y-up). */
  screenToWorld(sx, sy) {
    return {
      x: (sx - this.cssWidth / 2) / this.pixelsPerMeter + this.center.x,
      y: (this.cssHeight / 2 - sy) / this.pixelsPerMeter + this.center.y
    };
  }
  /** Frame a world-space bounding box inside the viewport with optional padding in CSS pixels. */
  fitBounds(min, max, paddingPx = 32) {
    const spanX = Math.max(1e-3, max.x - min.x);
    const spanY = Math.max(1e-3, max.y - min.y);
    const availW = Math.max(1, this.cssWidth - paddingPx * 2);
    const availH = Math.max(1, this.cssHeight - paddingPx * 2);
    this.center = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2 };
    this.pixelsPerMeter = Math.min(availW / spanX, availH / spanY);
  }
  /** Attach or remove a sprite image rendered at `body`'s transform. */
  setBodySprite(body, sprite) {
    if (sprite) this.sprites.set(body, sprite);
    else this.sprites.delete(body);
  }
  /** Override fill/stroke styling for a specific Continuum2D soft body. */
  setSoftBodyStyle(softBody, style) {
    if (style) this.softBodyStyles.set(softBody, style);
    else this.softBodyStyles.delete(softBody);
  }
  /** Render one complete frame of the world onto the canvas. */
  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.background !== null) {
      ctx.fillStyle = this.background;
      ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
    } else {
      ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
    }
    if (this.showGrid) this.drawGrid(ctx);
    if (this.showShapes || this.showJoints || this.showAabbs || this.showContacts || this.showContactNormals || this.showMass) {
      this.drawDebugWorld(ctx);
    }
    if (this.sprites.size > 0) this.drawSprites(ctx);
    if (this.showSoftBodies && this.world.continuumSoftBodies.size > 0) this.drawSoftBodies(ctx);
    if (this.showParticles && this.world.particleSystems.size > 0) this.drawParticles(ctx);
    if (this.pointerDrag) this.drawPointerTether(ctx);
    this.onAfterDraw?.(ctx, this);
    ctx.restore();
  }
  /** Optional convenience loop that calls `onStep?.(dt)` and `this.render()` via `requestAnimationFrame`. */
  start(onStep) {
    if (this.rafId !== null) return;
    let last = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1e3));
      last = now;
      onStep?.(dt);
      this.render();
      if (this.rafId !== null) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
  /** Stop the convenience RAF loop if running. */
  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
  destroy() {
    this.stop();
    this.sprites.clear();
    this.softBodyStyles.clear();
  }
  sx(wx) {
    return (wx - this.center.x) * this.pixelsPerMeter + this.cssWidth / 2;
  }
  sy(wy) {
    return this.cssHeight / 2 - (wy - this.center.y) * this.pixelsPerMeter;
  }
  drawGrid(ctx) {
    const step = this.gridStep;
    if (!(step > 0)) return;
    const ppm = this.pixelsPerMeter;
    let stride = step;
    while (stride * ppm < 16) stride *= 2;
    const minX = this.center.x - this.cssWidth / (2 * ppm);
    const maxX = this.center.x + this.cssWidth / (2 * ppm);
    const minY = this.center.y - this.cssHeight / (2 * ppm);
    const maxY = this.center.y + this.cssHeight / (2 * ppm);
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.gridColor;
    ctx.beginPath();
    for (let x = Math.floor(minX / stride) * stride; x <= maxX; x += stride) {
      const px = this.sx(x);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, this.cssHeight);
    }
    for (let y = Math.floor(minY / stride) * stride; y <= maxY; y += stride) {
      const py = this.sy(y);
      ctx.moveTo(0, py);
      ctx.lineTo(this.cssWidth, py);
    }
    ctx.stroke();
    ctx.strokeStyle = this.axisColor;
    ctx.beginPath();
    const ox = this.sx(0);
    const oy = this.sy(0);
    if (ox >= 0 && ox <= this.cssWidth) {
      ctx.moveTo(ox, 0);
      ctx.lineTo(ox, this.cssHeight);
    }
    if (oy >= 0 && oy <= this.cssHeight) {
      ctx.moveTo(0, oy);
      ctx.lineTo(this.cssWidth, oy);
    }
    ctx.stroke();
  }
  drawDebugWorld(ctx) {
    const flags = (this.showShapes ? 1 : 0) | (this.showJoints ? 2 : 0) | (this.showAabbs ? 4 : 0) | (this.showContacts ? 8 : 0) | (this.showContactNormals ? 16 : 0) | (this.showMass ? 32 : 0);
    const hx = this.cssWidth / (2 * this.pixelsPerMeter) + 2;
    const hy = this.cssHeight / (2 * this.pixelsPerMeter) + 2;
    const bounds = new Float32Array([
      this.center.x - hx,
      this.center.y - hy,
      this.center.x + hx,
      this.center.y + hy
    ]);
    const { values, strings } = this.world.backend.debugDraw(this.world.native, flags, bounds);
    if (!values.length) return;
    const dv = new DataView(values.buffer, values.byteOffset, values.byteLength);
    const ppm = this.pixelsPerMeter;
    ctx.lineWidth = this.lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (let i = 0; i + 3 <= values.length; ) {
      const kind = values[i++] | 0;
      const color = dv.getUint32(i++ * 4, true);
      const count = values[i++] | 0;
      const end = i + count;
      if (count < 0 || end > values.length) break;
      const r = color >>> 16 & 255;
      const g = color >>> 8 & 255;
      const b = color & 255;
      const stroke = `rgb(${r},${g},${b})`;
      const fill = `rgba(${r},${g},${b},${this.fillAlpha})`;
      if (kind === DRAW_POLYGON || kind === DRAW_SOLID_POLYGON) {
        const px = values[i], py = values[i + 1], c = values[i + 2], s = values[i + 3];
        const hasRadius = kind === DRAW_SOLID_POLYGON;
        const vertCount = Math.floor((count - (hasRadius ? 5 : 4)) / 2);
        const radius = hasRadius ? values[i + 4 + vertCount * 2] : 0;
        if (vertCount >= 3) {
          ctx.beginPath();
          for (let k = 0; k < vertCount; k++) {
            const lx = values[i + 4 + k * 2];
            const ly = values[i + 5 + k * 2];
            const wx = px + c * lx - s * ly;
            const wy = py + s * lx + c * ly;
            if (k === 0) ctx.moveTo(this.sx(wx), this.sy(wy));
            else ctx.lineTo(this.sx(wx), this.sy(wy));
          }
          ctx.closePath();
          if (hasRadius && !this.wireframes) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          ctx.strokeStyle = stroke;
          if (radius > 2e-3) {
            ctx.lineWidth = Math.max(this.lineWidth, radius * ppm * 2);
            ctx.stroke();
            ctx.lineWidth = this.lineWidth;
          } else {
            ctx.stroke();
          }
        }
      } else if (kind === DRAW_CIRCLE) {
        const x = this.sx(values[i]);
        const y = this.sy(values[i + 1]);
        const rad = Math.max(0.5, values[i + 2] * ppm);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = stroke;
        ctx.stroke();
      } else if (kind === DRAW_SOLID_CIRCLE) {
        const px = values[i], py = values[i + 1], c = values[i + 2], s = values[i + 3];
        const lx = values[i + 4], ly = values[i + 5], radW = values[i + 6];
        const wx = px + c * lx - s * ly;
        const wy = py + s * lx + c * ly;
        const x = this.sx(wx);
        const y = this.sy(wy);
        const rad = Math.max(0.5, radW * ppm);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        if (!this.wireframes) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = stroke;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(this.sx(wx + c * radW), this.sy(wy + s * radW));
        ctx.stroke();
      } else if (kind === DRAW_CAPSULE) {
        const x1 = this.sx(values[i]), y1 = this.sy(values[i + 1]);
        const x2 = this.sx(values[i + 2]), y2 = this.sy(values[i + 3]);
        const rad = Math.max(0.5, values[i + 4] * ppm);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.arc(x1, y1, rad, angle + Math.PI / 2, angle + 3 * Math.PI / 2);
        ctx.arc(x2, y2, rad, angle - Math.PI / 2, angle + Math.PI / 2);
        ctx.closePath();
        if (!this.wireframes) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = stroke;
        ctx.stroke();
      } else if (kind === DRAW_LINE) {
        ctx.beginPath();
        ctx.moveTo(this.sx(values[i]), this.sy(values[i + 1]));
        ctx.lineTo(this.sx(values[i + 2]), this.sy(values[i + 3]));
        ctx.strokeStyle = stroke;
        ctx.stroke();
      } else if (kind === DRAW_TRANSFORM) {
        const px = values[i], py = values[i + 1], c = values[i + 2], s = values[i + 3];
        const axisLen = 0.4;
        const ox = this.sx(px), oy = this.sy(py);
        ctx.strokeStyle = "#ef4444";
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(this.sx(px + c * axisLen), this.sy(py + s * axisLen));
        ctx.stroke();
        ctx.strokeStyle = "#22c55e";
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(this.sx(px - s * axisLen), this.sy(py + c * axisLen));
        ctx.stroke();
      } else if (kind === DRAW_POINT) {
        const x = this.sx(values[i]), y = this.sy(values[i + 1]);
        const rad = Math.max(1.5, values[i + 2] * 0.5);
        ctx.fillStyle = stroke;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === DRAW_BOUNDS) {
        const x0 = this.sx(values[i]), y0 = this.sy(values[i + 3]);
        const x1 = this.sx(values[i + 2]), y1 = this.sy(values[i + 1]);
        ctx.strokeStyle = stroke;
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      } else if (kind === DRAW_STRING && this.decoder && strings.length > 0) {
        const x = this.sx(values[i]), y = this.sy(values[i + 1]);
        const offset = values[i + 2] | 0;
        const len = values[i + 3] | 0;
        if (offset >= 0 && offset + len <= strings.length) {
          ctx.fillStyle = stroke;
          ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(this.decoder.decode(strings.subarray(offset, offset + len)), x, y);
        }
      }
      i = end;
    }
  }
  drawSprites(ctx) {
    const ppm = this.pixelsPerMeter;
    for (const [body, sprite] of this.sprites) {
      if (!body.alive) {
        this.sprites.delete(body);
        continue;
      }
      const pos = body.position;
      const angle = body.angle;
      const ox = sprite.offset?.x ?? 0;
      const oy = sprite.offset?.y ?? 0;
      const sw = sprite.width * ppm;
      const sh = sprite.height * ppm;
      ctx.save();
      if (sprite.alpha !== void 0) ctx.globalAlpha = sprite.alpha;
      ctx.translate(this.sx(pos.x), this.sy(pos.y));
      ctx.rotate(-(angle + (sprite.angleOffset ?? 0)));
      ctx.drawImage(sprite.image, ox * ppm - sw / 2, -oy * ppm - sh / 2, sw, sh);
      ctx.restore();
    }
  }
  drawSoftBodies(ctx) {
    for (const sb of this.world.continuumSoftBodies.values()) {
      if (!sb.alive) continue;
      const mesh = sb.meshView();
      if (mesh.vertexCount < 3) continue;
      const tris = sb.triangles();
      if (tris.length < 3) continue;
      const override = this.softBodyStyles.get(sb);
      const fillStyle = override?.fillStyle ?? this.softBodyStyle.fillStyle;
      const strokeStyle = override?.strokeStyle ?? this.softBodyStyle.strokeStyle;
      const lineWidth = override?.lineWidth ?? this.softBodyStyle.lineWidth;
      const wireframe = override?.wireframe ?? this.softBodyStyle.wireframe;
      const pos = mesh.positions;
      ctx.beginPath();
      for (let t = 0; t + 2 < tris.length; t += 3) {
        const i0 = tris[t] * 2;
        const i1 = tris[t + 1] * 2;
        const i2 = tris[t + 2] * 2;
        ctx.moveTo(this.sx(pos[i0]), this.sy(pos[i0 + 1]));
        ctx.lineTo(this.sx(pos[i1]), this.sy(pos[i1 + 1]));
        ctx.lineTo(this.sx(pos[i2]), this.sy(pos[i2 + 1]));
        ctx.closePath();
      }
      if (!wireframe && !this.wireframes) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }
  drawParticles(ctx) {
    const ppm = this.pixelsPerMeter;
    for (const sys of this.world.particleSystems.values()) {
      if (!sys.alive) continue;
      const batch = sys.renderBuffers();
      if (batch.count <= 0) continue;
      const radPx = Math.max(1.5, sys.radius * ppm);
      const pos = batch.positions;
      const colors = batch.colors;
      let lastColorKey = -1;
      for (let i = 0; i < batch.count; i++) {
        const px = this.sx(pos[i * 2]);
        const py = this.sy(pos[i * 2 + 1]);
        if (px + radPx < 0 || px - radPx > this.cssWidth || py + radPx < 0 || py - radPx > this.cssHeight) {
          continue;
        }
        const ci = i * 4;
        const r = colors[ci] ?? 56;
        const g = colors[ci + 1] ?? 189;
        const b = colors[ci + 2] ?? 248;
        const a = colors[ci + 3] ?? 220;
        const key = r << 24 | g << 16 | b << 8 | a;
        if (key !== lastColorKey) {
          ctx.fillStyle = `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
          lastColorKey = key;
        }
        ctx.beginPath();
        ctx.arc(px, py, radPx, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawPointerTether(ctx) {
    const st = this.pointerDrag?.state;
    if (!st || !st.active || !st.pointerWorld || !st.anchorWorld) return;
    const a = this.worldToScreen(st.anchorWorld);
    const p = this.worldToScreen(st.pointerWorld);
    ctx.save();
    ctx.strokeStyle = this.dragTetherColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = this.dragTetherColor;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 4, 0, Math.PI * 2);
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
function createCanvasRenderer(canvas, world, options = {}) {
  return new CanvasRenderer(canvas, world, options);
}

// v2/packages/web/src/extras/pointer-drag.ts
function createPointerDrag(element, world, mapper, options = {}) {
  const dragBodies = options.dragBodies ?? true;
  const dragSoftBodies = options.dragSoftBodies ?? true;
  const stirParticles = options.stirParticles ?? true;
  const panOnEmpty = options.panOnEmpty ?? false;
  const zoomOnWheel = options.zoomOnWheel ?? false;
  const minPpm = options.minPixelsPerMeter ?? 4;
  const maxPpm = options.maxPixelsPerMeter ?? 400;
  const pickRadius = options.pickRadius ?? 0.12;
  const hertz = options.hertz ?? 5;
  const dampingRatio = options.dampingRatio ?? 0.7;
  const forceMultiplier = options.forceMultiplier ?? 1e3;
  const minMaxForce = options.minMaxForce ?? 200;
  const softBodyCompliance = options.softBodyCompliance ?? 2e-3;
  const stirSlot = options.stirEffectorSlot ?? 7;
  const stirRadius = options.stirRadius ?? 0.8;
  const stirStrength = options.stirStrength ?? 25;
  const mapperObj = typeof mapper === "function" ? null : mapper;
  const toWorld = (sx, sy) => typeof mapper === "function" ? mapper(sx, sy) : mapper.screenToWorld(sx, sy);
  let anchorBody = null;
  let activePointerId = null;
  let activeKind = "none";
  let activeBody = null;
  let activeJoint = null;
  let activeLocalAnchor = null;
  let activeSoftBody = null;
  let activePin = null;
  let activeFluidSystems = [];
  let pointerWorld = null;
  let prevWorld = null;
  let panStartScreen = null;
  let panStartCenter = null;
  let destroyed = false;
  const getAnchorBody = () => {
    if (anchorBody && anchorBody.alive) return anchorBody;
    anchorBody = world.createBody({ type: "static", position: { x: 0, y: 0 } });
    return anchorBody;
  };
  const buildState = () => {
    let anchor = null;
    if (activeKind === "body" && activeBody && activeBody.alive && activeLocalAnchor) {
      anchor = activeBody.worldPoint(activeLocalAnchor);
    } else if (activeKind === "softbody" && pointerWorld) {
      anchor = { x: pointerWorld.x, y: pointerWorld.y };
    }
    return {
      active: activeKind !== "none",
      kind: activeKind,
      pointerWorld: pointerWorld ? { x: pointerWorld.x, y: pointerWorld.y } : null,
      anchorWorld: anchor,
      body: activeBody && activeBody.alive ? activeBody : null,
      softBody: activeSoftBody && activeSoftBody.alive ? activeSoftBody : null
    };
  };
  const clearFluidEffectors = () => {
    for (const sys of activeFluidSystems) {
      if (sys.alive) {
        try {
          sys.setEffector(stirSlot, {
            kind: "jet",
            position: { x: 0, y: 0 },
            direction: { x: 1, y: 0 },
            radius: stirRadius,
            strength: 0,
            enabled: false
          });
        } catch {
        }
      }
    }
    activeFluidSystems = [];
  };
  const releaseInternal = () => {
    const prev = buildState();
    if (activeJoint && activeJoint.alive) {
      try {
        activeJoint.destroy();
      } catch {
      }
    }
    if (activePin && activePin.alive) {
      try {
        activePin.destroy();
      } catch {
      }
    }
    clearFluidEffectors();
    activeKind = "none";
    activeBody = null;
    activeJoint = null;
    activeLocalAnchor = null;
    activeSoftBody = null;
    activePin = null;
    pointerWorld = null;
    prevWorld = null;
    panStartScreen = null;
    panStartCenter = null;
    if (prev.active) options.onRelease?.(prev);
  };
  const pickRigidBody = (pt) => {
    const hits = world.query.overlapShape(
      { kind: "circle", radius: pickRadius },
      { p: pt, q: 0 },
      options.filter
    );
    let best = null;
    let bestDistSq = Infinity;
    for (const collider of hits) {
      const b = collider.body;
      if (!b.alive || b.type !== "dynamic") continue;
      const bp = b.position;
      const dSq = (bp.x - pt.x) * (bp.x - pt.x) + (bp.y - pt.y) * (bp.y - pt.y);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = b;
      }
    }
    return best;
  };
  const pointerDownWorld = (pt) => {
    if (destroyed) return false;
    releaseInternal();
    pointerWorld = { x: pt.x, y: pt.y };
    prevWorld = { x: pt.x, y: pt.y };
    if (dragBodies) {
      const body = pickRigidBody(pt);
      if (body) {
        const ground = getAnchorBody();
        const localB = body.localPoint(pt);
        const mass = Math.max(0.1, body.mass || 1);
        const maxSpringForce = Math.max(minMaxForce, mass * forceMultiplier);
        const joint = world.createJoint({
          type: "motor",
          bodyA: ground,
          bodyB: body,
          localAnchorA: pt,
          localAnchorB: localB,
          linearHertz: hertz,
          linearDampingRatio: dampingRatio,
          maxSpringForce,
          angularHertz: 0,
          maxSpringTorque: 0,
          collideConnected: true
        });
        body.awake = true;
        activeKind = "body";
        activeBody = body;
        activeJoint = joint;
        activeLocalAnchor = localB;
        options.onGrab?.(buildState());
        return true;
      }
    }
    if (dragSoftBodies && world.continuumSoftBodies.size > 0) {
      const hits = world.query.pointQuerySoftBody(pt, options.filter);
      const hit = hits[0];
      if (hit && hit.softBody.alive) {
        const pin = hit.softBody.createPin({
          triangleIndex: hit.triangleIndex,
          barycentric: hit.barycentric,
          target: pt,
          compliance: softBodyCompliance
        });
        hit.softBody.wake();
        activeKind = "softbody";
        activeSoftBody = hit.softBody;
        activePin = pin;
        options.onGrab?.(buildState());
        return true;
      }
    }
    if (stirParticles && world.particleSystems.size > 0) {
      const liveSystems = [];
      for (const sys of world.particleSystems.values()) {
        if (sys.alive) liveSystems.push(sys);
      }
      if (liveSystems.length > 0) {
        activeKind = "fluid";
        activeFluidSystems = liveSystems;
        options.onGrab?.(buildState());
        return true;
      }
    }
    pointerWorld = null;
    prevWorld = null;
    return false;
  };
  const pointerMoveWorld = (pt) => {
    if (destroyed || activeKind === "none") return;
    const prev = prevWorld ?? pt;
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    pointerWorld = { x: pt.x, y: pt.y };
    prevWorld = { x: pt.x, y: pt.y };
    if (activeKind === "body") {
      if (!activeBody?.alive || !activeJoint?.alive) {
        releaseInternal();
        return;
      }
      activeJoint.setLocalFrameA({ p: pt, q: 0 });
      activeBody.awake = true;
      options.onMove?.(buildState());
    } else if (activeKind === "softbody") {
      if (!activeSoftBody?.alive || !activePin?.alive) {
        releaseInternal();
        return;
      }
      activePin.setTarget(pt, true);
      activeSoftBody.wake();
      options.onMove?.(buildState());
    } else if (activeKind === "fluid") {
      const dist = Math.hypot(dx, dy);
      const dir = dist > 1e-6 ? { x: dx / dist, y: dy / dist } : { x: 1, y: 0 };
      const strength = Math.min(stirStrength * 3, dist * stirStrength * 12);
      for (const sys of activeFluidSystems) {
        if (!sys.alive) continue;
        sys.setEffector(stirSlot, {
          kind: "jet",
          position: pt,
          direction: dir,
          radius: stirRadius,
          strength,
          enabled: dist > 1e-5
        });
      }
      options.onMove?.(buildState());
    }
  };
  const pointerUp = () => {
    if (destroyed) return;
    releaseInternal();
  };
  const localCoords = (ev) => {
    if (!element) return { x: ev.clientX, y: ev.clientY };
    const rect = element.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  };
  const onPointerDown = (ev) => {
    if (destroyed) return;
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    if (activePointerId !== null) return;
    const s = localCoords(ev);
    const w = toWorld(s.x, s.y);
    const grabbed = pointerDownWorld(w);
    if (!grabbed && panOnEmpty && mapperObj?.center && typeof mapperObj.pixelsPerMeter === "number") {
      activeKind = "pan";
      panStartScreen = s;
      panStartCenter = { x: mapperObj.center.x, y: mapperObj.center.y };
      pointerWorld = w;
    }
    if (activeKind !== "none") {
      activePointerId = ev.pointerId;
      try {
        element?.setPointerCapture(ev.pointerId);
      } catch {
      }
    }
  };
  const onPointerMove = (ev) => {
    if (destroyed || ev.pointerId !== activePointerId) return;
    const s = localCoords(ev);
    if (activeKind === "pan" && panStartScreen && panStartCenter && mapperObj?.center && mapperObj.pixelsPerMeter) {
      const ppm = mapperObj.pixelsPerMeter;
      mapperObj.center = {
        x: panStartCenter.x - (s.x - panStartScreen.x) / ppm,
        y: panStartCenter.y + (s.y - panStartScreen.y) / ppm
      };
      pointerWorld = toWorld(s.x, s.y);
      options.onMove?.(buildState());
      return;
    }
    pointerMoveWorld(toWorld(s.x, s.y));
  };
  const onPointerEnd = (ev) => {
    if (ev.pointerId !== activePointerId) return;
    try {
      element?.releasePointerCapture(ev.pointerId);
    } catch {
    }
    activePointerId = null;
    pointerUp();
  };
  const onWheel = (ev) => {
    if (destroyed || !zoomOnWheel || !mapperObj?.center || typeof mapperObj.pixelsPerMeter !== "number") return;
    ev.preventDefault();
    const s = localCoords(ev);
    const before = toWorld(s.x, s.y);
    const factor = Math.exp(-ev.deltaY * 12e-4);
    mapperObj.pixelsPerMeter = Math.max(minPpm, Math.min(maxPpm, mapperObj.pixelsPerMeter * factor));
    const after = toWorld(s.x, s.y);
    mapperObj.center = {
      x: mapperObj.center.x + (before.x - after.x),
      y: mapperObj.center.y + (before.y - after.y)
    };
  };
  let prevTouchAction = null;
  if (element) {
    if (options.preventTouchScroll ?? true) {
      prevTouchAction = element.style.touchAction;
      element.style.touchAction = "none";
    }
    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerEnd);
    element.addEventListener("pointercancel", onPointerEnd);
    if (zoomOnWheel) {
      element.addEventListener("wheel", onWheel, { passive: false });
    }
  }
  return {
    get state() {
      return buildState();
    },
    pointerDownWorld,
    pointerMoveWorld,
    pointerUp,
    destroy() {
      if (destroyed) return;
      releaseInternal();
      destroyed = true;
      if (anchorBody && anchorBody.alive) {
        try {
          anchorBody.destroy();
        } catch {
        }
      }
      anchorBody = null;
      if (element) {
        element.removeEventListener("pointerdown", onPointerDown);
        element.removeEventListener("pointermove", onPointerMove);
        element.removeEventListener("pointerup", onPointerEnd);
        element.removeEventListener("pointercancel", onPointerEnd);
        if (zoomOnWheel) element.removeEventListener("wheel", onWheel);
        if (prevTouchAction !== null) element.style.touchAction = prevTouchAction;
      }
    }
  };
}

// v2/packages/web/src/extras/svg-path.ts
var TOKEN_RE = /[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
function tokenizePath(d) {
  return d.match(TOKEN_RE) ?? [];
}
function isCommand(tok) {
  return tok.length === 1 && (tok >= "A" && tok <= "Z" || tok >= "a" && tok <= "z");
}
function cubicAt(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}
function quadAt(p0, p1, p2, t) {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}
function sampleCubic(x0, y0, x1, y1, x2, y2, x3, y3, sampleLength, minSeg, maxSeg, out) {
  const approxLen = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
  const segs = Math.max(minSeg, Math.min(maxSeg, Math.ceil(approxLen / sampleLength)));
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    out.push({
      x: cubicAt(x0, x1, x2, x3, t),
      y: cubicAt(y0, y1, y2, y3, t)
    });
  }
}
function sampleQuad(x0, y0, x1, y1, x2, y2, sampleLength, minSeg, maxSeg, out) {
  const approxLen = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(minSeg, Math.min(maxSeg, Math.ceil(approxLen / sampleLength)));
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    out.push({
      x: quadAt(x0, x1, x2, t),
      y: quadAt(y0, y1, y2, t)
    });
  }
}
function sampleArc(x1, y1, rxIn, ryIn, phiDeg, largeArcFlag, sweepFlag, x2, y2, sampleLength, minSeg, maxSeg, out) {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-9) return;
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx < 1e-9 || ry < 1e-9) {
    out.push({ x: x2, y: y2 });
    return;
  }
  const phi = phiDeg * Math.PI / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;
  const rxSq0 = rx * rx;
  const rySq0 = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;
  const lambda = x1pSq / rxSq0 + y1pSq / rySq0;
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }
  const rxSq = rx * rx;
  const rySq = ry * ry;
  const num = Math.max(0, rxSq * rySq - rxSq * y1pSq - rySq * x1pSq);
  const den = rxSq * y1pSq + rySq * x1pSq;
  const coef = (largeArcFlag === sweepFlag ? -1 : 1) * Math.sqrt(den > 0 ? num / den : 0);
  const cxp = coef * rx * y1p / ry;
  const cyp = -coef * ry * x1p / rx;
  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;
  const vecAngle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const ratio = len > 0 ? Math.max(-1, Math.min(1, dot / len)) : 1;
    const sign = ux * vy - uy * vx < 0 ? -1 : 1;
    return sign * Math.acos(ratio);
  };
  const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry
  );
  if (!sweepFlag && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweepFlag && dTheta < 0) dTheta += 2 * Math.PI;
  const approxLen = Math.abs(dTheta) * Math.max(rx, ry);
  const segs = Math.max(minSeg, Math.min(maxSeg, Math.ceil(approxLen / sampleLength)));
  for (let i = 1; i <= segs; i++) {
    const angle = theta1 + dTheta * i / segs;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    out.push({
      x: cx + cosPhi * rx * ca - sinPhi * ry * sa,
      y: cy + sinPhi * rx * ca + cosPhi * ry * sa
    });
  }
}
function weldContour(pts, eps) {
  const out = [];
  const epsSq = eps * eps;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = out[out.length - 1];
    if (!prev || (p.x - prev.x) * (p.x - prev.x) + (p.y - prev.y) * (p.y - prev.y) > epsSq) {
      out.push(p);
    }
  }
  while (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if ((last.x - first.x) * (last.x - first.x) + (last.y - first.y) * (last.y - first.y) <= epsSq) {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}
function svgPathToContours(pathData, options = {}) {
  const sampleLength = options.sampleLength ?? 8;
  const minSeg = options.minCurveSegments ?? 4;
  const maxSeg = options.maxCurveSegments ?? 64;
  const scale = options.scale ?? 1;
  const flipY = options.flipY ?? true;
  const center = options.center ?? true;
  const weldEpsilon = options.weldEpsilon ?? 1e-4;
  if (!(sampleLength > 0) || !Number.isFinite(sampleLength)) {
    throw new RangeError("sampleLength must be a positive finite number");
  }
  if (!(scale > 0) || !Number.isFinite(scale)) {
    throw new RangeError("scale must be a positive finite number");
  }
  const tokens = tokenizePath(pathData);
  const rawContours = [];
  let current = [];
  let i = 0;
  let cmd = "";
  let prevCmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrlX = 0;
  let lastCtrlY = 0;
  const hasNumber = () => i < tokens.length && !isCommand(tokens[i]);
  const nextNum = () => {
    if (!hasNumber()) throw new SyntaxError(`Unexpected end of SVG path parameters for command '${cmd}'`);
    const v = Number(tokens[i++]);
    if (!Number.isFinite(v)) throw new SyntaxError(`Invalid number in SVG path for command '${cmd}'`);
    return v;
  };
  const flushContour = () => {
    if (current.length >= 3) rawContours.push(current);
    current = [];
  };
  while (i < tokens.length) {
    if (isCommand(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      throw new SyntaxError(`SVG path must begin with a command, found '${tokens[i]}'`);
    }
    const rel = cmd >= "a" && cmd <= "z";
    const upper = cmd.toUpperCase();
    if (upper === "M") {
      flushContour();
      const nx = nextNum() + (rel ? cx : 0);
      const ny = nextNum() + (rel ? cy : 0);
      cx = sx = nx;
      cy = sy = ny;
      current.push({ x: cx, y: cy });
      prevCmd = upper;
      cmd = rel ? "l" : "L";
      continue;
    }
    if (upper === "Z") {
      cx = sx;
      cy = sy;
      flushContour();
      prevCmd = upper;
      cmd = "";
      continue;
    }
    if (upper === "L") {
      const nx = nextNum() + (rel ? cx : 0);
      const ny = nextNum() + (rel ? cy : 0);
      cx = nx;
      cy = ny;
      current.push({ x: cx, y: cy });
      prevCmd = upper;
      continue;
    }
    if (upper === "H") {
      cx = nextNum() + (rel ? cx : 0);
      current.push({ x: cx, y: cy });
      prevCmd = upper;
      continue;
    }
    if (upper === "V") {
      cy = nextNum() + (rel ? cy : 0);
      current.push({ x: cx, y: cy });
      prevCmd = upper;
      continue;
    }
    if (upper === "C") {
      const x1 = nextNum() + (rel ? cx : 0);
      const y1 = nextNum() + (rel ? cy : 0);
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x3 = nextNum() + (rel ? cx : 0);
      const y3 = nextNum() + (rel ? cy : 0);
      sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3, sampleLength, minSeg, maxSeg, current);
      lastCtrlX = x2;
      lastCtrlY = y2;
      cx = x3;
      cy = y3;
      prevCmd = upper;
      continue;
    }
    if (upper === "S") {
      const x1 = prevCmd === "C" || prevCmd === "S" ? 2 * cx - lastCtrlX : cx;
      const y1 = prevCmd === "C" || prevCmd === "S" ? 2 * cy - lastCtrlY : cy;
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x3 = nextNum() + (rel ? cx : 0);
      const y3 = nextNum() + (rel ? cy : 0);
      sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3, sampleLength, minSeg, maxSeg, current);
      lastCtrlX = x2;
      lastCtrlY = y2;
      cx = x3;
      cy = y3;
      prevCmd = upper;
      continue;
    }
    if (upper === "Q") {
      const x1 = nextNum() + (rel ? cx : 0);
      const y1 = nextNum() + (rel ? cy : 0);
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      sampleQuad(cx, cy, x1, y1, x2, y2, sampleLength, minSeg, maxSeg, current);
      lastCtrlX = x1;
      lastCtrlY = y1;
      cx = x2;
      cy = y2;
      prevCmd = upper;
      continue;
    }
    if (upper === "T") {
      const x1 = prevCmd === "Q" || prevCmd === "T" ? 2 * cx - lastCtrlX : cx;
      const y1 = prevCmd === "Q" || prevCmd === "T" ? 2 * cy - lastCtrlY : cy;
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      sampleQuad(cx, cy, x1, y1, x2, y2, sampleLength, minSeg, maxSeg, current);
      lastCtrlX = x1;
      lastCtrlY = y1;
      cx = x2;
      cy = y2;
      prevCmd = upper;
      continue;
    }
    if (upper === "A") {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const largeArc = nextNum() ? 1 : 0;
      const sweep = nextNum() ? 1 : 0;
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      sampleArc(cx, cy, rx, ry, rot, largeArc, sweep, x2, y2, sampleLength, minSeg, maxSeg, current);
      cx = x2;
      cy = y2;
      prevCmd = upper;
      continue;
    }
    throw new SyntaxError(`Unsupported SVG path command '${cmd}'`);
  }
  flushContour();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const transformed = rawContours.map(
    (contour) => contour.map((p) => {
      const x = p.x * scale;
      const y = (flipY ? -p.y : p.y) * scale;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      return { x, y };
    })
  );
  const offsetX = center && Number.isFinite(minX) ? (minX + maxX) / 2 : 0;
  const offsetY = center && Number.isFinite(minY) ? (minY + maxY) / 2 : 0;
  const out = [];
  for (const contour of transformed) {
    const shifted = offsetX !== 0 || offsetY !== 0 ? contour.map((p) => ({ x: p.x - offsetX, y: p.y - offsetY })) : contour;
    const welded = weldContour(shifted, weldEpsilon);
    if (welded.length >= 3) out.push(welded);
  }
  return out;
}
function svgPathToVertices(pathData, options = {}) {
  const contours = svgPathToContours(pathData, options);
  return contours[0] ?? [];
}
function addSvgPathColliders(body, pathData, options = {}) {
  const {
    sampleLength,
    minCurveSegments,
    maxCurveSegments,
    scale,
    flipY,
    center,
    weldEpsilon,
    ...colliderDef
  } = options;
  const contours = svgPathToContours(pathData, {
    sampleLength,
    minCurveSegments,
    maxCurveSegments,
    scale,
    flipY,
    center,
    weldEpsilon
  });
  const created = [];
  for (const contour of contours) {
    const colliders = body.addPolygonColliders(contour, colliderDef);
    for (const c of colliders) created.push(c);
  }
  return created;
}

// v2/packages/web/src/extras/composites.ts
function createWalls(world, bounds, options = {}) {
  const t = options.thickness ?? 1;
  const ht = t / 2;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const hw = (bounds.maxX - bounds.minX) / 2 + t;
  const hh = (bounds.maxY - bounds.minY) / 2;
  const mat = { friction: 0.5, ...options.collider };
  const floor = world.createBody({ type: "static", position: { x: cx, y: bounds.minY - ht } });
  floor.addCollider({ ...mat, geometry: { kind: "box", halfWidth: hw, halfHeight: ht } });
  const left = world.createBody({ type: "static", position: { x: bounds.minX - ht, y: cy } });
  left.addCollider({ ...mat, geometry: { kind: "box", halfWidth: ht, halfHeight: hh } });
  const right = world.createBody({ type: "static", position: { x: bounds.maxX + ht, y: cy } });
  right.addCollider({ ...mat, geometry: { kind: "box", halfWidth: ht, halfHeight: hh } });
  let ceiling = null;
  const bodies = [floor, left, right];
  if (!options.openTop) {
    ceiling = world.createBody({ type: "static", position: { x: cx, y: bounds.maxY + ht } });
    ceiling.addCollider({ ...mat, geometry: { kind: "box", halfWidth: hw, halfHeight: ht } });
    bodies.push(ceiling);
  }
  return { floor, left, right, ceiling, bodies };
}
function createStack(world, options) {
  const origin = options.position ?? { x: 0, y: 0 };
  const w = options.itemWidth ?? 0.8;
  const h = options.itemHeight ?? 0.8;
  const dx = w + (options.columnGap ?? 0.05);
  const dy = h + (options.rowGap ?? 0.02);
  const shape = options.shape ?? "box";
  const mat = { density: 1, friction: 0.5, ...options.collider };
  const out = [];
  for (let row = 0; row < options.rows; row++) {
    for (let col = 0; col < options.columns; col++) {
      const pos = { x: origin.x + col * dx, y: origin.y + row * dy };
      if (options.createBody) {
        out.push(options.createBody(col, row, pos));
      } else {
        const body = world.createBody({ type: "dynamic", position: pos });
        if (shape === "circle") {
          body.addCollider({ ...mat, geometry: { kind: "circle", radius: Math.min(w, h) / 2 } });
        } else {
          body.addCollider({ ...mat, geometry: { kind: "box", halfWidth: w / 2, halfHeight: h / 2 } });
        }
        out.push(body);
      }
    }
  }
  return out;
}
function createPyramid(world, options) {
  const origin = options.position ?? { x: 0, y: 0 };
  const w = options.itemWidth ?? 0.8;
  const h = options.itemHeight ?? 0.8;
  const dx = w + (options.gap ?? 0.05);
  const dy = h + (options.rowGap ?? 0);
  const mat = { density: 1, friction: 0.5, ...options.collider };
  const out = [];
  for (let row = 0; row < options.rows; row++) {
    const count = options.rows - row;
    const rowStartX = origin.x - (count - 1) * dx / 2;
    const y = origin.y + h / 2 + row * dy;
    for (let i = 0; i < count; i++) {
      const body = world.createBody({ type: "dynamic", position: { x: rowStartX + i * dx, y } });
      body.addCollider({ ...mat, geometry: { kind: "box", halfWidth: w / 2, halfHeight: h / 2 } });
      out.push(body);
    }
  }
  return out;
}
function createChain(world, options) {
  const count = Math.max(1, Math.floor(options.count));
  const linkLength = options.linkLength ?? 0.8;
  const linkThickness = options.linkThickness ?? 0.2;
  const dirIn = options.direction ?? { x: 1, y: 0 };
  const dirLen = Math.hypot(dirIn.x, dirIn.y) || 1;
  const ux = dirIn.x / dirLen;
  const uy = dirIn.y / dirLen;
  const angle = Math.atan2(uy, ux);
  const pinStart = options.pinStart ?? true;
  const pinEnd = options.pinEnd ?? false;
  const collideConnected = options.collideConnected ?? false;
  const mat = { density: 1, friction: 0.4, ...options.collider };
  const bodies = [];
  const joints = [];
  const anchors = [];
  for (let i = 0; i < count; i++) {
    const cx = options.start.x + ux * (i + 0.5) * linkLength;
    const cy = options.start.y + uy * (i + 0.5) * linkLength;
    const link = world.createBody({ type: "dynamic", position: { x: cx, y: cy }, angle });
    link.addCollider({
      ...mat,
      geometry: { kind: "box", halfWidth: linkLength / 2, halfHeight: linkThickness / 2 }
    });
    bodies.push(link);
  }
  if (pinStart) {
    const anchor = world.createBody({ type: "static", position: options.start });
    anchors.push(anchor);
    joints.push(
      world.createJoint({
        type: "revolute",
        bodyA: anchor,
        bodyB: bodies[0],
        localAnchorA: { x: 0, y: 0 },
        localAnchorB: { x: -linkLength / 2, y: 0 },
        collideConnected
      })
    );
  }
  for (let i = 0; i < count - 1; i++) {
    joints.push(
      world.createJoint({
        type: "revolute",
        bodyA: bodies[i],
        bodyB: bodies[i + 1],
        localAnchorA: { x: linkLength / 2, y: 0 },
        localAnchorB: { x: -linkLength / 2, y: 0 },
        collideConnected
      })
    );
  }
  if (pinEnd) {
    const endPos = {
      x: options.start.x + ux * count * linkLength,
      y: options.start.y + uy * count * linkLength
    };
    const anchor = world.createBody({ type: "static", position: endPos });
    anchors.push(anchor);
    joints.push(
      world.createJoint({
        type: "revolute",
        bodyA: bodies[count - 1],
        bodyB: anchor,
        localAnchorA: { x: linkLength / 2, y: 0 },
        localAnchorB: { x: 0, y: 0 },
        collideConnected
      })
    );
  }
  return { bodies, joints, anchors };
}
function createBridge(world, options) {
  const segments = Math.max(2, Math.floor(options.segments ?? 10));
  const dx = options.end.x - options.start.x;
  const dy = options.end.y - options.start.y;
  const span = Math.hypot(dx, dy);
  if (!(span > 0)) throw new RangeError("Bridge start and end must be distinct points");
  const plankLength = span / segments;
  return createChain(world, {
    start: options.start,
    count: segments,
    linkLength: plankLength,
    linkThickness: options.plankHeight ?? 0.25,
    direction: { x: dx, y: dy },
    pinStart: true,
    pinEnd: true,
    collideConnected: false,
    collider: options.collider
  });
}
function createCar(world, options = {}) {
  const pos = options.position ?? { x: 0, y: 2 };
  const cw = options.chassisWidth ?? 3;
  const ch = options.chassisHeight ?? 0.7;
  const wr = options.wheelRadius ?? 0.45;
  const wb = options.wheelBase ?? 2;
  const axleY = options.axleOffsetY ?? -0.45;
  const hertz = options.suspensionHertz ?? 5;
  const dampingRatio = options.suspensionDampingRatio ?? 0.7;
  const limit = options.suspensionLimit ?? [-0.25, 0.25];
  const motorSpeed = options.motorSpeed ?? 0;
  const maxMotorTorque = options.maxMotorTorque ?? 20;
  const chassis = world.createBody({ type: "dynamic", position: pos });
  chassis.addCollider({
    geometry: { kind: "box", halfWidth: cw / 2, halfHeight: ch / 2, radius: Math.min(cw, ch) * 0.1 },
    density: options.chassisDensity ?? 1,
    friction: 0.4
  });
  const rearPos = { x: pos.x - wb / 2, y: pos.y + axleY };
  const frontPos = { x: pos.x + wb / 2, y: pos.y + axleY };
  const rearWheel = world.createBody({ type: "dynamic", position: rearPos });
  rearWheel.addCollider({
    geometry: { kind: "circle", radius: wr },
    density: options.wheelDensity ?? 1,
    friction: options.wheelFriction ?? 0.9
  });
  const frontWheel = world.createBody({ type: "dynamic", position: frontPos });
  frontWheel.addCollider({
    geometry: { kind: "circle", radius: wr },
    density: options.wheelDensity ?? 1,
    friction: options.wheelFriction ?? 0.9
  });
  const rearJoint = world.createJoint({
    type: "wheel",
    bodyA: chassis,
    bodyB: rearWheel,
    localAnchorA: { x: -wb / 2, y: axleY },
    localAnchorB: { x: 0, y: 0 },
    axis: { x: 0, y: 1 },
    limit,
    spring: { hertz, dampingRatio },
    ...maxMotorTorque > 0 ? { motor: { speed: motorSpeed, maxTorque: maxMotorTorque } } : {}
  });
  const frontJoint = world.createJoint({
    type: "wheel",
    bodyA: chassis,
    bodyB: frontWheel,
    localAnchorA: { x: wb / 2, y: axleY },
    localAnchorB: { x: 0, y: 0 },
    axis: { x: 0, y: 1 },
    limit,
    spring: { hertz, dampingRatio }
  });
  return {
    chassis,
    rearWheel,
    frontWheel,
    rearJoint,
    frontJoint,
    bodies: [chassis, rearWheel, frontWheel],
    joints: [rearJoint, frontJoint]
  };
}
function createNewtonsCradle(world, options = {}) {
  const origin = options.position ?? { x: -2, y: 6 };
  const count = Math.max(2, Math.floor(options.count ?? 5));
  const radius = options.radius ?? 0.4;
  const length = options.length ?? 3.5;
  const restitution = options.restitution ?? 1;
  const density = options.density ?? 1;
  const anchor = world.createBody({ type: "static", position: { x: origin.x, y: origin.y } });
  const balls = [];
  const joints = [];
  for (let i = 0; i < count; i++) {
    const dx = i * (radius * 2 + 4e-3);
    const ball = world.createBody({
      type: "dynamic",
      position: { x: origin.x + dx, y: origin.y - length },
      linearDamping: 0,
      angularDamping: 0
    });
    ball.addCollider({
      geometry: { kind: "circle", radius },
      density,
      friction: 0,
      restitution
    });
    const joint = world.createJoint({
      type: "distance",
      bodyA: anchor,
      bodyB: ball,
      localAnchorA: { x: dx, y: 0 },
      localAnchorB: { x: 0, y: 0 },
      length,
      collideConnected: false
    });
    balls.push(ball);
    joints.push(joint);
  }
  return { anchor, balls, joints };
}
export {
  CanvasRenderer,
  addSvgPathColliders,
  createBridge,
  createCanvasRenderer,
  createCar,
  createChain,
  createNewtonsCradle,
  createPointerDrag,
  createPyramid,
  createStack,
  createWalls,
  svgPathToContours,
  svgPathToVertices
};
