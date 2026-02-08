import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";

@action({ UUID: "com.sienci.gsender.resume-job" })
export class ResumeJobAction extends SingletonAction {
  override async onWillAppear(ev: WillAppearEvent): Promise<void> {
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }
    gsenderManager.getClient()?.resumeJob();
  }

  private async updateButtonState(ev: WillAppearEvent): Promise<void> {
    await ev.action.setTitle("RESUME");
  }
}
