/**
 * Simple Stream Deck Property Inspector SDK wrapper
 */
const $SD = {
  connection: null,
  uuid: null,
  actionInfo: null,

  connect(port, uuid, registerEvent, info, actionInfo) {
    this.uuid = uuid;
    this.actionInfo = actionInfo;

    this.connection = new WebSocket(`ws://127.0.0.1:${port}`);

    this.connection.onopen = () => {
      this.connection.send(JSON.stringify({
        event: registerEvent,
        uuid: uuid
      }));

      if (this._onConnectedCallback) {
        this._onConnectedCallback({ actionInfo: JSON.parse(actionInfo) });
      }
    };

    this.connection.onmessage = (evt) => {
      const data = JSON.parse(evt.data);
      if (data.event === 'didReceiveSettings' && this._onDidReceiveSettingsCallback) {
        this._onDidReceiveSettingsCallback(data.payload.settings);
      }
      if (data.event === 'didReceiveGlobalSettings') {
        this.globalSettings = data.payload.settings;
        this._onDidReceiveGlobalSettingsCallback?.(this.globalSettings);
      }
    };
  },

  onConnected(callback) {
    this._onConnectedCallback = callback;
  },

  onDidReceiveSettings(callback) {
    this._onDidReceiveSettingsCallback = callback;
  },

  setSettings(settings) {
    if (!this.connection) return;

    // Merge with existing settings
    const existingSettings = this.actionInfo ? JSON.parse(this.actionInfo).payload.settings : {};
    const mergedSettings = { ...existingSettings, ...settings };

    this.connection.send(JSON.stringify({
      event: 'setSettings',
      context: this.uuid,
      payload: mergedSettings
    }));
  },

  onDidReceiveGlobalSettings(callback) {
    this._onDidReceiveGlobalSettingsCallback = callback;
  },

  getGlobalSettings() {
    this.connection?.send(JSON.stringify({
      event: 'getGlobalSettings',
      context: this.uuid
    }));
  },

  setGlobalSettings(settings) {
    this.globalSettings = { ...this.globalSettings, ...settings };
    this.connection?.send(JSON.stringify({
      event: 'setGlobalSettings',
      context: this.uuid,
      payload: this.globalSettings
    }));
  },

  getSettings() {
    if (!this.connection) return;

    this.connection.send(JSON.stringify({
      event: 'getSettings',
      context: this.uuid
    }));
  }
};

// Auto-connect when the page loads
function connectElgatoStreamDeckSocket(port, uuid, registerEvent, info, actionInfo) {
  $SD.connect(port, uuid, registerEvent, info, actionInfo);
}
