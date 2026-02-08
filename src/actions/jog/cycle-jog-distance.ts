import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { gsenderManager } from "../../gsender-manager.js";
import type { CycleJogDistanceSettings } from "../../types/index.js";

@action({ UUID: "com.sienci.gsender.cycle-jog-distance" })
export class CycleJogDistanceAction extends SingletonAction<CycleJogDistanceSettings> {
  override async onWillAppear(ev: WillAppearEvent<CycleJogDistanceSettings>): Promise<void> {
    this.updateButtonState(ev);
    gsenderManager.subscribe(() => this.updateButtonState(ev));
  }

  override async onKeyDown(ev: KeyDownEvent<CycleJogDistanceSettings>): Promise<void> {
    const settings = ev.payload.settings;
    const axisGroup = settings.axisGroup || "xy";
    const distancesStr = settings.distances || "0.1, 1, 10, 50";
    const distances = distancesStr
      .split(",")
      .map((d) => parseFloat(d.trim()))
      .filter((d) => !isNaN(d) && d > 0);

    if (distances.length === 0) return;

    const currentDistance =
      axisGroup === "z" ? gsenderManager.jogZDistance : gsenderManager.jogXYDistance;
    const currentIndex = distances.findIndex((d) => Math.abs(d - currentDistance) < 0.001);
    const nextIndex = (currentIndex + 1) % distances.length;

    if (axisGroup === "z") {
      gsenderManager.jogZDistance = distances[nextIndex];
    } else {
      gsenderManager.jogXYDistance = distances[nextIndex];
    }

    await this.updateButtonState(ev);
  }

  private async updateButtonState(
    ev: WillAppearEvent<CycleJogDistanceSettings> | KeyDownEvent<CycleJogDistanceSettings>
  ): Promise<void> {
    const settings = ev.payload.settings;
    const axisGroup = settings.axisGroup || "xy";
    const distance =
      axisGroup === "z" ? gsenderManager.jogZDistance : gsenderManager.jogXYDistance;
    await ev.action.setTitle(`${distance}mm`);
  }
}
