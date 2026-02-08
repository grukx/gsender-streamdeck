import streamDeck from "@elgato/streamdeck";
import { GSenderClient } from "./gsender-client.js";
import type { GlobalSettings, SerialPort } from "./types/index.js";

/**
 * Singleton manager for gSender connection
 * Ensures all actions share a single connection
 */
class GSenderManager {
  private static instance: GSenderManager;
  private client: GSenderClient | null = null;
  private settings = {
    host: "localhost",
    port: 8000,
    autoReconnect: true,
    reconnectInterval: 5000,
  };
  private observers: Set<() => void> = new Set();
  private statusPollInterval: NodeJS.Timeout | null = null;

  // Plugin state
  public feedOverride: number = 100;
  public spindleOverride: number = 100;
  public manualSpindleSpeed: number = 0;
  public jogXYDistance: number = 10;
  public jogZDistance: number = 1;
  public jogXYFeedrate: number = 3000;
  public jogZFeedrate: number = 1000;

  private constructor() {}

  static getInstance(): GSenderManager {
    if (!GSenderManager.instance) {
      GSenderManager.instance = new GSenderManager();
    }
    return GSenderManager.instance;
  }

  async initialize(): Promise<void> {
    // Load global settings
    const globalSettings = await streamDeck.settings.getGlobalSettings<GlobalSettings>();
    if (globalSettings.host) this.settings.host = globalSettings.host;
    if (globalSettings.port) this.settings.port = globalSettings.port;
    if (globalSettings.autoReconnect !== undefined) {
      this.settings.autoReconnect = globalSettings.autoReconnect;
    }
    if (globalSettings.reconnectInterval) {
      this.settings.reconnectInterval = globalSettings.reconnectInterval;
    }

    streamDeck.logger.info(`Initializing gSender manager with settings: ${JSON.stringify(this.settings)}`);

    // Listen for global settings changes
    streamDeck.settings.onDidReceiveGlobalSettings<GlobalSettings>((ev) => {
      this.handleSettingsChanged(ev.payload.settings);
    });

    this.connect();
  }

  private handleSettingsChanged(settings: GlobalSettings): void {
    const needsReconnect =
      settings.host !== this.settings.host || settings.port !== this.settings.port;

    if (settings.host) this.settings.host = settings.host;
    if (settings.port) this.settings.port = settings.port;
    if (settings.autoReconnect !== undefined) {
      this.settings.autoReconnect = settings.autoReconnect;
    }
    if (settings.reconnectInterval) {
      this.settings.reconnectInterval = settings.reconnectInterval;
    }

    if (needsReconnect) {
      streamDeck.logger.info("Settings changed, reconnecting...");
      this.connect();
    }
  }

  connect(): void {
    if (this.client) {
      this.client.disconnect();
      this.stopStatusPoll();
    }

    this.client = new GSenderClient(this.settings.host, this.settings.port);

    // Set up event listeners
    this.client.on("log", (level: string, message: string) => {
      if (level === "error") {
        streamDeck.logger.error(message);
      } else if (level === "warn") {
        streamDeck.logger.warn(message);
      } else if (level === "info") {
        streamDeck.logger.info(message);
      } else {
        streamDeck.logger.debug(message);
      }
    });

    this.client.on("connected", () => {
      streamDeck.logger.info("Connected to gSender");
      this.client?.fetchMacros();
      this.notifyObservers();
    });

    this.client.on("disconnected", () => {
      streamDeck.logger.warn("Disconnected from gSender");
      this.stopStatusPoll();
      this.notifyObservers();
    });

    this.client.on("error", (error: Error) => {
      streamDeck.logger.error(`gSender error: ${error.message}`);
    });

    this.client.on("ports", (ports: SerialPort[]) => {
      streamDeck.logger.info(`Available ports: ${JSON.stringify(ports)}`);

      // Check if any port is already in use (piggyback on existing connection)
      const inUsePort = ports.find((p) => p.inuse);
      if (inUsePort) {
        streamDeck.logger.info(`Port ${inUsePort.port} already in use, piggybacking...`);
        // Set the serial port on the client so commands work
        this.client?.setSerialPort(inUsePort.port);
        this.startStatusPoll();
        this.client?.fetchMacros();
        this.notifyObservers();
      } else if (ports.length > 0) {
        // Open the first available port
        const port = ports[0];
        streamDeck.logger.info(`Opening port ${port.port}...`);
        this.client?.openPort(port.port, 115200, "grblHAL");
      }
    });

    this.client.on("portOpened", () => {
      streamDeck.logger.info("Serial port opened");
      this.startStatusPoll();
      this.client?.fetchMacros();
    });

    this.client.on("stateChanged", () => {
      this.notifyObservers();
    });

    this.client.on("senderStatus", () => {
      this.notifyObservers();
    });

    this.client.connect();
  }

  private startStatusPoll(): void {
    this.stopStatusPoll();
    this.statusPollInterval = setInterval(() => {
      this.client?.requestStatus();
    }, 1000);
  }

  private stopStatusPoll(): void {
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = null;
    }
  }

  getClient(): GSenderClient | null {
    return this.client;
  }

  isConnected(): boolean {
    return this.client?.isConnected() ?? false;
  }

  /**
   * Subscribe to state changes
   * @returns Unsubscribe function
   */
  subscribe(callback: () => void): () => void {
    this.observers.add(callback);
    return () => this.observers.delete(callback);
  }

  private notifyObservers(): void {
    this.observers.forEach((cb) => {
      try {
        cb();
      } catch (error) {
        streamDeck.logger.error(`Observer error: ${error}`);
      }
    });
  }

  // State getters for convenience
  get machineState(): string {
    return this.client?.machineState ?? "Unknown";
  }

  get workPosition(): { x: number; y: number; z: number } {
    return this.client?.workPosition ?? { x: 0, y: 0, z: 0 };
  }

  get machinePosition(): { x: number; y: number; z: number } {
    return this.client?.machinePosition ?? { x: 0, y: 0, z: 0 };
  }

  get feedrate(): number {
    return this.client?.feedrate ?? 0;
  }

  get spindleSpeed(): number {
    return this.client?.spindleSpeed ?? 0;
  }

  get fileName(): string {
    return this.client?.fileName ?? "";
  }

  get fileProgress(): number {
    return this.client?.fileProgress ?? 0;
  }

  get elapsedTime(): number {
    return this.client?.elapsedTime ?? 0;
  }

  get remainingTime(): number {
    return this.client?.remainingTime ?? 0;
  }
}

export const gsenderManager = GSenderManager.getInstance();
