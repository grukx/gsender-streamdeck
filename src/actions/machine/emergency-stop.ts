import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.emergency-stop" })
export class EmergencyStopAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("E-STOP");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const client = gsenderManager.getClient();
    if (!client) return;

    // Immediate reset - kills everything instantly, no graceful shutdown
    // This puts GRBL into alarm state, releasing steppers
    client.reset();
    // Also force stop the sender so it doesn't try to resume
    client.stopJob(true);
  }
}
