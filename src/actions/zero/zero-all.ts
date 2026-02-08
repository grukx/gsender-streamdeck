import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.zero-all" })
export class ZeroAllAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("ZERO\nALL");
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    gsenderManager.getClient()?.zeroAll();
  }
}
