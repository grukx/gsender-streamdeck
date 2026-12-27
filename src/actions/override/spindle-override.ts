import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { OverrideSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.spindle-override" })
export class SpindleOverrideAction extends SingletonAction<OverrideSettings> {
  override async onWillAppear(ev: WillAppearEvent<OverrideSettings>): Promise<void> {
    const value = ev.payload.settings.value ?? 100;
    await ev.action.setTitle(`SPNDL\n${value}%`);
  }

  override async onKeyDown(ev: KeyDownEvent<OverrideSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    const value = ev.payload.settings.value ?? 100;
    if (!gsenderManager.spindleOverride.set(value)) {
      await ev.action.showAlert();
      return;
    }
    await ev.action.setTitle(`SPNDL\n${value}%`);
  }
}
