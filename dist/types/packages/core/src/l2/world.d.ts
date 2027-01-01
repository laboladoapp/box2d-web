import type { WorldCounters, WorldProfile } from "../backend-contract.js";
export type { WorldCounters, WorldProfile };
export interface WorldL2 {
    getProfile(): WorldProfile;
    getCounters(): WorldCounters;
}
