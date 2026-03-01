(function () {
  'use strict';

  var maxNodesEl = document.getElementById('maxNodes');
  var fallbackOverrideEl = document.getElementById('fallbackOverride');
  var btnSaveSettings = document.getElementById('btn-save-settings');
  var settingsStatusEl = document.getElementById('settings-status');
  var paletteListEl = document.getElementById('palette-list');
  var btnAddPalette = document.getElementById('btn-add-palette');
  var paletteFormEl = document.getElementById('palette-form');
  var formTitleEl = document.getElementById('form-title');
  var editIndexEl = document.getElementById('edit-index');
  var paletteNameEl = document.getElementById('palette-name');
  var colorInputsEl = document.getElementById('color-inputs');
  var btnAddColor = document.getElementById('btn-add-color');
  var btnSavePalette = document.getElementById('btn-save-palette');
  var btnCancelPalette = document.getElementById('btn-cancel-palette');
  var paletteStatusEl = document.getElementById('palette-status');

  var palettes = [];
  var DEFAULT_COLORS = ['#1a1a2e', '#16213e', '#0f3460', '#e8e8e8', '#0d7377'];

  function setSettingsStatus(msg, isError) {
    if (!settingsStatusEl) return;
    settingsStatusEl.textContent = msg || '';
    settingsStatusEl.className = 'status-msg' + (isError ? ' error' : (msg ? ' success' : ''));
  }

  function setPaletteStatus(msg, isError) {
    if (!paletteStatusEl) return;
    paletteStatusEl.textContent = msg || '';
    paletteStatusEl.className = 'status-msg' + (isError ? ' error' : (msg ? ' success' : ''));
  }

  function loadSettings() {
    chrome.runtime.sendMessage({ type: 'getSettings' }, function (res) {
      if (res && res.settings) {
        var s = res.settings;
        if (maxNodesEl) maxNodesEl.value = String(s.maxNodes || 3000);
        if (fallbackOverrideEl) fallbackOverrideEl.checked = !!s.fallbackOverride;
      }
    });
  }

  function saveSettings() {
    var maxNodes = parseInt(maxNodesEl.value, 10);
    if (![3000, 5000, 10000].includes(maxNodes)) maxNodes = 3000;
    chrome.runtime.sendMessage({
      type: 'setSettings',
      settings: {
        maxNodes: maxNodes,
        fallbackOverride: fallbackOverrideEl ? fallbackOverrideEl.checked : false
      }
    }, function (r) {
      if (chrome.runtime.lastError || (r && r.error)) {
        setSettingsStatus('Error saving.', true);
      } else {
        setSettingsStatus('Settings saved.');
        setTimeout(function () { setSettingsStatus(''); }, 2000);
      }
    });
  }

  function loadPalettes() {
    chrome.runtime.sendMessage({ type: 'getPalettes' }, function (res) {
      if (res && Array.isArray(res.palettes)) {
        palettes = res.palettes;
      } else {
        palettes = [];
      }
      renderPaletteList();
    });
  }

  function copyHexToClipboard(hex, el) {
    var text = (hex.indexOf('#') === 0 ? hex : '#' + hex).toLowerCase();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showCopyFeedback(el);
      }).catch(function () { fallbackCopy(text, el); });
    } else {
      fallbackCopy(text, el);
    }
  }

  function fallbackCopy(text, el) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showCopyFeedback(el);
    } catch (e) {  }
    document.body.removeChild(ta);
  }

  function showCopyFeedback(el) {
    if (!el) return;
    var orig = el.textContent;
    el.textContent = 'Copied';
    el.classList.add('copied');
    setTimeout(function () {
      el.textContent = orig;
      el.classList.remove('copied');
    }, 600);
  }

  function renderPaletteList() {
    paletteListEl.innerHTML = '';
    if (palettes.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'empty-palettes';
      empty.textContent = 'No palette. Click "Add a palette".';
      paletteListEl.appendChild(empty);
      return;
    }
    palettes.forEach(function (palette, index) {
      var row = document.createElement('div');
      row.className = 'palette-row';
      var name = (palette.name || 'Sans nom').substring(0, 40);
      var colors = Array.isArray(palette.colors) ? palette.colors : [];
      var chipsHtml = colors.slice(0, 12).map(function (c) {
        var hex = (c && String(c).trim()) ? String(c).trim() : '#cccccc';
        if (hex.indexOf('#') !== 0) hex = '#' + hex;
        hex = hex.toLowerCase();
        var safeHex = escapeHtml(hex);
        return '<span class="color-chip" role="button" tabindex="0" title="Cliquer pour copier ' + safeHex + '" data-hex="' + safeHex + '">' +
          '<span class="swatch" style="background-color:' + safeHex + '"></span>' +
          '<span class="hex-copy">' + safeHex + '</span>' +
          '<span class="copy-hint" aria-hidden="true">Copy</span>' +
          '</span>';
      }).join('');
      row.innerHTML =
        '<div class="color-chips">' + chipsHtml + '</div>' +
        '<span class="name">' + escapeHtml(name) + '</span>' +
        '<div class="actions">' +
        '<button type="button" class="btn btn-secondary btn-edit" data-index="' + String(index) + '">Modifier</button>' +
        '<button type="button" class="btn btn-danger btn-delete" data-index="' + String(index) + '">Delete</button>' +
        '</div>';
      row.querySelectorAll('.color-chip').forEach(function (chip) {
        var hex = chip.getAttribute('data-hex') || (chip.querySelector('.hex-copy') && chip.querySelector('.hex-copy').textContent) || '';
        var hexEl = chip.querySelector('.hex-copy');
        function doCopy() {
          copyHexToClipboard(hex, hexEl);
        }
        chip.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          doCopy();
        });
        chip.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            doCopy();
          }
        });
      });
      var editBtn = row.querySelector('.btn-edit');
      var deleteBtn = row.querySelector('.btn-delete');
      editBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openForm(index);
      });
      deleteBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var idx = parseInt(deleteBtn.getAttribute('data-index'), 10);
        if (!isNaN(idx)) deletePalette(idx);
    renderPaletteList();
      });
      paletteListEl.appendChild(row);
    });
  }

  function escapeHtml(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function deletePalette(index) {
    if (index < 0 || index >= palettes.length) return;
    var name = palettes[index].name || 'Sans nom';
    if (!confirm('Delete palette "' + name + '"?')) return;
    var nextPalettes = palettes.slice();
    nextPalettes.splice(index, 1);
    chrome.runtime.sendMessage({ type: 'setPalettes', palettes: nextPalettes }, function (r) {
      if (chrome.runtime.lastError || (r && r.error)) {
        setPaletteStatus('Error deleting.', true);
        loadPalettes();
      } else {
        palettes = nextPalettes;
        renderPaletteList();
        setPaletteStatus('Palette deleted.');
        setTimeout(function () { setPaletteStatus(''); }, 2000);
      }
    });
  }

  function openForm(index) {
    editIndexEl.value = index >= 0 ? String(index) : '-1';
    formTitleEl.textContent = index >= 0 ? 'Modifier la palette' : 'Nouvelle palette';
    if (index >= 0 && palettes[index]) {
      paletteNameEl.value = palettes[index].name || '';
      setColorInputs(Array.isArray(palettes[index].colors) ? palettes[index].colors.slice() : DEFAULT_COLORS.slice());
    } else {
      paletteNameEl.value = '';
      setColorInputs(DEFAULT_COLORS.slice());
    }
    paletteFormEl.hidden = false;
    setPaletteStatus('');
  }

  function setColorInputs(colors) {
    colorInputsEl.innerHTML = '';
    (colors.length ? colors : ['#000000']).forEach(function (hex) {
      addColorInput(hex);
    });
  }

  function addColorInput(hex) {
    hex = (hex && hex.indexOf('#') === 0 ? hex : '#' + (hex || '000')).replace(/^#/, '');
    var wrap = document.createElement('div');
    wrap.className = 'color-input-wrap';
    var input = document.createElement('input');
    input.type = 'text';
    input.value = '#' + hex;
    input.placeholder = '#rrggbb';
    input.maxLength = 7;
    var preview = document.createElement('span');
    preview.className = 'preview';
    preview.style.backgroundColor = '#' + hex;
    function updatePreview() {
      var v = input.value.trim();
      if (v.indexOf('#') !== 0) v = '#' + v;
      preview.style.backgroundColor = v || '#000';
    }
    input.addEventListener('input', updatePreview);
    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-small btn-danger';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', function () {
      wrap.remove();
    });
    wrap.appendChild(preview);
    wrap.appendChild(input);
    wrap.appendChild(removeBtn);
    colorInputsEl.appendChild(wrap);
  }

  function getColorValues() {
    var inputs = colorInputsEl.querySelectorAll('.color-input-wrap input');
    var out = [];
    inputs.forEach(function (inp) {
      var v = inp.value.trim();
      if (v && v.indexOf('#') !== 0) v = '#' + v;
      if (v) out.push(v);
    });
    return out;
  }

  function savePalette() {
    var name = paletteNameEl.value.trim() || 'Sans nom';
    var colors = getColorValues();
    if (colors.length === 0) {
      setPaletteStatus('Add at least one color.', true);
      return;
    }
    var index = parseInt(editIndexEl.value, 10);
    var palette = { name: name, colors: colors };
    if (index >= 0 && index < palettes.length) {
      if (palettes[index].id != null) palette.id = palettes[index].id;
      palettes[index] = palette;
    } else {
      palette.id = Date.now();
      palettes.push(palette);
    }
    chrome.runtime.sendMessage({ type: 'setPalettes', palettes: palettes }, function (r) {
      if (chrome.runtime.lastError || (r && r.error)) {
        setPaletteStatus('Error saving.', true);
      } else {
        setPaletteStatus('Palette saved.');
        paletteFormEl.hidden = true;
        renderPaletteList();
        setTimeout(function () { setPaletteStatus(''); }, 2000);
      }
    });
  }

  btnSaveSettings.addEventListener('click', saveSettings);
  btnAddPalette.addEventListener('click', function () { openForm(-1); });
  btnAddColor.addEventListener('click', function () { addColorInput('#cccccc'); });
  btnSavePalette.addEventListener('click', savePalette);
  btnCancelPalette.addEventListener('click', function () {
    paletteFormEl.hidden = true;
    setPaletteStatus('');
  });

  loadSettings();
  loadPalettes();
})();
