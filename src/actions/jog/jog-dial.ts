import {
  action,
  DialDownEvent,
  DialRotateEvent,
  SingletonAction,
  WillAppearEvent,
} from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { JogSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.jog-dial" })
export class JogDialAction extends SingletonAction<JogSettings> {
  override async onWillAppear(ev: WillAppearEvent<JogSettings>): Promise<void> {
    await this.updateFeedback(ev);
    gsenderManager.subscribe(() => this.updateFeedback(ev));
  }

  override async onDialRotate(ev: DialRotateEvent<JogSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    const settings = ev.payload.settings;
    const skipIfJogging = settings.skipIfJogging ?? true;

    if (skipIfJogging && gsenderManager.getClient()?.isJogging()) {
      return;
    }

    const axis = settings.axis || "X";
    const isZ = axis === "Z";
    const distance = isZ ? gsenderManager.jogZDistance : gsenderManager.jogXYDistance;
    const feedrate = isZ ? gsenderManager.jogZFeedrate : gsenderManager.jogXYFeedrate;
    const direction = ev.payload.ticks > 0 ? 1 : -1;

    gsenderManager.getClient()?.jog(axis, distance * direction, feedrate);

    await this.updateFeedback(ev);
  }

  override async onDialDown(ev: DialDownEvent<JogSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }
    gsenderManager.getClient()?.cancelJog();
  }

  private async updateFeedback(
    ev:
      | WillAppearEvent<JogSettings>
      | DialRotateEvent<JogSettings>
      | DialDownEvent<JogSettings>
  ): Promise<void> {
    if (!ev.action.isDial()) return;
    const axis = ev.payload.settings.axis || "X";
    const isZ = axis === "Z";
    const distance = isZ ? gsenderManager.jogZDistance : gsenderManager.jogXYDistance;
    const pos = gsenderManager.workPosition;
    const currentPos = axis === "X" ? pos.x : axis === "Y" ? pos.y : pos.z;

    await ev.action.setFeedback({
      value: `${axis}: ${currentPos.toFixed(2)}`,
      indicator: {
        value: 0,
        enabled: false,
      },
    });
    await ev.action.setTitle(`${axis}\n${distance}mm`);
  }
}
