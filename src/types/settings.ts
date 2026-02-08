/**
 * Stream Deck Action Settings Types
 * All settings types include index signature to satisfy JsonObject constraint
 */

export type GlobalSettings = {
  host?: string;
  port?: number;
  autoReconnect?: boolean;
  reconnectInterval?: number;
  [key: string]: unknown;
};

export type JogSettings = {
  axis?: "X" | "Y" | "Z";
  direction?: "plus" | "minus";
  skipIfJogging?: boolean;
  [key: string]: unknown;
};

export type CycleJogDistanceSettings = {
  axisGroup?: "xy" | "z";
  distances?: string;
  [key: string]: unknown;
};

export type StopJobSettings = {
  force?: boolean;
  [key: string]: unknown;
};

export type OverrideSettings = {
  value?: number;
  [key: string]: unknown;
};

export type RapidOverrideSettings = {
  value?: 100 | 50 | 25;
  [key: string]: unknown;
};

export type AdjustOverrideSettings = {
  stepSize?: number;
  [key: string]: unknown;
};

export type SpindleSpeedSettings = {
  stepSize?: number;
  maxSpeed?: number;
  [key: string]: unknown;
};

export type MacroSettings = {
  macroName?: string;
  [key: string]: unknown;
};

export type GcodeSettings = {
  gcode?: string;
  [key: string]: unknown;
};

export type LiveZAdjustSettings = {
  stepSize?: number;
  [key: string]: unknown;
};
