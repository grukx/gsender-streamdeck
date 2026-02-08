import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.zero-z" })
export class ZeroZAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("ZERO Z");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    gsenderManager.getClient()?.zeroAxis("Z");
  }
}
