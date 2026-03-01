const STORAGE_KEY_PALETTES = 'palettes';
const STORAGE_KEY_APPLIED = 'applied';
const STORAGE_KEY_SETTINGS = 'settings';

const DEFAULT_SETTINGS = { maxNodes: 3000, fallbackOverride: false };

const DEFAULT_PALETTES = [
  { id: 'default-test', name: 'Test', colors: ['#1a1a2e', '#16213e', '#0f3460', '#e8e8e8', '#0d7377'] },
  { id: 'default-sombre', name: 'Sombre', colors: ['#0d0d0d', '#1a1a1a', '#2d2d2d', '#e0e0e0', '#4fc3f7'] },
  { id: 'default-clair', name: 'Clair', colors: ['#fafafa', '#eeeeee', '#e0e0e0', '#212121', '#1976d2'] },
  { id: 'default-bleu', name: 'Bleu & blanc', colors: ['#0d47a1', '#1565c0', '#1976d2', '#ffffff', '#e3f2fd'] }
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(STORAGE_KEY_PALETTES, (data) => {
    const palettes = data[STORAGE_KEY_PALETTES];
    if (!Array.isArray(palettes) || palettes.length === 0) {
      chrome.storage.local.set({ [STORAGE_KEY_PALETTES]: DEFAULT_PALETTES });
    }
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    sendResponse({ error: 'Invalid message' });
    return false;
  }

  const type = message.type;

  if (type === 'getPalettes') {
    chrome.storage.local.get(STORAGE_KEY_PALETTES, (data) => {
      let palettes = Array.isArray(data[STORAGE_KEY_PALETTES]) ? data[STORAGE_KEY_PALETTES] : [];
      if (palettes.length === 0) {
        chrome.storage.local.set({ [STORAGE_KEY_PALETTES]: DEFAULT_PALETTES }, () => {
          sendResponse({ palettes: DEFAULT_PALETTES });
        });
      } else {
        sendResponse({ palettes });
      }
    });
    return true;
  }

  if (type === 'getPalette') {
    const id = message.id;
    if (id === undefined) {
      sendResponse({ error: 'Missing id' });
      return false;
    }
    chrome.storage.local.get(STORAGE_KEY_PALETTES, (data) => {
      const palettes = Array.isArray(data[STORAGE_KEY_PALETTES]) ? data[STORAGE_KEY_PALETTES] : [];
      let palette = null;
      if (typeof id === 'number' && id >= 0 && id < palettes.length) {
        palette = palettes[id];
      } else if (typeof id === 'string') {
        palette = palettes.find((p) => p && (p.id === id || p.name === id));
      }
      if (!palette || !Array.isArray(palette.colors)) {
        sendResponse({ error: 'Palette not found', colors: null });
        return;
      }
      sendResponse({ colors: palette.colors });
    });
    return true;
  }

  if (type === 'setPalettes') {
    const palettes = message.palettes;
    if (!Array.isArray(palettes)) {
      sendResponse({ error: 'palettes must be an array' });
      return false;
    }
    chrome.storage.local.set({ [STORAGE_KEY_PALETTES]: palettes }, () => {
      sendResponse('ok');
    });
    return true;
  }

  if (type === 'getApplied') {
    chrome.storage.local.get(STORAGE_KEY_APPLIED, (data) => {
      const applied = data[STORAGE_KEY_APPLIED] && typeof data[STORAGE_KEY_APPLIED] === 'object'
        ? data[STORAGE_KEY_APPLIED]
        : {};
      sendResponse({ applied });
    });
    return true;
  }

  if (type === 'setApplied') {
    const tabId = message.tabId;
    const paletteId = message.paletteId;
    if (tabId === undefined) {
      sendResponse({ error: 'Missing tabId' });
      return false;
    }
    chrome.storage.local.get(STORAGE_KEY_APPLIED, (data) => {
      const applied = data[STORAGE_KEY_APPLIED] && typeof data[STORAGE_KEY_APPLIED] === 'object'
        ? { ...data[STORAGE_KEY_APPLIED] }
        : {};
      applied[tabId] = paletteId;
      chrome.storage.local.set({ [STORAGE_KEY_APPLIED]: applied }, () => {
        sendResponse('ok');
      });
    });
    return true;
  }

  if (type === 'clearApplied') {
    const tabId = message.tabId;
    if (tabId === undefined) {
      sendResponse({ error: 'Missing tabId' });
      return false;
    }
    chrome.storage.local.get(STORAGE_KEY_APPLIED, (data) => {
      const applied = data[STORAGE_KEY_APPLIED] && typeof data[STORAGE_KEY_APPLIED] === 'object'
        ? { ...data[STORAGE_KEY_APPLIED] }
        : {};
      delete applied[tabId];
      chrome.storage.local.set({ [STORAGE_KEY_APPLIED]: applied }, () => {
        sendResponse('ok');
      });
    });
    return true;
  }

  if (type === 'getSettings') {
    chrome.storage.local.get(STORAGE_KEY_SETTINGS, (data) => {
      const raw = data[STORAGE_KEY_SETTINGS];
      const settings = raw && typeof raw === 'object'
        ? { ...DEFAULT_SETTINGS, ...raw }
        : { ...DEFAULT_SETTINGS };
      if (![3000, 5000, 10000].includes(settings.maxNodes)) settings.maxNodes = DEFAULT_SETTINGS.maxNodes;
      sendResponse({ settings });
    });
    return true;
  }

  if (type === 'setSettings') {
    const settings = message.settings;
    if (!settings || typeof settings !== 'object') {
      sendResponse({ error: 'settings must be an object' });
      return false;
    }
    chrome.storage.local.get(STORAGE_KEY_SETTINGS, (data) => {
      const current = data[STORAGE_KEY_SETTINGS] && typeof data[STORAGE_KEY_SETTINGS] === 'object'
        ? data[STORAGE_KEY_SETTINGS]
        : {};
      const next = { ...DEFAULT_SETTINGS, ...current };
      if (typeof settings.maxNodes === 'number' && [3000, 5000, 10000].includes(settings.maxNodes)) next.maxNodes = settings.maxNodes;
      if (typeof settings.fallbackOverride === 'boolean') next.fallbackOverride = settings.fallbackOverride;
      chrome.storage.local.set({ [STORAGE_KEY_SETTINGS]: next }, () => sendResponse('ok'));
    });
    return true;
  }

  sendResponse({ error: 'Unknown message type: ' + type });
  return false;
});
