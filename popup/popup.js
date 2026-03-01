(function () {
  'use strict';

  var emptyEl = document.getElementById('empty-message');
  var sectionEl = document.getElementById('palette-section');
  var listEl = document.getElementById('palette-list');
  var btnApply = document.getElementById('btn-apply');
  var btnReset = document.getElementById('btn-reset');
  var statusEl = document.getElementById('status');

  var palettes = [];
  var selectedId = null;

  var INJECT_FILES = [
    'shared/color-utils.js',
    'content/color-map.js',
    'content/inject-css.js',
    'content/content.js'
  ];

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg || '';
    statusEl.className = 'status' + (isError ? ' error' : (msg ? ' success' : ''));
  }

  function getSelectedIndex() {
    var radio = listEl && listEl.querySelector('input[name="palette"]:checked');
    return radio != null ? parseInt(radio.value, 10) : -1;
  }

  function isTabUrlInjectable(url) {
    if (!url) return false;
    return url.startsWith('http:') || url.startsWith('https:');
  }

  function onApply() {
    setStatus('');
    var idx = getSelectedIndex();
    if (idx < 0 || !palettes[idx]) {
      setStatus('Select a palette.', true);
      return;
    }
    var palette = palettes[idx];
    var paletteId = palette.id != null ? palette.id : idx;

    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (chrome.runtime.lastError || !tabs || !tabs[0]) {
        setStatus('Active tab not found.', true);
        return;
      }
      var tab = tabs[0];
      var tabId = tab.id;
      if (!isTabUrlInjectable(tab.url)) {
        setStatus('This page cannot be modified (chrome://, etc.).', true);
        return;
      }

      chrome.runtime.sendMessage({ type: 'getSettings' }, function (settingsResponse) {
        var maxNodes = 3000;
        var fallbackOverride = false;
        if (settingsResponse && settingsResponse.settings) {
          maxNodes = settingsResponse.settings.maxNodes || 3000;
          fallbackOverride = !!settingsResponse.settings.fallbackOverride;
        }

        chrome.runtime.sendMessage({ type: 'getPalette', id: paletteId }, function (paletteResponse) {
          if (chrome.runtime.lastError || !paletteResponse || paletteResponse.error) {
            setStatus('Palette not found.', true);
            return;
          }
          var colors = paletteResponse.colors;
          if (!Array.isArray(colors) || colors.length === 0) {
            setStatus('Empty palette.', true);
            return;
          }

          chrome.scripting.executeScript(
            { target: { tabId: tabId }, files: INJECT_FILES },
            function (injResult) {
              if (chrome.runtime.lastError || (injResult && injResult.length > 0 && injResult[0].error)) {
                setStatus('Injection impossible sur cette page.', true);
                return;
              }
              chrome.tabs.sendMessage(tabId, {
                type: 'apply',
                colors: colors,
                maxNodes: maxNodes,
                fallbackOverride: fallbackOverride
              }, function (applyResponse) {
                if (chrome.runtime.lastError) {
                  setStatus('Error applying.', true);
                  return;
                }
                if (applyResponse && applyResponse.error) {
                  setStatus(applyResponse.error, true);
                  return;
                }
                chrome.runtime.sendMessage({ type: 'setApplied', tabId: tabId, paletteId: paletteId }, function () {
                  setStatus('Theme applied.');
                });
              });
            }
          );
        });
      });
    });
  }

  var btnOptions = document.getElementById('btn-options');
  if (btnOptions) {
    btnOptions.addEventListener('click', function () {
      if (chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage().catch(function () {
          chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html') });
        });
      } else {
        chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html') });
      }
    });
  }

  function onReset() {
    setStatus('');
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (chrome.runtime.lastError || !tabs || !tabs[0]) {
        setStatus('Active tab not found.', true);
        return;
      }
      var tabId = tabs[0].id;
      if (!isTabUrlInjectable(tabs[0].url)) {
        setStatus('This page cannot be modified.', true);
        return;
      }

      chrome.tabs.sendMessage(tabId, { type: 'reset' }, function (resetResponse) {
        if (chrome.runtime.lastError) {
          setStatus('Reset ignored (page may already be reset).');
          chrome.runtime.sendMessage({ type: 'clearApplied', tabId: tabId }, function () {});
          return;
        }
        chrome.runtime.sendMessage({ type: 'clearApplied', tabId: tabId }, function () {
          setStatus('Theme reset.');
        });
      });
    });
  }

  function renderPaletteItem(palette, index) {
    var id = palette.id != null ? palette.id : index;
    var name = palette.name || 'Sans nom';
    var colors = Array.isArray(palette.colors) ? palette.colors : [];
    var radioId = 'palette-radio-' + index;

    var swatches = colors.slice(0, 8).map(function (c) {
      var hex = c && c.indexOf('#') === 0 ? c : '#' + (c || 'ccc').replace(/^#/, '');
      return '<span class="palette-swatch" style="background-color:' + hex + '" title="' + hex + '"></span>';
    }).join('');

    var item = document.createElement('div');
    item.className = 'palette-item';
    item.setAttribute('data-palette-id', String(id));
    item.setAttribute('data-palette-index', String(index));
    item.setAttribute('role', 'listitem');

    item.innerHTML =
      '<input type="radio" name="palette" id="' + radioId + '" value="' + index + '">' +
      '<div class="palette-swatches">' + swatches + '</div>' +
      '<span class="palette-name">' + escapeHtml(name) + '</span>';

    var radio = item.querySelector('input[type="radio"]');
    radio.addEventListener('change', function () {
      setSelected(index, id);
    });

    item.addEventListener('click', function (e) {
      if (e.target !== radio) {
        radio.checked = true;
        setSelected(index, id);
      }
    });

    return item;
  }

  function escapeHtml(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function setSelected(index, id) {
    selectedId = id != null ? id : index;
    var items = listEl.querySelectorAll('.palette-item');
    items.forEach(function (el, i) {
      el.classList.toggle('selected', i === index);
    });
  }

  function renderList() {
    listEl.innerHTML = '';
    if (palettes.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      if (sectionEl) sectionEl.hidden = true;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    if (sectionEl) sectionEl.hidden = false;

    palettes.forEach(function (palette, index) {
      var item = renderPaletteItem(palette, index);
      listEl.appendChild(item);
    });

    if (palettes.length > 0) {
      var firstRadio = listEl.querySelector('input[type="radio"]');
      if (firstRadio) {
        firstRadio.checked = true;
        setSelected(0, palettes[0].id != null ? palettes[0].id : 0);
      }
    }
  }

  function loadPalettes() {
    chrome.runtime.sendMessage({ type: 'getPalettes' }, function (response) {
      if (chrome.runtime.lastError) {
        palettes = [];
      } else if (response && Array.isArray(response.palettes)) {
        palettes = response.palettes;
      } else {
        palettes = [];
      }
      renderList();
    });
  }

  if (btnApply) btnApply.addEventListener('click', onApply);
  if (btnReset) btnReset.addEventListener('click', onReset);

  loadPalettes();
})();
