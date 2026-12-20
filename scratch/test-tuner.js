// Verification test for Kemper MIDI Tuner protocol and live UI display in rig-player
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

console.log('--- Testing Kemper MIDI Tuner in rig-player.js ---');
let code = fs.readFileSync('rig-player/rig-player.js', 'utf8');

code += `
this.state = state;
this.tunerState = tunerState;
this.toggleTunerMode = toggleTunerMode;
this.onIncomingMidiMessage = onIncomingMidiMessage;
this.renderTunerDisplayNow = renderTunerDisplayNow;
this.sendTunerBeacon = sendTunerBeacon;
`;

const sentMidi = [];
const mockOutPort = {
  name: 'KEMPER PROFILER Out',
  send: (bytes) => sentMidi.push(Array.from(bytes))
};
const mockInPort = {
  name: 'KEMPER PROFILER In'
};

const mockStorage = {};
const mockDom = {
  elements: {},
  getElementById(id) {
    if (!this.elements[id]) {
      this.elements[id] = {
        id,
        textContent: '',
        innerHTML: '',
        className: '',
        style: {},
        value: '1',
        classList: {
          add: () => {},
          remove: () => {},
          toggle: () => {},
          contains: () => false
        },
        querySelectorAll: () => [],
        replaceChild: () => {},
        prepend: () => {},
        appendChild: () => {},
        addEventListener: () => {}
      };
    }
    return this.elements[id];
  },
  createElement(tag) {
    return { tagName: tag.toUpperCase(), className: '', innerHTML: '', style: {} };
  },
  querySelectorAll: () => []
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
  performance: { now: () => Date.now() },
  setTimeout: (fn, ms) => setTimeout(fn, ms || 1),
  clearTimeout: (id) => clearTimeout(id),
  console: console,
  alert: () => {}
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

sandbox.state.inPort = mockInPort;
sandbox.state.outPort = mockOutPort;

// 1. Toggle Tuner ON
sandbox.toggleTunerMode();
assert.strictEqual(sandbox.state.isTunerEngaged, true, 'Tuner must be engaged');

// Verify Beacon SysEx + CC# 31 = 127 were sent
const hasBeacon = sentMidi.some(m => m[0] === 0xF0 && m[6] === 0x7E && m[8] === 0x40 && m[10] === 0x03);
const hasCC31 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 31 && m[2] === 127);
assert(hasBeacon, 'Must send SysEx tuner beacon');
assert(hasCC31, 'Must send MIDI CC# 31 = 127');
console.log('✓ Test 1 Passed: Engaging tuner sends SysEx beacon and CC# 31 = 127');

// 2. Receive Note A (MIDI note 45 -> 45 % 12 = 9 = 'A') on 7D:54
sandbox.onIncomingMidiMessage({
  data: [0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x7D, 0x54, 0x00, 45, 0xF7]
});

// 3. Receive In-Tune Deviation (8192 -> MSB 0x40, LSB 0x00) on 7C:51
sandbox.onIncomingMidiMessage({
  data: [0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x7C, 0x51, 0x40, 0x00, 0xF7]
});

sandbox.renderTunerDisplayNow();
assert.strictEqual(mockDom.getElementById('tunerNote').textContent, 'A', 'Note display should show A');
assert(mockDom.getElementById('tunerNote').className.includes('in-tune'), 'Note display should have in-tune class');
assert(mockDom.getElementById('tunerCents').textContent.includes('IN TUNE'), 'Cents display should show IN TUNE');
console.log('✓ Test 2 Passed: Note A + centered deviation (8192) renders IN TUNE');

// 4. Receive Sharp Deviation (+25 cents -> 8192 + 4096 = 12288 -> 0x60 0x00)
for (let i = 0; i < 5; i++) {
  sandbox.onIncomingMidiMessage({
    data: [0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x7C, 0x51, 0x60, 0x00, 0xF7]
  });
}
sandbox.renderTunerDisplayNow();
assert(mockDom.getElementById('tunerCents').textContent.includes('+25.0 cents'), 'Cents display should show +25.0 cents');
assert(parseFloat(mockDom.getElementById('tunerNeedle').style.left) > 50, 'Needle should move right of 50% when sharp');
console.log('✓ Test 3 Passed: Sharp deviation moves needle right and displays +25.0 cents');

// 5. Hardware footswitch turns tuner OFF via 7F:7E = 0 (after 1.2s debounce)
sandbox.tunerState.lastToggle = 0;
sandbox.onIncomingMidiMessage({
  data: [0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x7F, 0x7E, 0x00, 0x00, 0xF7]
});
assert.strictEqual(sandbox.state.isTunerEngaged, false, 'Hardware 7F:7E = 0 should disengage tuner');
assert.strictEqual(mockDom.getElementById('tunerNote').textContent, '–', 'Note display should reset to –');
assert.strictEqual(mockDom.getElementById('tunerCents').textContent, 'Tuner Off', 'Cents display should show Tuner Off');
console.log('✓ Test 4 Passed: Hardware footswitch tuner state (7F:7E) syncs UI cleanly');

// 6. Verify index.html has tunerCents & selTunerDevSrc
const html = fs.readFileSync('rig-player/index.html', 'utf8');
assert(html.includes('id="tunerCents"'), 'index.html must contain #tunerCents');
assert(html.includes('id="selTunerDevSrc"'), 'index.html must contain #selTunerDevSrc');
console.log('✓ Test 5 Passed: index.html tuner elements verified');

console.log('ALL TUNER TESTS PASSED! 🎉');
