const fs = require('fs');
let jsCode = fs.readFileSync('rig-player/rig-player.js', 'utf8');

// Expose state and functions to global
jsCode = jsCode.replace('const state = {', 'global.state = state = {');

// Mock DOM
const domNodes = {};
function getMockEl(id) {
  if (!domNodes[id]) {
    domNodes[id] = {
      id,
      value: '1',
      textContent: '',
      innerHTML: '',
      outerHTML: '',
      style: {},
      parentNode: {
        replaceChild: (newEl, oldEl) => {
          domNodes[id] = newEl;
        }
      },
      classList: {
        _classes: new Set(),
        add: function(...c) { c.forEach(x => this._classes.add(x)); },
        remove: function(...c) { c.forEach(x => this._classes.delete(x)); },
        contains: function(c) { return this._classes.has(c); },
        toggle: function(c, v) { if (v === undefined) v = !this._classes.has(c); if (v) this._classes.add(c); else this._classes.delete(c); }
      },
      querySelector: () => ({ textContent: '', style: {} }),
      querySelectorAll: () => []
    };
  }
  return domNodes[id];
}

global.window = { addEventListener: () => {} };
global.document = {
  createElement: (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      textContent: '',
      innerHTML: '',
      outerHTML: '',
      style: {},
      firstElementChild: null,
      parentNode: null,
      classList: {
        _classes: new Set(),
        add: function(...c) { c.forEach(x => this._classes.add(x)); },
        remove: function(...c) { c.forEach(x => this._classes.delete(x)); },
        contains: function(c) { return this._classes.has(c); },
        toggle: function(c, v) { if (v === undefined) v = !this._classes.has(c); if (v) this._classes.add(c); else this._classes.delete(c); }
      },
      querySelector: () => ({ textContent: '', style: {} }),
      querySelectorAll: () => []
    };
    Object.defineProperty(el, 'innerHTML', {
      set(val) {
        this._html = val;
        this.firstElementChild = {
          tagName: 'DIV',
          id: (val.match(/id="([^"]+)"/) || [])[1] || 'mock-id',
          outerHTML: val,
          classList: {
            _classes: new Set((val.match(/class="([^"]+)"/) || ['', ''])[1].split(' ')),
            add: function(...c) { c.forEach(x => this._classes.add(x)); },
            remove: function(...c) { c.forEach(x => this._classes.delete(x)); },
            contains: function(c) { return this._classes.has(c); },
            toggle: function(c, v) { if (v === undefined) v = !this._classes.has(c); if (v) this._classes.add(c); else this._classes.delete(c); }
          },
          querySelector: () => ({ textContent: '', style: {} }),
          querySelectorAll: () => []
        };
      },
      get() { return this._html || ''; }
    });
    return el;
  },
  getElementById: (id) => getMockEl(id),
  querySelector: (sel) => getMockEl(sel),
  querySelectorAll: () => []
};
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.alert = console.log;

// Eval the code
eval(jsCode);

