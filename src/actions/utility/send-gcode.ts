import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { GcodeSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.send-gcode" })
export class SendGcodeAction extends SingletonAction<GcodeSettings> {
  override async onWillAppear(ev: WillAppearEvent<GcodeSettings>): Promise<void> {
    const gcode = ev.payload.settings.gcode || "G-CODE";
    // Show first 8 chars of the G-code
    await ev.action.setTitle(gcode.substring(0, 8));
  }

  override async onKeyDown(ev: KeyDownEvent<GcodeSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const gcode = ev.payload.settings.gcode;
    if (!gcode) {
      await ev.action.showAlert();
      return;
    }

    gsenderManager.getClient()?.sendGcode(gcode);
  }
}
