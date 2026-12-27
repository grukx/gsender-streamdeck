/**
 * Stream Deck Action Settings Types
 * All settings types include index signature to satisfy JsonObject constraint
 */

import type { JsonValue } from "@elgato/streamdeck";

export type GlobalSettings = {
  host?: string;
  port?: number;
  autoReconnect?: boolean;
  reconnectInterval?: number;
  [key: string]: JsonValue;
};

export type JogSettings = {
  axis?: "X" | "Y" | "Z";
  direction?: "plus" | "minus";
  skipIfJogging?: boolean;
  [key: string]: JsonValue;
};

export type CycleJogDistanceSettings = {
  axisGroup?: "xy" | "z";
  distances?: string;
  [key: string]: JsonValue;
};

export type StopJobSettings = {
  force?: boolean;
  [key: string]: JsonValue;
};

export type OverrideSettings = {
  value?: number;
  [key: string]: JsonValue;
};

export type RapidOverrideSettings = {
  value?: 100 | 50 | 25;
  [key: string]: JsonValue;
};

export type AdjustOverrideSettings = {
  stepSize?: number;
  [key: string]: JsonValue;
};

export type SpindleSpeedSettings = {
  stepSize?: number;
  maxSpeed?: number;
  [key: string]: JsonValue;
};

export type MacroSettings = {
  macroName?: string;
  [key: string]: JsonValue;
};

export type GcodeSettings = {
  gcode?: string;
  [key: string]: JsonValue;
};

export type LiveZAdjustSettings = {
  stepSize?: number;
  [key: string]: JsonValue;
};
