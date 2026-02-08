import { io, Socket } from "socket.io-client";
import { EventEmitter } from "events";
import type {
  MachineState,
  SenderStatus,
  ControllerSettings,
  Macro,
  SerialPort,
  PortOpenOptions,
  Position,
} from "./types/index.js";

export class GSenderClient extends EventEmitter {
  private socket: Socket | null = null;
  private host: string;
  private port: number;
  private connected: boolean = false;
  private serialPort: string | null = null;

  // State tracking
  public machineState: string = "Unknown";
  public workPosition: Position = { x: 0, y: 0, z: 0 };
  public machinePosition: Position = { x: 0, y: 0, z: 0 };
  public feedrate: number = 0;
  public spindleSpeed: number = 0;
  public fileName: string = "";
  public fileProgress: number = 0;
  public elapsedTime: number = 0;
  public remainingTime: number = 0;
  public senderHold: boolean = false;
  public controllerVersion: string = "";
  public macros: Macro[] = [];

  constructor(host: string, port: number) {
    super();
    this.host = host;
    this.port = port;
  }

  connect(): void {
    if (this.socket) {
      this.disconnect();
    }

    const url = `http://${this.host}:${this.port}`;
    this.emit("log", "info", `Connecting to gSender at ${url}`);

    this.socket = io(url, {
      path: "/socket.io",
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      forceNew: true,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    // Debug: log ALL incoming events
    this.socket.onAny((eventName: string, ...args: unknown[]) => {
      this.emit(
        "log",
        "debug",
        `[EVENT] ${eventName}: ${JSON.stringify(args).substring(0, 300)}`
      );
    });

    this.socket.on("connect", () => {
      this.connected = true;
      this.emit("log", "info", "Connected to gSender");
      this.emit("connected");

      // Request list of serial ports
      this.socket?.emit("list", null);
    });

    this.socket.on("disconnect", (reason) => {
      this.connected = false;
      this.emit("log", "warn", `Disconnected from gSender: ${reason}`);
      this.emit("disconnected");
    });

    this.socket.on("connect_error", (error) => {
      this.emit("log", "error", `Connection error: ${error.message}`);
      this.emit("error", error);
    });

    this.socket.on("reconnect_attempt", (attempt) => {
      this.emit("log", "info", `Reconnection attempt ${attempt}`);
    });

    this.socket.on("reconnect_failed", () => {
      this.emit("log", "error", "All reconnection attempts failed");
    });

    // Serial port events
    this.socket.on(
      "serialport:list",
      (
        controllerPorts: SerialPort[],
        otherPorts: SerialPort[],
        networkPorts: unknown[]
      ) => {
        this.emit("log", "debug", `Controller ports: ${JSON.stringify(controllerPorts)}`);
        this.emit("ports", controllerPorts);
      }
    );

    this.socket.on("serialport:open", (options: PortOpenOptions) => {
      this.serialPort = options.port;
      this.emit(
        "log",
        "info",
        `Serial port opened: ${options.port} @ ${options.baudrate} (${options.controllerType})`
      );
      this.emit("portOpened", options);
    });

    this.socket.on("serialport:close", (options: { port: string }) => {
      this.serialPort = null;
      this.emit("log", "info", `Serial port closed: ${options.port}`);
      this.emit("portClosed", options);
    });

    this.socket.on("serialport:error", (options: { port: string; err: string }) => {
      this.emit("log", "error", `Serial port error: ${options.err}`);
      this.emit("portError", options);
    });

    // Controller state events
    this.socket.on("controller:state", (controllerType: string, state: MachineState) => {
      this.updateMachineState(state);
    });

    this.socket.on("Grbl:state", (state: MachineState) => {
      this.updateMachineState(state);
    });

    this.socket.on(
      "controller:settings",
      (controllerType: string, settings: ControllerSettings) => {
        if (settings?.version) {
          this.controllerVersion = settings.version;
        }
        this.emit("settingsChanged", settings);
      }
    );

    this.socket.on("Grbl:settings", (settings: ControllerSettings) => {
      if (settings?.version) {
        this.controllerVersion = settings.version;
      }
      this.emit("settingsChanged", settings);
    });

    // Sender status (for file progress)
    this.socket.on("sender:status", (status: SenderStatus) => {
      this.fileName = status.name || "";
      this.senderHold = status.hold || false;
      this.elapsedTime = status.elapsedTime || 0;
      this.remainingTime = status.remainingTime || 0;

      if (status.total > 0) {
        this.fileProgress = Math.round((status.sent / status.total) * 100);
      } else {
        this.fileProgress = 0;
      }

      this.emit("senderStatus", status);
    });

    // Workflow state
    this.socket.on("workflow:state", (state: string) => {
      this.emit("log", "debug", `Workflow state: ${state}`);
      this.emit("workflowState", state);
    });

    // G-code events
    this.socket.on("gcode:load", (name: string, gcode: string) => {
      this.fileName = name;
      this.emit("log", "info", `G-code loaded: ${name}`);
      this.emit("gcodeLoaded", name, gcode);
    });

    this.socket.on("gcode:unload", () => {
      this.fileName = "";
      this.fileProgress = 0;
      this.emit("log", "info", "G-code unloaded");
      this.emit("gcodeUnloaded");
    });

    // Feeder status
    this.socket.on(
      "feeder:status",
      (status: { hold: boolean; holdReason: { data: string } | null }) => {
        this.emit("feederStatus", status);
      }
    );

    // Message events
    this.socket.on("message", (message: unknown) => {
      this.emit("log", "debug", `Message: ${JSON.stringify(message)}`);
      this.emit("message", message);
    });
  }

  private updateMachineState(state: MachineState): void {
    if (state?.status) {
      this.machineState = state.status.activeState || "Unknown";
      if (state.status.wpos) {
        this.workPosition = {
          x: parseFloat(state.status.wpos.x as unknown as string) || 0,
          y: parseFloat(state.status.wpos.y as unknown as string) || 0,
          z: parseFloat(state.status.wpos.z as unknown as string) || 0,
        };
      }
      if (state.status.mpos) {
        this.machinePosition = {
          x: parseFloat(state.status.mpos.x as unknown as string) || 0,
          y: parseFloat(state.status.mpos.y as unknown as string) || 0,
          z: parseFloat(state.status.mpos.z as unknown as string) || 0,
        };
      }
      this.feedrate = state.status.feedrate || 0;
      this.spindleSpeed = state.status.spindle || 0;
    }
    this.emit("stateChanged", state);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected && this.socket?.connected === true;
  }

  getSerialPort(): string | null {
    return this.serialPort;
  }

  setSerialPort(port: string): void {
    this.serialPort = port;
    this.emit("log", "info", `Serial port set to ${port} (piggybacking)`);
  }

  // Command methods
  openPort(port: string, baudrate: number = 115200, firmware: string = "grblHAL"): void {
    if (!this.socket) return;
    this.emit("log", "info", `Opening port ${port} at ${baudrate} baud with ${firmware}`);
    this.socket.emit("open", port, { baudrate, network: false, defaultFirmware: firmware });
  }

  closePort(port: string): void {
    if (!this.socket) return;
    this.socket.emit("close", port);
  }

  listPorts(): void {
    if (!this.socket) return;
    this.socket.emit("list");
  }

  sendCommand(cmd: string, ...args: unknown[]): void {
    if (!this.socket || !this.serialPort) return;
    this.socket.emit("command", this.serialPort, cmd, ...args);
  }

  sendGcode(gcode: string): void {
    if (!this.socket || !this.serialPort) return;
    this.emit("log", "debug", `Sending gcode: ${gcode}`);
    this.socket.emit("command", this.serialPort, "gcode", [gcode]);
  }

  // High-level control commands
  startJob(): void {
    this.sendCommand("gcode:start");
  }

  pauseJob(): void {
    this.sendCommand("gcode:pause");
  }

  resumeJob(): void {
    this.sendCommand("gcode:resume");
  }

  stopJob(force: boolean = false): void {
    this.sendCommand("gcode:stop", { force });
  }

  home(): void {
    this.sendCommand("homing");
  }

  unlock(): void {
    this.sendCommand("unlock");
  }

  reset(): void {
    this.sendCommand("reset");
  }

  feedhold(): void {
    this.sendCommand("feedhold");
  }

  cycleStart(): void {
    this.sendCommand("cyclestart");
  }

  requestStatus(): void {
    this.sendCommand("statusreport");
  }

  setFeedOverride(value: number): void {
    this.sendCommand("feedOverride", value);
  }

  setSpindleOverride(value: number): void {
    this.sendCommand("spindleOverride", value);
  }

  setRapidOverride(value: number): void {
    this.sendCommand("rapidOverride", value);
  }

  // Jogging
  jog(axis: string, distance: number, feedrate: number): void {
    const gcode = `$J=G91 ${axis}${distance} F${feedrate}`;
    this.sendGcode(gcode);
  }

  cancelJog(): void {
    this.sendCommand("jog:cancel");
  }

  isJogging(): boolean {
    return this.machineState === "Jog";
  }

  // Zero commands
  zeroAxis(axis: string): void {
    this.sendGcode(`G10 L20 P1 ${axis}0`);
  }

  zeroAll(): void {
    this.sendGcode("G10 L20 P1 X0 Y0 Z0");
  }

  // Go to zero
  goToZero(axis?: string): void {
    if (axis) {
      this.sendGcode(`G0 ${axis}0`);
    } else {
      this.sendGcode("G0 X0 Y0 Z0");
    }
  }

  // HTTP API methods
  private getApiUrl(path: string): string {
    return `http://${this.host}:${this.port}${path}`;
  }

  async fetchMacros(): Promise<Macro[]> {
    try {
      const url = this.getApiUrl(`/api/macros?_=${Date.now()}`);
      this.emit("log", "debug", `Fetching macros from ${url}`);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = (await response.json()) as { records: Macro[] };
      this.macros = data.records || [];
      this.emit("log", "info", `Loaded ${this.macros.length} macros`);
      this.emit("macrosLoaded", this.macros);
      return this.macros;
    } catch (error) {
      this.emit("log", "error", `Failed to fetch macros: ${error}`);
      return [];
    }
  }

  async runMacro(macroId: string): Promise<void> {
    const macro = this.macros.find((m) => m.id === macroId);
    if (!macro) {
      this.emit("log", "error", `Macro not found: ${macroId}`);
      return;
    }

    this.emit("log", "info", `Running macro: ${macro.name}`);
    this.sendCommand("macro:run", macroId, {});
  }

  getMacroById(id: string): Macro | undefined {
    return this.macros.find((m) => m.id === id);
  }

  getMacroByName(name: string): Macro | undefined {
    return this.macros.find((m) => m.name === name);
  }
}
