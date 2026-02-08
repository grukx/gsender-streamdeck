import { action, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.machine-state" })
export class MachineStateAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    const state = gsenderManager.machineState;
    await ev.action.setTitle(state.toUpperCase());
  }
}
