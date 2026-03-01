(function (global) {
  'use strict';

  function rgbToHex(r, g, b) {
    var hex = function (n) {
      n = Math.max(0, Math.min(255, Math.round(n)));
      var h = n.toString(16);
      return h.length === 1 ? '0' + h : h;
    };
    return '#' + hex(r) + hex(g) + hex(b);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return null;
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length !== 6) return null;
    var n = parseInt(hex, 16);
    if (isNaN(n)) return null;
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function normalizeColor(cssValue) {
    if (!cssValue || typeof cssValue !== 'string') return null;
    var s = cssValue.trim().toLowerCase();
    if (s === 'transparent' || s === 'rgba(0, 0, 0, 0)') return null;

    var rgbMatch = s.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*[\d.]+\s*)?\)/);
    if (rgbMatch) {
      var r = parseInt(rgbMatch[1], 10);
      var g = parseInt(rgbMatch[2], 10);
      var b = parseInt(rgbMatch[3], 10);
      return rgbToHex(r, g, b);
    }

    if (/^#[0-9a-f]{3}$/.test(s)) {
      var h3 = s.slice(1);
      return '#' + h3[0] + h3[0] + h3[1] + h3[1] + h3[2] + h3[2];
    }
    if (/^#[0-9a-f]{6}$/.test(s)) return s;

    return null;
  }

  function colorDistance(a, b) {
    return Math.sqrt(
      Math.pow(a.r - b.r, 2) +
      Math.pow(a.g - b.g, 2) +
      Math.pow(a.b - b.b, 2)
    );
  }

  function matchColor(currentColor, paletteColors) {
    var currentNorm = normalizeColor(currentColor);
    if (currentNorm == null || !Array.isArray(paletteColors) || paletteColors.length === 0) return null;

    var currentRgb = hexToRgb(currentNorm);
    if (!currentRgb) return null;

    var bestHex = null;
    var bestDist = Infinity;
    var bestIndex = -1;

    for (var i = 0; i < paletteColors.length; i++) {
      var palNorm = normalizeColor(paletteColors[i]);
      if (palNorm == null) continue;
      var palRgb = hexToRgb(palNorm);
      if (!palRgb) continue;
      var d = colorDistance(currentRgb, palRgb);
      if (d < bestDist || (d === bestDist && i < bestIndex)) {
        bestDist = d;
        bestHex = palNorm;
        bestIndex = i;
      }
    }

    return bestHex;
  }

  global.__themeSwitcherColorUtils = {
    normalizeColor: normalizeColor,
    matchColor: matchColor,
    rgbToHex: rgbToHex,
    hexToRgb: hexToRgb,
    colorDistance: colorDistance
  };
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : this);
