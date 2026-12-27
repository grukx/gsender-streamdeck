import {
  action,
  DialDownEvent,
  DialRotateEvent,
  SingletonAction,
  WillAppearEvent,
} from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { AdjustOverrideSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.adjust-feed-override" })
export class AdjustFeedOverrideAction extends SingletonAction<AdjustOverrideSettings> {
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

    gsenderManager.feedOverride = Math.max(10, Math.min(200, gsenderManager.feedOverride + delta));
    gsenderManager.getClient()?.setFeedOverride(gsenderManager.feedOverride);

    await this.updateFeedback(ev);
  }

  override async onDialDown(ev: DialDownEvent<AdjustOverrideSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      return;
    }

    // Reset to 100%
    gsenderManager.feedOverride = 100;
    gsenderManager.getClient()?.setFeedOverride(100);

    await this.updateFeedback(ev);
  }

  private async updateFeedback(
    ev:
      | WillAppearEvent<AdjustOverrideSettings>
      | DialRotateEvent<AdjustOverrideSettings>
      | DialDownEvent<AdjustOverrideSettings>
  ): Promise<void> {
    if (!ev.action.isDial()) return;
    await ev.action.setFeedback({
      value: `${gsenderManager.feedOverride}%`,
      indicator: {
        value: gsenderManager.feedOverride / 200,
      },
    });
    await ev.action.setTitle(`FEED\n${gsenderManager.feedOverride}%`);
  }
}
