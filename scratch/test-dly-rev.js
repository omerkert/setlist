// Verification test for Kemper Delay and Reverb resolution and self-healing
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

console.log('--- Loading rig-player.js in test sandbox ---');
let code = fs.readFileSync('rig-player/rig-player.js', 'utf8');

// Expose variables to global scope in sandbox
code += `
this.KEMPER_EFFECT_TYPES_BY_ID = KEMPER_EFFECT_TYPES_BY_ID;
this.AVAILABLE_EFFECTS = AVAILABLE_EFFECTS;
this.resolveEffectInfo = resolveEffectInfo;
this.ensurePresetEffects = ensurePresetEffects;
this.getEffectParamDefs = getEffectParamDefs;
this.state = state;
`;

// Create mock browser DOM environment
const mockStorage = {};
const mockDom = {
  elements: {},
  getElementById(id) {
    if (!this.elements[id]) {
      this.elements[id] = {
        id,
        textContent: '',
        innerHTML: '',
        style: {},
        classList: {
          add: () => {},
          remove: () => {},
          contains: () => false
        },
        querySelectorAll: () => [],
        replaceChild: () => {},
        addEventListener: () => {}
      };
    }
    return this.elements[id];
  }
};

const sandbox = {
  window: {
    addEventListener: () => {},
    localStorage: {
      getItem: (k) => mockStorage[k] || null,
      setItem: (k, v) => { mockStorage[k] = String(v); },
      removeItem: (k) => { delete mockStorage[k]; }
    }
  },
  document: mockDom,
  localStorage: {
    getItem: (k) => mockStorage[k] || null,
    setItem: (k, v) => { mockStorage[k] = String(v); },
    removeItem: (k) => { delete mockStorage[k]; }
  },
  navigator: {},
  setTimeout: (fn) => setTimeout(fn, 1),
  clearTimeout: (id) => clearTimeout(id),
  console: console,
  alert: (msg) => console.log('ALERT:', msg)
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

console.log('✓ rig-player.js loaded successfully without syntax errors');

// 1. Verify Delay & Reverb Type IDs in KEMPER_EFFECT_TYPES_BY_ID
const KEMPER_EFFECT_TYPES_BY_ID = sandbox.KEMPER_EFFECT_TYPES_BY_ID;
assert(KEMPER_EFFECT_TYPES_BY_ID[145], 'Legacy Delay (145) must be defined');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[145].name, 'Legacy Delay');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[145].color, 'green');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[145].category, 'delay');

assert(KEMPER_EFFECT_TYPES_BY_ID[146], 'Single Delay (146) must be defined');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[146].name, 'Single Delay');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[146].color, 'green');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[146].category, 'delay');

assert(KEMPER_EFFECT_TYPES_BY_ID[147], 'Dual Delay (147) must be defined');
assert(KEMPER_EFFECT_TYPES_BY_ID[148], 'Two Tap Delay (148) must be defined');

assert(KEMPER_EFFECT_TYPES_BY_ID[177], 'Legacy Reverb (177) must be defined');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[177].name, 'Legacy Reverb');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[177].color, 'green');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[177].category, 'reverb');

assert(KEMPER_EFFECT_TYPES_BY_ID[178], 'Natural Reverb (178) must be defined');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[178].name, 'Natural Reverb');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[178].color, 'green');
assert.strictEqual(KEMPER_EFFECT_TYPES_BY_ID[178].category, 'reverb');

assert(KEMPER_EFFECT_TYPES_BY_ID[179], 'Easy Reverb (179) must be defined');
assert(KEMPER_EFFECT_TYPES_BY_ID[180], 'Echo Reverb (180) must be defined');
assert(KEMPER_EFFECT_TYPES_BY_ID[181], 'Cirrus Reverb (181) must be defined');
assert(KEMPER_EFFECT_TYPES_BY_ID[193], 'Spring Reverb (193) must be defined');
console.log('✓ All Kemper Delay and Reverb Type IDs correctly defined');

// 2. Test resolveEffectInfo
const resolveEffectInfo = sandbox.resolveEffectInfo;

