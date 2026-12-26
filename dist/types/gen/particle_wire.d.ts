export declare const PARTICLE_OPCODE: {
    readonly SYSTEM_CREATE: 2048;
    readonly SYSTEM_DESTROY: 2049;
    readonly SYSTEM_SET_PAUSED: 2050;
    readonly SYSTEM_SET_MAX_COUNT: 2051;
    readonly SYSTEM_SET_DENSITY: 2052;
    readonly SYSTEM_SET_GRAVITY_SCALE: 2053;
    readonly SYSTEM_SET_DAMPING: 2054;
    readonly SYSTEM_SET_STATIC_PRESSURE_ITERATIONS: 2055;
    readonly PARTICLE_CREATE: 2056;
    readonly PARTICLE_DESTROY: 2057;
    readonly PARTICLE_SET_FLAGS: 2058;
    readonly PARTICLE_SET_VELOCITY: 2059;
    readonly GROUP_CREATE: 2060;
    readonly GROUP_DESTROY: 2061;
    readonly GROUP_SET_FLAGS: 2062;
    readonly DESTROY_PARTICLES_IN_SHAPE: 2063;
    readonly SYSTEM_APPLY_FORCE: 2064;
    readonly SYSTEM_APPLY_IMPULSE: 2065;
    readonly GROUP_APPLY_FORCE: 2066;
    readonly GROUP_APPLY_IMPULSE: 2067;
    readonly SYSTEM_SET_DESTROY_BY_AGE: 2068;
    readonly PARTICLE_SET_COLOR: 2069;
    readonly PARTICLE_SET_LIFETIME: 2070;
    readonly SYSTEM_SET_PHASE_DEF: 2071;
    readonly SYSTEM_SET_PHASE_IMMISCIBILITY: 2072;
    readonly PARTICLE_SET_PHASE: 2073;
    readonly GROUP_SET_PHASE: 2074;
    readonly SYSTEM_SET_EFFECTOR: 2075;
    readonly SYSTEM_SET_SENSOR: 2076;
    readonly SYSTEM_RESET_SENSORS: 2077;
    readonly SYSTEM_SET_FLUID_SUBSTEP_POLICY: 2078;
    readonly SYSTEM_SET_GRANULAR_PARAMS: 2079;
    readonly SYSTEM_SET_FLOAT_RESTING_BODIES: 2080;
};
export type ParticleOpcode = (typeof PARTICLE_OPCODE)[keyof typeof PARTICLE_OPCODE];
export declare const PARTICLE_HANDLE_TYPE: {
    readonly particle_system: 4;
    readonly particle_group: 5;
    readonly particle: 6;
};
export declare const PARTICLE_FEATURE: {
    readonly liquid_particles: 1;
};
export declare const PARTICLE_LAYOUT: {
    readonly system_create: {
        readonly opcode: 2048;
        readonly fixedBytes: 112;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "strict_contact_check";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "paused";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "destroy_by_age";
            readonly type: "u32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "category_bits";
            readonly type: "u64";
            readonly offset: 12;
            readonly size: 8;
        }, {
            readonly name: "mask_bits";
            readonly type: "u64";
            readonly offset: 20;
            readonly size: 8;
        }, {
            readonly name: "group_index";
            readonly type: "i32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "density";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "gravity_scale";
            readonly type: "f32";
            readonly offset: 36;
            readonly size: 4;
        }, {
            readonly name: "radius";
            readonly type: "f32";
            readonly offset: 40;
            readonly size: 4;
        }, {
            readonly name: "max_count";
            readonly type: "i32";
            readonly offset: 44;
            readonly size: 4;
        }, {
            readonly name: "pressure_strength";
            readonly type: "f32";
            readonly offset: 48;
            readonly size: 4;
        }, {
            readonly name: "damping_strength";
            readonly type: "f32";
            readonly offset: 52;
            readonly size: 4;
        }, {
            readonly name: "elastic_strength";
            readonly type: "f32";
            readonly offset: 56;
            readonly size: 4;
        }, {
            readonly name: "spring_strength";
            readonly type: "f32";
            readonly offset: 60;
            readonly size: 4;
        }, {
            readonly name: "viscous_strength";
            readonly type: "f32";
            readonly offset: 64;
            readonly size: 4;
        }, {
            readonly name: "surface_tension_pressure_strength";
            readonly type: "f32";
            readonly offset: 68;
            readonly size: 4;
        }, {
            readonly name: "surface_tension_normal_strength";
            readonly type: "f32";
            readonly offset: 72;
            readonly size: 4;
        }, {
            readonly name: "repulsive_strength";
            readonly type: "f32";
            readonly offset: 76;
            readonly size: 4;
        }, {
            readonly name: "powder_strength";
            readonly type: "f32";
            readonly offset: 80;
            readonly size: 4;
        }, {
            readonly name: "ejection_strength";
            readonly type: "f32";
            readonly offset: 84;
            readonly size: 4;
        }, {
            readonly name: "static_pressure_strength";
            readonly type: "f32";
            readonly offset: 88;
            readonly size: 4;
        }, {
            readonly name: "static_pressure_relaxation";
            readonly type: "f32";
            readonly offset: 92;
            readonly size: 4;
        }, {
            readonly name: "static_pressure_iterations";
            readonly type: "i32";
            readonly offset: 96;
            readonly size: 4;
        }, {
            readonly name: "color_mixing_strength";
            readonly type: "f32";
            readonly offset: 100;
            readonly size: 4;
        }, {
            readonly name: "lifetime_granularity";
            readonly type: "f32";
            readonly offset: 104;
            readonly size: 4;
        }, {
            readonly name: "rotating_boundary_ccd";
            readonly type: "u32";
            readonly offset: 108;
            readonly size: 4;
        }];
    };
    readonly system_destroy: {
        readonly opcode: 2049;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly system_set_paused: {
        readonly opcode: 2050;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_max_count: {
        readonly opcode: 2051;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "i32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_density: {
        readonly opcode: 2052;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_gravity_scale: {
        readonly opcode: 2053;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_damping: {
        readonly opcode: 2054;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_static_pressure_iterations: {
        readonly opcode: 2055;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "i32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly particle_create: {
        readonly opcode: 2056;
        readonly fixedBytes: 64;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "system";
            readonly type: "handle16";
            readonly offset: 0;
            readonly size: 16;
        }, {
            readonly name: "flags";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "position";
            readonly type: "vec2f32";
            readonly offset: 20;
            readonly size: 8;
        }, {
            readonly name: "velocity";
            readonly type: "vec2f32";
            readonly offset: 28;
            readonly size: 8;
        }, {
            readonly name: "color";
            readonly type: "rgba8";
            readonly offset: 36;
            readonly size: 4;
        }, {
            readonly name: "lifetime";
            readonly type: "f32";
            readonly offset: 40;
            readonly size: 4;
        }, {
            readonly name: "group_present";
            readonly type: "u32";
            readonly offset: 44;
            readonly size: 4;
        }, {
            readonly name: "group_or_zero";
            readonly type: "handle16";
            readonly offset: 48;
            readonly size: 16;
        }];
    };
    readonly particle_destroy: {
        readonly opcode: 2057;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly particle_set_flags: {
        readonly opcode: 2058;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly particle_set_velocity: {
        readonly opcode: 2059;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }];
    };
    readonly group_create: {
        readonly opcode: 2060;
        readonly fixedBytes: 72;
        readonly variableOffset: 72;
        readonly fields: readonly [{
            readonly name: "system";
            readonly type: "handle16";
            readonly offset: 0;
            readonly size: 16;
        }, {
            readonly name: "particle_flags";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "group_flags";
            readonly type: "u32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "position";
            readonly type: "vec2f32";
            readonly offset: 24;
            readonly size: 8;
        }, {
            readonly name: "angle";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "linear_velocity";
            readonly type: "vec2f32";
            readonly offset: 36;
            readonly size: 8;
        }, {
            readonly name: "angular_velocity";
            readonly type: "f32";
            readonly offset: 44;
            readonly size: 4;
        }, {
            readonly name: "color";
            readonly type: "rgba8";
            readonly offset: 48;
            readonly size: 4;
        }, {
            readonly name: "strength";
            readonly type: "f32";
            readonly offset: 52;
            readonly size: 4;
        }, {
            readonly name: "stride";
            readonly type: "f32";
            readonly offset: 56;
            readonly size: 4;
        }, {
            readonly name: "lifetime";
            readonly type: "f32";
            readonly offset: 60;
            readonly size: 4;
        }, {
            readonly name: "shape_kind";
            readonly type: "u32";
            readonly offset: 64;
            readonly size: 4;
        }, {
            readonly name: "shape_count";
            readonly type: "u32";
            readonly offset: 68;
            readonly size: 4;
        }, {
            readonly name: "shape_data";
            readonly type: "shape_data";
            readonly offset: 72;
            readonly size: null;
        }];
    };
    readonly group_destroy: {
        readonly opcode: 2061;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly group_set_flags: {
        readonly opcode: 2062;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly destroy_particles_in_shape: {
        readonly opcode: 2063;
        readonly fixedBytes: 20;
        readonly variableOffset: 20;
        readonly fields: readonly [{
            readonly name: "position";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }, {
            readonly name: "angle";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "shape_kind";
            readonly type: "u32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "shape_count";
            readonly type: "u32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "shape_data";
            readonly type: "shape_data";
            readonly offset: 20;
            readonly size: null;
        }];
    };
    readonly system_apply_force: {
        readonly opcode: 2064;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }];
    };
    readonly system_apply_impulse: {
        readonly opcode: 2065;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }];
    };
    readonly group_apply_force: {
        readonly opcode: 2066;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }];
    };
    readonly group_apply_impulse: {
        readonly opcode: 2067;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "vec2f32";
            readonly offset: 0;
            readonly size: 8;
        }];
    };
    readonly system_set_destroy_by_age: {
        readonly opcode: 2068;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly particle_set_color: {
        readonly opcode: 2069;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "rgba8";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly particle_set_lifetime: {
        readonly opcode: 2070;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "f32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly system_set_phase_def: {
        readonly opcode: 2071;
        readonly fixedBytes: 24;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "phase_id";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "density_ratio";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "viscosity";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }, {
            readonly name: "surface_tension";
            readonly type: "f32";
            readonly offset: 12;
            readonly size: 4;
        }, {
            readonly name: "gravity_scale";
            readonly type: "f32";
            readonly offset: 16;
            readonly size: 4;
        }, {
            readonly name: "base_color";
            readonly type: "rgba8";
            readonly offset: 20;
            readonly size: 4;
        }];
    };
    readonly system_set_phase_immiscibility: {
        readonly opcode: 2072;
        readonly fixedBytes: 12;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "phase_a";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "phase_b";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "repulsion_strength";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }];
    };
    readonly particle_set_phase: {
        readonly opcode: 2073;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "phase_id";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
    readonly group_set_phase: {
        readonly opcode: 2074;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "phase_id";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "apply_phase_color";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly system_set_effector: {
        readonly opcode: 2075;
        readonly fixedBytes: 44;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "slot";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "kind";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "position";
            readonly type: "vec2f32";
            readonly offset: 8;
            readonly size: 8;
        }, {
            readonly name: "direction";
            readonly type: "vec2f32";
            readonly offset: 16;
            readonly size: 8;
        }, {
            readonly name: "radius";
            readonly type: "f32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "strength";
            readonly type: "f32";
            readonly offset: 28;
            readonly size: 4;
        }, {
            readonly name: "radial_pull";
            readonly type: "f32";
            readonly offset: 32;
            readonly size: 4;
        }, {
            readonly name: "phase_mask";
            readonly type: "u32";
            readonly offset: 36;
            readonly size: 4;
        }, {
            readonly name: "enabled";
            readonly type: "u32";
            readonly offset: 40;
            readonly size: 4;
        }];
    };
    readonly system_set_sensor: {
        readonly opcode: 2076;
        readonly fixedBytes: 32;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "slot";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "p1";
            readonly type: "vec2f32";
            readonly offset: 4;
            readonly size: 8;
        }, {
            readonly name: "p2";
            readonly type: "vec2f32";
            readonly offset: 12;
            readonly size: 8;
        }, {
            readonly name: "half_width";
            readonly type: "f32";
            readonly offset: 20;
            readonly size: 4;
        }, {
            readonly name: "phase_mask";
            readonly type: "u32";
            readonly offset: 24;
            readonly size: 4;
        }, {
            readonly name: "enabled";
            readonly type: "u32";
            readonly offset: 28;
            readonly size: 4;
        }];
    };
    readonly system_reset_sensors: {
        readonly opcode: 2077;
        readonly fixedBytes: 0;
        readonly variableOffset: null;
        readonly fields: readonly [];
    };
    readonly system_set_fluid_substep_policy: {
        readonly opcode: 2078;
        readonly fixedBytes: 8;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "divider";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "max_fluid_substeps";
            readonly type: "u32";
            readonly offset: 4;
            readonly size: 4;
        }];
    };
    readonly system_set_granular_params: {
        readonly opcode: 2079;
        readonly fixedBytes: 12;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "target_phase";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }, {
            readonly name: "powder_friction";
            readonly type: "f32";
            readonly offset: 4;
            readonly size: 4;
        }, {
            readonly name: "cohesion";
            readonly type: "f32";
            readonly offset: 8;
            readonly size: 4;
        }];
    };
    readonly system_set_float_resting_bodies: {
        readonly opcode: 2080;
        readonly fixedBytes: 4;
        readonly variableOffset: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly type: "u32";
            readonly offset: 0;
            readonly size: 4;
        }];
    };
};
export interface ParticleRecordHandle {
    world: number;
    type: number;
    slot: number;
    generation: number;
}
export type ParticleFieldValue = number | bigint | Uint8Array;
export declare function encodeParticlePayload(name: keyof typeof PARTICLE_LAYOUT, values: Record<string, ParticleFieldValue>): Uint8Array;
export declare function encodeParticleRecord(opcode: ParticleOpcode, handle: ParticleRecordHandle, payload: Uint8Array): Uint8Array;
