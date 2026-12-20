const fs = require('fs');

// Create mock DOM environment
const elements = {};
function createMockEl(id, tagName = 'div') {
  const el = {
    id,
    tagName: tagName.toUpperCase(),
    className: '',
    classList: {
      _classes: new Set(),
      add: function(c) { this._classes.add(c); el.className = Array.from(this._classes).join(' '); },
      remove: function(c) { this._classes.delete(c); el.className = Array.from(this._classes).join(' '); },
      toggle: function(c, force) {
        if (force === undefined) {
          if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
        } else if (force) {
          this._classes.add(c);
        } else {
          this._classes.delete(c);
        }
        el.className = Array.from(this._classes).join(' ');
      },
      contains: function(c) { return this._classes.has(c); }
    },
    style: {},
    innerHTML: '',
    textContent: '',
    value: '',
    children: [],
    querySelector: function(sel) {
      return createMockEl('sub-' + Math.random().toString(36).substr(2, 5));
    },
    querySelectorAll: function(sel) {
      return [];
    }
  };
  elements[id] = el;
  return el;
}

[
  'tabBtn_preset_list', 'tabBtn_active_preset', 'tabBtn_tuner', 'tabBtn_etc',
  'tabPanel_preset_list', 'tabPanel_active_preset', 'tabPanel_tuner', 'tabPanel_etc',
  'tabBadgeActiveRig', 'presetListNavWrap', 'presetListPicker', 'presetListBankPills',
  'btnAuditionPresetList', 'lblAuditionPresetList', 'viewContainer', 'activePresetContainer',
  'btnTunerToggle', 'tunerNote', 'tunerStatus', 'tunerNeedle', 'diagLog',
  'metricTotal', 'metricExtracted', 'metricExtractedSub', 'metricAvgGain',
  'metricActiveRig', 'metricActiveSlot', 'metricScanDate', 'metricScanDuration',
  'selMidiIn', 'selMidiOut', 'selMidiChannel', 'selPresetRange', 'selDelayMs',
  'customRangeWrap', 'numRangeStart', 'numRangeEnd', 'btnStartScan', 'btnPauseScan',
  'btnCancelScan', 'progressWrap', 'progressText', 'progressDetails', 'progressBarFill',
  'connStatusText', 'topLed', 'txtSearch', 'presetModal', 'modalSlotHeader',
  'modalPresetName', 'modalBody', 'heroTitle', 'heroAmp', 'heroCab', 'heroAuthor',
  'heroComment', 'heroCommentWrap', 'btnViewBank', 'btnViewGrid', 'btnViewTable', 'btnViewSetlist'
].forEach(id => createMockEl(id));

const sentMidi = [];

global.document = {
  getElementById: (id) => elements[id] || createMockEl(id),
  querySelectorAll: (sel) => [],
  createElement: (tag) => createMockEl('created-' + Math.random().toString(36).substr(2, 5), tag)
};

global.window = {
  addEventListener: () => {},
  location: { reload: () => {} }
};

global.localStorage = {
  _store: {},
  getItem: function(k) { return this._store[k] || null; },
  setItem: function(k, v) { this._store[k] = String(v); },
  removeItem: function(k) { delete this._store[k]; }
};

global.navigator = {
  requestMIDIAccess: false
};

// Evaluate rig-player.js with global state exposure
const code = fs.readFileSync('rig-player/rig-player.js', 'utf8')
  .replace('const state = {', 'global.state = {');
eval(code);

// Test 1: Tab switching
console.log('Testing Tab switching...');
switchMainTab('active-preset');
if (!elements.tabBtn_active_preset.classList.contains('active')) {
  console.error('FAIL: tabBtn_active_preset not active');
  process.exit(1);
}
if (!elements.tabPanel_active_preset.classList.contains('active')) {
  console.error('FAIL: tabPanel_active_preset not active');
  process.exit(1);
}
if (elements.tabBtn_preset_list.classList.contains('active')) {
  console.error('FAIL: tabBtn_preset_list should not be active');
  process.exit(1);
}

switchMainTab('tuner');
if (!elements.tabBtn_tuner.classList.contains('active') || !elements.tabPanel_tuner.classList.contains('active')) {
  console.error('FAIL: Tuner tab not activated properly');
  process.exit(1);
}

switchMainTab('etc');
if (!elements.tabBtn_etc.classList.contains('active') || !elements.tabPanel_etc.classList.contains('active')) {
  console.error('FAIL: Etc tab not activated properly');
  process.exit(1);
}

switchMainTab('preset-list');
if (!elements.tabBtn_preset_list.classList.contains('active') || !elements.tabPanel_preset_list.classList.contains('active')) {
  console.error('FAIL: Preset List tab not activated properly');
  process.exit(1);
}
console.log('PASS: Tab switching behaves correctly!');

// Test 2: Tuner engagement
console.log('Testing Tuner mode...');
toggleTunerMode();
if (state.isTunerEngaged !== true) {
  console.error('FAIL: state.isTunerEngaged should be true');
  process.exit(1);
}
if (!elements.btnTunerToggle.textContent.includes('Mute')) {
  console.error('FAIL: btnTunerToggle did not update label');
  process.exit(1);
}

toggleTunerMode();
if (state.isTunerEngaged !== false) {
  console.error('FAIL: state.isTunerEngaged should be false');
  process.exit(1);
}
console.log('PASS: Tuner toggle behaves correctly!');

// Test 3: Preset selection updates badge and picker
console.log('Testing Preset selection...');
selectPresetByNum(1);
if (!elements.tabBadgeActiveRig.textContent || elements.tabBadgeActiveRig.textContent === '—') {
  console.error('FAIL: tabBadgeActiveRig was not updated');
  process.exit(1);
}
console.log('Active rig badge:', elements.tabBadgeActiveRig.textContent);
console.log('PASS: tabBadgeActiveRig synced!');

// Test 4: openSinglePresetView jumps to active-preset tab
console.log('Testing openSinglePresetView...');
openSinglePresetView(3);
if (state.currentMainTab !== 'active-preset') {
  console.error('FAIL: currentMainTab should be active-preset after openSinglePresetView');
  process.exit(1);
}
if (!elements.tabBtn_active_preset.classList.contains('active')) {
  console.error('FAIL: tabBtn_active_preset should be active after openSinglePresetView');
  process.exit(1);
}
console.log('PASS: openSinglePresetView switched to active-preset tab correctly!');

console.log('ALL DOM AND TAB TESTS PASSED SUCCESSFULLY!');
