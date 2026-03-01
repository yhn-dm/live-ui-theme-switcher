(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc || !doc.documentElement) {
    global.__themeSwitcherBuildColorMapResult = { colorMap: {}, nodesScanned: 0, error: 'No document' };
    return;
  }

  function getUtils() {
    var w = global.window || global.self;
    return w && w.__themeSwitcherColorUtils || null;
  }

  function buildColorMap(documentRef, targetColors, maxNodes) {
    var utils = getUtils();
    if (!utils || !utils.normalizeColor || !utils.matchColor) {
      return { colorMap: {}, nodesScanned: 0, error: 'color-utils not loaded' };
    }

    if (!Array.isArray(targetColors) || targetColors.length === 0) {
      return { colorMap: {}, nodesScanned: 0 };
    }

    var limit = typeof maxNodes === 'number' && maxNodes > 0 ? maxNodes : 3000;
    var colorMap = {};
    var nodesScanned = 0;
    var root = (documentRef || doc).documentElement;
    if (!root) return { colorMap: {}, nodesScanned: 0 };

    function processElement(el) {
      if (nodesScanned >= limit) return;
      nodesScanned += 1;

      var style;
      try {
        style = doc.defaultView && doc.defaultView.getComputedStyle(el);
      } catch (e) {
        return;
      }
      if (!style) return;

      var color = style.color;
      var bg = style.backgroundColor;
      if (color) {
        var normColor = utils.normalizeColor(color);
        if (normColor) {
          var newColor = utils.matchColor(normColor, targetColors);
          if (newColor) colorMap[normColor] = newColor;
        }
      }
      if (bg) {
        var normBg = utils.normalizeColor(bg);
        if (normBg) {
          var newBg = utils.matchColor(normBg, targetColors);
          if (newBg) colorMap[normBg] = newBg;
        }
      }
    }

    try {
      var it = doc.createNodeIterator(root, 1 , null, false);
      var node;
      while ((node = it.nextNode()) && nodesScanned < limit) {
        processElement(node);
      }
    } catch (e) {
      return { colorMap: colorMap, nodesScanned: nodesScanned, error: String(e) };
    }

    return { colorMap: colorMap, nodesScanned: nodesScanned };
  }

  var args = global.__themeSwitcherColorMapArgs;
  if (args && args.length >= 2) {
    var result = buildColorMap(args[0], args[1], args[2]);
    global.__themeSwitcherBuildColorMapResult = result;
  }

  global.__themeSwitcherBuildColorMap = buildColorMap;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : this);
