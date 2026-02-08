import streamDeck, { LogLevel } from "@elgato/streamdeck";
import { gsenderManager } from "./gsender-manager.js";

// Import all actions
import { StartJobAction } from "./actions/job/start-job.js";
import { PauseJobAction } from "./actions/job/pause-job.js";
import { ResumeJobAction } from "./actions/job/resume-job.js";
import { StopJobAction } from "./actions/job/stop-job.js";

import { HomeAction } from "./actions/machine/home.js";
import { UnlockAction } from "./actions/machine/unlock.js";
import { ResetAction } from "./actions/machine/reset.js";
import { FeedholdAction } from "./actions/machine/feedhold.js";
import { CycleStartAction } from "./actions/machine/cycle-start.js";
import { EmergencyStopAction } from "./actions/machine/emergency-stop.js";

import { JogAction } from "./actions/jog/jog.js";
import { JogDialAction } from "./actions/jog/jog-dial.js";
import { CancelJogAction } from "./actions/jog/cancel-jog.js";
import { CycleJogDistanceAction } from "./actions/jog/cycle-jog-distance.js";
import { LiveZAdjustAction } from "./actions/jog/live-z-adjust.js";

import { ZeroXAction } from "./actions/zero/zero-x.js";
import { ZeroYAction } from "./actions/zero/zero-y.js";
import { ZeroZAction } from "./actions/zero/zero-z.js";
import { ZeroAllAction } from "./actions/zero/zero-all.js";

import { GoToZeroXAction } from "./actions/goto/goto-zero-x.js";
import { GoToZeroYAction } from "./actions/goto/goto-zero-y.js";
import { GoToZeroZAction } from "./actions/goto/goto-zero-z.js";
import { GoToZeroAllAction } from "./actions/goto/goto-zero-all.js";
import { GoToZeroXYSafeAction } from "./actions/goto/goto-zero-xy-safe.js";

import { FeedOverrideAction } from "./actions/override/feed-override.js";
import { SpindleOverrideAction } from "./actions/override/spindle-override.js";
import { RapidOverrideAction } from "./actions/override/rapid-override.js";
import { AdjustFeedOverrideAction } from "./actions/override/adjust-feed-override.js";
import { AdjustSpindleOverrideAction } from "./actions/override/adjust-spindle-override.js";

import { AdjustSpindleSpeedAction } from "./actions/spindle/adjust-spindle-speed.js";
import { StopSpindleAction } from "./actions/spindle/stop-spindle.js";

import { RunMacroAction } from "./actions/macro/run-macro.js";
import { RefreshMacrosAction } from "./actions/macro/refresh-macros.js";

import { SendGcodeAction } from "./actions/utility/send-gcode.js";
import { ReconnectAction } from "./actions/utility/reconnect.js";

import { ConnectionStatusAction } from "./actions/status/connection-status.js";
import { MachineStateAction } from "./actions/status/machine-state.js";
import { PositionDisplayAction } from "./actions/status/position-display.js";

// Set log level
streamDeck.logger.setLevel(LogLevel.DEBUG);

// Register all actions
streamDeck.actions.registerAction(new StartJobAction());
streamDeck.actions.registerAction(new PauseJobAction());
streamDeck.actions.registerAction(new ResumeJobAction());
streamDeck.actions.registerAction(new StopJobAction());

streamDeck.actions.registerAction(new HomeAction());
streamDeck.actions.registerAction(new UnlockAction());
streamDeck.actions.registerAction(new ResetAction());
streamDeck.actions.registerAction(new FeedholdAction());
streamDeck.actions.registerAction(new CycleStartAction());
streamDeck.actions.registerAction(new EmergencyStopAction());

streamDeck.actions.registerAction(new JogAction());
streamDeck.actions.registerAction(new JogDialAction());
streamDeck.actions.registerAction(new CancelJogAction());
streamDeck.actions.registerAction(new CycleJogDistanceAction());
streamDeck.actions.registerAction(new LiveZAdjustAction());

streamDeck.actions.registerAction(new ZeroXAction());
streamDeck.actions.registerAction(new ZeroYAction());
streamDeck.actions.registerAction(new ZeroZAction());
streamDeck.actions.registerAction(new ZeroAllAction());

streamDeck.actions.registerAction(new GoToZeroXAction());
streamDeck.actions.registerAction(new GoToZeroYAction());
streamDeck.actions.registerAction(new GoToZeroZAction());
streamDeck.actions.registerAction(new GoToZeroAllAction());
streamDeck.actions.registerAction(new GoToZeroXYSafeAction());

streamDeck.actions.registerAction(new FeedOverrideAction());
streamDeck.actions.registerAction(new SpindleOverrideAction());
streamDeck.actions.registerAction(new RapidOverrideAction());
streamDeck.actions.registerAction(new AdjustFeedOverrideAction());
streamDeck.actions.registerAction(new AdjustSpindleOverrideAction());

streamDeck.actions.registerAction(new AdjustSpindleSpeedAction());
streamDeck.actions.registerAction(new StopSpindleAction());

streamDeck.actions.registerAction(new RunMacroAction());
streamDeck.actions.registerAction(new RefreshMacrosAction());

streamDeck.actions.registerAction(new SendGcodeAction());
streamDeck.actions.registerAction(new ReconnectAction());

streamDeck.actions.registerAction(new ConnectionStatusAction());
streamDeck.actions.registerAction(new MachineStateAction());
streamDeck.actions.registerAction(new PositionDisplayAction());

// Initialize gSender manager and connect
gsenderManager.initialize().then(() => {
  streamDeck.logger.info("gSender Stream Deck plugin initialized");
});

// Connect to Stream Deck
streamDeck.connect();
