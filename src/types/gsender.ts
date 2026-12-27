/**
 * gSender API Types
 */

export interface MachineState {
  status: {
    activeState: string;
    subState?: number;
    mpos: { x: number; y: number; z: number };
    wpos: { x: number; y: number; z: number };
    feedrate: number;
    spindle: number;
    /** Feed, rapid and spindle override percentages */
    ov?: number[];
  };
}

export interface SenderStatus {
  sp: number;
  hold: boolean;
  holdReason: { data: string } | null;
  name: string;
  size: number;
  total: number;
  sent: number;
  received: number;
  startTime: number;
  finishTime: number;
  elapsedTime: number;
  remainingTime: number;
}

export interface ControllerSettings {
  version: string;
  parameters: Record<string, unknown>;
  settings: Record<string, unknown>;
}

export interface Macro {
  id: string;
  name: string;
  content: string;
  description: string;
  mtime: number;
}

export interface PortOpenOptions {
  port: string;
  baudrate: number;
  controllerType: string;
}

export interface Position {
  x: number;
  y: number;
  z: number;
}
