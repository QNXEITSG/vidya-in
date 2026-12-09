import {
  CAPABILITIES_DATA,
  type CapabilityEntry,
  type CapabilityStatus,
} from "@/data/capabilities";

export type { CapabilityEntry, CapabilityStatus };
export type Capability = { label: string; description: string };

/**
 * Compatibility adapter derived from `data/capabilities.ts`.
 */
export const CAPABILITIES: Capability[] = CAPABILITIES_DATA.map((c) => ({
  label: c.label,
  description: c.aim,
}));
