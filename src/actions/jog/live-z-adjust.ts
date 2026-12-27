import {
  action,
  DialDownEvent,
  DialRotateEvent,
  SingletonAction,
  WillAppearEvent,
} from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { LiveZAdjustSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.live-z-adjust" })
export class LiveZAdjustAction extends SingletonAction<LiveZAdjustSettings> {
  private zOffset: number = 0;

  override async onWillAppear(ev: WillAppearEvent<LiveZAdjustSettings>): Promise<void> {
    await this.updateFeedback(ev);
  }

  override async onDialRotate(ev: DialRotateEvent<LiveZAdjustSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    const step = ev.payload.settings.stepSize ?? 0.01;
    const delta = ev.payload.ticks > 0 ? step : -step;

    this.zOffset = Math.round((this.zOffset + delta) * 1000) / 1000;

    // G43.1 applies a dynamic tool length offset
    // Negative = cut deeper, Positive = cut shallower
    gsenderManager.getClient()?.sendGcode(`G43.1 Z${this.zOffset}`);

    await this.updateFeedback(ev);
  }

  override async onDialDown(ev: DialDownEvent<LiveZAdjustSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    // Reset offset to zero
    this.zOffset = 0;
    gsenderManager.getClient()?.sendGcode("G49");

    await this.updateFeedback(ev);
  }

  private async updateFeedback(
    ev:
      | WillAppearEvent<LiveZAdjustSettings>
      | DialRotateEvent<LiveZAdjustSettings>
      | DialDownEvent<LiveZAdjustSettings>
  ): Promise<void> {
    if (!ev.action.isDial()) return;
    const sign = this.zOffset >= 0 ? "+" : "";
    await ev.action.setFeedback({
      value: `Z ${sign}${this.zOffset.toFixed(3)}mm`,
      indicator: {
        value: (this.zOffset + 1) / 2, // map -1..+1 to 0..1
      },
    });
    await ev.action.setTitle(`Z\n${sign}${this.zOffset.toFixed(2)}`);
  }
}
