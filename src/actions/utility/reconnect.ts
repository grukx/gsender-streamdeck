import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.reconnect" })
export class ReconnectAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    gsenderManager.connect();
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const connected = gsenderManager.isConnected();
    await ev.action.setTitle(connected ? "ONLINE" : "CONNECT");
  }
}
