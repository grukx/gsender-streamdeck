import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.pause-job" })
export class PauseJobAction extends SingletonAction {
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

    if (state === "Hold" || client?.senderHold) {
      // Currently paused/held - resume with cycle start
      client?.cycleStart();
      client?.resumeJob();
    } else if (state === "Run") {
      // Currently running - feed hold + pause sender
      client?.feedhold();
      client?.pauseJob();
    }
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const state = gsenderManager.machineState;
    const isPaused = state === "Hold" || gsenderManager.getClient()?.senderHold;
    const isRunning = state === "Run";

    if (isPaused) {
      await ev.action.setTitle("RESUME");
    } else if (isRunning) {
      await ev.action.setTitle("PAUSE");
    } else {
      await ev.action.setTitle("PAUSE");
    }
  }
}
