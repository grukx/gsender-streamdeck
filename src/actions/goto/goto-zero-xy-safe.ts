import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.goto-zero-xy-safe" })
export class GoToZeroXYSafeAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("SAFE\nXY");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const client = gsenderManager.getClient();
    if (!client) return;

    // Raise Z to predefined safe position, then move X and Y to zero
    client.sendGcode("G28 Z");
    // Small delay to let Z move start, then queue XY move
    setTimeout(() => {
      client.sendGcode("G0 X0 Y0");
    }, 100);
  }
}
