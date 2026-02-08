import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.stop-job" })
export class StopJobAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("STOP");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const client = gsenderManager.getClient();
    if (!client) return;

    // Feed hold to stop motion immediately
    client.feedhold();
    // Stop spindle
    client.sendGcode("M5");
    // Turn off coolant
    client.sendGcode("M9");
    // Stop the sender (force)
    client.stopJob(true);
    // Reset controller after brief delay to clear state back to idle
    setTimeout(() => {
      client.reset();
    }, 500);
  }
}
