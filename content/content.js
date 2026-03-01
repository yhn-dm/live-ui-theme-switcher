(function (global) {
  'use strict';

  var MAX_NODES = 3000;

  function getBuildColorMap() {
    var w = global.window || global.self;
    return w && w.__themeSwitcherBuildColorMap || null;
  }

  function getInjectCss() {
    var w = global.window || global.self;
    return w && w.__themeSwitcherInjectCss || null;
  }

  chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
    if (!message || typeof message.type !== 'string') {
      sendResponse({ error: 'Invalid message' });
      return false;
    }

    if (message.type === 'apply') {
      var colors = message.colors;
      if (!Array.isArray(colors) || colors.length === 0) {
        sendResponse({ error: 'Missing or empty colors' });
        return false;
      }

      var buildColorMap = getBuildColorMap();
      var injectCss = getInjectCss();
      if (!buildColorMap || !injectCss) {
        sendResponse({ error: 'Theme switcher scripts not loaded (inject color-utils, color-map, inject-css first)' });
        return false;
      }

      var doc = global.document;
      if (!doc || !doc.documentElement) {
        sendResponse({ error: 'No document' });
        return false;
      }

      var maxNodes = typeof message.maxNodes === 'number' && message.maxNodes > 0 ? message.maxNodes : MAX_NODES;
      var fallbackOverride = !!message.fallbackOverride;

      try {
        var result = buildColorMap(doc, colors, maxNodes);
        var colorMap = result.colorMap || {};
        if (result.error) {
          sendResponse({ error: result.error, nodesScanned: result.nodesScanned });
          return false;
        }
        injectCss.tagElementsWithThemeColors(doc, colorMap, maxNodes);
        var css = injectCss.buildStyleSheet(colorMap, {
          fallbackOverride: fallbackOverride,
          paletteColors: colors
        });
        injectCss.injectTheme('theme-switcher', css);
        sendResponse('ok');
      } catch (e) {
        sendResponse({ error: String(e) });
      }
      return true;
    }

    if (message.type === 'reset') {
      var injectCss = getInjectCss();
      if (!injectCss) {
        sendResponse('ok');
        return false;
      }
      try {
        injectCss.removeTheme('theme-switcher');
        injectCss.untagElements(global.document);
        sendResponse('ok');
      } catch (e) {
        sendResponse({ error: String(e) });
      }
      return true;
    }

    sendResponse({ error: 'Unknown message type: ' + message.type });
    return false;
  });
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : this);
