(function (global) {
  'use strict';

  var doc = global.document;
  var STYLE_ID = 'theme-switcher';
  var ATTR_COLOR = 'data-ts-color';
  var ATTR_BG = 'data-ts-bg';
  var MAX_NODES = 3000;

  function getUtils() {
    var w = global.window || global.self;
    return w && w.__themeSwitcherColorUtils || null;
  }

  function tagElementsWithThemeColors(documentRef, colorMap, maxNodes) {
    var utils = getUtils();
    if (!utils || !utils.normalizeColor) return;
    if (!colorMap || typeof colorMap !== 'object') return;

    var limit = typeof maxNodes === 'number' && maxNodes > 0 ? maxNodes : MAX_NODES;
    var count = 0;
    var root = (documentRef || doc).documentElement;
    if (!root) return;

    var it = doc.createNodeIterator(root, 1, null, false);
    var node;
    while ((node = it.nextNode()) && count < limit) {
      count += 1;
      try {
        var style = doc.defaultView && doc.defaultView.getComputedStyle(node);
        if (!style) continue;
        var color = utils.normalizeColor(style.color);
        if (color && colorMap[color]) {
          node.setAttribute(ATTR_COLOR, color);
        }
        var bg = utils.normalizeColor(style.backgroundColor);
        if (bg && colorMap[bg]) {
          node.setAttribute(ATTR_BG, bg);
        }
      } catch (e) {  }
    }
  }

  function buildStyleSheet(colorMap, options) {
    var rules = [];
    if (colorMap && typeof colorMap === 'object') {
      var keys = Object.keys(colorMap);
      for (var i = 0; i < keys.length; i++) {
        var oldHex = keys[i];
        var newHex = colorMap[oldHex];
        if (!newHex) continue;
        var safe = oldHex.replace(/"/g, '\\"');
        rules.push('[' + ATTR_COLOR + '="' + safe + '"]{color:' + newHex + ' !important}');
        rules.push('[' + ATTR_BG + '="' + safe + '"]{background-color:' + newHex + ' !important}');
      }
    }
    if (options && options.fallbackOverride && Array.isArray(options.paletteColors) && options.paletteColors.length >= 2) {
      var c1 = options.paletteColors[0];
      var c2 = options.paletteColors[1];
      if (c1) rules.push('body, body *{color:' + c1 + ' !important}');
      if (c2) rules.push('body, body *{background-color:' + c2 + ' !important}');
    }
    return rules.join('\n');
  }

  function injectTheme(id, cssString) {
    var styleId = id || STYLE_ID;
    var el = doc.getElementById(styleId);
    if (!el) {
      el = doc.createElement('style');
      el.id = styleId;
      el.setAttribute('data-extension', 'live-ui-theme-switcher');
      if (doc.body) {
        doc.body.appendChild(el);
      } else {
        doc.documentElement.appendChild(el);
      }
    }
    el.textContent = cssString;
  }

  function removeTheme(id) {
    var styleId = id || STYLE_ID;
    var el = doc.getElementById(styleId);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function untagElements(documentRef) {
    var root = (documentRef || doc).documentElement;
    if (!root) return;
    var all = root.querySelectorAll('[' + ATTR_COLOR + '], [' + ATTR_BG + ']');
    for (var i = 0; i < all.length; i++) {
      all[i].removeAttribute(ATTR_COLOR);
      all[i].removeAttribute(ATTR_BG);
    }
  }

  global.__themeSwitcherInjectCss = {
    tagElementsWithThemeColors: tagElementsWithThemeColors,
    buildStyleSheet: buildStyleSheet,
    injectTheme: injectTheme,
    removeTheme: removeTheme,
    untagElements: untagElements
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : this);
