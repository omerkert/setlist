// Test verification: DO NOT read the rig when switching profiles - only read when explicitly requested via buttons
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

console.log('--- Testing profile switching with zero automatic rig reading ---');
let code = fs.readFileSync('rig-player/rig-player.js', 'utf8');

code += `
this.state = state;
this.selectPresetByNum = selectPresetByNum;
this.queryCurrentPresetDetails = queryCurrentPresetDetails;
this.onIncomingMidiMessage = onIncomingMidiMessage;
this.loadPresetDetails = loadPresetDetails;
this.sendProgramChange = sendProgramChange;
`;

const sentMidi = [];
const mockOutPort = {
  name: 'KEMPER PROFILER Out',
  send: (bytes) => {
    sentMidi.push(Array.from(bytes));
  }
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
        style: {},
        value: '1',
        classList: {
          add: () => {},
          remove: () => {},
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
    return {
      tagName: tag.toUpperCase(),
      className: '',
      innerHTML: '',
      style: {}
    };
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
  setTimeout: (fn, ms) => setTimeout(fn, ms || 1),
  clearTimeout: (id) => clearTimeout(id),
  console: console,
  alert: (msg) => console.log('ALERT:', msg)
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

// Set MIDI ports to online
sandbox.state.inPort = mockInPort;
sandbox.state.outPort = mockOutPort;

// --- Test 1: Switching profile in app UI (selectPresetByNum) ---
console.log('\n--- Test 1: selectPresetByNum (profile switch) ---');
sentMidi.length = 0;
sandbox.selectPresetByNum(2);

// Check that Program Change was sent to switch Profiler to preset 2:
const hasPcOrBank = sentMidi.some(m => (m[0] & 0xF0) === 0xC0 || (m[0] === 0xB0 && m[1] === 47));
assert(hasPcOrBank, 'Should transmit MIDI PC or Bank CC to switch preset on hardware');

// Check that NO SysEx parameter requests were sent:
// SysEx starts with 0xF0
const sysexRequests = sentMidi.filter(m => m[0] === 0xF0 && m[4] === 0x02 && (m[6] === 0x41 || m[6] === 0x43));
assert.strictEqual(sysexRequests.length, 0, 'Must NOT send any SysEx requests to read rig on profile switch');
console.log('✓ Test 1 Passed: selectPresetByNum switches preset without reading rig details (0 SysEx requests)!');

// --- Test 2: Incoming Program Change from Kemper footswitch (0xC0 0x04 for Preset 5) ---
console.log('\n--- Test 2: Incoming Program Change from hardware footswitch ---');
sentMidi.length = 0;
sandbox.onIncomingMidiMessage({ data: [0xC0, 0x04] });

assert.strictEqual(sandbox.state.activePresetNumber, 5, 'Active preset should be 5');
assert.strictEqual(sandbox.state.selectedPresetNumber, 5, 'Selected preset should be 5');

const sysexOnIncomingPc = sentMidi.filter(m => m[0] === 0xF0 && m[4] === 0x02 && (m[6] === 0x41 || m[6] === 0x43));
assert.strictEqual(sysexOnIncomingPc.length, 0, 'Must NOT send any SysEx requests to read rig when hardware footswitch is hit');
console.log('✓ Test 2 Passed: Hardware footswitch switches profile without auto-reading rig (0 SysEx requests)!');

// --- Test 3: Explicit button click "Query Current Preset Details" ---
console.log('\n--- Test 3: Explicit button click: queryCurrentPresetDetails() ---');
sentMidi.length = 0;
sandbox.queryCurrentPresetDetails();

// Wait briefly for queryCurrentPresetDetails to send requests
setTimeout(() => {
  const querySysex = sentMidi.filter(m => m[0] === 0xF0 && m[4] === 0x02);
  assert(querySysex.length > 0, 'Explicit button click MUST send SysEx requests to read rig details');
  console.log(`✓ Test 3 Passed: Explicit button sends ${querySysex.length} SysEx detail requests as expected!`);

  console.log('\nALL PROFILE SWITCH TESTS PASSED! 🎉');
  process.exit(0);
}, 200);
