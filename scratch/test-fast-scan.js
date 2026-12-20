const fs = require('fs');
let jsCode = fs.readFileSync('rig-player/rig-player.js', 'utf8');

// Expose state and functions to global
jsCode = jsCode.replace('const state = {', 'global.state = state = {');

// Mock DOM
global.window = {
  addEventListener: () => {}
};
global.document = {
  createElement: () => ({ textContent: '', style: {}, classList: { add: ()=>{} } }),
  getElementById: (id) => {
    return {
      id,
      value: id === 'numRangeStart' ? '1' : (id === 'numRangeEnd' ? '3' : (id === 'selMidiChannel' ? '1' : (id === 'selDelayMs' ? '50' : '50'))),
      textContent: '',
      innerHTML: '',
      style: {},
      classList: { add: ()=>{}, remove: ()=>{}, contains: ()=>false, toggle: ()=>{} },
      querySelector: () => ({ textContent: '', style: {} }),
      querySelectorAll: () => []
    };
  },
  querySelectorAll: () => []
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.navigator = {};
global.alert = console.log;

// Eval the code
eval(jsCode);

console.log('✓ Script evaluated successfully.');
console.log('typeof scanSinglePresetName:', typeof scanSinglePresetName);
console.log('typeof startExtraction:', typeof startExtraction);
console.log('typeof loadPresetDetails:', typeof loadPresetDetails);
console.log('typeof reloadCurrentPresetDetails:', typeof reloadCurrentPresetDetails);
console.log('typeof selectPresetByNum:', typeof selectPresetByNum);
console.log('typeof onIncomingMidiMessage:', typeof onIncomingMidiMessage);

// Test MIDI mock
const sentMidi = [];
state.outPort = {
  name: 'Mock Profiler Out',
  send: (bytes) => {
    sentMidi.push(Array.from(bytes));
  }
};
state.inPort = {
  name: 'Mock Profiler In'
};

async function runTests() {
  console.log('\n--- Test 1: scanSinglePresetName (Fast scan - Bank 1, Slot 1) ---');
  sentMidi.length = 0;
  
  const scanPromise = scanSinglePresetName(1);
  
  // Wait for Program Change & CC messages (CC 47=0, CC 50=1, PC 0) and SysEx request
  await new Promise(r => setTimeout(r, 100));
  console.log('Sent MIDI messages count:', sentMidi.length);
  console.log('All sent messages:', sentMidi.map(b => b.map(x => x.toString(16).padStart(2, '0')).join(' ')));
  
  // Verify CC 47 = 0 (Bank 1), CC 50 = 1 (Slot 1), PC = 0
  const hasCC47_Bank1 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 47 && m[2] === 0);
  const hasCC50_Slot1 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 50 && m[2] === 1);
  const hasPC0 = sentMidi.some(m => m[0] === 0xC0 && m[1] === 0);
  if (!hasCC47_Bank1 || !hasCC50_Slot1 || !hasPC0) {
    throw new Error('Test 1 Failed: Expected CC47(0), CC50(1), and PC(0)');
  }
  console.log('✓ Verified CC# 47 (Bank 1), CC# 50 (Slot 1), and PC 0 were all transmitted!');

  // Simulate Kemper response for Rig Name
  // F0 00 20 33 02 7F 03 00 00 01 'Crunch Lead' 00 F7
  const rigNameBytes = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x03, 0x00, 0x00, 0x01,
    ...'Crunch Lead'.split('').map(c => c.charCodeAt(0)), 0x00, 0xF7
  ];
  onIncomingMidiMessage({ data: rigNameBytes });
  
  const scanResult = await scanPromise;
  console.log('Scan result:', scanResult);
  if (scanResult.name === 'Crunch Lead' && !scanResult.isEmpty) {
    console.log('✓ Test 1 Passed: Fast scan retrieved name correctly!');
  } else {
    throw new Error('Test 1 Failed: Name was ' + scanResult.name);
  }

  console.log('\n--- Test 1b: scanSinglePresetName (Bank 2, Slot 1 - Preset 6) ---');
  sentMidi.length = 0;
  const scanPromiseB2 = scanSinglePresetName(6);
  await new Promise(r => setTimeout(r, 100));

  // Verify CC 47 = 1 (Bank 2), CC 50 = 1 (Slot 1), PC = 5
  const hasCC47_Bank2 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 47 && m[2] === 1);
  const hasCC50_Slot1_B2 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 50 && m[2] === 1);
  const hasPC5 = sentMidi.some(m => m[0] === 0xC0 && m[1] === 5);
  if (!hasCC47_Bank2 || !hasCC50_Slot1_B2 || !hasPC5) {
    throw new Error('Test 1b Failed: Expected CC47(1), CC50(1), and PC(5) for Preset 6');
  }
  console.log('✓ Verified CC# 47 (Bank 2), CC# 50 (Slot 1), and PC 5 were correctly transmitted for Bank 2!');

  const rigNameBytesB2 = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x03, 0x00, 0x00, 0x01,
    ...'Plexi Clean B2'.split('').map(c => c.charCodeAt(0)), 0x00, 0xF7
  ];
  onIncomingMidiMessage({ data: rigNameBytesB2 });
  const scanResultB2 = await scanPromiseB2;
  console.log('Bank 2 Scan result:', scanResultB2);
  if (scanResultB2.name === 'Plexi Clean B2' && scanResultB2.bank === 2 && scanResultB2.slot === 1) {
    console.log('✓ Test 1b Passed: Bank 2 correctly switches bank and captures distinct rig name!');
  } else {
    throw new Error('Test 1b Failed');
  }

  console.log('\n--- Test 2: loadPresetDetails (On-demand full details) ---');
  sentMidi.length = 0;
  loadPresetDetails(1);
  
  await new Promise(r => setTimeout(r, 100));
  console.log('loadPresetDetails sent', sentMidi.length, 'messages');
  
  // Simulate string response for Amp Model
  // F0 00 20 33 02 7F 03 00 00 0A 'Plexi 1987' 00 F7
  const ampBytes = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x03, 0x00, 0x00, 0x0A,
    ...'Plexi 1987'.split('').map(c => c.charCodeAt(0)), 0x00, 0xF7
  ];
  onIncomingMidiMessage({ data: ampBytes });
  
  // Simulate param response for Gain (page 0x0A, param 0x04)
  // Raw 8192 -> 5.0
  const gainBytes = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x0A, 0x04, 0x40, 0x00, 0xF7
  ];
  onIncomingMidiMessage({ data: gainBytes });

  // Simulate Stomp A On (page 0x32, param 0x03, rawVal 1)
  const stompABytes = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x32, 0x03, 0x00, 0x01, 0xF7
  ];
  onIncomingMidiMessage({ data: stompABytes });

  await new Promise(r => setTimeout(r, 650));
  
  const preset1 = state.presets[1];
  console.log('Preset 1 Amp:', preset1.amp);
  console.log('Preset 1 Gain:', preset1.gain);
  console.log('Preset 1 Stomp A on:', preset1.effects.a.on);
  console.log('Preset 1 detailsLoaded:', preset1.detailsLoaded);
  
  if (preset1.amp === 'Plexi 1987' && preset1.gain === 5.0 && preset1.effects.a.on === true) {
    console.log('✓ Test 2 Passed: Full details and stomp bypass state loaded on demand!');
  } else {
    throw new Error('Test 2 Failed: Incomplete details loaded.');
  }

  console.log('\n--- Test 3: Incoming Hardware Program Change ---');
  // Simulate guitarist hitting switch 3 on the Kemper Player: 0xC0 0x02
  sentMidi.length = 0;
  onIncomingMidiMessage({ data: [0xC0, 0x02] });
  console.log('Active preset after PC:', state.activePresetNumber);
  console.log('Selected preset after PC:', state.selectedPresetNumber);
  if (state.activePresetNumber === 3 && state.selectedPresetNumber === 3) {
    console.log('✓ Test 3 Passed: Hardware footswitch correctly updated preset state!');
  } else {
    throw new Error('Test 3 Failed: Preset was ' + state.activePresetNumber);
  }

  console.log('\n--- Test 4: Rig Manager CSV Import ---');
  const sampleCsv = '"Rig Name","Rig Author","Amp Name","Cabinet Name","Gain"\n"Morgan AC20","Michael Britt","AC20","1x12 Gold",3.2\n"Silver Jubilee","Kemper Amps","Marshall 2555","4x12 Vintage 30",6.8';
  parseAndImportRigManagerCsv(sampleCsv, 'ExportedRigs.csv');
  console.log('Imported preset 1 name:', state.presets[1].name);
  console.log('Imported preset 2 name:', state.presets[2].name);
  if (state.presets[1].name === 'Morgan AC20' && state.presets[2].name === 'Silver Jubilee') {
    console.log('✓ Test 4 Passed: Rig Manager CSV imported instantly with zero switching!');
  } else {
    throw new Error('Test 4 Failed: CSV import failed');
  }

  console.log('\n--- Test 5: Single Preset View Structure ---');
  const container = { innerHTML: '' };
  renderSinglePresetView(container, [state.presets[1]]);
  console.log('Has Stage 3 Live Amp & Tone Stack in middle:', container.innerHTML.includes('Stage 3: Live Amp &amp; Tone Stack Adjustments'));
  console.log('Has ampDividerName:', container.innerHTML.includes('ampDividerName'));
  console.log('Has knob-disp-gain:', container.innerHTML.includes('knob-disp-gain'));
  console.log('Old divider removed:', !container.innerHTML.includes('amp-stage-divider'));
  console.log('Has Query Preset Details in nav:', container.innerHTML.includes('queryCurrentPresetDetails()'));
  if (container.innerHTML.includes('Stage 3: Live Amp &amp; Tone Stack Adjustments') && !container.innerHTML.includes('amp-stage-divider')) {
    console.log('✓ Test 5 Passed: Middle bar successfully replaced by Live Amp & Tone Stack!');
  } else {
    throw new Error('Test 5 Failed');
  }

  console.log('\n--- Test 6: queryCurrentPresetDetails Functionality ---');
  if (typeof queryCurrentPresetDetails !== 'function') {
    throw new Error('Test 6 Failed: queryCurrentPresetDetails is not a function');
  }
  sentMidi.length = 0;
  state.selectedPresetNumber = 2;
  state.activePresetNumber = 2; // already active -> should skip PC
  const queryPromise = queryCurrentPresetDetails();
  await new Promise(r => setTimeout(r, 60));
  // Verify it did not send PC since preset was already active
  const sentAnyPC = sentMidi.some(m => (m[0] & 0xF0) === 0xC0);
  console.log('Sent PC while already active (should be false):', sentAnyPC);
  console.log('SysEx requests sent count:', sentMidi.length);
  if (sentAnyPC) {
    throw new Error('Test 6 Failed: Expected skipPc when already active on preset');
  }
  if (sentMidi.length === 0) {
    throw new Error('Test 6 Failed: Expected SysEx requests to be sent');
  }
  await queryPromise;
  console.log('✓ Test 6 Passed: queryCurrentPresetDetails queries live Kemper state cleanly!');

  console.log('\n--- Test 7: startDetailsExtraction and HTML Buttons Check ---');
  if (typeof startDetailsExtraction !== 'function') {
    throw new Error('Test 7 Failed: startDetailsExtraction is not a function');
  }
  const htmlContent = fs.readFileSync('rig-player/index.html', 'utf8');
  const hasBtnScanDetails = htmlContent.includes('id="btnStartScanDetails"') && htmlContent.includes('Scan Preset Details');
  const hasBtnQueryCurrent = htmlContent.includes('id="btnQueryCurrentPreset"') && htmlContent.includes('Query Current Preset');
  console.log('Has btnStartScanDetails:', hasBtnScanDetails);
  console.log('Has btnQueryCurrentPreset:', hasBtnQueryCurrent);
  if (!hasBtnScanDetails || !hasBtnQueryCurrent) {
    throw new Error('Test 7 Failed: Missing buttons in index.html');
  }
  console.log('✓ Test 7 Passed: Scan Preset Details and Query Current Preset buttons present and wired in index.html!');

  console.log('\nALL TESTS PASSED SUCCESSFULLY! 🎉');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
