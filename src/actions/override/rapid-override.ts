import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { RapidOverrideSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.rapid-override" })
export class RapidOverrideAction extends SingletonAction<RapidOverrideSettings> {
  override async onWillAppear(ev: WillAppearEvent<RapidOverrideSettings>): Promise<void> {
    const value = ev.payload.settings.value ?? 100;
    await ev.action.setTitle(`RAPID\n${value}%`);
  }

  override async onKeyDown(ev: KeyDownEvent<RapidOverrideSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    const value = ev.payload.settings.value ?? 100;
    gsenderManager.getClient()?.setRapidOverride(value);
    await ev.action.setTitle(`RAPID\n${value}%`);
  }
}
