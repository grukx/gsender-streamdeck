import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.unlock" })
export class UnlockAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    gsenderManager.getClient()?.unlock();
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const isAlarm = gsenderManager.machineState === "Alarm";
    await ev.action.setTitle(isAlarm ? "ALARM!" : "UNLOCK");
  }
}
