import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.cycle-start" })
export class CycleStartAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("CYCLE");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    gsenderManager.getClient()?.cycleStart();
  }
}
