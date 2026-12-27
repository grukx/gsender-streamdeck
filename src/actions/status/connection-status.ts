import { action, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.connection-status" })
export class ConnectionStatusAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const connected = gsenderManager.isConnected();
    await ev.action.setTitle(connected ? "ONLINE" : "OFFLINE");
    if (ev.action.isKey()) await ev.action.setState(connected ? 1 : 0);
  }
}
