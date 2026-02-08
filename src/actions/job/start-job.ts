import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.start-job" })
export class StartJobAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const state = gsenderManager.machineState;
    const client = gsenderManager.getClient();

    if (state === "Hold" || gsenderManager.getClient()?.senderHold) {
      client?.resumeJob();
    } else {
      client?.startJob();
    }
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const state = gsenderManager.machineState;
    const isPaused = state === "Hold" || gsenderManager.getClient()?.senderHold;
    const isRunning = state === "Run";

    if (isRunning) {
      await ev.action.setTitle("RUNNING");
    } else if (isPaused) {
      await ev.action.setTitle("RESUME");
    } else {
      await ev.action.setTitle("START");
    }
  }
}
