import {
  action,
  DialDownEvent,
  DialRotateEvent,
  SingletonAction,
  WillAppearEvent,
} from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { SpindleSpeedSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.adjust-spindle-speed" })
export class AdjustSpindleSpeedAction extends SingletonAction<SpindleSpeedSettings> {
  override async onWillAppear(ev: WillAppearEvent<SpindleSpeedSettings>): Promise<void> {
    await this.updateFeedback(ev);
    gsenderManager.subscribe(() => this.updateFeedback(ev));
  }

  override async onDialRotate(ev: DialRotateEvent<SpindleSpeedSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    const stepSize = ev.payload.settings.stepSize ?? 2000;
    const maxSpeed = ev.payload.settings.maxSpeed ?? 24000;
    const delta = ev.payload.ticks * stepSize;

    gsenderManager.manualSpindleSpeed = Math.max(
      0,
      Math.min(maxSpeed, gsenderManager.manualSpindleSpeed + delta)
    );

    if (gsenderManager.manualSpindleSpeed > 0) {
      gsenderManager.getClient()?.sendGcode(`M3 S${gsenderManager.manualSpindleSpeed}`);
    } else {
      gsenderManager.getClient()?.sendGcode("M5");
    }

    await this.updateFeedback(ev);
  }

  override async onDialDown(ev: DialDownEvent<SpindleSpeedSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    // Stop spindle
    gsenderManager.manualSpindleSpeed = 0;
    gsenderManager.getClient()?.sendGcode("M5");

    await this.updateFeedback(ev);
  }

  private async updateFeedback(
    ev:
      | WillAppearEvent<SpindleSpeedSettings>
      | DialRotateEvent<SpindleSpeedSettings>
      | DialDownEvent<SpindleSpeedSettings>
  ): Promise<void> {
    if (!ev.action.isDial()) return;
    const maxSpeed = ev.payload.settings.maxSpeed ?? 24000;
    await ev.action.setFeedback({
      value: `${gsenderManager.manualSpindleSpeed}`,
      indicator: {
        value: gsenderManager.manualSpindleSpeed / maxSpeed,
      },
    });
    await ev.action.setTitle(`RPM\n${gsenderManager.manualSpindleSpeed}`);
  }
}
