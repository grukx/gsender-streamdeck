import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import streamDeck from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { MacroSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.run-macro" })
export class RunMacroAction extends SingletonAction<MacroSettings> {
  override async onWillAppear(ev: WillAppearEvent<MacroSettings>): Promise<void> {
    const macroName = ev.payload.settings.macroName || "MACRO";
    await ev.action.setTitle(macroName.substring(0, 8));
  }

  override async onKeyDown(ev: KeyDownEvent<MacroSettings>): Promise<void> {
    if (!gsenderManager.isConnected()) {
      await ev.action.showAlert();
      return;
    }

    const macroName = ev.payload.settings.macroName;
    if (!macroName) {
      streamDeck.logger.warn("No macro name specified");
      await ev.action.showAlert();
      return;
    }

    const client = gsenderManager.getClient();
    if (!client) return;

    const macro = client.getMacroByName(macroName);
    if (macro) {
      client.runMacro(macro.id);
    } else {
      // Try by ID if not found by name
      client.runMacro(macroName);
    }
  }
}