const dly146 = resolveEffectInfo(146, 'dly');
assert.strictEqual(dly146.name, 'Single Delay');
assert.strictEqual(dly146.color, 'green');
assert.strictEqual(dly146.category, 'delay');

const rev178 = resolveEffectInfo(178, 'rev');
assert.strictEqual(rev178.name, 'Natural Reverb');
assert.strictEqual(rev178.color, 'green');
assert.strictEqual(rev178.category, 'reverb');

// Unmapped type ID fallback in dly and rev slot MUST be green and proper category, NEVER red distortion
const unknownDly = resolveEffectInfo(999, 'dly');
assert.strictEqual(unknownDly.color, 'green');
assert.strictEqual(unknownDly.category, 'delay');

const unknownRev = resolveEffectInfo(999, 'rev');
assert.strictEqual(unknownRev.color, 'green');
assert.strictEqual(unknownRev.category, 'reverb');
console.log('✓ resolveEffectInfo slot protection verified (never red distortion)');

// 3. Test self-healing of corrupted presets in localStorage
const ensurePresetEffects = sandbox.ensurePresetEffects;
const corruptedPreset = {
  num: 1,
  name: "TJ - '65 Deluxe Clean",
  effects: {
    a: { slot: 'a', slotLabel: 'Stomp A', cc: 17, page: 0x32, id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise', on: true },
    b: { slot: 'b', slotLabel: 'Stomp B', cc: 18, page: 0x33, id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue', on: false },
    c: { slot: 'c', slotLabel: 'Stomp C', cc: 19, page: 0x34, id: 'mod_photocell_tremolo', name: 'Photocell Tremolo', category: 'tremolo', color: 'blue', on: false },
    d: { slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: false },
    x: { slot: 'x', slotLabel: 'Module X', cc: 22, page: 0x38, id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red', on: false },
    mod: { slot: 'mod', slotLabel: 'Module MOD', cc: 24, page: 0x3A, id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple', on: false },
    // Simulate previously corrupted dly and rev from raw IDs
    dly: { slot: 'dly', slotLabel: 'Delay', cc: 27, page: 0x3C, id: 'fx_custom_146', name: 'Effect (ID 146)', category: 'distortion', color: 'red', on: false },
    rev: { slot: 'rev', slotLabel: 'Reverb', cc: 29, page: 0x3D, id: 'fx_custom_178', name: 'Effect (ID 178)', category: 'distortion', color: 'red', on: true }
  }
};

ensurePresetEffects(corruptedPreset);
assert.strictEqual(corruptedPreset.effects.dly.name, 'Single Delay');
assert.strictEqual(corruptedPreset.effects.dly.color, 'green');
assert.strictEqual(corruptedPreset.effects.dly.category, 'delay');

assert.strictEqual(corruptedPreset.effects.rev.name, 'Natural Reverb');
assert.strictEqual(corruptedPreset.effects.rev.color, 'green');
assert.strictEqual(corruptedPreset.effects.rev.category, 'reverb');
console.log('✓ Self-healing successfully restored corrupted DLY and REV to Single Delay & Natural Reverb');

// 4. Test effect parameter sliders
const getEffectParamDefs = sandbox.getEffectParamDefs;
const dlyParams = getEffectParamDefs(corruptedPreset.effects.dly);
assert(dlyParams.some(d => d.key === 'mix' && d.cc === 68), 'Delay must have Mix slider with CC 68');
assert(dlyParams.some(d => d.key === 'feedback' && d.cc === 69), 'Delay must have Feedback slider with CC 69');

const revParams = getEffectParamDefs(corruptedPreset.effects.rev);
assert(revParams.some(d => d.key === 'mix' && d.cc === 70), 'Reverb must have Mix slider with CC 70');
assert(revParams.some(d => d.key === 'decay' && d.cc === 71), 'Reverb must have Time slider with CC 71');
console.log('✓ Delay and Reverb sliders and CCs verified');

console.log('ALL TESTS PASSED!');
