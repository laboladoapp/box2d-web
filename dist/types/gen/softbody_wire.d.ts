export declare const SOFTBODY_OPCODE: {
    readonly SOFTBODY_CREATE: 3072;
    readonly SOFTBODY_DESTROY: 3073;
    readonly SOFTBODY_PIN_CREATE: 3074;
    readonly SOFTBODY_PIN_DESTROY: 3075;
    readonly SOFTBODY_PIN_SET_TARGET: 3076;
    readonly SOFTBODY_APPLY_IMPULSE: 3077;
    readonly SOFTBODY_SET_VERTEX_INV_MASS: 3078;
    readonly SOFTBODY_CUT_SEGMENT: 3079;
    readonly SOFTBODY_EXCLUDE_RIGID_BODY: 3080;
    readonly SOFTBODY_SET_NO_COLLIDE: 3081;
    readonly SOFTBODY_WAKE: 3082;
    readonly SOFTBODY_SET_MATERIAL_DEF: 3083;
    readonly SOFTBODY_SET_BODY_MATERIAL: 3084;
    readonly SOFTBODY_RESET_PLASTICITY: 3085;
    readonly SOFTBODY_SET_REGION_FIBERS: 3086;
    readonly SOFTBODY_SET_CHANNEL_ACTIVATION: 3087;
    readonly SOFTBODY_SET_CHANNEL_CPG: 3088;
    readonly SOFTBODY_SET_REGION_REST_SCALE: 3089;
    readonly SOFTBODY_SET_REGION_MATERIAL: 3090;
    readonly SOFTBODY_SET_HIT_EVENTS: 3091;
    readonly SOFTBODY_SET_RESTITUTION: 3092;
    readonly SOFTBODY_PIN_SET_LIMITS: 3093;
    readonly SOFTBODY_SET_ADHESION: 3094;
    readonly SOFTBODY_SET_FRICTION: 3095;
    readonly SOFTBODY_SET_PRESSURE_STIFFNESS: 3096;
    readonly SOFTBODY_SET_TRIANGLE_MATERIALS: 3097;
};
export type SoftbodyOpcode = (typeof SOFTBODY_OPCODE)[keyof typeof SOFTBODY_OPCODE];
export declare const SOFTBODY_HANDLE_TYPE: {
    readonly softbody: 7;
    readonly softbody_pin: 8;
};
export declare const SOFTBODY_FEATURE: {
    readonly continuum_softbody: 2;
};
export declare const SOFTBODY_LAYOUT: {
    readonly softbody_create: {
        readonly opcode: 3072;
        readonly fixedBytes: 144;
        readonly variableOffset: 144;
        readonly fields: readonly [{
            readonly name: "youngs_modulus";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "poisson_ratio";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "mu";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "lambda";
            readonly type: "f32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "density";
            readonly type: "f32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "rayleigh_damping";
            readonly type: "f32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "velocity_damping";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "pressure_stiffness";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "rest_area_scale";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "friction";
            readonly type: "f32";
            readonly offset: 36;
            readonly size: 4;
        }, {
            readonly name: "proxy_spacing";
            readonly type: "f32";
            readonly offset: 40;
            readonly size: 4;
        }, {
            readonly name: "position_offset";
            readonly type: "vec2f32";
            readonly offset: 44;
            readonly size: 8;
        }, {
            readonly name: "initial_velocity";
            readonly type: "vec2f32";
            readonly offset: 52;
            readonly size: 8;
        }, {
            readonly name: "initial_angle";
            readonly type: "f32";
            readonly offset: 60;
            readonly size: 4;
        }, {
            readonly name: "substeps";
            readonly type: "u32";
            readonly offset: 64;
            readonly size: 4;
        }, {
            readonly name: "solver_iterations";
            readonly type: "u32";
            readonly offset: 68;
            readonly size: 4;
        }, {
            readonly name: "vertex_count";
            readonly type: "u32";
            readonly offset: 72;
            readonly size: 4;
        }, {
            readonly name: "triangle_count";
            readonly type: "u32";
            readonly offset: 76;
            readonly size: 4;
        }, {
            readonly name: "category_bits";
            readonly type: "u64";
            readonly offset: 80;
            readonly size: 8;
        }, {
            readonly name: "mask_bits";
            readonly type: "u64";
            readonly offset: 88;
            readonly size: 8;
        }, {
            readonly name: "group_index";
            readonly type: "i32";
            readonly offset: 96;
            readonly size: 4;
        }, {
            readonly name: "tear_stretch_threshold";
            readonly type: "f32";
            readonly offset: 100;
            readonly size: 4;
        }, {
            readonly name: "tear_consecutive_steps";
            readonly type: "u32";
            readonly offset: 104;
            readonly size: 4;
        }, {
            readonly name: "adhesion_strength";
            readonly type: "f32";
            readonly offset: 108;
            readonly size: 4;
        }, {
            readonly name: "default_material_id";
            readonly type: "u32";
            readonly offset: 112;
            readonly size: 4;
        }, {
            readonly name: "has_initial_positions";
            readonly type: "u32";
            readonly offset: 116;
            readonly size: 4;
        }, {
            readonly name: "has_initial_velocities";
            readonly type: "u32";
            readonly offset: 120;
            readonly size: 4;
        }, {
            readonly name: "has_triangle_materials";
            readonly type: "u32";
            readonly offset: 124;
            readonly size: 4;
        }, {
            readonly name: "hit_events_enabled";
            readonly type: "u32";
            readonly offset: 128;
            readonly size: 4;
        }, {
            readonly name: "hit_event_threshold";
            readonly type: "f32";
            readonly offset: 132;
            readonly size: 4;
        }, {
            readonly name: "restitution";
            readonly type: "f32";
            readonly offset: 136;
            readonly size: 4;
        }, {
            readonly name: "adhesion_max_length";
            readonly type: "f32";
            readonly offset: 140;
            readonly size: 4;
        }, {
            readonly name: "mesh_data";
            readonly type: "mesh_data";
            readonly offset: 144;
            readonly size: null;
        }];
    };
    readonly softbody_destroy: {
        readonly opcode: 3073;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly softbody_pin_create: {
        readonly opcode: 3074;
        readonly fixedBytes: 104;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "softbody";
            readonly type: "handle16";
            readonly offset: 0;
            readonly size: 16;
        }, {
            readonly name: "tri_idx";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "w0";
            readonly type: "f32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "w1";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "w2";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "target";
            readonly type: "vec2f32";
            readonly offset: 32;
            readonly size: 8;
        }, {
            readonly name: "compliance";
            readonly type: "f32";
            readonly offset: 40;
            readonly size: 4;
        }, {
            readonly name: "enable_target";
            readonly type: "u32";
            readonly offset: 44;
            readonly size: 4;
        }, {
            readonly name: "rigid_present";
            readonly type: "u32";
            readonly offset: 48;
            readonly size: 4;
        }, {
            readonly name: "rigid_body";
            readonly type: "handle16";
            readonly offset: 52;
            readonly size: 16;
        }, {
            readonly name: "local_anchor";
            readonly type: "vec2f32";
            readonly offset: 68;
            readonly size: 8;
        }, {
            readonly name: "collide_connected";
            readonly type: "u32";
            readonly offset: 76;
            readonly size: 4;
        }, {
            readonly name: "enable_rotation";
            readonly type: "u32";
            readonly offset: 80;
            readonly size: 4;
        }, {
            readonly name: "angular_compliance";
            readonly type: "f32";
            readonly offset: 84;
            readonly size: 4;
        }, {
            readonly name: "reference_angle";
            readonly type: "f32";
            readonly offset: 88;
            readonly size: 4;
        }, {
            readonly name: "has_reference_angle";
            readonly type: "u32";
            readonly offset: 92;
            readonly size: 4;
        }, {
            readonly name: "break_force";
            readonly type: "f32";
            readonly offset: 96;
            readonly size: 4;
        }, {
            readonly name: "max_stretch";
            readonly type: "f32";
            readonly offset: 100;
            readonly size: 4;
        }];
    };
    readonly softbody_pin_destroy: {
        readonly opcode: 3075;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly softbody_pin_set_target: {
        readonly opcode: 3076;
        readonly fixedBytes: 12;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "target";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "enable_target";
            readonly type: "u32";
            readonly offset: 8;
            readonly size: 4;
        }];
    };
    readonly softbody_apply_impulse: {
        readonly opcode: 3077;
        readonly fixedBytes: 24;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "tri_idx";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "w0";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "w1";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "w2";
            readonly type: "f32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "impulse";
            readonly type: "vec2f32";
            readonly offset: 16;
            readonly size: 8;
        }];
    };
    readonly softbody_set_vertex_inv_mass: {
        readonly opcode: 3078;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "vertex_idx";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "inv_mass";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly softbody_cut_segment: {
        readonly opcode: 3079;
        readonly fixedBytes: 16;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "a";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "b";
            readonly type: "vec2f32";
            readonly offset: 8;
            readonly size: 8;
        }];
    };
    readonly softbody_exclude_rigid_body: {
        readonly opcode: 3080;
        readonly fixedBytes: 20;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "rigid_body";
            readonly type: "handle16";
            readonly offset: 0;
            readonly size: 16;
        }, {
            readonly name: "exclude";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }];
    };
    readonly softbody_set_no_collide: {
        readonly opcode: 3081;
        readonly fixedBytes: 20;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "other_softbody";
            readonly type: "handle16";
            readonly offset: 0;
            readonly size: 16;
        }, {
            readonly name: "no_collide";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }];
    };
    readonly softbody_wake: {
        readonly opcode: 3082;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly softbody_set_material_def: {
        readonly opcode: 3083;
        readonly fixedBytes: 48;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "mat_id";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "youngs_modulus";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "poisson_ratio";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "yield_strain";
            readonly type: "f32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "creep_rate";
            readonly type: "f32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "recovery_rate";
            readonly type: "f32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "max_plastic_strain";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "tear_stretch_threshold";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "friction";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "has_friction";
            readonly type: "u32";
            readonly offset: 36;
            readonly size: 4;
        }, {
            readonly name: "adhesion_strength";
            readonly type: "f32";
            readonly offset: 40;
            readonly size: 4;
        }, {
            readonly name: "has_adhesion_strength";
            readonly type: "u32";
            readonly offset: 44;
            readonly size: 4;
        }];
    };
    readonly softbody_set_body_material: {
        readonly opcode: 3084;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "mat_id";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly softbody_reset_plasticity: {
        readonly opcode: 3085;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "rate_hz";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly softbody_set_region_fibers: {
        readonly opcode: 3086;
        readonly fixedBytes: 40;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "rest_min";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "rest_max";
            readonly type: "vec2f32";
            readonly offset: 8;
            readonly size: 8;
        }, {
            readonly name: "direction";
            readonly type: "vec2f32";
            readonly offset: 16;
            readonly size: 8;
        }, {
            readonly name: "stiffness";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "max_contraction";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "motor_channel";
            readonly type: "u32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "passive_tension_only";
            readonly type: "u32";
            readonly offset: 36;
            readonly size: 4;
        }];
    };
    readonly softbody_set_channel_activation: {
        readonly opcode: 3087;
        readonly fixedBytes: 12;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "channel";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "activation";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "max_slew_rate";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }];
    };
    readonly softbody_set_channel_cpg: {
        readonly opcode: 3088;
        readonly fixedBytes: 32;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "channel";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "frequency_hz";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "phase_rad";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "amplitude";
            readonly type: "f32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "bias";
            readonly type: "f32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "min_output";
            readonly type: "f32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "max_output";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "enabled";
            readonly type: "u32";
            readonly offset: 28;
            readonly size: 4;
        }];
    };
    readonly softbody_set_region_rest_scale: {
        readonly opcode: 3089;
        readonly fixedBytes: 36;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "rest_min";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "rest_max";
            readonly type: "vec2f32";
            readonly offset: 8;
            readonly size: 8;
        }, {
            readonly name: "axis";
            readonly type: "vec2f32";
            readonly offset: 16;
            readonly size: 8;
        }, {
            readonly name: "scale_along";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "scale_across";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "rate";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }];
    };
    readonly softbody_set_region_material: {
        readonly opcode: 3090;
        readonly fixedBytes: 20;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "rest_min";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "rest_max";
            readonly type: "vec2f32";
            readonly offset: 8;
            readonly size: 8;
        }, {
            readonly name: "mat_id";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }];
    };
    readonly softbody_set_hit_events: {
        readonly opcode: 3091;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "enabled";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "threshold";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly softbody_set_restitution: {
        readonly opcode: 3092;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "restitution";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly softbody_pin_set_limits: {
        readonly opcode: 3093;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "break_force";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "max_stretch";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly softbody_set_adhesion: {
        readonly opcode: 3094;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "adhesion_strength";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "adhesion_max_length";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly softbody_set_friction: {
        readonly opcode: 3095;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "friction";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly softbody_set_pressure_stiffness: {
        readonly opcode: 3096;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "pressure_stiffness";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly softbody_set_triangle_materials: {
        readonly opcode: 3097;
        readonly fixedBytes: 8;
        readonly variableOffset: 8;
        readonly fields: readonly [{
            readonly name: "mode";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "count";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "mesh_data";
            readonly type: "mesh_data";
            readonly offset: 8;
            readonly size: null;
        }];
    };
};
export interface SoftbodyRecordHandle {
    world: number;
    type: number;
    slot: number;
    generation: number;
}
export type SoftbodyFieldType = 'u32' | 'i32' | 'f32' | 'u64' | 'vec2f32' | 'rgba8' | 'handle16' | 'mesh_data';
export interface SoftbodyLayoutField {
    readonly name: string;
    readonly type: SoftbodyFieldType;
    readonly offset: number;
    readonly size: number | null;
}
export type SoftbodyFieldValue = number | bigint | Uint8Array;
export declare function encodeSoftbodyPayload(name: keyof typeof SOFTBODY_LAYOUT, values: Record<string, SoftbodyFieldValue>): Uint8Array;
export declare function encodeSoftbodyRecord(opcode: SoftbodyOpcode, handle: SoftbodyRecordHandle, payload: Uint8Array): Uint8Array;
