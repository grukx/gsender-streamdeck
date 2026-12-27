import {
  action,
  DialDownEvent,
  DialRotateEvent,
  SingletonAction,
  WillAppearEvent,
} from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { AdjustOverrideSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.adjust-spindle-override" })
export class AdjustSpindleOverrideAction extends SingletonAction<AdjustOverrideSettings> {
  override async onWillAppear(ev: WillAppearEvent<AdjustOverrideSettings>): Promise<void> {
    await this.updateFeedback(ev);
    gsenderManager.subscribe(() => this.updateFeedback(ev));
  }

  override async onDialRotate(ev: DialRotateEvent<AdjustOverrideSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    const stepSize = ev.payload.settings.stepSize ?? 10;
    const delta = ev.payload.ticks * stepSize;

    gsenderManager.spindleOverride.adjust(delta);

    await this.updateFeedback(ev);
  }

  override async onDialDown(ev: DialDownEvent<AdjustOverrideSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    // Reset to 100%
    gsenderManager.spindleOverride.set(100);

    await this.updateFeedback(ev);
  }

  private async updateFeedback(
    ev:
      | WillAppearEvent<AdjustOverrideSettings>
      | DialRotateEvent<AdjustOverrideSettings>
      | DialDownEvent<AdjustOverrideSettings>
  ): Promise<void> {
    if (!ev.action.isDial()) return;
    const percent = gsenderManager.spindleOverride.value;
    await ev.action.setFeedback({
      value: `${percent ?? "--"}%`,
      indicator: {
        value: (percent ?? 0) / 2, // map 0..200% to the bar's 0..100
      },
    });
    await ev.action.setTitle(`SPNDL\n${percent ?? "--"}%`);
  }
}
