import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { JogSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.jog" })
export class JogAction extends SingletonAction<JogSettings> {
  override async onWillAppear(ev: WillAppearEvent<JogSettings>): Promise<void> {
    const settings = ev.payload.settings;
    const axis = settings.axis || "X";
    const dir = settings.direction === "minus" ? "-" : "+";
    await ev.action.setTitle(`${axis}${dir}`);
  }

  override async onKeyDown(ev: KeyDownEvent<JogSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const settings = ev.payload.settings;
    const skipIfJogging = settings.skipIfJogging ?? true;

    if (skipIfJogging && gsenderManager.getClient()?.isJogging()) {
      return; // Skip to prevent queue buildup
    }

    const axis = settings.axis || "X";
    const direction = settings.direction === "minus" ? -1 : 1;
    const isZ = axis === "Z";
    const distance = isZ ? gsenderManager.jogZDistance : gsenderManager.jogXYDistance;
    const feedrate = isZ ? gsenderManager.jogZFeedrate : gsenderManager.jogXYFeedrate;

    gsenderManager.getClient()?.jog(axis, distance * direction, feedrate);
  }
}
