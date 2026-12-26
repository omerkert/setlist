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
  'metricActiveRig', 'metricActiveSlot', 'metricScanDate', 'metricScanDuration', 'metricRangeSub',
  'selMidiIn', 'selMidiOut', 'selMidiChannel', 'selPresetRange', 'selDelayMs',
  'customRangeWrap', 'numRangeStart', 'numRangeEnd', 'btnStartScan', 'btnPauseScan',
  'btnCancelScan', 'progressWrap', 'progressText', 'progressDetails', 'progressBarFill',
  'connStatusText', 'topLed', 'txtSearch', 'presetModal', 'modalSlotHeader',
  'modalPresetName', 'modalBody', 'heroTitle', 'heroAmp', 'heroCab', 'heroAuthor',
  'heroComment', 'heroCommentWrap', 'btnViewBank', 'btnViewGrid', 'btnViewTable', 'btnViewSetlist'
].forEach(id => createMockEl(id));

elements.selMidiChannel.value = '1';

const sentMidi = [];

global.document = {
  getElementById: (id) => elements[id] || createMockEl(id),
  querySelectorAll: (sel) => [],
  querySelector: (sel) => createMockEl('mock-qs'),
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

// Evaluate rig-player.js
const code = fs.readFileSync('rig-player/rig-player.js', 'utf8')
  .replace('const state = {', 'global.state = {')
  .replace('const DEFAULT_PRESETS = [', 'global.DEFAULT_PRESETS = [');
eval(code);

function seedPresets(count) {
  state.presets = [];
  for (let i = 1; i <= count; i++) {
    state.presets[i] = { num: i, bank: Math.ceil(i / 5), slot: ((i - 1) % 5) + 1, name: `Preset #${i}` };
  }
}

console.log('--- Test 1: Bank Selector HTML (Tier 1-10, 20 Banks Loaded) ---');
seedPresets(100);
setBankTier(1);
const htmlTier1 = buildBankSelectorHtml(1);
if (!htmlTier1.includes('1–10') || !htmlTier1.includes('11–20')) {
  console.error('FAIL: Missing tier buttons 1–10 or 11–20');
  process.exit(1);
}
if (htmlTier1.includes('21–30') || htmlTier1.includes('31–40') || htmlTier1.includes('41–50')) {
  console.error('FAIL: Unloaded tier buttons 21–30..41–50 should not be shown when only 20 banks are loaded');
  process.exit(1);
}
if (!htmlTier1.includes('B1') || !htmlTier1.includes('B10')) {
  console.error('FAIL: Tier 1 does not contain B1 to B10');
  process.exit(1);
}
if (htmlTier1.match(/>\s*B11\s*</) || htmlTier1.includes('bank-row-2')) {
  console.error('FAIL: Tier 1 should be a single row of B1..B10, found B11 or second row');
  process.exit(1);
}
console.log('PASS: Tier 1 is a single row of B1..B10 with 1–10 / 11–20 tier switcher!');

console.log('\n--- Test 2: Switching to Tier 11-20 ---');
setBankTier(11);
const htmlTier2 = buildBankSelectorHtml(1); // Active preset is in Bank 1, but user is viewing Tier 11-20
if (!htmlTier2.match(/>\s*B11\s*</) || !htmlTier2.match(/>\s*B20\s*</)) {
  console.error('FAIL: Tier 2 does not contain B11 to B20');
  process.exit(1);
}
if (htmlTier2.match(/>\s*B1\s*</) || htmlTier2.match(/>\s*B10\s*</)) {
  console.error('FAIL: Tier 2 should only show B11 to B20 in single row');
  process.exit(1);
}
if (!htmlTier2.includes('bank-tier-btn active') || !htmlTier2.includes('Banks 11–20')) {
  console.error('FAIL: Tier 11–20 button not active');
  process.exit(1);
}
console.log('PASS: setBankTier(11) switched single row to B11..B20 without getting reset!');

console.log('\n--- Test 3: Selecting a Preset in Bank 14 (Preset 66) ---');
selectPresetByNum(66);
const p66 = state.presets[66];
if (!p66 || p66.bank !== 14) {
  console.error('FAIL: Preset 66 should be Bank 14');
  process.exit(1);
}
const htmlAfterPreset = elements.presetListBankPills.innerHTML;
if (!htmlAfterPreset.includes('B14') || !htmlAfterPreset.includes('bank-pill active" onclick="selectBankOnly(14)')) {
  console.error('FAIL: B14 is not active in presetListBankPills');
  process.exit(1);
}
console.log('PASS: Selecting preset in Bank 14 automatically set tier to 11–20 and activated B14!');

console.log('\n--- Test 4: Switching back to Bank 1 ---');
selectPresetByNum(1);
const htmlAfterBank1 = elements.presetListBankPills.innerHTML;
if (!htmlAfterBank1.includes('B1') || !htmlAfterBank1.includes('bank-pill active" onclick="selectBankOnly(1)')) {
  console.error('FAIL: B1 is not active in presetListBankPills');
  process.exit(1);
}
if (htmlAfterBank1.match(/>\s*B11\s*</)) {
  console.error('FAIL: Bank 1 selection should display Tier 1 (B1..B10)');
  process.exit(1);
}
console.log('PASS: Selecting preset in Bank 1 automatically set tier to 1–10 and activated B1!');

console.log('\n--- Test 5: CSS Single Row & Flex nowrap Check ---');
const css = fs.readFileSync('rig-player/rig-player.css', 'utf8');
if (!css.includes('.bank-row') || !css.includes('flex-wrap: nowrap;')) {
  console.error('FAIL: .bank-row is missing flex-wrap: nowrap');
  process.exit(1);
}
console.log('PASS: CSS enforces flex-wrap: nowrap for single row layout!');

console.log('\n--- Test 6: Tiers 21–30, 31–40, 41–50 (50 Banks Loaded) ---');
seedPresets(250);
setBankTier(21);
const htmlTier21 = buildBankSelectorHtml(1);
if (!htmlTier21.match(/>\s*B21\s*</) || !htmlTier21.match(/>\s*B30\s*</)) {
  console.error('FAIL: Tier 21–30 does not contain B21 to B30');
  process.exit(1);
}
selectPresetByNum(201); // Bank 41, Slot 1
const htmlAfterB41 = elements.presetListBankPills.innerHTML;
if (!htmlAfterB41.includes('B41') || !htmlAfterB41.includes('bank-pill active" onclick="selectBankOnly(41)')) {
  console.error('FAIL: Selecting preset 201 should auto-align to Tier 41–50 and activate B41');
  process.exit(1);
}
console.log('PASS: Tiers 21–30, 31–40, 41–50 and auto-alignment work!');

console.log('\n--- Test 7: Tiers 51–60 .. 91–100 (100 Banks Loaded) ---');
seedPresets(500);
setBankTier(91);
const htmlTier91 = buildBankSelectorHtml(1);
if (!htmlTier91.includes('51–60') || !htmlTier91.includes('91–100')) {
  console.error('FAIL: Missing tier buttons 51–60 .. 91–100');
  process.exit(1);
}
if (!htmlTier91.match(/>\s*B91\s*</) || !htmlTier91.match(/>\s*B100\s*</)) {
  console.error('FAIL: Tier 91–100 does not contain B91 to B100');
  process.exit(1);
}
selectPresetByNum(376); // Bank 76, Slot 1
const htmlAfterB76 = elements.presetListBankPills.innerHTML;
if (!htmlAfterB76.includes('B76') || !htmlAfterB76.includes('bank-pill active" onclick="selectBankOnly(76)')) {
  console.error('FAIL: Selecting preset 376 should auto-align to Tier 71–80 and activate B76');
  process.exit(1);
}
console.log('PASS: Tiers 51–100 and auto-alignment work!');

console.log('\n--- Test 8: selectBankOnly scrolls to bank without changing preset ---');
state.activePresetNumber = 1;
state.selectedPresetNumber = 1;
let scrolledTo = null;
elements['bank-section-14'] = { scrollIntoView: (opts) => { scrolledTo = 'bank-section-14'; } };
selectBankOnly(14);
if (state.activePresetNumber !== 1 || state.selectedPresetNumber !== 1) {
  console.error('FAIL: selectBankOnly must NOT change active/selected preset');
  process.exit(1);
}
if (scrolledTo !== 'bank-section-14') {
  console.error('FAIL: selectBankOnly must scroll to bank-section-14');
  process.exit(1);
}
console.log('PASS: selectBankOnly scrolls to bank row without changing active preset!');

console.log('\nALL TESTS PASSED! 🎉');
