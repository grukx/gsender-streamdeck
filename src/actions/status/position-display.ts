import { action, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.position-display" })
export class PositionDisplayAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.setTitle("OFFLINE");
      return;
    }

    const pos = gsenderManager.machinePosition;
    const x = pos.x.toFixed(2);
    const y = pos.y.toFixed(2);
    const z = pos.z.toFixed(2);
    await ev.action.setTitle(`X:${x}\nY:${y}\nZ:${z}`);
  }
}
