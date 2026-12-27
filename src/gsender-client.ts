import { io, Socket } from "socket.io-client";
import { EventEmitter } from "events";
import type {
  MachineState,
  SenderStatus,
  ControllerSettings,
  Macro,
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
  private machineSubState: number = 0;
  private stopTimer: NodeJS.Timeout | null = null;
  public workPosition: Position = { x: 0, y: 0, z: 0 };
  public machinePosition: Position = { x: 0, y: 0, z: 0 };
  public feedrate: number = 0;
  public spindleSpeed: number = 0;
  public overrides: number[] = [];
  public fileName: string = "";
  public fileProgress: number = 0;
  public elapsedTime: number = 0;
  public remainingTime: number = 0;
  public senderHold: boolean = false;
  public controllerVersion: string = "";
  public macros: Macro[] = [];
  private firmwareSettings: Record<string, unknown> = {};
  // Stays undefined on gSender versions that don't report it
  private hasHomed: boolean | undefined;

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
    });

    this.socket.on("disconnect", (reason) => {
      this.connected = false;
      this.serialPort = null;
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
      this.machineState = "Unknown";
      this.firmwareSettings = {};
      this.hasHomed = undefined;
      this.emit("log", "info", `Serial port closed: ${options.port}`);
      this.emit("portClosed", options);
    });

    // Broadcast to every client, so this also catches ports opened later from the gSender UI
    this.socket.on("serialport:change", (options: { port: string; inuse: boolean }) => {
      if (options.inuse) {
        this.socket?.emit("addclient", options.port);
      }
    });

    this.socket.on("homing:has-homed", (hasHomed: boolean) => {
      this.hasHomed = hasHomed;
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
        this.firmwareSettings = settings?.settings ?? {};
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
      this.machineSubState = state.status.subState ?? 0;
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
      this.overrides = state.status.ov ?? [];
    }
    this.emit("stateChanged", state);
  }

  disconnect(): void {
    this.clearStopTimer();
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

  /**
   * Join the port gSender already has open. Never opens one itself: guessing
   * could connect gSender to the wrong device.
   */
  async joinOpenPort(): Promise<boolean> {
    try {
      // gSender's serialport:list never marks network connections as in use; this does list them
      const response = await fetch(this.getApiUrl("/api/controllers"));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const controllers = (await response.json()) as { port?: string }[];
      const port = controllers.find((c) => c.port)?.port;
      if (!port || !this.connected) return false;
      this.joinPort(port);
      return true;
    } catch (error) {
      this.emit("log", "error", `Failed to look up gSender's open port: ${error}`);
      return false;
    }
  }

  private joinPort(port: string): void {
    this.serialPort = port;
    // Without this, gSender accepts our commands but never sends us machine state
    this.socket?.emit("addclient", port);
    this.emit("log", "info", `Joined open serial port ${port}`);
  }

  // Command methods
  closePort(port: string): void {
    if (!this.socket) return;
    this.socket.emit("close", port);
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

  /**
   * Abort whatever is running: hold, wait for motion to end, then reset.
   * Resetting while still moving would lose machine position.
   */
  stopAndReset(): void {
    if (this.stopTimer) return;
    this.feedhold();
    const startedAt = Date.now();
    this.stopTimer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const stopped =
        this.machineState === "Idle" ||
        this.machineState === "Alarm" ||
        (this.machineState === "Hold" && this.machineSubState === 0);
      // The minimum wait lets a status newer than the feed hold arrive
      if ((elapsed >= 300 && stopped) || elapsed >= 2000) {
        this.clearStopTimer();
        // gcode:stop alone leaves queued macro lines behind; reset clears them
        this.reset();
        this.stopJob(true);
        return;
      }
      this.requestStatus();
    }, 100);
  }

  private clearStopTimer(): void {
    if (this.stopTimer) {
      clearInterval(this.stopTimer);
      this.stopTimer = null;
    }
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
    const gcode = `$J=G21 G91 ${axis}${distance} F${feedrate}`;
    this.sendGcode(gcode);
  }

  cancelJog(): void {
    this.sendCommand("jog:cancel");
  }

  isJogging(): boolean {
    return this.machineState === "Jog";
  }

  // P0 is the active work coordinate system
  zeroAxis(axis: string): void {
    this.sendGcode(`G10 L20 P0 ${axis}0`);
  }

  zeroAll(): void {
    this.sendGcode("G10 L20 P0 X0 Y0 Z0");
  }

  goToZero(axis: string): void {
    this.sendGcode(`G90 G0 ${axis}0`);
  }

  /**
   * Raise Z to just below machine top, move to XY work zero, then optionally lower to Z work zero.
   * @returns false if the move was refused because Z can't be raised safely
   */
  goToZeroSafe({ includeZ }: { includeZ: boolean }): boolean {
    const homingEnabled = Number(this.firmwareSettings.$22 ?? 0) !== 0;
    if (this.machineState !== "Idle" || !homingEnabled || this.hasHomed === false) {
      this.emit(
        "log",
        "warn",
        `Go to zero refused: state=${this.machineState}, homingEnabled=${homingEnabled}, hasHomed=${this.hasHomed}`
      );
      return false;
    }
    const moves = ["G53 G0 Z-1", "G90 G0 X0 Y0"];
    if (includeZ) moves.push("G90 G0 Z0");
    this.sendCommand("gcode:safe", moves, "G21");
    return true;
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

  /**
   * @returns false if no macro has this name or id, or no machine is connected
   */
  async runMacro(nameOrId: string): Promise<boolean> {
    const find = (): Macro | undefined =>
      this.macros.find((m) => m.name === nameOrId) ?? this.macros.find((m) => m.id === nameOrId);

    let macro = find();
    if (!macro) {
      await this.fetchMacros();
      macro = find();
    }
    if (!macro || !this.serialPort) {
      this.emit("log", "error", macro ? "No machine connected" : `Macro not found: ${nameOrId}`);
      return false;
    }

    this.emit("log", "info", `Running macro: ${macro.name}`);
    this.sendCommand("macro:run", macro.id, {});
    return true;
  }
}