async function runPhotocellTremoloTests() {
  console.log('=== Photocell Tremolo & Stomp Detail Resolution Tests ===\n');

  // 1. Verify resolution by Type ID 75
  const fxFromId = resolveEffectInfo(75);
  console.log('resolveEffectInfo(75):', fxFromId);
  if (!fxFromId || fxFromId.name !== 'Photocell Tremolo' || fxFromId.category !== 'tremolo' || fxFromId.color !== 'blue') {
    throw new Error('Test failed: Type ID 75 did not resolve to Photocell Tremolo');
  }
  console.log('✓ Verified Type ID 75 resolves to "Photocell Tremolo" (category: tremolo, color: blue)');

  // 2. Verify resolution by string name
  const fxFromName = resolveEffectInfo('Photocell Tremolo');
  console.log('resolveEffectInfo("Photocell Tremolo"):', fxFromName);
  if (!fxFromName || fxFromName.name !== 'Photocell Tremolo' || fxFromName.color !== 'blue') {
    throw new Error('Test failed: Name did not resolve to Photocell Tremolo');
  }
  console.log('✓ Verified string "Photocell Tremolo" resolves cleanly');

  // 3. Setup Preset 1
  const p1 = {
    num: 1,
    name: "TJ - '65 Deluxe Clean",
    bank: 1,
    slot: 1
  };
  ensurePresetEffects(p1);
  state.presets[1] = p1;

  console.log('\nInitial Preset #1 Stomp C:');
  console.log('  name:', p1.effects.c.name);
  console.log('  id:', p1.effects.c.id);
  console.log('  page:', '0x' + p1.effects.c.page.toString(16));
  if (p1.effects.c.id !== 'empty') {
    throw new Error('Test failed: Preset 1 Slot C should be empty before querying');
  }

  // 4. Test MIDI Query Transmission
  const sentMidi = [];
  state.outPort = {
    name: 'Mock Profiler Out',
    send: (bytes) => { sentMidi.push(Array.from(bytes)); }
  };
  state.inPort = { name: 'Mock Profiler In' };

  console.log('\nStarting loadPresetDetails(1, { skipPc: true })...');
  const detailsPromise = loadPresetDetails(1, { skipPc: true });

  // Wait 450ms so queries for Stomp C (around 330ms-360ms) are transmitted
  await new Promise(r => setTimeout(r, 450));
  console.log(`Transmitted ${sentMidi.length} SysEx query messages`);

  // Verify Stomp C queries were transmitted:
  // Param Request Type: F0 00 20 33 02 7F 41 00 34 00 F7
  const hasTypeReq = sentMidi.some(m => m[6] === 0x41 && m[8] === 0x34 && m[9] === 0x00);
  // String Request Name: F0 00 20 33 02 7F 43 00 34 00 F7
  const hasStringReq = sentMidi.some(m => m[6] === 0x43 && m[8] === 0x34 && m[9] === 0x00);
  // Param Request On/Off: F0 00 20 33 02 7F 41 00 34 03 F7
  const hasBypassReq = sentMidi.some(m => m[6] === 0x41 && m[8] === 0x34 && m[9] === 0x03);

  console.log('Sent Type Query for Stomp C (page 0x34, param 0x00):', hasTypeReq);
  console.log('Sent Name Query for Stomp C (page 0x34, param 0x00):', hasStringReq);
  console.log('Sent Bypass Query for Stomp C (page 0x34, param 0x03):', hasBypassReq);

  if (!hasTypeReq || !hasStringReq || !hasBypassReq) {
    throw new Error('Test failed: Did not send Type, Name, and Bypass requests for Stomp C');
  }
  console.log('✓ Verified loadPresetDetails queries Kemper Parameter 0 (Type), String 0 (Name), and Param 3 (Bypass) for Stomp C!');

  // 5. Simulate Kemper Profiler Type Reply (Type ID 75 on page 0x34, param 0x00)
  // F0 00 20 33 02 7F 01 00 34 00 00 4B F7 (4B hex = 75 decimal)
  const typeReply = [
    0xF0, 0x00, 0x20, 0x33, 0x02, 0x7F, 0x01, 0x00, 0x34, 0x00, 0x00, 0x4B, 0xF7
  ];
  onIncomingMidiMessage({ data: typeReply });

  console.log('\nAfter Type ID 75 reply received:');
  console.log('  name:', p1.effects.c.name);
  console.log('  category:', p1.effects.c.category);
  console.log('  color:', p1.effects.c.color);
  console.log('  params:', p1.effects.c.params);

  if (p1.effects.c.name !== 'Photocell Tremolo' || p1.effects.c.color !== 'blue' || p1.effects.c.category !== 'tremolo') {
    throw new Error('Test failed: Stomp C did not update to Photocell Tremolo on receiving Type ID 75');
  }
  if (!p1.effects.c.params || p1.effects.c.params.rate === undefined || p1.effects.c.params.depth === undefined) {
    throw new Error('Test failed: Tremolo parameters (rate, depth) were not initialized');
  }
  console.log('✓ Stomp C updated dynamically to "Photocell Tremolo" with Rate & Depth parameters!');

  // 6. Test HTML Rendering
  const pedalHtml = renderEffectPedalHtml(p1, 'c', p1.effects.c);
  console.log('\nRendered HTML checks:');
  const hasPhotocellTitle = pedalHtml.includes('Photocell Tremolo');
  const hasBlueColor = pedalHtml.includes('fx-color-blue');
  const hasRateSlider = pedalHtml.includes('Rate') && pedalHtml.includes('val-1-c-rate');
  const hasDepthSlider = pedalHtml.includes('Depth') && pedalHtml.includes('val-1-c-depth');
  const noEmptyNotice = !pedalHtml.includes('pedal-empty-slot') && !pedalHtml.includes('(Empty Slot)');

  console.log('  Contains "Photocell Tremolo":', hasPhotocellTitle);
  console.log('  Contains "fx-color-blue":', hasBlueColor);
  console.log('  Contains Rate slider:', hasRateSlider);
  console.log('  Contains Depth slider:', hasDepthSlider);
  console.log('  Empty placeholder removed:', noEmptyNotice);

  if (!hasPhotocellTitle || !hasBlueColor || !hasRateSlider || !hasDepthSlider || !noEmptyNotice) {
    throw new Error('Test failed: Pedal HTML does not render full Photocell Tremolo pedalboard card');
  }
  console.log('✓ Rendered pedal HTML displays Photocell Tremolo with blue theme and active parameter controls!');

  // 7. Footswitch toggle test
  sentMidi.length = 0;
  toggleEffect(1, 'c');
  console.log('\nToggled Stomp C state to:', p1.effects.c.on);
  const sentCC19 = sentMidi.some(m => m[0] === 0xB0 && m[1] === 19 && m[2] === 127);
  console.log('Sent MIDI CC# 19 (value 127):', sentCC19);
  if (!p1.effects.c.on || !sentCC19) {
    throw new Error('Test failed: Footswitch toggle failed for Photocell Tremolo');
  }
  console.log('✓ Verified footswitch and CC# 19 toggle Photocell Tremolo ON/OFF');

  // Let detail promise complete
  await detailsPromise;
  console.log('\n✓ All Photocell Tremolo tests completed successfully! 🎉');
}

runPhotocellTremoloTests().catch(err => {
  console.error('\n❌ ERROR:', err);
  process.exit(1);
});
