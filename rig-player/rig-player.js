/**
     * Kemper Profiler Player Preset & Settings Extractor
     * Web MIDI SysEx Single Page Application
     */

// ── Kemper SysEx Protocol Constants ──────────────────────────────────────────
const KEMPER_MANU_ID = [0x00, 0x20, 0x33]; // Access Music / Kemper ID
const PRODUCT_PROFILER = 0x02;             // Product ID for Profiler
const DEVICE_ID_OMNI = 0x7F;               // Global / OMNI Device ID

// Function Codes
const FUNC_PARAM_CHANGE = 0x01; // Single parameter change (RX/TX)
const FUNC_STRING_CHANGE = 0x03; // String parameter change (RX/TX)
const FUNC_PARAM_REQUEST = 0x41; // Request single parameter value (TX)
const FUNC_STRING_REQUEST = 0x43; // Request string parameter (TX)

// Address Pages & Numbers
const ADDR = {
  // String Parameters (Page 0x00)
  rigName: { page: 0x00, param: 0x01, isString: true, name: 'Rig Name' },
  rigAuthor: { page: 0x00, param: 0x02, isString: true, name: 'Rig Author' },
  rigDate: { page: 0x00, param: 0x03, isString: true, name: 'Rig Date' },
  rigComment: { page: 0x00, param: 0x04, isString: true, name: 'Rig Comment' },
  ampName: { page: 0x00, param: 0x0A, isString: true, name: 'Amp Model' },
  ampAuthor: { page: 0x00, param: 0x0B, isString: true, name: 'Amp Author' },
  cabName: { page: 0x00, param: 0x20, isString: true, name: 'Cabinet Model' },
  cabAuthor: { page: 0x00, param: 0x21, isString: true, name: 'Cabinet Author' },

  // Continuous Parameters
  rigVolume: { page: 0x04, param: 0x01, isString: false, name: 'Rig Volume', unit: 'dB', min: -12, max: 12, center: 8192 },
  ampGain: { page: 0x0A, param: 0x04, isString: false, name: 'Gain', unit: '', min: 0, max: 10, center: 0 },
  ampVolume: { page: 0x0A, param: 0x0B, isString: false, name: 'Amp Volume', unit: 'dB', min: -12, max: 12, center: 8192 },
  definition: { page: 0x0A, param: 0x05, isString: false, name: 'Definition', unit: '', min: 0, max: 10, center: 0 },
  clarity: { page: 0x0A, param: 0x06, isString: false, name: 'Clarity', unit: '', min: 0, max: 10, center: 0 },
  bass: { page: 0x0B, param: 0x04, isString: false, name: 'Bass', unit: 'dB', min: -5, max: 5, center: 8192 },
  middle: { page: 0x0B, param: 0x05, isString: false, name: 'Middle', unit: 'dB', min: -5, max: 5, center: 8192 },
  treble: { page: 0x0B, param: 0x06, isString: false, name: 'Treble', unit: 'dB', min: -5, max: 5, center: 8192 },
  presence: { page: 0x0B, param: 0x07, isString: false, name: 'Presence', unit: 'dB', min: -5, max: 5, center: 8192 }
};

// ── Standard Kemper Effect Color Categories & Effects ─────────────────────────
const KEMPER_FX_CATEGORIES = {
  // RED: Distortion, Boost, Drive, Fuzz
  distortion: { color: 'red', hex: '#ef4444', label: 'Distortion' },
  boost: { color: 'red', hex: '#ef4444', label: 'Booster' },
  overdrive: { color: 'red', hex: '#ef4444', label: 'Overdrive' },
  fuzz: { color: 'red', hex: '#ef4444', label: 'Fuzz' },

  // GREEN: Delay, Reverb
  delay: { color: 'green', hex: '#10b981', label: 'Delay' },
  reverb: { color: 'green', hex: '#10b981', label: 'Reverb' },

  // BLUE: Chorus, Tremolo, Rotary, MicroPitch
  chorus: { color: 'blue', hex: '#3b82f6', label: 'Chorus' },
  tremolo: { color: 'blue', hex: '#3b82f6', label: 'Tremolo' },
  rotary: { color: 'blue', hex: '#3b82f6', label: 'Rotary' },
  vibrato: { color: 'blue', hex: '#3b82f6', label: 'Vibrato' },
  pitch: { color: 'blue', hex: '#3b82f6', label: 'Micro Pitch' },

  // PURPLE: Phaser, Flanger, Univibe
  phaser: { color: 'purple', hex: '#a855f7', label: 'Phaser' },
  flanger: { color: 'purple', hex: '#a855f7', label: 'Flanger' },
  vibe: { color: 'purple', hex: '#a855f7', label: 'Univibe' },

  // AMBER: Compressor, Noise Gate, Wah
  compressor: { color: 'amber', hex: '#f59e0b', label: 'Compressor' },
  // TURQUOISE: Compressor
  compressor: { color: 'turquoise', hex: '#14b8a6', label: 'Compressor' },

  // AMBER: Noise Gate, Wah
  filter: { color: 'amber', hex: '#f59e0b', label: 'Noise Gate' },
  wah: { color: 'amber', hex: '#f59e0b', label: 'Wah' },

  // CYAN: Equalizer, Transpose, Double Tracker
  eq: { color: 'cyan', hex: '#06b6d4', label: 'Equalizer' },
  transpose: { color: 'cyan', hex: '#06b6d4', label: 'Transpose' },
  spatial: { color: 'cyan', hex: '#06b6d4', label: 'Double Tracker' },
  empty: { color: 'empty', hex: '#475569', label: 'Empty' }
};

const AVAILABLE_EFFECTS = [
  // TURQUOISE: Compressor
  { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise' },

  // RED: Distortion / Boost
  { id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red' },
  { id: 'bst_lead', name: 'Lead Booster', category: 'boost', color: 'red' },
  { id: 'bst_treble', name: 'Treble Booster', category: 'boost', color: 'red' },
  { id: 'drv_greenscream', name: 'Green Scream (Drive)', category: 'distortion', color: 'red' },
  { id: 'drv_plusds', name: 'Plus DS (Distortion)', category: 'distortion', color: 'red' },
  { id: 'drv_oneds', name: 'One DS (Distortion)', category: 'distortion', color: 'red' },
  { id: 'drv_muffin', name: 'Muffin Fuzz', category: 'fuzz', color: 'red' },
  { id: 'bst_pure', name: 'Pure Boost', category: 'boost', color: 'red' },
  { id: 'bst_lead', name: 'Lead Booster', category: 'boost', color: 'red' },
  { id: 'bst_treble', name: 'Treble Booster', category: 'boost', color: 'red' },

  // GREEN: Delay
  { id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green' },
  { id: 'dly_legacy', name: 'Legacy Delay', category: 'delay', color: 'green' },
  { id: 'dly_dual', name: 'Dual Delay', category: 'delay', color: 'green' },
  { id: 'dly_twotap', name: 'Two Tap Delay', category: 'delay', color: 'green' },
  { id: 'dly_serial_twotap', name: 'Serial TwoTap Delay', category: 'delay', color: 'green' },
  { id: 'dly_crystal', name: 'Crystal Delay', category: 'delay', color: 'green' },
  { id: 'dly_looppitch', name: 'Loop Pitch Delay', category: 'delay', color: 'green' },
  { id: 'dly_freqshifter', name: 'Freq Shifter Delay', category: 'delay', color: 'green' },
  { id: 'dly_dualcrystal', name: 'Dual Crystal Delay', category: 'delay', color: 'green' },
  { id: 'dly_duallooppitch', name: 'Dual Loop Pitch Delay', category: 'delay', color: 'green' },
  { id: 'dly_dualfreqshifter', name: 'Dual Freq Shifter Delay', category: 'delay', color: 'green' },
  { id: 'dly_melody', name: 'Melody Delay', category: 'delay', color: 'green' },
  { id: 'dly_quad', name: 'Quad Delay', category: 'delay', color: 'green' },
  { id: 'dly_pitchshifter', name: 'Pitch Shifter Delay', category: 'delay', color: 'green' },
  { id: 'dly_space', name: 'Space Delay', category: 'delay', color: 'green' },
  { id: 'dly_rhythm', name: 'Rhythm Delay', category: 'delay', color: 'green' },
  { id: 'dly_tap', name: 'Tap Delay', category: 'delay', color: 'green' },
  { id: 'dly_analog', name: 'Analog Delay', category: 'delay', color: 'green' },

  // GREEN: Reverb
  { id: 'rev_natural', name: 'Natural Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_legacy', name: 'Legacy Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_echo', name: 'Echo Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_cirrus', name: 'Cirrus Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_formant', name: 'Formant Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_ionosphere', name: 'Ionosphere Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_spring', name: 'Spring Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_hall', name: 'Hall Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_plate', name: 'Plate Reverb', category: 'reverb', color: 'green' },
  { id: 'rev_room', name: 'Room Reverb', category: 'reverb', color: 'green' },

  // BLUE: Chorus / Tremolo / Rotary / Pitch
  { id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue' },
  { id: 'mod_photocell_tremolo', name: 'Photocell Tremolo', category: 'tremolo', color: 'blue' },
  { id: 'mod_harmonic_tremolo', name: 'Harmonic Tremolo', category: 'tremolo', color: 'blue' },
  { id: 'mod_pulse_slicer', name: 'Pulse Slicer', category: 'tremolo', color: 'blue' },
  { id: 'mod_saw_slicer', name: 'Saw Slicer', category: 'tremolo', color: 'blue' },
  { id: 'mod_pulse_autopanner', name: 'Pulse Autopanner', category: 'tremolo', color: 'blue' },
  { id: 'mod_saw_autopanner', name: 'Saw Autopanner', category: 'tremolo', color: 'blue' },
  { id: 'mod_vintagechr', name: 'Vintage Chorus', category: 'chorus', color: 'blue' },
  { id: 'mod_hyperchr', name: 'Hyper Chorus', category: 'chorus', color: 'blue' },
  { id: 'mod_airchr', name: 'Air Chorus', category: 'chorus', color: 'blue' },
  { id: 'mod_rotary', name: 'Rotary Speaker', category: 'rotary', color: 'blue' },
  { id: 'mod_vibrato', name: 'Vibrato', category: 'vibrato', color: 'blue' },
  { id: 'mod_micropitch', name: 'Micro Pitch', category: 'pitch', color: 'blue' },

  // PURPLE: Phaser / Flanger / Univibe
  { id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple' },
  { id: 'mod_phasero', name: 'Phaser O-Type', category: 'phaser', color: 'purple' },
  { id: 'mod_flanger', name: 'Flanger', category: 'flanger', color: 'purple' },
  { id: 'mod_univibe', name: 'Univibe', category: 'vibe', color: 'purple' },

  // AMBER: Compressor / Wah / Filter
  { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'amber' },
  // AMBER: Wah / Filter
  { id: 'wah_wah', name: 'Wah Pedal', category: 'wah', color: 'amber' },

  // CYAN: Equalizer
  { id: 'eq_graphic', name: 'Graphic EQ', category: 'eq', color: 'cyan' },
  { id: 'eq_studio', name: 'Studio EQ', category: 'eq', color: 'cyan' },

  // EMPTY
  { id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty' }
];

// ── Kemper Stomp Page & Effect Type Decoders ────────────────────────────────
const STOMP_PAGE_TO_SLOT = {
  0x32: 'a',
  0x33: 'b',
  0x34: 'c',
  0x35: 'd',
  0x38: 'x', 0x36: 'x',
  0x3A: 'mod', 0x37: 'mod',
  0x3C: 'dly',
  0x3D: 'rev', 0x39: 'rev'
};

const KEMPER_EFFECT_TYPES_BY_ID = {
  0: { id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty' },
  32: { id: 'bst_lead', name: 'Lead Booster', category: 'boost', color: 'red' },
  33: { id: 'drv_greenscream', name: 'Green Scream', category: 'distortion', color: 'red' },
  34: { id: 'drv_plusds', name: 'Plus DS', category: 'distortion', color: 'red' },
  35: { id: 'drv_oneds', name: 'One DS', category: 'distortion', color: 'red' },
  36: { id: 'drv_muffin', name: 'Muffin Fuzz', category: 'fuzz', color: 'red' },
  37: { id: 'drv_mouse', name: 'Mouse Distortion', category: 'distortion', color: 'red' },
  38: { id: 'drv_fuzzsmile', name: 'Fuzz Smile', category: 'fuzz', color: 'red' },
  42: { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise' },
  43: { id: 'dyn_autoswell', name: 'Auto Swell', category: 'compressor', color: 'turquoise' },
  48: { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise' },
  49: { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise' },
  64: { id: 'mod_vintagechr', name: 'Vintage Chorus', category: 'chorus', color: 'blue' },
  65: { id: 'mod_hyperchr', name: 'Hyper Chorus', category: 'chorus', color: 'blue' },
  66: { id: 'mod_airchr', name: 'Air Chorus', category: 'chorus', color: 'blue' },
  67: { id: 'mod_micropitch', name: 'Micro Pitch', category: 'pitch', color: 'blue' },
  68: { id: 'mod_vibrato', name: 'Vibrato', category: 'vibrato', color: 'blue' },
  69: { id: 'mod_rotary', name: 'Rotary Speaker', category: 'rotary', color: 'blue' },
  70: { id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue' },
  75: { id: 'mod_photocell_tremolo', name: 'Photocell Tremolo', category: 'tremolo', color: 'blue' },
  76: { id: 'mod_harmonic_tremolo', name: 'Harmonic Tremolo', category: 'tremolo', color: 'blue' },
  77: { id: 'mod_pulse_slicer', name: 'Pulse Slicer', category: 'tremolo', color: 'blue' },
  78: { id: 'mod_saw_slicer', name: 'Saw Slicer', category: 'tremolo', color: 'blue' },
  79: { id: 'mod_pulse_autopanner', name: 'Pulse Autopanner', category: 'tremolo', color: 'blue' },
  80: { id: 'mod_saw_autopanner', name: 'Saw Autopanner', category: 'tremolo', color: 'blue' },
  81: { id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple' },
  82: { id: 'mod_phasero', name: 'Phaser O-Type', category: 'phaser', color: 'purple' },
  83: { id: 'mod_univibe', name: 'Phaser Vibe', category: 'vibe', color: 'purple' },
  88: { id: 'mod_flanger', name: 'Flanger', category: 'flanger', color: 'purple' },
  89: { id: 'mod_flangero', name: 'Flanger O-Type', category: 'flanger', color: 'purple' },
  96: { id: 'wah_wah', name: 'Wah-Wah', category: 'wah', color: 'amber' },
  100: { id: 'eq_graphic', name: 'Graphic EQ', category: 'eq', color: 'cyan' },
  101: { id: 'eq_studio', name: 'Studio EQ', category: 'eq', color: 'cyan' },
  102: { id: 'eq_metal', name: 'Metal EQ', category: 'eq', color: 'cyan' },
  104: { id: 'eq_acoustic', name: 'Acoustic Simulator', category: 'eq', color: 'cyan' },
  112: { id: 'bst_treble', name: 'Treble Booster', category: 'boost', color: 'red' },
  113: { id: 'bst_lead', name: 'Lead Booster', category: 'boost', color: 'red' },
  115: { id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red' },

  // Kemper Delay Type IDs: 128-132 legacy/standard, 145-162 modern Profiler/Player delays
  128: { id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green' },
  129: { id: 'dly_dual', name: 'Dual Delay', category: 'delay', color: 'green' },
  130: { id: 'dly_tap', name: 'Tap Delay', category: 'delay', color: 'green' },
  131: { id: 'dly_tap', name: 'Tap Delay', category: 'delay', color: 'green' },
  132: { id: 'dly_analog', name: 'Analog Delay', category: 'delay', color: 'green' },
  145: { id: 'dly_legacy', name: 'Legacy Delay', category: 'delay', color: 'green' },
  146: { id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green' },
  147: { id: 'dly_dual', name: 'Dual Delay', category: 'delay', color: 'green' },
  148: { id: 'dly_twotap', name: 'Two Tap Delay', category: 'delay', color: 'green' },
  149: { id: 'dly_serial_twotap', name: 'Serial TwoTap Delay', category: 'delay', color: 'green' },
  150: { id: 'dly_crystal', name: 'Crystal Delay', category: 'delay', color: 'green' },
  151: { id: 'dly_looppitch', name: 'Loop Pitch Delay', category: 'delay', color: 'green' },
  152: { id: 'dly_freqshifter', name: 'Freq Shifter Delay', category: 'delay', color: 'green' },
  153: { id: 'dly_dualcrystal', name: 'Dual Crystal Delay', category: 'delay', color: 'green' },
  154: { id: 'dly_duallooppitch', name: 'Dual Loop Pitch Delay', category: 'delay', color: 'green' },
  155: { id: 'dly_dualfreqshifter', name: 'Dual Freq Shifter Delay', category: 'delay', color: 'green' },
  156: { id: 'dly_melody', name: 'Melody Delay', category: 'delay', color: 'green' },
  157: { id: 'dly_quad', name: 'Quad Delay', category: 'delay', color: 'green' },
  158: { id: 'dly_pitchshifter', name: 'Pitch Shifter Delay', category: 'delay', color: 'green' },
  159: { id: 'dly_space', name: 'Space Delay', category: 'delay', color: 'green' },
  160: { id: 'dly_tap', name: 'Tap Delay', category: 'delay', color: 'green' },
  161: { id: 'dly_rhythm', name: 'Rhythm Delay', category: 'delay', color: 'green' },
  162: { id: 'dly_quad', name: 'Quad Delay', category: 'delay', color: 'green' },

  // Kemper Reverb Type IDs: 140-144 legacy, 177-193 modern Profiler/Player reverbs
  140: { id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green' },
  141: { id: 'rev_spring', name: 'Spring Reverb', category: 'reverb', color: 'green' },
  142: { id: 'rev_hall', name: 'Hall Reverb', category: 'reverb', color: 'green' },
  143: { id: 'rev_plate', name: 'Plate Reverb', category: 'reverb', color: 'green' },
  144: { id: 'rev_room', name: 'Room Reverb', category: 'reverb', color: 'green' },
  177: { id: 'rev_legacy', name: 'Legacy Reverb', category: 'reverb', color: 'green' },
  178: { id: 'rev_natural', name: 'Natural Reverb', category: 'reverb', color: 'green' },
  179: { id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green' },
  180: { id: 'rev_echo', name: 'Echo Reverb', category: 'reverb', color: 'green' },
  181: { id: 'rev_cirrus', name: 'Cirrus Reverb', category: 'reverb', color: 'green' },
  182: { id: 'rev_formant', name: 'Formant Reverb', category: 'reverb', color: 'green' },
  183: { id: 'rev_ionosphere', name: 'Ionosphere Reverb', category: 'reverb', color: 'green' },
  193: { id: 'rev_spring', name: 'Spring Reverb', category: 'reverb', color: 'green' }
};

function resolveEffectInfo(val, slotKey) {
  if (val === null || val === undefined) return null;

  // 1. Integer Type ID
  if (typeof val === 'number') {
    if (KEMPER_EFFECT_TYPES_BY_ID[val]) {
      return { ...KEMPER_EFFECT_TYPES_BY_ID[val] };
    }
    if (val === 0) {
      return { id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty' };
    }
    // Slot-aware and range-aware protection against misclassification:
    if (slotKey === 'dly' || (val >= 128 && val <= 176)) {
      return { id: `dly_type_${val}`, name: `Delay (Type ${val})`, category: 'delay', color: 'green' };
    }
    if (slotKey === 'rev' || (val >= 177 && val <= 200)) {
      return { id: `rev_type_${val}`, name: `Reverb (Type ${val})`, category: 'reverb', color: 'green' };
    }
    return { id: `fx_custom_${val}`, name: `Effect (ID ${val})`, category: 'distortion', color: 'red' };
  }

  // 2. String Name
  const str = String(val).trim();
  if (!str || str.toLowerCase() === 'empty' || str.toLowerCase() === 'none' || str.toLowerCase() === '(empty)' || str.toLowerCase() === '(empty / bypass)') {
    return { id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty' };
  }

  // Check if string matches a numeric ID (e.g. "146" or "fx_custom_146")
  const numParsed = parseInt(str.replace(/^fx_custom_/, '').replace(/^dly_type_/, '').replace(/^rev_type_/, ''), 10);
  if (!isNaN(numParsed) && KEMPER_EFFECT_TYPES_BY_ID[numParsed]) {
    return { ...KEMPER_EFFECT_TYPES_BY_ID[numParsed] };
  }

  // Direct match in AVAILABLE_EFFECTS
  const found = AVAILABLE_EFFECTS.find(e => e.name.toLowerCase() === str.toLowerCase());
  if (found) {
    return { ...found };
  }

  // Match in KEMPER_EFFECT_TYPES_BY_ID values
  const byIdMatch = Object.values(KEMPER_EFFECT_TYPES_BY_ID).find(e => e.name.toLowerCase() === str.toLowerCase());
  if (byIdMatch) {
    return { ...byIdMatch };
  }

  // Substring / Keyword intelligent categorization
  const s = str.toLowerCase();
  let category = 'distortion';
  let color = 'red';
  if (slotKey === 'dly' || s.includes('delay') || s.includes('echo')) {
    category = 'delay';
    color = 'green';
  } else if (slotKey === 'rev' || s.includes('reverb') || s.includes('room') || s.includes('hall') || s.includes('plate') || s.includes('spring')) {
    category = 'reverb';
    color = 'green';
  } else if (s.includes('tremolo') || s.includes('slicer') || s.includes('autopan')) {
    category = 'tremolo';
    color = 'blue';
  } else if (s.includes('chorus') || s.includes('rotary') || s.includes('vibrato')) {
    category = 'chorus';
    color = 'blue';
  } else if (s.includes('pitch') || s.includes('detune') || s.includes('whammy')) {
    category = 'pitch';
    color = 'blue';
  } else if (s.includes('phaser') || s.includes('vibe')) {
    category = 'phaser';
    color = 'purple';
  } else if (s.includes('flanger')) {
    category = 'flanger';
    color = 'purple';
  } else if (s.includes('compressor') || s.includes('squash')) {
    category = 'compressor';
    color = 'turquoise';
  } else if (s.includes('boost')) {
    category = 'boost';
    color = 'red';
  } else if (s.includes('gate') || s.includes('filter')) {
    category = 'filter';
    color = 'amber';
  } else if (s.includes('wah')) {
    category = 'wah';
    color = 'amber';
  } else if (s.includes('eq') || s.includes('equalizer') || s.includes('tone')) {
    category = 'eq';
    color = 'cyan';
  }

  const slug = s.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return {
    id: `fx_${slug}`,
    name: str,
    category,
    color
  };
}

function applyEffectToSlot(preset, slotKey, fxInfo) {
  if (!preset || !preset.effects || !preset.effects[slotKey] || !fxInfo) return;
  const fx = preset.effects[slotKey];
  fx.id = fxInfo.id;
  fx.name = fxInfo.name;
  fx.category = fxInfo.category;
  fx.color = fxInfo.color;
  if (!fx.params) fx.params = {};
  const defs = getEffectParamDefs(fx);
  defs.forEach(d => {
    if (fx.params[d.key] === undefined || fx.params[d.key] === null) {
      fx.params[d.key] = d.default;
    }
  });
}

// ── Live Performance Effect Parameter Schemas ────────────────────────────────
// Tweakable parameters per effect category (replaces dropdown to lock effect models during live play)
const EFFECT_PARAM_DEFS = {
  compressor: [
    { key: 'intensity', label: 'Comp', min: 0.0, max: 10.0, step: 0.1, default: 4.5, unit: '', pageParam: 0x04 },
    { key: 'attack', label: 'Attack', min: 0.0, max: 10.0, step: 0.1, default: 5.0, unit: '', pageParam: 0x05 }
  ],
  boost: [
    { key: 'boost', label: 'Boost', min: 0.0, max: 12.0, step: 0.2, default: 3.0, unit: 'dB', pageParam: 0x04 },
    { key: 'tone', label: 'Tone', min: -5.0, max: 5.0, step: 0.2, default: 0.0, unit: '', pageParam: 0x05 }
  ],
  distortion: [
    { key: 'drive', label: 'Drive', min: 0.0, max: 10.0, step: 0.1, default: 5.0, unit: '', pageParam: 0x04 },
    { key: 'tone', label: 'Tone', min: 0.0, max: 10.0, step: 0.1, default: 5.0, unit: '', pageParam: 0x05 }
  ],
  fuzz: [
    { key: 'fuzz', label: 'Fuzz', min: 0.0, max: 10.0, step: 0.1, default: 6.0, unit: '', pageParam: 0x04 },
    { key: 'tone', label: 'Tone', min: 0.0, max: 10.0, step: 0.1, default: 5.0, unit: '', pageParam: 0x05 }
  ],
  delay: [
    { key: 'mix', label: 'Mix', min: 0, max: 100, step: 1, default: 30, unit: '%', cc: 68, pageParam: 0x04 },
    { key: 'feedback', label: 'Fdbk', min: 0, max: 100, step: 1, default: 35, unit: '%', cc: 69, pageParam: 0x05 }
  ],
  reverb: [
    { key: 'mix', label: 'Mix', min: 0, max: 100, step: 1, default: 25, unit: '%', cc: 70, pageParam: 0x04 },
    { key: 'decay', label: 'Time', min: 0.5, max: 10.0, step: 0.1, default: 2.5, unit: 's', cc: 71, pageParam: 0x05 }
  ],
  tremolo: [
    { key: 'rate', label: 'Rate', min: 0.5, max: 10.0, step: 0.1, default: 4.0, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 65, unit: '%', pageParam: 0x05 }
  ],
  phaser: [
    { key: 'rate', label: 'Rate', min: 0.1, max: 10.0, step: 0.1, default: 1.8, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 65, unit: '%', pageParam: 0x05 }
  ],
  flanger: [
    { key: 'rate', label: 'Rate', min: 0.1, max: 10.0, step: 0.1, default: 1.5, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 50, unit: '%', pageParam: 0x05 }
  ],
  chorus: [
    { key: 'rate', label: 'Rate', min: 0.1, max: 10.0, step: 0.1, default: 2.0, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 55, unit: '%', pageParam: 0x05 }
  ],
  rotary: [
    { key: 'speed', label: 'Speed', min: 0.5, max: 10.0, step: 0.1, default: 3.5, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 70, unit: '%', pageParam: 0x05 }
  ],
  vibrato: [
    { key: 'rate', label: 'Rate', min: 0.5, max: 10.0, step: 0.1, default: 4.5, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 50, unit: '%', pageParam: 0x05 }
  ],
  vibe: [
    { key: 'rate', label: 'Rate', min: 0.5, max: 10.0, step: 0.1, default: 3.0, unit: 'Hz', pageParam: 0x04 },
    { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, default: 65, unit: '%', pageParam: 0x05 }
  ],
  pitch: [
    { key: 'detune', label: 'Pitch', min: -50, max: 50, step: 1, default: 10, unit: 'ct', pageParam: 0x04 },
    { key: 'mix', label: 'Mix', min: 0, max: 100, step: 1, default: 40, unit: '%', pageParam: 0x05 }
  ],
  eq: [
    { key: 'low', label: 'Bass', min: -6.0, max: 6.0, step: 0.2, default: 0.0, unit: 'dB', pageParam: 0x04 },
    { key: 'high', label: 'Treb', min: -6.0, max: 6.0, step: 0.2, default: 0.0, unit: 'dB', pageParam: 0x05 }
  ],
  wah: [
    { key: 'pedal', label: 'Wah', min: 0, max: 100, step: 1, default: 50, unit: '%', cc: 1, pageParam: 0x04 },
    { key: 'range', label: 'Range', min: 0.0, max: 10.0, step: 0.1, default: 7.0, unit: '', pageParam: 0x05 }
  ]
};

function getEffectParamDefs(fx) {
  if (!fx || fx.id === 'empty' || fx.category === 'empty') return [];
  return EFFECT_PARAM_DEFS[fx.category] || [
    { key: 'param1', label: 'Param 1', min: 0.0, max: 10.0, step: 0.1, default: 5.0, unit: '', pageParam: 0x04 },
    { key: 'mix', label: 'Mix', min: 0, max: 100, step: 1, default: 50, unit: '%', pageParam: 0x05 }
  ];
}

function formatParamValue(val, unit) {
  const num = parseFloat(val);
  if (isNaN(num)) return String(val);
  let formatted = Number.isInteger(num) ? String(num) : num.toFixed(1);
  if (unit === 'dB' && num > 0) formatted = '+' + formatted;
  return unit ? `${formatted} ${unit}` : formatted;
}

let savePresetsTimer = null;
function scheduleSavePresets() {
  if (savePresetsTimer) clearTimeout(savePresetsTimer);
  savePresetsTimer = setTimeout(() => {
    savePresets();
  }, 400);
}

const WAH_PEDAL_MODES = [
  'Off',
  'On',
  'Bypass @ Stop',
  'Bypass @ Heel',
  'Bypass @ Toe',
  'Touch'
];

// Parameters per Fixed Effect on Kemper Address Page 5 (0x05)
const FIXED_EFFECT_PARAM_DEFS = {
  transpose: [
    { key: 'pitch', label: 'Pitch', min: -36, max: 36, step: 1, default: 0, unit: 'st', pageParam: 0x02 }
  ],
  noiseGate: [
    { key: 'intensity', label: 'Threshold', min: 0, max: 10, step: 0.1, default: 3.0, unit: '', pageParam: 0x07 },
    { key: 'thresh', label: 'Decay', min: 0, max: 10, step: 0.1, default: 5.0, unit: '', pageParam: 0x08 }
  ],
  compressor: [
    { key: 'intensity', label: 'Threshold', min: 0, max: 10, step: 0.1, default: 4.5, unit: '', pageParam: 0x0C }
  ],
  pureBoost: [
    { key: 'volume', label: 'Volume', min: -12, max: 12, step: 0.5, default: 4.0, unit: 'dB', pageParam: 0x11 }
  ],
  wah: [],
  vintageChorus: [
    { key: 'rate', label: 'Rate', min: 0, max: 10, step: 0.1, default: 4.0, unit: '', pageParam: 0x1B },
    { key: 'depth', label: 'Depth', min: 0, max: 10, step: 0.1, default: 5.0, unit: '', pageParam: 0x1C }
  ],
  airChorus: [
    { key: 'depth', label: 'Depth', min: 0, max: 10, step: 0.1, default: 5.0, unit: '', pageParam: 0x25 },
    { key: 'mix', label: 'Mix', min: 0, max: 100, step: 1, default: 100, unit: '%', pageParam: 0x27 }
  ],
  doubleTracker: [
    { key: 'detune', label: 'Detune', min: 0, max: 10, step: 0.1, default: 3.5, unit: '', pageParam: 0x2A },
    { key: 'stereo', label: 'Stereo', min: -200, max: 200, step: 1, default: 100, unit: '%', pageParam: 0x2C }
  ]
};

function findFixedEffectParamByAddr(paramAddr) {
  const preKeys = ['transpose', 'noiseGate', 'compressor', 'pureBoost', 'wah', 'vintageChorus'];
  const postKeys = ['airChorus', 'doubleTracker'];
  for (const k of preKeys) {
    const def = (FIXED_EFFECT_PARAM_DEFS[k] || []).find(d => d.pageParam === paramAddr);
    if (def) return { sectionType: 'pre', fxKey: k, def };
  }
  for (const k of postKeys) {
    const def = (FIXED_EFFECT_PARAM_DEFS[k] || []).find(d => d.pageParam === paramAddr);
    if (def) return { sectionType: 'post', fxKey: k, def };
  }
  return null;
}

// Helper to ensure preset has 6 Fixed Pre, 8 Flexible (4 Pre + 4 Post), and 2 Fixed Post effect slots
function ensurePresetEffects(p) {
  const gain = p.gain !== null && p.gain !== undefined ? p.gain : 3.5;
  const isHighGain = gain >= 6.0;
  const isCrunch = gain >= 3.0 && gain < 6.0;
  const isClean = gain < 3.0;

  // 1. Fixed Pre-Effects (6 dedicated front-of-rig processing blocks)
  // Correct Kemper Order: Transpose, Noise Gate, Compressor, Pure Booster, Wah, Vintage Chorus
  // Standard Kemper Profiler Address Page 5 ($05):
  // Transpose: Param 0x01 | Noise Gate: Param 0x06 | Compressor: Param 0x0B | Pure Booster: Param 0x10 | Wah: Param 0x15 | Vintage Chorus: Param 0x1A
  if (!p.fixedPre) {
    p.fixedPre = {
      transpose: {
        id: 'fx_transpose', name: 'Transpose', slotLabel: 'Pitch', category: 'transpose', color: 'cyan',
        on: false, semitones: 0, page: 0x05, param: 0x01, cc: null
      },
      noiseGate: {
        id: 'fx_noisegate', name: 'Noise Gate', slotLabel: 'Gate', category: 'filter', color: 'amber',
        on: isHighGain || isCrunch, page: 0x05, param: 0x06, cc: null
      },
      compressor: {
        id: 'fx_compressor', name: 'Compressor', slotLabel: 'Comp', category: 'compressor', color: 'turquoise',
        on: false, page: 0x05, param: 0x0B, cc: null
      },
      pureBoost: {
        id: 'fx_pureboost', name: 'Pure Booster', slotLabel: 'Boost', category: 'boost', color: 'red',
        on: false, page: 0x05, param: 0x10, cc: null
      },
      wah: {
        id: 'fx_wah', name: 'Wah-Wah', slotLabel: 'Wah', category: 'wah', color: 'amber',
        on: false, page: 0x05, param: 0x15, cc: 1
      },
      vintageChorus: {
        id: 'fx_vintagechorus', name: 'Vintage Chorus', slotLabel: 'Chorus', category: 'chorus', color: 'blue',
        on: false, page: 0x05, param: 0x1A, cc: null
      }
    };
  } else {
    // Normalize existing preset fixed effects to correct Address Page 5 parameters
    if (p.fixedPre.transpose) {
      p.fixedPre.transpose.page = 0x05;
      p.fixedPre.transpose.param = 0x01;
      p.fixedPre.transpose.category = 'transpose';
      p.fixedPre.transpose.color = 'cyan';
    }
    if (p.fixedPre.noiseGate) {
      p.fixedPre.noiseGate.page = 0x05;
      p.fixedPre.noiseGate.param = 0x06;
      p.fixedPre.noiseGate.category = 'filter';
      p.fixedPre.noiseGate.color = 'amber';
    }
    if (p.fixedPre.compressor) {
      p.fixedPre.compressor.page = 0x05;
      p.fixedPre.compressor.param = 0x0B;
      p.fixedPre.compressor.category = 'compressor';
      p.fixedPre.compressor.color = 'turquoise';
    }
    if (p.fixedPre.pureBoost) {
      p.fixedPre.pureBoost.name = 'Pure Booster';
      p.fixedPre.pureBoost.page = 0x05;
      p.fixedPre.pureBoost.param = 0x10;
      p.fixedPre.pureBoost.category = 'boost';
      p.fixedPre.pureBoost.color = 'red';
    }
    if (p.fixedPre.wah) {
      p.fixedPre.wah.page = 0x05;
      p.fixedPre.wah.param = 0x15;
      p.fixedPre.wah.category = 'wah';
      p.fixedPre.wah.color = 'amber';
      p.fixedPre.wah.cc = 1;
      if (p.fixedPre.wah.pedalMode === undefined || p.fixedPre.wah.pedalMode === null) {
        p.fixedPre.wah.pedalMode = 2; // Bypass @ Stop
      }
    }
    if (p.fixedPre.vintageChorus) {
      p.fixedPre.vintageChorus.page = 0x05;
      p.fixedPre.vintageChorus.param = 0x1A;
      p.fixedPre.vintageChorus.category = 'chorus';
      p.fixedPre.vintageChorus.color = 'blue';
    }
  }

  // 2. Fixed Post-Effects (2 dedicated end-of-chain processing blocks)
  // Air Chorus: Page 0x05 Param 0x24 (36) | Double Tracker: Page 0x05 Param 0x29 (41)
  if (!p.fixedPost) {
    p.fixedPost = {
      airChorus: {
        id: 'fx_airchorus', name: 'Air Chorus', slotLabel: 'Air Chor', category: 'chorus', color: 'blue',
        on: false, page: 0x05, param: 0x24, cc: null
      },
      doubleTracker: {
        id: 'fx_doubletracker', name: 'Double Tracker', slotLabel: 'Double', category: 'spatial', color: 'cyan',
        on: false, page: 0x05, param: 0x29, cc: null
      }
    };
  } else {
    if (p.fixedPost.airChorus) {
      p.fixedPost.airChorus.page = 0x05;
      p.fixedPost.airChorus.param = 0x24;
      p.fixedPost.airChorus.category = 'chorus';
      p.fixedPost.airChorus.color = 'blue';
    }
    if (p.fixedPost.doubleTracker) {
      p.fixedPost.doubleTracker.page = 0x05;
      p.fixedPost.doubleTracker.param = 0x29;
      p.fixedPost.doubleTracker.category = 'spatial';
      p.fixedPost.doubleTracker.color = 'cyan';
    }
  }

  // Ensure each Fixed Pre/Post effect has initialized params for its 2 sliders
  ['transpose', 'noiseGate', 'compressor', 'pureBoost', 'wah', 'vintageChorus'].forEach(k => {
    const fx = p.fixedPre && p.fixedPre[k];
    if (!fx) return;
    if (!fx.params) fx.params = {};
    (FIXED_EFFECT_PARAM_DEFS[k] || []).forEach(d => {
      if (fx.params[d.key] === undefined || fx.params[d.key] === null) {
        fx.params[d.key] = d.default;
      }
    });
  });
  ['airChorus', 'doubleTracker'].forEach(k => {
    const fx = p.fixedPost && p.fixedPost[k];
    if (!fx) return;
    if (!fx.params) fx.params = {};
    (FIXED_EFFECT_PARAM_DEFS[k] || []).forEach(d => {
      if (fx.params[d.key] === undefined || fx.params[d.key] === null) {
        fx.params[d.key] = d.default;
      }
    });
  });

  // 3. Flexible Stomps & Effects (4 Pre: A, B, C, D and 4 Post: X, MOD, DLY, REV)
  if (!p.effects || !p.effects.a) {
    p.effects = {
      a: {
        slot: 'a', slotLabel: 'Stomp A', cc: 17, page: 0x32,
        id: (p.num === 1 || isClean) ? 'dyn_compressor' : (isHighGain ? 'bst_lead' : 'drv_greenscream'),
        name: (p.num === 1 || isClean) ? 'Compressor' : (isHighGain ? 'Lead Booster' : 'Green Scream'),
        category: (p.num === 1 || isClean) ? 'compressor' : (isHighGain ? 'boost' : 'distortion'),
        color: (p.num === 1 || isClean) ? 'turquoise' : 'red',
        on: (p.num === 1 || isClean) ? true : (isHighGain || isCrunch)
      },
      b: {
        slot: 'b', slotLabel: 'Stomp B', cc: 18, page: 0x33,
        id: (p.num === 1 || isClean) ? 'mod_tremolo' : (isHighGain ? 'drv_plusds' : 'bst_pure'),
        name: (p.num === 1 || isClean) ? 'Tube Bias Tremolo' : (isHighGain ? 'Plus DS' : 'Pure Booster'),
        category: (p.num === 1 || isClean) ? 'tremolo' : (isHighGain ? 'distortion' : 'boost'),
        color: (p.num === 1 || isClean) ? 'blue' : 'red',
        on: false
      },
      c: {
        slot: 'c', slotLabel: 'Stomp C', cc: 19, page: 0x34,
        id: (p.num === 1 || isClean) ? 'empty' : (isHighGain ? 'mod_flanger' : 'mod_phasero'),
        name: (p.num === 1 || isClean) ? '(Empty / Bypass)' : (isHighGain ? 'Flanger' : 'Phaser O-Type'),
        category: (p.num === 1 || isClean) ? 'empty' : (isHighGain ? 'flanger' : 'phaser'),
        color: (p.num === 1 || isClean) ? 'empty' : 'purple',
        on: false
      },
      d: {
        slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35,
        id: (p.num === 1 || isClean) ? 'empty' : 'eq_graphic',
        name: (p.num === 1 || isClean) ? '(Empty / Bypass)' : 'Graphic EQ',
        category: (p.num === 1 || isClean) ? 'empty' : 'eq',
        color: (p.num === 1 || isClean) ? 'empty' : 'cyan',
        on: isHighGain
      },
      x: {
        slot: 'x', slotLabel: 'Module X', cc: 22, page: 0x38,
        id: 'bst_pure',
        name: 'Pure Booster',
        category: 'boost',
        color: 'red',
        on: false
      },
      mod: {
        slot: 'mod', slotLabel: 'Module MOD', cc: 24, page: 0x3A,
        id: (p.num === 1 || isClean) ? 'mod_phaser' : (isHighGain ? 'mod_micropitch' : 'mod_tremolo'),
        name: (p.num === 1 || isClean) ? 'Phaser' : (isHighGain ? 'Micro Pitch' : 'Tube Bias Tremolo'),
        category: (p.num === 1 || isClean) ? 'phaser' : (isHighGain ? 'pitch' : 'tremolo'),
        color: (p.num === 1 || isClean) ? 'purple' : 'blue',
        on: false
      },
      dly: {
        slot: 'dly', slotLabel: 'Delay', cc: 27, page: 0x3C,
        id: (p.num === 1 || isClean) ? 'dly_single' : (isHighGain ? 'dly_dual' : 'dly_tap'),
        name: (p.num === 1 || isClean) ? 'Single Delay' : (isHighGain ? 'Dual Delay' : 'Tap Delay'),
        category: 'delay',
        color: 'green',
        on: isHighGain
      },
      rev: {
        slot: 'rev', slotLabel: 'Reverb', cc: 29, page: 0x3D,
        id: (p.num === 1 || isClean) ? 'rev_easy' : (isHighGain ? 'rev_hall' : 'rev_spring'),
        name: (p.num === 1 || isClean) ? 'Easy Reverb' : (isHighGain ? 'Hall Reverb' : 'Spring Reverb'),
        category: 'reverb',
        color: 'green',
        on: true
      }
    };
  }

  // Exact preset #1 device configuration requested by user:
  // Pre: 1=Compressor (Turquoise, ON), 2=Tube Bias Tremolo (Blue, OFF), 3=(Empty), 4=(Empty)
  // Post: 1=Pure Booster (Red, OFF), 2=Phaser (Purple, OFF), 3=Single Delay (Green, OFF), 4=Easy Reverb (Green, ON)
  if (p.num === 1 && (!p.effects || !p.effects.a)) {
    p.effects = {
      a: { slot: 'a', slotLabel: 'Stomp A', cc: 17, page: 0x32, id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise', on: true },
      b: { slot: 'b', slotLabel: 'Stomp B', cc: 18, page: 0x33, id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue', on: false },
      c: { slot: 'c', slotLabel: 'Stomp C', cc: 19, page: 0x34, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: false },
      d: { slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: false },
      x: { slot: 'x', slotLabel: 'Module X', cc: 22, page: 0x38, id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red', on: false },
      mod: { slot: 'mod', slotLabel: 'Module MOD', cc: 24, page: 0x3A, id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple', on: false },
      dly: { slot: 'dly', slotLabel: 'Delay', cc: 27, page: 0x3C, id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green', on: false },
      rev: { slot: 'rev', slotLabel: 'Reverb', cc: 29, page: 0x3D, id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green', on: true }
    };
  } else if (p.num === 1 && p.effects && !p.detailsLoaded) {
    // If Preset 1 already has effects, preserve user-toggled ON/OFF state while ensuring types are correct:
    if (p.effects.b && (p.effects.b.name === 'Tremolo' || p.effects.b.id === 'mod_tremolo')) {
      p.effects.b.name = 'Tube Bias Tremolo';
    }
    if (p.effects.c && p.effects.c.id === 'drv_greenscream') {
      p.effects.c = { slot: 'c', slotLabel: 'Stomp C', cc: 19, page: 0x34, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: p.effects.c.on };
    }
    if (p.effects.d && p.effects.d.id === 'eq_graphic') {
      p.effects.d = { slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: p.effects.d.on };
    }
    if (p.effects.x && p.effects.x.name === 'Pure Boost') {
      p.effects.x.name = 'Pure Booster';
    }
    if (p.effects.mod && p.effects.mod.id === 'mod_phasero') {
      p.effects.mod.name = 'Phaser';
      p.effects.mod.id = 'mod_phaser';
    }
    if (p.effects.dly && p.effects.dly.id === 'dly_tap') {
      p.effects.dly.name = 'Single Delay';
      p.effects.dly.id = 'dly_single';
    }
    if (p.effects.rev && p.effects.rev.id === 'rev_spring') {
      p.effects.rev.name = 'Easy Reverb';
      p.effects.rev.id = 'rev_easy';
    }
  }

  // Self-healing & normalization for all presets:
  // If dly or rev were corrupted into distortion or wrong color by an earlier run, heal them immediately:
  if (p.effects) {
    if (p.effects.dly) {
      p.effects.dly.slot = 'dly';
      p.effects.dly.slotLabel = 'Delay';
      p.effects.dly.cc = 27;
      p.effects.dly.page = 0x3C;
      if (p.effects.dly.category !== 'delay' || p.effects.dly.color !== 'green') {
        const healed = resolveEffectInfo(p.effects.dly.id ? p.effects.dly.id.replace('fx_custom_', '') : '', 'dly') ||
          resolveEffectInfo(p.effects.dly.name, 'dly') ||
          { id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green' };
        p.effects.dly.id = healed.id;
        p.effects.dly.name = healed.name;
        p.effects.dly.category = 'delay';
        p.effects.dly.color = 'green';
      }
    }
    if (p.effects.rev) {
      p.effects.rev.slot = 'rev';
      p.effects.rev.slotLabel = 'Reverb';
      p.effects.rev.cc = 29;
      p.effects.rev.page = 0x3D;
      if (p.effects.rev.category !== 'reverb' || p.effects.rev.color !== 'green') {
        const healed = resolveEffectInfo(p.effects.rev.id ? p.effects.rev.id.replace('fx_custom_', '') : '', 'rev') ||
          resolveEffectInfo(p.effects.rev.name, 'rev') ||
          { id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green' };
        p.effects.rev.id = healed.id;
        p.effects.rev.name = healed.name;
        p.effects.rev.category = 'reverb';
        p.effects.rev.color = 'green';
      }
    }
  }

  // Ensure any Compressor uses turquoise color and all effects have initialized params
  ['a', 'b', 'c', 'd', 'x', 'mod', 'dly', 'rev'].forEach(k => {
    const fx = p.effects && p.effects[k];
    if (!fx) return;
    if (fx.category === 'compressor' || fx.name === 'Compressor') {
      fx.color = 'turquoise';
    }
    if (fx.id === 'mod_tremolo' || fx.name === 'Tremolo') {
      fx.name = 'Tube Bias Tremolo';
    }
    if (!fx.params) fx.params = {};
    const defs = getEffectParamDefs(fx);
    defs.forEach(d => {
      if (fx.params[d.key] === undefined || fx.params[d.key] === null) {
        fx.params[d.key] = d.default;
      }
    });
  });

  // If Stomp D mistakenly has Noise Gate (which belongs to fixed pre), change to Graphic EQ
  if (p.effects.d && (p.effects.d.id === 'dyn_gate' || p.effects.d.name === 'Noise Gate')) {
    p.effects.d = {
      slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35,
      id: 'eq_graphic',
      name: 'Graphic EQ',
      category: 'eq',
      color: 'cyan',
      on: isHighGain
    };
  }

  // 4. Per-rig Effect Buttons I-IIII (CC #75..78)
  if (!Array.isArray(p.effectButtons) || p.effectButtons.length !== 4) {
    p.effectButtons = getConfiguredEffectButtons(p);
  } else {
    p.effectButtons = p.effectButtons.map((b, idx) => ({
      label: (b && b.label !== undefined) ? String(b.label) : `FX${idx + 1}`,
      on: Boolean(b && b.on),
      cc: 75 + idx
    }));
  }
}

function normalizeEffectButtonEntry(entry, idx, existingBtn) {
  const fallbackOn = existingBtn ? Boolean(existingBtn.on) : false;
  if (typeof entry === 'string') {
    return { label: entry, on: fallbackOn, cc: 75 + idx };
  }
  if (entry && typeof entry === 'object') {
    return {
      label: entry.label !== undefined ? String(entry.label) : `FX${idx + 1}`,
      on: typeof entry.on === 'boolean' ? entry.on : fallbackOn,
      cc: 75 + idx
    };
  }
  return { label: `FX${idx + 1}`, on: fallbackOn, cc: 75 + idx };
}

function getConfiguredEffectButtons(p, existingButtons) {
  const cfg = state.rigPlayerConfig && state.rigPlayerConfig.effectButtons;
  const bank = p.bank || Math.ceil(p.num / 5);
  const slot = p.slot || (((p.num - 1) % 5) + 1);
  const pgmKey = `${bank}-${slot}`;
  const numKey = String(p.num);

  let rawList = null;
  if (cfg && cfg.presets) {
    if (Array.isArray(cfg.presets[pgmKey])) {
      rawList = cfg.presets[pgmKey];
    } else if (Array.isArray(cfg.presets[numKey])) {
      rawList = cfg.presets[numKey];
    }
  }
  if (!rawList && cfg && Array.isArray(cfg.default)) {
    rawList = cfg.default;
  }

  const prev = Array.isArray(existingButtons) ? existingButtons : [];
  return [0, 1, 2, 3].map(idx => {
    const entry = rawList && rawList[idx] !== undefined ? rawList[idx] : `FX${idx + 1}`;
    return normalizeEffectButtonEntry(entry, idx, prev[idx]);
  });
}

function applyRigPlayerConfig(config) {
  state.rigPlayerConfig = config || null;
  if (!state.rigPlayerConfig) return;

  state.presets.forEach(p => {
    if (!p) return;
    p.effectButtons = getConfiguredEffectButtons(p, p.effectButtons);
  });

  if (state.currentMainTab === 'active-preset') {
    renderPresetsView();
  }
}

async function loadRigPlayerConfig() {
  try {
    let res = await fetch('rig-player.json').catch(() => null);
    if (!res || !res.ok) res = await fetch('rig-player/rig-player.json').catch(() => null);
    if (!res || !res.ok) return;

    const cfg = await res.json();
    applyRigPlayerConfig(cfg);
    const overrideCount = cfg && cfg.effectButtons && cfg.effectButtons.presets
      ? Object.keys(cfg.effectButtons.presets).length
      : 0;
    addDiag('SYS', `Loaded rig-player.json (${overrideCount} per-preset Effect Button configs).`);
  } catch (err) {
    console.warn('Could not load rig-player.json:', err);
  }
}

// ── Application State ────────────────────────────────────────────────────────
const MIDI_PEDAL_INPUT_NAMES = [
  'USB-Midi',           // M-VAVE Chocolate via USB-cable
  'MidiPort',           // M-VAVE Chocolate via USB-dongle
  'loopMIDI Port',      // M-VAVE Chocolate via Bluetooth+loopMidi+midiBerry on Windows Tablet
  'Pocket Control MIDI', // Sonicake Pocket Control
  'FootCtrlPlus'        // M-VAVE Chocolate Plus / FootCtrlPlus
];

const state = {
  rigPlayerConfig: null,
  midiAccess: null,
  inPort: null,
  outPort: null,
  pedalInPorts: [],
  midiChannel: 1,

  // Extraction process
  isExtracting: false,
  isPaused: false,
  cancelRequested: false,
  currentScanIndex: 0,
  scanRange: { start: 1, end: 100 },
  scanDepth: 'full',
  initialPreset: 1,
  incomingMidiBank: 0,

  // Stored presets array (1-based indexing for ease, slot 0 unused)
  presets: [],
  selectedPresetNumber: 1,
  activePresetNumber: null,
  lastScanTimestamp: null,

  // UI state
  currentMainTab: 'preset-list', // 'preset-list', 'active-preset', 'tuner', 'etc'
  isTunerEngaged: false,
  viewMode: 'bank', // 'bank', 'grid', 'table', 'setlist'
  filterQuery: '',
  toneFilter: 'all',

  // Diagnostics
  rawLog: []
};

// ── Default Factory Presets (Kemper Player 10 Banks x 5 Slots = 50 Rigs) ────
const DEFAULT_PRESETS = [
  // Bank 1: Clean & Edge of Breakup
  {
    num: 1,
    name: "TJ - '65 Deluxe Clean",
    amp: "Fender '65 Deluxe",
    cab: "1x12 Oxford 12K5",
    author: "Tone Junkie",
    gain: 2.1, ampVol: 0.2, rigVol: 0.0, bass: 0.4, mid: -0.2, treb: 0.8, pres: 0.5, def: 7.2, clar: 6.4,
    effects: {
      a: { slot: 'a', slotLabel: 'Stomp A', cc: 17, page: 0x32, id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise', on: true },
      b: { slot: 'b', slotLabel: 'Stomp B', cc: 18, page: 0x33, id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue', on: false },
      c: { slot: 'c', slotLabel: 'Stomp C', cc: 19, page: 0x34, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: false },
      d: { slot: 'd', slotLabel: 'Stomp D', cc: 20, page: 0x35, id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty', on: false },
      x: { slot: 'x', slotLabel: 'Module X', cc: 22, page: 0x38, id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red', on: false },
      mod: { slot: 'mod', slotLabel: 'Module MOD', cc: 24, page: 0x3A, id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple', on: false },
      dly: { slot: 'dly', slotLabel: 'Delay', cc: 27, page: 0x3C, id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green', on: false },
      rev: { slot: 'rev', slotLabel: 'Reverb', cc: 29, page: 0x3D, id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green', on: true }
    }
  },
  { num: 2, name: "TJ - '65 Deluxe Edge", amp: "Fender '65 Deluxe", cab: "1x12 Oxford 12K5", author: "Tone Junkie", gain: 3.8, ampVol: 0.0, rigVol: 0.0, bass: 0.2, mid: 0.1, treb: 0.6, pres: 0.4, def: 7.0, clar: 6.2 },
  { num: 3, name: "MB - '69 Champ Tweed", amp: "Fender Champ '69", cab: "1x8 Jensen C8R", author: "Michael Britt", gain: 4.5, ampVol: -0.4, rigVol: 0.0, bass: -0.6, mid: 1.2, treb: 0.4, pres: 0.2, def: 6.8, clar: 5.8 },
  { num: 4, name: "Matchless SC30 Ch1", amp: "Matchless SC30", cab: "2x12 Custom G12", author: "Bert Meulendijk", gain: 3.2, ampVol: 0.5, rigVol: 0.0, bass: 0.0, mid: 0.5, treb: 1.2, pres: 0.8, def: 8.4, clar: 7.5 },
  { num: 5, name: "Matchless SC30 Boost", amp: "Matchless SC30", cab: "2x12 Custom G12", author: "Bert Meulendijk", gain: 5.4, ampVol: 0.8, rigVol: 0.0, bass: 0.1, mid: 0.8, treb: 1.0, pres: 0.7, def: 8.2, clar: 7.0 },

  // Bank 2: British Classics (Vox & Plexi)
  { num: 6, name: "AC30 Top Boost '64", amp: "Vox AC30 TopBoost", cab: "2x12 Celestion Blue", author: "Michael Britt", gain: 3.9, ampVol: 0.0, rigVol: 0.0, bass: -0.2, mid: 0.4, treb: 1.4, pres: 1.1, def: 8.0, clar: 7.2 },
  { num: 7, name: "Plexi 68 SuperLead", amp: "Marshall Plexi 100", cab: "4x12 Greenback 25", author: "Tone Junkie", gain: 5.6, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 1.4, treb: 0.5, pres: 0.6, def: 7.5, clar: 6.8 },
  { num: 8, name: "Plexi 68 Jumped Ch", amp: "Marshall Plexi 100", cab: "4x12 Greenback 25", author: "Tone Junkie", gain: 6.8, ampVol: 0.6, rigVol: 0.0, bass: 0.8, mid: 1.6, treb: 0.7, pres: 0.8, def: 7.2, clar: 6.5 },
  { num: 9, name: "JCM800 2203 Crunch", amp: "Marshall JCM800", cab: "4x12 G12T-75", author: "Till Schleicher", gain: 6.2, ampVol: 0.0, rigVol: 0.0, bass: 0.4, mid: 1.0, treb: 0.8, pres: 1.0, def: 7.8, clar: 7.1 },
  { num: 10, name: "JCM800 2203 Hot Mod", amp: "Marshall JCM800", cab: "4x12 G12T-75", author: "Till Schleicher", gain: 7.8, ampVol: 0.5, rigVol: 0.0, bass: 0.5, mid: 1.2, treb: 0.6, pres: 0.9, def: 7.6, clar: 6.9 },

  // Bank 3: Boutique & D-Style
  { num: 11, name: "Two Rock Trad Clean", amp: "Two-Rock Classic", cab: "2x12 Two Rock Sig", author: "Mattfig", gain: 2.4, ampVol: 0.2, rigVol: 0.0, bass: 0.6, mid: 0.2, treb: 0.9, pres: 0.7, def: 8.6, clar: 8.0 },
  { num: 12, name: "Two Rock Lead OD", amp: "Two-Rock Classic", cab: "2x12 Two Rock Sig", author: "Mattfig", gain: 6.0, ampVol: 0.6, rigVol: 0.0, bass: 0.4, mid: 0.8, treb: 0.7, pres: 0.6, def: 8.2, clar: 7.4 },
  { num: 13, name: "Dumble ODS Clean", amp: "Dumble Overdrive S", cab: "1x12 EVM-12L", author: "The Amp Factory", gain: 2.8, ampVol: 0.1, rigVol: 0.0, bass: 0.5, mid: 0.7, treb: 0.8, pres: 0.5, def: 8.5, clar: 7.8 },
  { num: 14, name: "Dumble ODS Sing Lead", amp: "Dumble Overdrive S", cab: "1x12 EVM-12L", author: "The Amp Factory", gain: 7.2, ampVol: 1.0, rigVol: 0.0, bass: 0.3, mid: 1.5, treb: 0.4, pres: 0.4, def: 8.0, clar: 7.0 },
  { num: 15, name: "Trainwreck Express", amp: "Trainwreck Express", cab: "4x12 Greenback G12M", author: "MBritt", gain: 6.5, ampVol: 0.3, rigVol: 0.0, bass: 0.2, mid: 1.1, treb: 1.0, pres: 0.8, def: 7.9, clar: 7.5 },

  // Bank 4: Modern High Gain & Lead
  { num: 16, name: "Bogner Shiva Clean", amp: "Bogner Shiva 80", cab: "2x12 Bogner Custom", author: "Till Schleicher", gain: 2.6, ampVol: 0.0, rigVol: 0.0, bass: 0.4, mid: 0.0, treb: 0.7, pres: 0.6, def: 8.1, clar: 7.6 },
  { num: 17, name: "Bogner Ecstasy Blue", amp: "Bogner Ecstasy", cab: "4x12 V30 Slanted", author: "Bert Meulendijk", gain: 5.8, ampVol: 0.4, rigVol: 0.0, bass: 0.5, mid: 0.9, treb: 0.6, pres: 0.5, def: 7.7, clar: 7.2 },
  { num: 18, name: "Friedman BE100 HBE", amp: "Friedman BE-100", cab: "4x12 Friedman V30", author: "Tone Junkie", gain: 8.4, ampVol: 0.5, rigVol: 0.0, bass: 0.8, mid: 0.6, treb: 0.9, pres: 0.8, def: 7.6, clar: 7.0 },
  { num: 19, name: "Mesa Dual Recto Red", amp: "Mesa Dual Rectifier", cab: "4x12 Mesa Oversized", author: "Guido Bungenstock", gain: 8.9, ampVol: 0.2, rigVol: 0.0, bass: 1.2, mid: -0.4, treb: 0.8, pres: 1.1, def: 7.0, clar: 6.8 },
  { num: 20, name: "Soldano SLO100 Lead", amp: "Soldano SLO-100", cab: "4x12 Soldano Eminence", author: "MBritt", gain: 8.6, ampVol: 0.8, rigVol: 0.0, bass: 0.6, mid: 1.2, treb: 0.7, pres: 0.9, def: 8.0, clar: 7.6 },

  // Bank 5: Acoustic & Jazz & Clean Standards
  { num: 21, name: "Kemper Acoustic Body", amp: "Acoustic Preamp", cab: "Studio Direct", author: "Kemper Official", gain: 1.0, ampVol: 0.0, rigVol: 0.0, bass: 0.0, mid: 0.0, treb: 0.5, pres: 0.4, def: 9.0, clar: 9.0 },
  { num: 22, name: "Roland JC120 Chorus", amp: "Roland Jazz Chorus", cab: "2x12 Silver Cone", author: "Kemper Official", gain: 1.8, ampVol: 0.0, rigVol: 0.0, bass: 0.2, mid: -0.2, treb: 1.1, pres: 0.9, def: 8.8, clar: 8.5 },
  { num: 23, name: "Fender Twin Reverb", amp: "Fender '65 Twin", cab: "2x12 Jensen C12K", author: "Michael Britt", gain: 2.2, ampVol: 0.1, rigVol: 0.0, bass: 0.6, mid: 0.0, treb: 1.0, pres: 0.8, def: 8.7, clar: 8.2 },
  { num: 24, name: "Hiwatt DR103 Gilmour", amp: "Hiwatt Custom 100", cab: "4x12 Fane Crescendo", author: "Gilmourish", gain: 3.5, ampVol: 0.4, rigVol: 0.0, bass: 0.8, mid: 0.4, treb: 0.9, pres: 1.0, def: 8.6, clar: 8.1 },
  { num: 25, name: "Silvertone 1484 Twin", amp: "Silvertone 1484", cab: "2x12 Jensen C12Q", author: "Tone Junkie", gain: 4.8, ampVol: 0.0, rigVol: 0.0, bass: 0.3, mid: 1.0, treb: 0.5, pres: 0.3, def: 7.1, clar: 6.2 },

  // Bank 6 to 10: Mixed Essentials & Stages
  { num: 26, name: "Supro Thunderbolt '64", amp: "Supro Thunderbolt", cab: "1x15 Jensen Cones", author: "Tone Junkie", gain: 5.2, ampVol: 0.0, rigVol: 0.0, bass: 0.5, mid: 0.8, treb: 0.4, pres: 0.2, def: 7.2, clar: 6.3 },
  { num: 27, name: "Magnatone Panoramic", amp: "Magnatone 260", cab: "2x12 Oxford Spec", author: "MBritt", gain: 3.7, ampVol: 0.2, rigVol: 0.0, bass: 0.2, mid: 0.5, treb: 0.7, pres: 0.5, def: 8.0, clar: 7.3 },
  { num: 28, name: "Morgan AC20 Deluxe", amp: "Morgan AC20", cab: "1x12 Creamback", author: "Tone Junkie", gain: 4.3, ampVol: 0.2, rigVol: 0.0, bass: 0.1, mid: 0.6, treb: 0.9, pres: 0.7, def: 8.2, clar: 7.7 },
  { num: 29, name: "Dr Z Maz 18 Jr", amp: "Dr Z Maz 18", cab: "1x12 Celestion G12H", author: "MBritt", gain: 5.0, ampVol: 0.3, rigVol: 0.0, bass: 0.3, mid: 0.7, treb: 0.8, pres: 0.6, def: 8.1, clar: 7.4 },
  { num: 30, name: "Dr Z Carmen Ghia", amp: "Dr Z Carmen Ghia", cab: "1x12 Blue Alnico", author: "Tone Junkie", gain: 5.9, ampVol: 0.4, rigVol: 0.0, bass: 0.4, mid: 1.1, treb: 0.6, pres: 0.5, def: 7.8, clar: 7.1 },

  { num: 31, name: "Peavey 5150 Block Lead", amp: "Peavey 5150", cab: "4x12 Sheffield 1200", author: "Laspy", gain: 8.7, ampVol: 0.0, rigVol: 0.0, bass: 1.0, mid: -0.2, treb: 0.8, pres: 1.0, def: 7.4, clar: 7.0 },
  { num: 32, name: "EVH 5150 III Blue Ch", amp: "EVH 5150 III 50W", cab: "2x12 EVH Celestion", author: "Till Schleicher", gain: 7.9, ampVol: 0.2, rigVol: 0.0, bass: 0.7, mid: 0.5, treb: 0.7, pres: 0.8, def: 7.8, clar: 7.3 },
  { num: 33, name: "Diezel VH4 Channel 3", amp: "Diezel VH4", cab: "4x12 Diezel V30", author: "RigExchange", gain: 9.1, ampVol: 0.4, rigVol: 0.0, bass: 0.9, mid: 0.4, treb: 0.8, pres: 0.9, def: 7.9, clar: 7.5 },
  { num: 34, name: "ENGL Powerball Lead", amp: "ENGL Powerball II", cab: "4x12 ENGL Pro", author: "RigExchange", gain: 9.3, ampVol: 0.3, rigVol: 0.0, bass: 1.1, mid: -0.1, treb: 0.9, pres: 1.2, def: 7.5, clar: 7.2 },
  { num: 35, name: "Orange Rockerverb 50", amp: "Orange Rockerverb", cab: "2x12 Orange PPC", author: "Michael Britt", gain: 6.7, ampVol: 0.1, rigVol: 0.0, bass: 0.7, mid: 1.0, treb: 0.4, pres: 0.4, def: 7.4, clar: 6.8 },

  { num: 36, name: "Gibson GA-40 Les Paul", amp: "Gibson GA-40 '59", cab: "1x12 Jensen P12Q", author: "Tone Junkie", gain: 4.6, ampVol: 0.0, rigVol: 0.0, bass: 0.2, mid: 0.9, treb: 0.5, pres: 0.3, def: 7.3, clar: 6.5 },
  { num: 37, name: "Selmer Treble & Bass", amp: "Selmer Treble&Bass", cab: "2x12 Goodman 12", author: "MBritt", gain: 5.1, ampVol: 0.1, rigVol: 0.0, bass: 0.3, mid: 0.8, treb: 0.7, pres: 0.6, def: 7.7, clar: 7.0 },
  { num: 38, name: "Bad Cat Black Cat 30", amp: "Bad Cat Black Cat", cab: "2x12 Bad Cat Cust", author: "Bert Meulendijk", gain: 5.5, ampVol: 0.4, rigVol: 0.0, bass: 0.1, mid: 0.7, treb: 1.1, pres: 0.8, def: 8.3, clar: 7.8 },
  { num: 39, name: "Carr Rambler 1x12", amp: "Carr Rambler", cab: "1x12 Elsinore", author: "Tone Junkie", gain: 3.1, ampVol: 0.2, rigVol: 0.0, bass: 0.4, mid: 0.3, treb: 0.8, pres: 0.6, def: 8.5, clar: 8.0 },
  { num: 40, name: "Swart AST Atomic Space", amp: "Swart Space Tone", cab: "1x12 Mojotone BV", author: "MBritt", gain: 4.9, ampVol: 0.0, rigVol: 0.0, bass: 0.3, mid: 1.1, treb: 0.5, pres: 0.4, def: 7.6, clar: 6.9 },

  { num: 41, name: "Revv Generator 120 Red", amp: "Revv Generator", cab: "4x12 Revv V30", author: "Shawn Tubbs", gain: 8.8, ampVol: 0.5, rigVol: 0.0, bass: 0.8, mid: 0.5, treb: 0.8, pres: 0.9, def: 8.0, clar: 7.6 },
  { num: 42, name: "Revv Generator Purple", amp: "Revv Generator", cab: "4x12 Revv V30", author: "Shawn Tubbs", gain: 7.5, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 0.7, treb: 0.7, pres: 0.8, def: 8.2, clar: 7.8 },
  { num: 43, name: "VHT Pitbull UL100", amp: "VHT Pitbull Ultra", cab: "4x12 VHT P50E", author: "Laspy", gain: 8.5, ampVol: 0.2, rigVol: 0.0, bass: 0.7, mid: 0.6, treb: 0.9, pres: 1.0, def: 8.1, clar: 7.7 },
  { num: 44, name: "Mesa LoneStar Clean", amp: "Mesa Lone Star", cab: "2x12 Mesa C90", author: "MBritt", gain: 2.7, ampVol: 0.0, rigVol: 0.0, bass: 0.5, mid: 0.2, treb: 0.7, pres: 0.6, def: 8.4, clar: 7.9 },
  { num: 45, name: "Mesa Mark V Lead", amp: "Mesa Mark V IIC+", cab: "1x12 Mesa C90", author: "Guido Bungenstock", gain: 8.2, ampVol: 0.8, rigVol: 0.0, bass: 0.3, mid: 1.4, treb: 0.6, pres: 0.7, def: 8.0, clar: 7.4 },

  { num: 46, name: "Marshall 1959HW Plexi", amp: "Marshall 1959HW", cab: "4x12 Celestion H30", author: "Michael Britt", gain: 5.7, ampVol: 0.3, rigVol: 0.0, bass: 0.5, mid: 1.3, treb: 0.7, pres: 0.8, def: 7.7, clar: 7.0 },
  { num: 47, name: "Marshall Silver Jubilee", amp: "Marshall 2555 Jubilee", cab: "4x12 V30 Marshall", author: "Till Schleicher", gain: 7.1, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 0.9, treb: 0.8, pres: 0.7, def: 7.9, clar: 7.3 },
  { num: 48, name: "Matchless Chieftain", amp: "Matchless Chieftain", cab: "2x12 Celestion Sig", author: "Tone Junkie", gain: 4.7, ampVol: 0.2, rigVol: 0.0, bass: 0.2, mid: 0.8, treb: 0.9, pres: 0.7, def: 8.1, clar: 7.5 },
  { num: 49, name: "Fender Bassman '59", amp: "Fender 5F6-A Bassman", cab: "4x10 Jensen P10R", author: "Michael Britt", gain: 4.4, ampVol: 0.0, rigVol: 0.0, bass: 0.9, mid: 0.6, treb: 0.6, pres: 0.5, def: 7.6, clar: 6.8 },
  { num: 50, name: "Bogner Goldfinger 45", amp: "Bogner Goldfinger", cab: "2x12 Celestion G12M", author: "Bert Meulendijk", gain: 6.1, ampVol: 0.3, rigVol: 0.0, bass: 0.4, mid: 0.9, treb: 0.8, pres: 0.7, def: 8.0, clar: 7.4 },

  // Bank 11: Vox & British Chime (AC15 / AC30 Variants)
  { num: 51, name: "AC15 Heritage TB", amp: "Vox AC15 Heritage", cab: "1x12 Celestion Blue", author: "Michael Britt", gain: 3.4, ampVol: 0.1, rigVol: 0.0, bass: -0.1, mid: 0.3, treb: 1.2, pres: 0.9, def: 8.3, clar: 7.8 },
  { num: 52, name: "AC30 Normal Ch Jump", amp: "Vox AC30 TopBoost", cab: "2x12 Silver Bell", author: "Tone Junkie", gain: 4.1, ampVol: 0.2, rigVol: 0.0, bass: 0.3, mid: 0.6, treb: 0.8, pres: 0.7, def: 8.0, clar: 7.2 },
  { num: 53, name: "AC10 Custom Edge", amp: "Vox AC10 Custom", cab: "1x10 Celestion VX", author: "Till Schleicher", gain: 4.8, ampVol: 0.0, rigVol: 0.0, bass: 0.1, mid: 0.7, treb: 1.0, pres: 0.6, def: 7.9, clar: 7.4 },
  { num: 54, name: "Matchless Lightning", amp: "Matchless Lightning", cab: "1x12 Custom G12M", author: "Bert Meulendijk", gain: 5.2, ampVol: 0.3, rigVol: 0.0, bass: 0.0, mid: 0.8, treb: 1.1, pres: 0.8, def: 8.4, clar: 7.9 },
  { num: 55, name: "Bruno Underground 30", amp: "Bruno Underground", cab: "2x12 Celestion G12H", author: "Mattfig", gain: 6.0, ampVol: 0.4, rigVol: 0.0, bass: 0.2, mid: 1.0, treb: 0.9, pres: 0.7, def: 8.1, clar: 7.6 },

  // Bank 12: Classic Tweed & Brownface Standards
  { num: 56, name: "Tweed Deluxe 5E3 Mild", amp: "Fender 5E3 Deluxe", cab: "1x12 Jensen P12R", author: "Tone Junkie", gain: 3.6, ampVol: 0.0, rigVol: 0.0, bass: 0.3, mid: 0.8, treb: 0.4, pres: 0.2, def: 7.1, clar: 6.4 },
  { num: 57, name: "Tweed Deluxe Cranked", amp: "Fender 5E3 Deluxe", cab: "1x12 Jensen P12R", author: "Tone Junkie", gain: 6.4, ampVol: 0.3, rigVol: 0.0, bass: 0.5, mid: 1.2, treb: 0.6, pres: 0.4, def: 6.9, clar: 6.0 },
  { num: 58, name: "Princeton '64 Reverb", amp: "Fender '64 Princeton", cab: "1x10 Jensen C10R", author: "Michael Britt", gain: 2.5, ampVol: 0.2, rigVol: 0.0, bass: 0.4, mid: -0.1, treb: 0.9, pres: 0.6, def: 8.5, clar: 8.1 },
  { num: 59, name: "Super Reverb '65 SR", amp: "Fender '65 Super Rev", cab: "4x10 CTS Alnico", author: "Tone Junkie", gain: 3.3, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 0.2, treb: 1.1, pres: 0.8, def: 8.6, clar: 8.2 },
  { num: 60, name: "Tweed Bandmaster 5F7", amp: "Fender Bandmaster", cab: "3x10 Jensen P10R", author: "Michael Britt", gain: 4.7, ampVol: 0.2, rigVol: 0.0, bass: 0.4, mid: 0.9, treb: 0.7, pres: 0.5, def: 7.8, clar: 7.1 },

  // Bank 13: Marshall JMP & Vintage Plexi
  { num: 61, name: "JTM45 Bluesbreaker", amp: "Marshall JTM45", cab: "2x12 Celestion T652", author: "Michael Britt", gain: 4.2, ampVol: 0.1, rigVol: 0.0, bass: 0.7, mid: 0.8, treb: 0.6, pres: 0.5, def: 7.8, clar: 7.3 },
  { num: 62, name: "JMP 50 1987 Plexi", amp: "Marshall JMP 50W", cab: "4x12 Greenback 25", author: "Till Schleicher", gain: 5.9, ampVol: 0.3, rigVol: 0.0, bass: 0.5, mid: 1.1, treb: 0.8, pres: 0.7, def: 7.6, clar: 7.0 },
  { num: 63, name: "Super Bass 100 Lead", amp: "Marshall Super Bass", cab: "4x12 G12H-30 55Hz", author: "Tone Junkie", gain: 6.3, ampVol: 0.4, rigVol: 0.0, bass: 0.9, mid: 1.3, treb: 0.5, pres: 0.6, def: 7.5, clar: 6.8 },
  { num: 64, name: "Marshall Major 200", amp: "Marshall Major 200", cab: "4x12 Fane Crescendo", author: "Mattfig", gain: 5.4, ampVol: 0.5, rigVol: 0.0, bass: 0.8, mid: 0.9, treb: 0.7, pres: 0.8, def: 8.0, clar: 7.5 },
  { num: 65, name: "Marshall 2061X 20W", amp: "Marshall 2061X", cab: "2x12 G12H Anniversary", author: "Tone Junkie", gain: 5.8, ampVol: 0.2, rigVol: 0.0, bass: 0.4, mid: 1.0, treb: 0.8, pres: 0.7, def: 7.7, clar: 7.1 },

  // Bank 14: Modern High Gain - EVH & Peavey
  { num: 66, name: "EVH 5150 III Red Ch", amp: "EVH 5150 III 100S", cab: "4x12 EVH Celestion", author: "Till Schleicher", gain: 8.9, ampVol: 0.4, rigVol: 0.0, bass: 0.8, mid: 0.6, treb: 0.8, pres: 0.9, def: 7.9, clar: 7.4 },
  { num: 67, name: "Peavey 6505+ Lead", amp: "Peavey 6505 Plus", cab: "4x12 Sheffield 1200", author: "Laspy", gain: 9.0, ampVol: 0.2, rigVol: 0.0, bass: 1.0, mid: 0.1, treb: 0.7, pres: 1.1, def: 7.5, clar: 7.0 },
  { num: 68, name: "5150 Stealth HighGain", amp: "EVH 5150 Stealth", cab: "4x12 Celestion V30", author: "Shawn Tubbs", gain: 9.4, ampVol: 0.3, rigVol: 0.0, bass: 0.9, mid: 0.5, treb: 0.9, pres: 1.0, def: 8.1, clar: 7.6 },
  { num: 69, name: "Peavey Invective 120", amp: "Peavey Invective", cab: "4x12 Invective V30", author: "RigExchange", gain: 8.7, ampVol: 0.3, rigVol: 0.0, bass: 0.7, mid: 0.7, treb: 0.8, pres: 0.8, def: 8.2, clar: 7.7 },
  { num: 70, name: "JSX 120 Ultra Ch", amp: "Peavey JSX 120", cab: "4x12 Custom G12K", author: "Guido Bungenstock", gain: 8.5, ampVol: 0.4, rigVol: 0.0, bass: 0.8, mid: 0.8, treb: 0.6, pres: 0.7, def: 7.8, clar: 7.2 },

  // Bank 15: Modern High Gain - Mesa & Engl
  { num: 71, name: "Mesa Dual Recto Multi", amp: "Mesa Dual Rectifier", cab: "4x12 Recto Trad", author: "Till Schleicher", gain: 8.6, ampVol: 0.1, rigVol: 0.0, bass: 1.1, mid: -0.1, treb: 0.8, pres: 1.0, def: 7.3, clar: 6.9 },
  { num: 72, name: "Mesa Triple Crown TC50", amp: "Mesa Triple Crown", cab: "2x12 Mesa V30", author: "Michael Britt", gain: 7.8, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 0.8, treb: 0.7, pres: 0.8, def: 8.0, clar: 7.5 },
  { num: 73, name: "Engl Savage 120 Ch4", amp: "Engl Savage 120", cab: "4x12 Engl Standard", author: "Bert Meulendijk", gain: 9.2, ampVol: 0.3, rigVol: 0.0, bass: 0.9, mid: 0.3, treb: 0.9, pres: 1.1, def: 7.8, clar: 7.3 },
  { num: 74, name: "Engl Fireball 100", amp: "Engl Fireball 100", cab: "4x12 Engl Pro V30", author: "RigExchange", gain: 8.8, ampVol: 0.2, rigVol: 0.0, bass: 1.0, mid: 0.2, treb: 0.8, pres: 1.0, def: 7.7, clar: 7.2 },
  { num: 75, name: "Mesa Nomad 55 Lead", amp: "Mesa Nomad 55", cab: "2x12 Black Shadow", author: "Tone Junkie", gain: 7.6, ampVol: 0.2, rigVol: 0.0, bass: 0.5, mid: 0.9, treb: 0.6, pres: 0.6, def: 7.9, clar: 7.3 },

  // Bank 16: Boutique High Gain - Friedman & Soldano
  { num: 76, name: "Friedman Butterslax", amp: "Friedman Butterslax", cab: "4x12 Friedman V30", author: "Shawn Tubbs", gain: 9.3, ampVol: 0.5, rigVol: 0.0, bass: 0.9, mid: 0.7, treb: 0.8, pres: 0.9, def: 8.2, clar: 7.7 },
  { num: 77, name: "Friedman Smallbox 50", amp: "Friedman Small Box", cab: "2x12 Creamback 65", author: "Michael Britt", gain: 6.8, ampVol: 0.3, rigVol: 0.0, bass: 0.4, mid: 1.0, treb: 0.8, pres: 0.7, def: 8.3, clar: 7.8 },
  { num: 78, name: "Soldano Hot Rod 50", amp: "Soldano Hot Rod 50", cab: "4x12 Soldano Eminence", author: "Tone Junkie", gain: 7.9, ampVol: 0.4, rigVol: 0.0, bass: 0.6, mid: 1.1, treb: 0.7, pres: 0.8, def: 8.0, clar: 7.5 },
  { num: 79, name: "Soldano Astro 20 OD", amp: "Soldano Astro-20", cab: "1x12 Celestion V30", author: "Till Schleicher", gain: 7.2, ampVol: 0.2, rigVol: 0.0, bass: 0.5, mid: 0.9, treb: 0.8, pres: 0.7, def: 8.1, clar: 7.6 },
  { num: 80, name: "Cameron CCV100 Lead", amp: "Cameron CCV-100", cab: "4x12 Marshall V30", author: "Laspy", gain: 8.9, ampVol: 0.6, rigVol: 0.0, bass: 0.7, mid: 1.2, treb: 0.7, pres: 0.9, def: 8.0, clar: 7.4 },

  // Bank 17: Boutique Clean & Edge
  { num: 81, name: "Two Rock Studio Pro", amp: "Two-Rock Studio Pro", cab: "1x12 TR Signature", author: "Mattfig", gain: 2.3, ampVol: 0.1, rigVol: 0.0, bass: 0.5, mid: 0.1, treb: 0.9, pres: 0.7, def: 8.7, clar: 8.3 },
  { num: 82, name: "Morgan SW50 Clean", amp: "Morgan SW50R", cab: "1x12 Celestion Gold", author: "Tone Junkie", gain: 2.7, ampVol: 0.3, rigVol: 0.0, bass: 0.4, mid: 0.4, treb: 1.0, pres: 0.8, def: 8.6, clar: 8.1 },
  { num: 83, name: "Carol-Ann Tucana 3", amp: "Carol-Ann Tucana", cab: "2x12 EVM / Creamback", author: "Bert Meulendijk", gain: 5.7, ampVol: 0.4, rigVol: 0.0, bass: 0.3, mid: 0.9, treb: 0.7, pres: 0.6, def: 8.3, clar: 7.8 },
  { num: 84, name: "Victoria 20112 Deluxe", amp: "Victoria 20112", cab: "1x12 Eminence Legend", author: "Michael Britt", gain: 4.4, ampVol: 0.0, rigVol: 0.0, bass: 0.2, mid: 0.8, treb: 0.5, pres: 0.3, def: 7.5, clar: 6.8 },
  { num: 85, name: "Tone King Imperial MK2", amp: "Tone King Imperial", cab: "1x12 Custom 1660", author: "Tone Junkie", gain: 3.5, ampVol: 0.2, rigVol: 0.0, bass: 0.3, mid: 0.5, treb: 0.9, pres: 0.6, def: 8.4, clar: 7.9 },

  // Bank 18: Orange & Laney British Vintage
  { num: 86, name: "Orange Tiny Terror", amp: "Orange Tiny Terror", cab: "1x12 Orange PPC112", author: "Michael Britt", gain: 5.5, ampVol: 0.1, rigVol: 0.0, bass: 0.4, mid: 0.9, treb: 0.6, pres: 0.5, def: 7.6, clar: 7.0 },
  { num: 87, name: "Orange OR50 Vintage", amp: "Orange OR50", cab: "4x12 Orange PPC412", author: "Tone Junkie", gain: 6.6, ampVol: 0.3, rigVol: 0.0, bass: 0.8, mid: 1.1, treb: 0.5, pres: 0.5, def: 7.5, clar: 6.9 },
  { num: 88, name: "Laney GH100L Crunch", amp: "Laney GH100L", cab: "4x12 Laney HH", author: "Till Schleicher", gain: 6.9, ampVol: 0.2, rigVol: 0.0, bass: 0.6, mid: 0.8, treb: 0.8, pres: 0.9, def: 7.8, clar: 7.2 },
  { num: 89, name: "Laney Supergroup '69", amp: "Laney Supergroup", cab: "4x12 Goodmans 12", author: "Tone Junkie", gain: 6.1, ampVol: 0.4, rigVol: 0.0, bass: 0.7, mid: 1.3, treb: 0.6, pres: 0.7, def: 7.6, clar: 7.1 },
  { num: 90, name: "Matamp GT120 Doom", amp: "Matamp GT120", cab: "4x12 Matamp V30", author: "Mattfig", gain: 7.5, ampVol: 0.5, rigVol: 0.0, bass: 1.3, mid: 1.4, treb: 0.3, pres: 0.4, def: 7.0, clar: 6.3 },

  // Bank 19: Bass & Low End Standards
  { num: 91, name: "Ampeg SVT Classic Bass", amp: "Ampeg SVT-CL", cab: "8x10 SVT-810E", author: "Kemper Official", gain: 3.2, ampVol: 0.0, rigVol: 0.0, bass: 1.2, mid: 0.4, treb: 0.3, pres: 0.4, def: 8.5, clar: 8.0 },
  { num: 92, name: "GK 800RB Punch Bass", amp: "Gallien-Krueger 800", cab: "4x10 GK Neo", author: "Kemper Official", gain: 3.8, ampVol: 0.2, rigVol: 0.0, bass: 0.9, mid: 0.7, treb: 0.8, pres: 0.6, def: 8.8, clar: 8.4 },
  { num: 93, name: "Darkglass Microtubes", amp: "Darkglass M900", cab: "4x10 Darkglass Neod", author: "RigExchange", gain: 6.8, ampVol: 0.4, rigVol: 0.0, bass: 1.0, mid: 0.5, treb: 0.7, pres: 0.8, def: 8.4, clar: 8.0 },
  { num: 94, name: "Fender Bassman 100", amp: "Fender Bassman 100", cab: "2x15 JBL D140F", author: "Michael Britt", gain: 4.1, ampVol: 0.1, rigVol: 0.0, bass: 1.1, mid: 0.5, treb: 0.4, pres: 0.3, def: 8.1, clar: 7.5 },
  { num: 95, name: "Aguilar DB751 Warm", amp: "Aguilar DB751", cab: "4x10 Aguilar DB410", author: "Kemper Official", gain: 2.9, ampVol: 0.2, rigVol: 0.0, bass: 1.0, mid: 0.3, treb: 0.5, pres: 0.5, def: 8.9, clar: 8.5 },

  // Bank 20: Acoustic, Synth & Ambient Cloud
  { num: 96, name: "Piezo Acoustic Dread", amp: "Acoustic D-Preamp", cab: "Direct Studio DI", author: "Kemper Official", gain: 1.2, ampVol: 0.0, rigVol: 0.0, bass: 0.2, mid: -0.3, treb: 0.7, pres: 0.6, def: 9.1, clar: 9.0 },
  { num: 97, name: "Nylon String Warmth", amp: "Acoustic Warm Pre", cab: "Direct Studio DI", author: "Kemper Official", gain: 1.4, ampVol: 0.1, rigVol: 0.0, bass: 0.4, mid: -0.1, treb: 0.4, pres: 0.3, def: 9.0, clar: 8.8 },
  { num: 98, name: "12-String Shimmer", amp: "Chime Preamp", cab: "Direct Studio DI", author: "Tone Junkie", gain: 2.0, ampVol: 0.3, rigVol: 0.0, bass: 0.1, mid: 0.2, treb: 1.2, pres: 1.0, def: 9.2, clar: 8.9 },
  { num: 99, name: "Space Synth OctaPad", amp: "Kemper Synth Filter", cab: "Full Range Flat", author: "Kemper Official", gain: 3.5, ampVol: 0.2, rigVol: 0.0, bass: 0.6, mid: 0.4, treb: 0.8, pres: 0.8, def: 8.5, clar: 8.2 },
  { num: 100, name: "Ambient Cloud Reverb", amp: "Ambient Dream Amp", cab: "Stereo Studio Wide", author: "Bert Meulendijk", gain: 2.8, ampVol: 0.5, rigVol: 0.0, bass: 0.3, mid: 0.2, treb: 0.9, pres: 0.9, def: 8.8, clar: 8.6 }
];

// ── DOM Element Cache ────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ── Initialization ───────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  if (typeof nw !== 'undefined' && $('btnCloseApp')) {
    $('btnCloseApp').style.display = 'inline-flex';
  }
  loadSavedPresets();
  loadRigPlayerConfig();
  loadSetlistTabData();
  updateScreenInfoMetric();
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('resize', updateScreenInfoMetric);
  }
  if (typeof document.addEventListener === 'function') {
    document.addEventListener('fullscreenchange', syncFullScreenButton);
  }

  // Restore saved tab or default to 'preset-list'
  let savedTab = 'preset-list';
  try {
    savedTab = localStorage.getItem('kemper_active_tab') || 'preset-list';
  } catch (e) { }
  switchMainTab(savedTab);

  // Sync active rig badge
  const initialPreset = state.presets[state.selectedPresetNumber || 1];
  if (initialPreset && $('tabBadgeActiveRig')) {
    $('tabBadgeActiveRig').textContent = initialPreset.name || `Preset #${initialPreset.num}`;
  }

  initMidiIfPossible();
});

function loadSavedPresets() {
  try {
    const saved = localStorage.getItem('kemper_player_presets');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.presets) && parsed.presets.length > 0) {
        state.presets = parsed.presets;
        // Ensure default presets up to DEFAULT_PRESETS length are populated if not yet in cache
        DEFAULT_PRESETS.forEach(p => {
          if (!state.presets[p.num]) {
            state.presets[p.num] = p;
          }
        });
        state.lastScanTimestamp = parsed.timestamp || null;
        if (parsed.selectedPresetNumber) {
          state.selectedPresetNumber = parsed.selectedPresetNumber;
          state.activePresetNumber = parsed.selectedPresetNumber;
        }
        state.presets.forEach(p => { if (p) ensurePresetEffects(p); });
        savePresets();
        updateMetrics();
        addDiag('SYS', `Loaded ${state.presets.filter(Boolean).length} cached presets from previous session.`);
        return;
      }
    }
  } catch (err) {
    console.warn('Failed to load cached presets:', err);
  }

  // Pre-load default presets with Kemper effects on first run
  DEFAULT_PRESETS.forEach(p => {
    ensurePresetEffects(p);
    state.presets[p.num] = p;
  });
  state.selectedPresetNumber = 1;
  updateMetrics();
  addDiag('SYS', 'Initialized Kemper Player presets with standard color-coded effect stomps.');
}

function savePresets() {
  try {
    const data = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      device: 'Kemper Profiler Player',
      selectedPresetNumber: state.selectedPresetNumber || 1,
      presets: state.presets
    };
    localStorage.setItem('kemper_player_presets', JSON.stringify(data));
  } catch (err) {
    console.warn('Could not save to localStorage:', err);
  }
}

// ── Web MIDI API Connection ──────────────────────────────────────────────────
function isProfilerPort(port) {
  return !!(port && port.name && /profiler|kemper/i.test(port.name));
}

async function initMidiIfPossible() {
  if (!navigator.requestMIDIAccess) {
    $('connStatusText').textContent = 'Web MIDI unsupported';
    if ($('topLed')) $('topLed').className = 'kemper-logo-led error';
    return;
  }
  // Automatically connect to MIDI on startup (try SysEx, fallback to standard MIDI)
  try {
    state.midiAccess = await navigator.requestMIDIAccess({ sysex: true });
    state.midiAccess.onstatechange = populateMidiPorts;
    populateMidiPorts();
    addDiag('SYS', 'Auto-connected to Web MIDI (SysEx) on startup.');
  } catch (err) {
    try {
      state.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      state.midiAccess.onstatechange = populateMidiPorts;
      populateMidiPorts();
      addDiag('SYS', 'Auto-connected to Web MIDI (standard CC/PC) on startup.');
    } catch (err2) {
      // Fallback: if browser requires initial user gesture, auto-connect on first click/key
      $('connStatusText').textContent = 'Click anywhere to connect MIDI';
      const autoConnectOnInteraction = async () => {
        window.removeEventListener('click', autoConnectOnInteraction);
        window.removeEventListener('keydown', autoConnectOnInteraction);
        if (!state.midiAccess) {
          await toggleMidiConnection();
        }
      };
      window.addEventListener('click', autoConnectOnInteraction, { once: true });
      window.addEventListener('keydown', autoConnectOnInteraction, { once: true });
    }
  }
}

async function toggleMidiConnection() {
  if (!navigator.requestMIDIAccess) {
    alert('Web MIDI is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera on desktop.');
    return;
  }

  try {
    $('connStatusText').textContent = 'Scanning MIDI...';
    state.midiAccess = await navigator.requestMIDIAccess({ sysex: true });
    state.midiAccess.onstatechange = populateMidiPorts;
    populateMidiPorts();
    addDiag('SYS', 'Web MIDI Sysex access granted successfully.');
  } catch (err) {
    // Fallback without SysEx if browser disallowed sysex
    try {
      state.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      state.midiAccess.onstatechange = populateMidiPorts;
      populateMidiPorts();
      addDiag('SYS', 'Web MIDI standard CC access granted.');
    } catch (err2) {
      $('connStatusText').textContent = 'Access Denied';
      if ($('topLed')) $('topLed').className = 'kemper-logo-led error';
      addDiag('SYS', `MIDI Access Error: ${err.message}. Ensure page is served via http://localhost or HTTPS.`);
      alert(`MIDI Access Denied:\n${err.message}\n\nTip: Web MIDI requires http://localhost (via http-server) or HTTPS.`);
    }
  }
}

function populateMidiPorts() {
  if (!state.midiAccess) return;

  const inSel = $('selMidiIn');
  const outSel = $('selMidiOut');
  const savedIn = localStorage.getItem('kemper_selected_in_port');
  const savedOut = localStorage.getItem('kemper_selected_out_port');
  const prevIn = inSel.value || savedIn;
  const prevOut = outSel.value || savedOut;

  inSel.innerHTML = '<option value="">(Select MIDI Input)</option>';
  outSel.innerHTML = '<option value="">(Select MIDI Output)</option>';

  const inputs = Array.from(state.midiAccess.inputs.values());
  const outputs = Array.from(state.midiAccess.outputs.values());

  let kemperInFound = null;
  let kemperOutFound = null;

  inputs.forEach(p => {
    const isKemper = isProfilerPort(p);
    if (isKemper && !kemperInFound) kemperInFound = p.id;
    inSel.add(new Option(p.name + (isKemper ? ' ★' : ''), p.id));
  });

  outputs.forEach(p => {
    const isKemper = isProfilerPort(p);
    if (isKemper && !kemperOutFound) kemperOutFound = p.id;
    outSel.add(new Option(p.name + (isKemper ? ' ★' : ''), p.id));
  });

  // Auto-select ONLY if a Profiler port is available:
  const prevInPort = inputs.find(p => p.id === prevIn);
  if (prevInPort && isProfilerPort(prevInPort)) {
    inSel.value = prevIn;
  } else if (kemperInFound) {
    inSel.value = kemperInFound;
  } else {
    inSel.value = '';
  }

  const prevOutPort = outputs.find(p => p.id === prevOut);
  if (prevOutPort && isProfilerPort(prevOutPort)) {
    outSel.value = prevOut;
  } else if (kemperOutFound) {
    outSel.value = kemperOutFound;
  } else {
    outSel.value = '';
  }

  bindPorts();
}

function bindPorts() {
  if (!state.midiAccess) return;

  if (state.inPort) state.inPort.onmidimessage = null;

  state.inPort = state.midiAccess.inputs.get($('selMidiIn').value) || null;
  state.outPort = state.midiAccess.outputs.get($('selMidiOut').value) || null;

  if (state.inPort) {
    state.inPort.onmidimessage = onIncomingMidiMessage;
    if (isProfilerPort(state.inPort)) {
      try { localStorage.setItem('kemper_selected_in_port', state.inPort.id); } catch (e) { }
    }
  } else {
    try { localStorage.removeItem('kemper_selected_in_port'); } catch (e) { }
  }

  if (state.outPort) {
    if (isProfilerPort(state.outPort)) {
      try { localStorage.setItem('kemper_selected_out_port', state.outPort.id); } catch (e) { }
    }
  } else {
    try { localStorage.removeItem('kemper_selected_out_port'); } catch (e) { }
  }

  const hasProfilerIn = isProfilerPort(state.inPort);
  const hasProfilerOut = isProfilerPort(state.outPort);

  if (hasProfilerIn && hasProfilerOut) {
    $('connStatusText').textContent = 'Online → ' + (state.outPort.name || 'Profiler');
    if ($('topLed')) $('topLed').className = 'kemper-logo-led online';
    $('btnMidiConnect').textContent = 'Profiler Connected';
    $('btnMidiConnect').classList.remove('btn-primary');
    addDiag('SYS', `Profiler connected. In: ${state.inPort.name} | Out: ${state.outPort.name}`);
    startTunerPolling();
  } else if (hasProfilerOut) {
    $('connStatusText').textContent = 'TX Ready → ' + (state.outPort.name || 'Profiler');
    if ($('topLed')) $('topLed').className = 'kemper-logo-led online';
    $('btnMidiConnect').textContent = 'Profiler Connected (TX)';
    $('btnMidiConnect').classList.remove('btn-primary');
    addDiag('SYS', `Profiler output connected: ${state.outPort.name}`);
  } else if (state.outPort && state.inPort) {
    $('connStatusText').textContent = 'Connected → ' + state.outPort.name;
    if ($('topLed')) $('topLed').className = 'kemper-logo-led online';
    $('btnMidiConnect').textContent = 'MIDI Connected';
    $('btnMidiConnect').classList.remove('btn-primary');
    addDiag('SYS', `Manual MIDI ports bound. In: ${state.inPort.name} | Out: ${state.outPort.name}`);
    startTunerPolling();
  } else {
    const inputs = Array.from(state.midiAccess.inputs.values());
    const outputs = Array.from(state.midiAccess.outputs.values());
    const profilerAvailable = inputs.some(isProfilerPort) || outputs.some(isProfilerPort);

    if (profilerAvailable) {
      $('connStatusText').textContent = 'Select Profiler Port';
    } else {
      $('connStatusText').textContent = 'No Profiler Found';
    }
    if ($('topLed')) $('topLed').className = 'kemper-logo-led';
    $('btnMidiConnect').textContent = 'Connect MIDI';
    $('btnMidiConnect').classList.add('btn-primary');
  }

  bindPedalInputPorts();
}

function bindPedalInputPorts() {
  if (!state.midiAccess) return;

  if (Array.isArray(state.pedalInPorts)) {
    state.pedalInPorts.forEach(p => {
      if (p && p !== state.inPort) p.onmidimessage = null;
    });
  }
  state.pedalInPorts = [];

  const allInputs = Array.from(state.midiAccess.inputs.values());
  const pedalInputs = allInputs.filter(input => {
    if (!input || (state.inPort && input.id === state.inPort.id)) return false;
    const name = (input.name || '').toLowerCase();
    return MIDI_PEDAL_INPUT_NAMES.some(target => name.includes(target.toLowerCase()));
  });

  pedalInputs.forEach(input => {
    input.onmidimessage = (evt) => onIncomingPedalMidiMessage(evt, input.name);
    state.pedalInPorts.push(input);
    addDiag('SYS', `MIDI Pedal attached: ${input.name}`);
  });

  const ledPedal = $('ledPedal');
  const pedalText = $('pedalStatusText');
  const pedalBadge = $('pedalStatusBadge');
  if (state.pedalInPorts.length > 0) {
    const names = state.pedalInPorts.map(p => p.name);
    if (ledPedal) ledPedal.className = 'led pedal-on';
    if (pedalText) {
      pedalText.textContent = names.length === 1 ? names[0] : `${names[0]} (+${names.length - 1})`;
    }
    if (pedalBadge) pedalBadge.title = `MIDI Pedal connected: ${names.join(', ')}`;
  } else {
    if (ledPedal) ledPedal.className = 'led';
    if (pedalText) pedalText.textContent = 'No Pedal';
    const availNames = allInputs.map(i => i.name).filter(Boolean);
    if (pedalBadge) {
      pedalBadge.title = availNames.length > 0
        ? `No matching MIDI pedal. Available inputs: ${availNames.join(', ')}`
        : 'No MIDI pedal connected';
    }
    if (availNames.length > 0) {
      addDiag('SYS', `No MIDI Pedal matched (${MIDI_PEDAL_INPUT_NAMES.join(', ')}). Available inputs: ${availNames.join(', ')}`);
    }
  }
}

function handlePedalProgramChange(pc) {
  switch (pc) {
    case 0: // BANK-1 => previous song OR previous preset
      if (state.currentMainTab === 'setlist') {
        setlistPrevSong();
      } else {
        selectPreviousPreset();
      }
      return;
    case 1: // BANK-1 => next song OR next preset
      if (state.currentMainTab === 'setlist') {
        setlistNextSong();
      } else {
        selectNextPreset();
      }
      return;
    case 2: // BANK-1 => MODE => toggle between 3. Setlist and 1. Preset List
      if (state.currentMainTab === 'setlist') {
        switchMainTab('preset-list');
      } else {
        switchMainTab('setlist');
      }
      return;
    case 3: // BANK-1 => SOLO => toggle solo rig on/off
      toggleSetlistSolo();
      return;
    case 4: // BANK-2 => Effect Button I
    case 5: // BANK-2 => Effect Button II
    case 6: // BANK-2 => Effect Button III
    case 7: // BANK-2 => Effect Button IIII
    {
      const pNum = state.selectedPresetNumber || 1;
      toggleEffectButton(pNum, pc - 4);
      if (state.currentMainTab === 'setlist') {
        renderSetlistEffectBar(state.presets[pNum]);
      }
      return;
    }
  }
}

function onIncomingPedalMidiMessage(evt, portName = 'MIDI Pedal') {
  const data = evt && evt.data ? Array.from(evt.data) : [];
  if (data.length < 2) return;
  const statusType = data[0] & 0xF0;
  if (statusType === 0xC0) {
    const pc = data[1] & 0x7F;
    flashRxLed();
    addDiag('RX', `MIDI Pedal (${portName}) PC #${pc}`);
    handlePedalProgramChange(pc);
  }
}

function onPortChanged() {
  bindPorts();
}

// ── Visual Activity Indicators (LEDs) ────────────────────────────────────────
let txTimer = null;
let rxTimer = null;

function flashTxLed() {
  $('ledTx').classList.add('tx-on');
  clearTimeout(txTimer);
  txTimer = setTimeout(() => $('ledTx').classList.remove('tx-on'), 80);
}

function flashRxLed() {
  $('ledRx').classList.add('rx-on');
  clearTimeout(rxTimer);
  rxTimer = setTimeout(() => $('ledRx').classList.remove('rx-on'), 80);
}

// ── MIDI SysEx Messaging Engine ──────────────────────────────────────────────
function sendRawMidi(bytes, description = '') {
  flashTxLed();
  const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  addDiag('TX', `${description ? description + ' → ' : ''}${hex}`);

  if (state.outPort) {
    state.outPort.send(bytes);
  }
}

async function sendProgramChange(presetNum) {
  const channel = parseInt($('selMidiChannel').value, 10) || 1;
  const bank = Math.ceil(presetNum / 5);
  const slot = ((presetNum - 1) % 5) + 1;

  // Kemper Performance Mode bank & slot navigation:
  // CC# 47 selects Performance / Bank (0 = Bank 1, 1 = Bank 2, ... up to 124)
  sendMidiCC(47, (bank - 1) & 0x7F);
  // Short pause to ensure Bank Preselect is registered by Kemper Player
  await sleep(10);
  // CC# 50..54 selects Slot 1..5 within the bank (value 1 activates slot)
  sendMidiCC(49 + slot, 1);

  // Kemper standard MIDI Program Change (for Browser mode or standard linear mapping in Performance mode)
  // Kemper uses CC# 32 (Bank Select LSB) for banks above 128 (128 presets per MIDI bank)
  const midiBank = Math.floor((presetNum - 1) / 128);
  const pcNum = (presetNum - 1) % 128;

  // Always send CC# 32 (Bank Select LSB) before PC so the Kemper never uses a stale MIDI bank
  sendMidiCC(32, midiBank);
  const msg = [0xC0 | (channel - 1), pcNum];
  sendRawMidi(msg, `Program Change #${presetNum} (B${bank} S${slot} | PC ${pcNum}${midiBank > 0 ? `, MIDI Bank ${midiBank}` : ''})`);
}

function sendMidiCC(cc, val) {
  const channel = parseInt($('selMidiChannel').value, 10) || 1;
  const msg = [0xB0 | (channel - 1), cc & 0x7F, val & 0x7F];
  sendRawMidi(msg, `MIDI CC #${cc} = ${val}`);
}

function sendParamChange(page, param, val) {
  const msb = (val >> 7) & 0x7F;
  const lsb = val & 0x7F;
  const msg = [0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, FUNC_PARAM_CHANGE, 0x00, page, param, msb, lsb, 0xF7];
  sendRawMidi(msg, `SysEx Param Change [Page 0x${page.toString(16).toUpperCase()} Param 0x${param.toString(16).toUpperCase()}] = ${val}`);
}

function sendNRPN(page, param, val) {
  const channel = parseInt($('selMidiChannel').value, 10) || 1;
  const status = 0xB0 | (channel - 1);
  const valMsb = (val >> 7) & 0x7F;
  const valLsb = val & 0x7F;
  // CC 99 = NRPN MSB (Page), CC 98 = NRPN LSB (Param), CC 6 = Data Entry MSB, CC 38 = Data Entry LSB
  const msg = [
    status, 99, page & 0x7F,
    status, 98, param & 0x7F,
    status, 6, valMsb,
    status, 38, valLsb
  ];
  sendRawMidi(msg, `NRPN [Page 0x${page.toString(16).toUpperCase()} Param 0x${param.toString(16).toUpperCase()}] = ${val}`);
}

function sendStringRequest(page, param, label = '') {
  // F0 00 20 33 02 7F 43 00 [Page] [Param] F7
  const msg = [0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, FUNC_STRING_REQUEST, 0x00, page, param, 0xF7];
  sendRawMidi(msg, `Req String ${label} [Page ${page.toString(16)} Param ${param.toString(16)}]`);
}

function sendParamRequest(page, param, label = '') {
  // F0 00 20 33 02 7F 41 00 [Page] [Param] F7
  const msg = [0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, FUNC_PARAM_REQUEST, 0x00, page, param, 0xF7];
  sendRawMidi(msg, `Req Param ${label} [Page ${page.toString(16)} Param ${param.toString(16)}]`);
}

// ── Incoming MIDI Processing ─────────────────────────────────────────────────
// Track pending queries for extraction and on-demand detail queries
let pendingExtractionResolver = null;
let activeDetailResolver = null;

function onIncomingMidiMessage(evt) {
  flashRxLed();
  const data = Array.from(evt.data);

  // Check CC# 32 for incoming Bank Select from Kemper
  if (data.length === 3 && (data[0] & 0xF0) === 0xB0 && data[1] === 32) {
    state.incomingMidiBank = data[2];
    addDiag('RX', `Kemper Bank Select (CC# 32) received: MIDI Bank ${data[2]}`);
    return;
  }

  // Check Program Change from Kemper (e.g. manual footswitch hit on Player)
  if (data.length === 2 && (data[0] & 0xF0) === 0xC0) {
    const pc = data[1];
    const midiBank = state.incomingMidiBank || 0;
    const preset = (midiBank * 128) + pc + 1;
    state.activePresetNumber = preset;
    state.selectedPresetNumber = preset;
    if ($('metricActiveSlot')) {
      $('metricActiveSlot').textContent = `Slot #${preset} (PC ${pc}${midiBank > 0 ? `, Bank ${midiBank}` : ''})`;
    }
    const p = state.presets[preset];
    if (p && $('tabBadgeActiveRig')) {
      $('tabBadgeActiveRig').textContent = p.name || `Preset #${preset}`;
    }
    highlightActivePresetCard(preset);
    addDiag('RX', `Kemper Program Change received: Preset #${preset}`);
    renderPresetsView();
    updatePresetListPicker();
    if (state.currentMainTab === 'active-preset') {
      renderActivePresetTab();
    }
    // Only switch and display; do not auto-read rig details unless requested by button
    return;
  }

  // Check SysEx
  if (data[0] !== 0xF0 || data[data.length - 1] !== 0xF7) return;

  // Verify Kemper Header: F0 00 20 33
  if (data[1] !== KEMPER_MANU_ID[0] || data[2] !== KEMPER_MANU_ID[1] || data[3] !== KEMPER_MANU_ID[2]) {
    return;
  }

  const hex = data.map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

  // Parse string reply (Func 0x03)
  const strReply = parseKemperStringReply(data);
  if (strReply) {
    addDiag('RX', `String Reply [P:${strReply.page} N:${strReply.param}]: "${strReply.text}"`);
    if (pendingExtractionResolver) {
      pendingExtractionResolver.onStringReceived(strReply);
    }
    if (activeDetailResolver) {
      activeDetailResolver.onStringReceived(strReply);
    }
    return;
  }

  // Parse parameter change (Func 0x01)
  const paramReply = parseKemperParamReply(data);
  if (paramReply) {
    if (isTunerParam(paramReply.page, paramReply.param)) {
      handleTunerParam(paramReply.page, paramReply.param, paramReply.rawVal);
      return;
    }
    // Suppress background Kemper meter/sense/tempo-LED pages (0x7C..0x7F) from flooding Diagnostic Monitor
    if (paramReply.page >= 0x7C) {
      return;
    }
    addDiag('RX', `Param Reply [P:${paramReply.page} N:${paramReply.param}]: Raw ${paramReply.rawVal}`);
    if (pendingExtractionResolver) {
      pendingExtractionResolver.onParamReceived(paramReply);
    }
    if (activeDetailResolver) {
      activeDetailResolver.onParamReceived(paramReply);
    }
    return;
  }

  // Suppress Kemper Active Sensing / Beacon Ack / Keepalive SysEx (func 0x7E) from flooding Diagnostic Monitor
  if (data[6] === 0x7E || data[5] === 0x7E) {
    return;
  }

  addDiag('RX', `Kemper SysEx: ${hex}`);
}

function parseKemperStringReply(data) {
  // Expected structure:
  // F0 00 20 33 [02/00] [DevID] 03 00 [Page] [Param] [ASCII...] 00 F7
  let funcIdx = -1;
  for (let i = 4; i <= 7; i++) {
    if (data[i] === FUNC_STRING_CHANGE) { funcIdx = i; break; }
  }
  if (funcIdx === -1 || data.length < funcIdx + 5) return null;

  const page = data[funcIdx + 2];
  const param = data[funcIdx + 3];
  const strBytes = [];

  for (let i = funcIdx + 4; i < data.length; i++) {
    if (data[i] === 0x00 || data[i] === 0xF7) break;
    if (data[i] >= 0x20 && data[i] <= 0x7E) strBytes.push(data[i]);
  }

  return {
    page,
    param,
    text: String.fromCharCode(...strBytes).trim()
  };
}

function parseKemperParamReply(data) {
  // Expected structure:
  // F0 00 20 33 02 [DevID] 01 00 [Page] [Param] [MSB] [LSB] F7
  let funcIdx = -1;
  for (let i = 4; i <= 7; i++) {
    if (data[i] === FUNC_PARAM_CHANGE) { funcIdx = i; break; }
  }
  if (funcIdx === -1 || data.length < funcIdx + 5) return null;

  const page = data[funcIdx + 2];
  const param = data[funcIdx + 3];
  const rawVal = (data[funcIdx + 4] << 7) | data[funcIdx + 5];

  return {
    page,
    param,
    rawVal
  };
}

// ── Extraction Sequencer (Fast Names Scan & Full Details Scan) ───────────────
function getSelectedScanRange() {
  const rangeVal = $('selPresetRange') ? $('selPresetRange').value : '100';
  let startPreset = 1;
  let endPreset = 50;

  if (rangeVal === 'custom') {
    startPreset = parseInt($('numRangeStart').value, 10) || 1;
    endPreset = parseInt($('numRangeEnd').value, 10) || 50;
  } else {
    endPreset = parseInt(rangeVal, 10) || 50;
  }
  return { startPreset, endPreset };
}

async function startExtraction(mode = 'names') {
  if (state.isExtracting) return;

  if (!state.inPort || !state.outPort) {
    alert('Please connect your Kemper Profiler Player MIDI ports first.');
    return;
  }

  const { startPreset, endPreset } = getSelectedScanRange();

  const initialActive = state.selectedPresetNumber || state.activePresetNumber || startPreset;
  state.scanRange = { start: startPreset, end: endPreset };
  state.isExtracting = true;
  state.isPaused = false;
  state.cancelRequested = false;

  // Show UI controls
  $('btnStartScan').style.display = 'none';
  if ($('btnStartScanDetails')) $('btnStartScanDetails').style.display = 'none';
  if ($('btnQueryCurrentPreset')) $('btnQueryCurrentPreset').style.display = 'none';
  $('btnPauseScan').style.display = 'inline-flex';
  $('btnCancelScan').style.display = 'inline-flex';
  $('progressWrap').classList.add('active');

  const startTime = Date.now();
  const totalToScan = endPreset - startPreset + 1;
  let scannedCount = 0;

  const isDetailsScan = (mode === 'details');
  const scanTypeLabel = isDetailsScan ? 'Full Preset Details Scan' : 'Fast Preset Names Scan';
  addDiag('SYS', `=== Starting ${scanTypeLabel} (Presets ${startPreset} to ${endPreset}) ===`);

  // Mute audio output during scan if requested (using Tuner CC# 31)
  const silentScan = $('chkSilentScan') ? $('chkSilentScan').checked : true;
  if (silentScan && state.outPort) {
    addDiag('SYS', 'Muting audio output for silent scan (Tuner CC# 31)...');
    sendMidiCC(31, 127);
    await sleep(50);
  }

  try {
    for (let presetNum = startPreset; presetNum <= endPreset; presetNum++) {
      if (state.cancelRequested) {
        addDiag('SYS', 'Scan cancelled by user.');
        break;
      }

      // Handle pause
      while (state.isPaused && !state.cancelRequested) {
        await sleep(100);
      }

      state.currentScanIndex = presetNum;
      scannedCount++;

      // Update progress bar
      const pct = Math.round((scannedCount / totalToScan) * 100);
      $('progressBarFill').style.width = pct + '%';

      const elapsedSec = (Date.now() - startTime) / 1000;
      const rate = scannedCount / (elapsedSec || 0.1);
      const remainingSec = Math.max(0, Math.round((totalToScan - scannedCount) / (rate || 1)));
      const minRem = Math.floor(remainingSec / 60);
      const secRem = String(remainingSec % 60).padStart(2, '0');

      const bank = Math.ceil(presetNum / 5);
      const slot = ((presetNum - 1) % 5) + 1;
      $('progressText').textContent = isDetailsScan
        ? `Scanning Preset #${presetNum} Details (Bank ${bank} • Slot ${slot})...`
        : `Scanning Preset #${presetNum} (Bank ${bank} • Slot ${slot})...`;
      $('progressDetails').textContent = `${scannedCount} / ${totalToScan} (${pct}%) • ETA: ${minRem}:${secRem}`;

      if (isDetailsScan) {
        // Full scan: load all amp, cab, gain, EQ, and effects parameters
        await loadPresetDetails(presetNum);
      } else {
        // Fast scan preset name only
        const scanned = await scanSinglePresetName(presetNum);

        // Update our array and live view, preserving any already loaded details
        if (!state.presets[presetNum]) {
          state.presets[presetNum] = scanned;
        } else {
          state.presets[presetNum].name = scanned.name;
          state.presets[presetNum].isEmpty = scanned.isEmpty;
        }
      }

      updateMetrics();
      renderPresetsView();

      // Brief pause to prevent MIDI buffer overflow and let UI update smoothly
      await sleep(30);
    }
  } catch (err) {
    addDiag('SYS', `Scan aborted due to error: ${err.message}`);
    alert('Scan stopped: ' + err.message);
  } finally {
    state.isExtracting = false;
    state.lastScanTimestamp = new Date().toISOString();
    savePresets();

    // Reset buttons
    $('btnStartScan').style.display = 'inline-flex';
    if ($('btnStartScanDetails')) $('btnStartScanDetails').style.display = 'inline-flex';
    if ($('btnQueryCurrentPreset')) $('btnQueryCurrentPreset').style.display = 'inline-flex';
    $('btnPauseScan').style.display = 'none';
    $('btnCancelScan').style.display = 'none';
    setTimeout(() => $('progressWrap').classList.remove('active'), 2000);

    const totalDuration = ((Date.now() - startTime) / 1000).toFixed(1);
    addDiag('SYS', `=== ${scanTypeLabel} finished in ${totalDuration}s ===`);
    $('metricScanDuration').textContent = `${totalDuration}s total`;

    // Unmute audio output if silent scan was engaged
    if (silentScan && state.outPort) {
      addDiag('SYS', 'Unmuting audio after scan (Tuner CC# 31)...');
      sendMidiCC(31, 0);
      await sleep(30);
    }

    // Restore initial preset if requested or select active
    const targetPreset = ($('chkRestoreInitial').checked && state.outPort) ? initialActive : (state.selectedPresetNumber || startPreset);
    selectPresetByNum(targetPreset);
  }
}

function startDetailsExtraction() {
  return startExtraction('details');
}

async function scanSinglePresetName(presetNum) {
  const delayMs = parseInt($('selDelayMs')?.value, 10) || 220;

  // Clear any pending resolver to eliminate late-packet cross-talk
  pendingExtractionResolver = null;

  // 1. Send Program Change + Kemper Performance CCs (CC# 47 & CC# 50..54) to load the preset
  await sendProgramChange(presetNum);
  await sleep(delayMs);

  let rigName = null;
  await new Promise(resolve => {
    let timer = null;
    let retryTimer = null;
    let resolved = false;

    const onDone = (name) => {
      if (resolved) return;
      resolved = true;
      if (timer) clearTimeout(timer);
      if (retryTimer) clearTimeout(retryTimer);
      pendingExtractionResolver = null;
      if (name && typeof name === 'string') {
        const clean = name.replace(/[\x00-\x1F\x7F]/g, '').trim();
        if (clean.length > 0) rigName = clean;
      }
      resolve();
    };

    pendingExtractionResolver = {
      onStringReceived: (reply) => {
        if (reply.page === ADDR.rigName.page && reply.param === ADDR.rigName.param) {
          onDone(reply.text);
        }
      },
      onParamReceived: () => { }
    };

    sendStringRequest(ADDR.rigName.page, ADDR.rigName.param, 'Rig Name');

    // Automatic retry at 180ms if Kemper has not responded yet
    retryTimer = setTimeout(() => {
      if (!resolved && state.outPort) {
        addDiag('SYS', `Preset #${presetNum}: retrying string request...`);
        sendStringRequest(ADDR.rigName.page, ADDR.rigName.param, 'Rig Name (Retry)');
      }
    }, 180);

    // Final safety timeout (350ms)
    timer = setTimeout(() => {
      if (!resolved) {
        onDone(null);
      }
    }, 350);
  });

  const bank = Math.ceil(presetNum / 5);
  const slot = ((presetNum - 1) % 5) + 1;
  return {
    num: presetNum,
    bank,
    slot,
    name: rigName || `Preset #${presetNum}`,
    isEmpty: !rigName
  };
}

// ── Just-In-Time Detail Loader ───────────────────────────────────────────────
let detailLoadEpoch = 0;

function loadPresetDetails(presetNum, options = {}) {
  return new Promise(async (resolve) => {
    if (!state.outPort || !state.inPort) {
      resolve(null);
      return;
    }
    const currentEpoch = ++detailLoadEpoch;

    let p = state.presets[presetNum];
    if (!p) {
      p = {
        num: presetNum,
        bank: Math.ceil(presetNum / 5),
        slot: ((presetNum - 1) % 5) + 1,
        name: `Preset #${presetNum}`
      };
      state.presets[presetNum] = p;
    }
    ensurePresetEffects(p);

    const pill = $('rigDetailSyncPill');
    if (pill) {
      pill.className = 'rig-sync-pill reading';
      pill.style.display = 'inline-flex';
      pill.innerHTML = '<span class="spin">⟳</span> Reading Rig...';
    }

    if (!options.fromDevice && !options.skipPc) {
      await sendProgramChange(presetNum);
      const delayMs = parseInt($('selDelayMs')?.value, 10) || 220;
      await sleep(delayMs);
    }

    if (detailLoadEpoch !== currentEpoch) {
      resolve(p);
      return;
    }

    addDiag('SYS', `Reading full details for Preset #${presetNum} ("${p.name}")...`);

    activeDetailResolver = {
      onStringReceived: (reply) => {
        if (detailLoadEpoch !== currentEpoch) return;
        if (reply.page === 0x00) {
          if (reply.param === ADDR.rigName.param && reply.text) {
            p.name = reply.text.trim();
            p.isEmpty = false;
            const heroTitle = $('heroTitle');
            if (heroTitle) heroTitle.textContent = p.name;
            const metricActive = $('metricActiveRig');
            if (metricActive) metricActive.textContent = p.name;
            const badge = $('tabBadgeActiveRig');
            if (badge) badge.textContent = p.name;
            updatePresetListPicker();
          } else if (reply.param === ADDR.ampName.param && reply.text) {
            p.amp = reply.text.trim();
            const el = $('heroAmp');
            if (el) el.textContent = p.amp;
            const divEl = $('ampDividerName');
            if (divEl) divEl.textContent = p.amp;
          } else if (reply.param === ADDR.cabName.param && reply.text) {
            p.cab = reply.text.trim();
            const el = $('heroCab');
            if (el) el.textContent = p.cab;
            const divEl = $('ampDividerCab');
            if (divEl) divEl.textContent = p.cab;
          } else if (reply.param === ADDR.rigAuthor.param && reply.text) {
            p.author = reply.text.trim();
            const el = $('heroAuthor');
            if (el) el.textContent = p.author;
          } else if (reply.param === ADDR.rigComment.param && reply.text) {
            p.comment = reply.text.trim();
            const el = $('heroComment');
            const wrap = $('heroCommentWrap');
            if (el) el.textContent = p.comment;
            if (wrap) wrap.style.display = p.comment ? 'inline' : 'none';
          }
        } else {
          // Stomp module effect name string reply (e.g. "Photocell Tremolo")
          const slotKey = STOMP_PAGE_TO_SLOT[reply.page];
          if (slotKey && reply.text && p.effects && p.effects[slotKey]) {
            const fxInfo = resolveEffectInfo(reply.text, slotKey);
            if (fxInfo) {
              applyEffectToSlot(p, slotKey, fxInfo);
              updateEffectPedalDom(presetNum, slotKey, p.effects[slotKey]);
              addDiag('RX', `Stomp ${p.effects[slotKey].slotLabel} effect: "${p.effects[slotKey].name}" (${p.effects[slotKey].color.toUpperCase()})`);
            }
          }
        }
      },
      onParamReceived: (reply) => {
        if (detailLoadEpoch !== currentEpoch) return;
        const { page, param, rawVal } = reply;

        // Gain & Volume knobs
        if (page === 0x0A && param === ADDR.ampGain.param) {
          p.gain = +(rawVal / 16383 * 10).toFixed(1);
          const { toneClass, toneLabel } = getGainToneTag(p.gain);
          const heroGainVal = $('heroGainVal');
          if (heroGainVal) heroGainVal.textContent = p.gain.toFixed(1);
          const heroGainSub = $('heroGainSub');
          if (heroGainSub) heroGainSub.textContent = toneLabel;
          const heroToneBadge = $('heroToneBadge');
          if (heroToneBadge) {
            heroToneBadge.className = `tone-badge ${toneClass}`;
            heroToneBadge.textContent = toneLabel;
          }
          const ampDividerGain = $('ampDividerGain');
          if (ampDividerGain) ampDividerGain.textContent = `GAIN: ${p.gain.toFixed(1)}`;
          const knobDisp = $('knob-disp-gain');
          if (knobDisp) knobDisp.textContent = p.gain.toFixed(1);
        } else if (page === 0x0A && param === ADDR.ampVolume.param) {
          p.ampVol = +(((rawVal - 8192) / 8192) * 12).toFixed(1);
          const heroAmpVolVal = $('heroAmpVolVal');
          if (heroAmpVolVal) heroAmpVolVal.innerHTML = `${p.ampVol > 0 ? '+' : ''}${p.ampVol.toFixed(1)} <span style="font-size:12px;">dB</span>`;
          const knobDisp = $('knob-disp-ampVol');
          if (knobDisp) knobDisp.textContent = `${p.ampVol > 0 ? '+' : ''}${p.ampVol.toFixed(1)} dB`;
        } else if (page === 0x04 && param === ADDR.rigVolume.param) {
          p.rigVol = +(((rawVal - 8192) / 8192) * 12).toFixed(1);
          const heroRigVolSub = $('heroRigVolSub');
          if (heroRigVolSub) heroRigVolSub.textContent = `Rig: ${p.rigVol > 0 ? '+' : ''}${p.rigVol} dB`;
        } else if (page === 0x0B && param === ADDR.bass.param) {
          p.bass = +(((rawVal - 8192) / 8192) * 5).toFixed(1);
          const knobDisp = $('knob-disp-bass');
          if (knobDisp) knobDisp.textContent = `${p.bass > 0 ? '+' : ''}${p.bass.toFixed(1)}`;
        } else if (page === 0x0B && param === ADDR.middle.param) {
          p.mid = +(((rawVal - 8192) / 8192) * 5).toFixed(1);
          const knobDisp = $('knob-disp-middle');
          if (knobDisp) knobDisp.textContent = `${p.mid > 0 ? '+' : ''}${p.mid.toFixed(1)}`;
        } else if (page === 0x0B && param === ADDR.treble.param) {
          p.treb = +(((rawVal - 8192) / 8192) * 5).toFixed(1);
          const knobDisp = $('knob-disp-treble');
          if (knobDisp) knobDisp.textContent = `${p.treb > 0 ? '+' : ''}${p.treb.toFixed(1)}`;
        } else if (page === 0x0B && param === ADDR.presence.param) {
          p.pres = +(((rawVal - 8192) / 8192) * 5).toFixed(1);
          const knobDisp = $('knob-disp-presence');
          if (knobDisp) knobDisp.textContent = `${p.pres > 0 ? '+' : ''}${p.pres.toFixed(1)}`;
        }

        // Stomp Effect Type ID (param 0x00)
        if (param === 0x00 && p.effects) {
          let slotKey = STOMP_PAGE_TO_SLOT[page];
          // If page 0x38 arrives with a Delay type ID (145..165), route to dly
          if (page === 0x38 && (rawVal >= 145 && rawVal <= 165)) {
            slotKey = 'dly';
          }
          if (slotKey && p.effects[slotKey]) {
            const fxInfo = resolveEffectInfo(rawVal, slotKey);
            if (fxInfo) {
              applyEffectToSlot(p, slotKey, fxInfo);
              updateEffectPedalDom(presetNum, slotKey, p.effects[slotKey]);
              addDiag('RX', `Stomp ${p.effects[slotKey].slotLabel} type: "${p.effects[slotKey].name}" (ID ${rawVal})`);
            }
          }
        }

        // Stomp module on/off states (param 0x03)
        if (param === 0x03 && p.effects) {
          const slotKey = STOMP_PAGE_TO_SLOT[page];
          if (slotKey && p.effects[slotKey]) {
            if (rawVal === 0 || rawVal === 1 || rawVal === 127 || rawVal === 16383) {
              p.effects[slotKey].on = (rawVal > 0);
            } else if (rawVal <= 1) {
              p.effects[slotKey].on = (rawVal > 0);
            }
            updateEffectPedalDom(presetNum, slotKey, p.effects[slotKey]);
          }
        }

        // Fixed Pre & Post effects (page 0x05): on/off + 2 parameters each
        if (page === 0x05) {
          const fixedPreMap = {
            0x01: 'transpose', 0x06: 'noiseGate', 0x0B: 'compressor',
            0x10: 'pureBoost', 0x15: 'wah', 0x1A: 'vintageChorus'
          };
          const fixedPostMap = {
            0x24: 'airChorus', 0x29: 'doubleTracker'
          };
          if (fixedPreMap[param] && p.fixedPre && p.fixedPre[fixedPreMap[param]]) {
            p.fixedPre[fixedPreMap[param]].on = (rawVal > 0);
            updateFixedEffectCardDom('pre', presetNum, fixedPreMap[param], p.fixedPre[fixedPreMap[param]]);
          } else if (param === 0x16 && p.fixedPre && p.fixedPre.wah) {
            p.fixedPre.wah.pedalMode = Math.max(0, Math.min(WAH_PEDAL_MODES.length - 1, Math.round(rawVal)));
            updateFixedEffectCardDom('pre', presetNum, 'wah', p.fixedPre.wah);
          } else if (fixedPostMap[param] && p.fixedPost && p.fixedPost[fixedPostMap[param]]) {
            p.fixedPost[fixedPostMap[param]].on = (rawVal > 0);
            updateFixedEffectCardDom('post', presetNum, fixedPostMap[param], p.fixedPost[fixedPostMap[param]]);
          } else {
            const match = findFixedEffectParamByAddr(param);
            if (match) {
              const targetFx = match.sectionType === 'pre'
                ? (p.fixedPre && p.fixedPre[match.fxKey])
                : (p.fixedPost && p.fixedPost[match.fxKey]);
              if (targetFx) {
                if (!targetFx.params) targetFx.params = {};
                const def = match.def;
                const rawScaled = def.min + (rawVal / 16383) * (def.max - def.min);
                const stepped = Math.round(rawScaled / def.step) * def.step;
                const clamped = Math.max(def.min, Math.min(def.max, def.step < 1 ? Number(stepped.toFixed(1)) : Math.round(stepped)));
                targetFx.params[def.key] = clamped;
                updateFixedEffectCardDom(match.sectionType, presetNum, match.fxKey, targetFx);
              }
            }
          }
        }
      }
    };

    // Staggered queries (~20ms intervals; Amp/Cab/Author omitted)
    sendStringRequest(ADDR.rigName.page, ADDR.rigName.param, 'Rig Name');
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendStringRequest(ADDR.rigComment.page, ADDR.rigComment.param, 'Comment'); }, 20);

    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.ampGain.page, ADDR.ampGain.param, 'Gain'); }, 100);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.ampVolume.page, ADDR.ampVolume.param, 'Amp Vol'); }, 120);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.rigVolume.page, ADDR.rigVolume.param, 'Rig Vol'); }, 140);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.bass.page, ADDR.bass.param, 'Bass'); }, 160);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.middle.page, ADDR.middle.param, 'Mid'); }, 180);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.treble.page, ADDR.treble.param, 'Treb'); }, 200);
    setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(ADDR.presence.page, ADDR.presence.param, 'Pres'); }, 220);

    // Stomps A, B, C, D, X, MOD, DLY, REV queries (Type ID, Name String, On/Off Bypass)
    const stompSlotsToQuery = [
      { key: 'a', page: 0x32, name: 'Stomp A' },
      { key: 'b', page: 0x33, name: 'Stomp B' },
      { key: 'c', page: 0x34, name: 'Stomp C' },
      { key: 'd', page: 0x35, name: 'Stomp D' },
      { key: 'x', page: 0x38, altPage: 0x36, name: 'Module X' },
      { key: 'mod', page: 0x3A, altPage: 0x37, name: 'Module MOD' },
      { key: 'dly', page: 0x3C, altPage: 0x38, name: 'Delay' },
      { key: 'rev', page: 0x3D, altPage: 0x39, name: 'Reverb' }
    ];

    let tOffset = 240;
    stompSlotsToQuery.forEach(slot => {
      setTimeout(() => {
        if (detailLoadEpoch === currentEpoch) {
          sendParamRequest(slot.page, 0x00, `${slot.name} type`);
          if (slot.altPage) sendParamRequest(slot.altPage, 0x00, `${slot.name} type`);
        }
      }, tOffset);
      tOffset += 15;

      setTimeout(() => {
        if (detailLoadEpoch === currentEpoch) {
          sendStringRequest(slot.page, 0x00, `${slot.name} name`);
          if (slot.altPage) sendStringRequest(slot.altPage, 0x00, `${slot.name} name`);
        }
      }, tOffset);
      tOffset += 15;

      setTimeout(() => {
        if (detailLoadEpoch === currentEpoch) {
          sendParamRequest(slot.page, 0x03, `${slot.name} on/off`);
          if (slot.altPage) sendParamRequest(slot.altPage, 0x03, `${slot.name} on/off`);
        }
      }, tOffset);
      tOffset += 15;
    });

    // Fixed Pre & Post blocks (on/off + 2 parameters each)
    const fixedBlocksToQuery = [
      { key: 'transpose', param: 0x01, label: 'Transpose' },
      { key: 'noiseGate', param: 0x06, label: 'Noise Gate' },
      { key: 'compressor', param: 0x0B, label: 'Compressor' },
      { key: 'pureBoost', param: 0x10, label: 'Pure Boost' },
      { key: 'wah', param: 0x15, label: 'Wah' },
      { key: 'vintageChorus', param: 0x1A, label: 'Vintage Chorus' },
      { key: 'airChorus', param: 0x24, label: 'Air Chorus' },
      { key: 'doubleTracker', param: 0x29, label: 'Double Tracker' }
    ];
    fixedBlocksToQuery.forEach(blk => {
      setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(0x05, blk.param, `${blk.label} on/off`); }, tOffset);
      tOffset += 15;
      if (blk.key === 'wah') {
        setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(0x05, 0x16, 'Wah Pedal Mode'); }, tOffset);
        tOffset += 15;
      }
      (FIXED_EFFECT_PARAM_DEFS[blk.key] || []).forEach(def => {
        setTimeout(() => { if (detailLoadEpoch === currentEpoch) sendParamRequest(0x05, def.pageParam, `${blk.label} ${def.label}`); }, tOffset);
        tOffset += 15;
      });
    });
    tOffset += 20;

    // Finish & update sync pill
    setTimeout(() => {
      if (detailLoadEpoch !== currentEpoch) {
        resolve(p);
        return;
      }
      p.detailsLoaded = true;
      scheduleSavePresets();
      updateMetrics();

      const activePill = $('rigDetailSyncPill');
      if (activePill) {
        activePill.className = 'rig-sync-pill synced';
        activePill.innerHTML = '✓ Synced with Profiler';
        setTimeout(() => {
          if (activePill && activePill.classList.contains('synced')) {
            activePill.style.display = 'none';
          }
        }, 3000);
      }
      addDiag('SYS', `Preset #${presetNum} details synced.`);
      resolve(p);
    }, tOffset + 100);
  });
}

async function queryCurrentPresetDetails() {
  const current = state.selectedPresetNumber || state.activePresetNumber || 1;
  if (!state.inPort || !state.outPort) {
    alert('Please connect your Kemper Profiler Player MIDI ports first.');
    return;
  }

  const btn = $('btnQueryCurrentPreset');
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spin">⟳</span> Querying Details...';
  }

  addDiag('SYS', `=== Querying live details for preset #${current} ===`);
  try {
    // If Profiler is already physically on this preset, skip sending PC to prevent resetting unsaved live tweaks
    const isAlreadyActive = (state.activePresetNumber === current);
    await loadPresetDetails(current, { skipPc: isAlreadyActive });
    addDiag('SYS', `✓ Preset #${current} details updated successfully.`);
  } catch (err) {
    addDiag('SYS', `Error querying preset details: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml || `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
        </svg>
        Query Current Preset Details
      `;
    }
    renderPresetsView();
    if (state.currentMainTab === 'active-preset') {
      renderActivePresetTab();
    }
  }
}

function reloadCurrentPresetDetails() {
  return queryCurrentPresetDetails();
}

function togglePauseExtraction() {
  state.isPaused = !state.isPaused;
  $('btnPauseScan').textContent = state.isPaused ? 'Resume' : 'Pause';
  addDiag('SYS', state.isPaused ? 'Extraction paused.' : 'Extraction resumed.');
}

function cancelExtraction() {
  state.cancelRequested = true;
  addDiag('SYS', 'Cancelling extraction...');
}

// ── Main Navigation Tabs (4 Tabs) ─────────────────────────────────────────────
const MAIN_TABS = [
  { id: 'preset-list', btn: 'tabBtn_preset_list', panel: 'tabPanel_preset_list' },
  { id: 'active-preset', btn: 'tabBtn_active_preset', panel: 'tabPanel_active_preset' },
  { id: 'setlist', btn: 'tabBtn_setlist', panel: 'tabPanel_setlist' },
  { id: 'tuner', btn: 'tabBtn_tuner', panel: 'tabPanel_tuner' },
  { id: 'etc', btn: 'tabBtn_etc', panel: 'tabPanel_etc' }
];

function scrollToSelectedPresetInList() {
  const num = state.selectedPresetNumber || 1;
  const doScroll = () => {
    const card = $(`card-preset-${num}`);
    const bankNum = Math.ceil(num / 5);
    const target = card || $(`bank-section-${bankNum}`);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(doScroll);
  } else {
    doScroll();
  }
}

function switchMainTab(tabId, options = {}) {
  const prevTab = state.currentMainTab;
  state.currentMainTab = tabId;
  try {
    localStorage.setItem('kemper_active_tab', tabId);
  } catch (e) { }

  // Render target tab content while hidden so it appears in a single paint without flicker
  if (tabId === 'active-preset') {
    renderActivePresetTab();
  } else if (tabId === 'preset-list') {
    renderPresetsView();
    updatePresetListPicker();
  } else if (tabId === 'setlist') {
    renderSetlistTab();
  } else if (tabId === 'etc') {
    updateScreenInfoMetric();
  } else if (tabId === 'tuner') {
    renderTunerDisplayNow();
    if (state.outPort && !state.isExtracting) {
      sendTunerBeacon();
      sendTunerParamRequest(TUNER_ADDR.mode[0], TUNER_ADDR.mode[1]);
    }
  }

  MAIN_TABS.forEach(t => {
    const btn = $(t.btn);
    const panel = $(t.panel);
    const isActive = t.id === tabId;
    if (btn) btn.classList.toggle('active', isActive);
    if (panel) panel.classList.toggle('active', isActive);
  });

  if (tabId === 'preset-list' && prevTab === 'setlist' && !options.skipScroll) {
    scrollToSelectedPresetInList();
  }
}

function renderActivePresetTab() {
  const container = $('activePresetContainer');
  if (!container) return;
  const list = state.presets.filter(p => p !== undefined && p !== null);
  renderSinglePresetView(container, list);
}

// ── Bank Selector (1 Row of 10 Banks with 1–10 .. 91–100 Tier Selector) ─────
let currentBankTierStart = 1;

function setBankTier(startBank) {
  currentBankTierStart = startBank;
  updateBankSelectorsOnly();
}

function selectBankOnly(bankNum) {
  const b = Math.max(1, parseInt(bankNum, 10) || 1);
  currentBankTierStart = Math.min(91, Math.floor((b - 1) / 10) * 10 + 1);

  if (state.currentMainTab !== 'preset-list') {
    switchMainTab('preset-list', { skipScroll: true });
  }
  if (state.viewMode !== 'bank') {
    state.viewMode = 'bank';
    ['Bank', 'Grid', 'Table', 'Setlist'].forEach(m => {
      const btn = $(`btnView${m}`);
      if (btn) btn.classList.toggle('active', m.toLowerCase() === 'bank');
    });
    renderPresetsView();
  }

  updateBankSelectorsOnly(b);

  const scrollTarget = () => {
    const target = $(`bank-section-${b}`);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const maxLoaded = state.presets.reduce((max, p) => (p && p.num > max ? p.num : max), 0);
      const maxBank = Math.ceil(maxLoaded / 5) || 0;
      const msg = `Bank ${b} (presets ${(b - 1) * 5 + 1}–${b * 5}) is not loaded yet (currently loaded: Banks 1–${maxBank}). Increase the scan range or load from Setlist in 4. Etc.`;
      addDiag('SYS', msg);
      if (typeof alert === 'function') alert(msg);
    }
  };

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(scrollTarget);
  } else {
    scrollTarget();
  }
}

function updateBankSelectorsOnly(overrideBank) {
  const p = state.presets[state.selectedPresetNumber || 1];
  const curBank = overrideBank || (p ? (p.bank || Math.ceil(p.num / 5)) : 1);

  const p1Container = $('presetListBankPills');
  if (p1Container) {
    p1Container.innerHTML = buildBankSelectorHtml(curBank);
  }

  const p2Container = document.querySelector('#activePresetContainer .bank-quick-pills');
  if (p2Container) {
    p2Container.innerHTML = buildBankSelectorHtml(curBank);
  }
}

function getLoadedBankInfo() {
  const loadedBanks = new Set();
  let maxLoadedBank = 0;
  state.presets.forEach(p => {
    if (!p) return;
    const b = p.bank || Math.ceil(p.num / 5);
    if (b > 0) {
      loadedBanks.add(b);
      if (b > maxLoadedBank) maxLoadedBank = b;
    }
  });
  return { loadedBanks, maxLoadedBank };
}

function buildBankSelectorHtml(activeBank) {
  const { loadedBanks, maxLoadedBank } = getLoadedBankInfo();
  const effectiveMaxBank = Math.max(maxLoadedBank, activeBank || 1, 1);
  const maxTierStart = Math.floor((effectiveMaxBank - 1) / 10) * 10 + 1;

  const tiers = [];
  for (let start = 1; start <= maxTierStart; start += 10) {
    const end = start + 9;
    tiers.push({ label: `${start}–${end}`, start, end });
  }

  if (currentBankTierStart > maxTierStart) {
    currentBankTierStart = Math.floor(((activeBank || 1) - 1) / 10) * 10 + 1;
  }

  const tierBtnsHtml = tiers.map(t => {
    const isCurrentTier = currentBankTierStart === t.start;
    const containsActive = activeBank >= t.start && activeBank <= t.end;
    return `
          <button type="button" class="bank-tier-btn ${isCurrentTier ? 'active' : ''} ${containsActive ? 'has-active' : ''}"
                  onclick="setBankTier(${t.start})" title="Banks ${t.label}">
            ${t.label}
          </button>
        `;
  }).join('');

  // Single row of up to 10 loaded banks
  const rowStart = currentBankTierStart;
  const rowEnd = Math.min(rowStart + 9, effectiveMaxBank);

  let rowHtml = '';
  for (let b = rowStart; b <= rowEnd; b++) {
    if (loadedBanks.size > 0 && !loadedBanks.has(b)) continue;
    rowHtml += `
          <div class="bank-pill ${activeBank === b ? 'active' : ''}" onclick="selectBankOnly(${b})" title="Scroll to Bank ${b} (Slots ${(b - 1) * 5 + 1}–${b * 5})">
            B${b}
          </div>
        `;
  }

  return `
        <div class="bank-selector-wrap">
          <div class="bank-tier-row">
            <span class="bank-tier-label">BANK:</span>
            <div class="bank-tier-buttons">
              ${tierBtnsHtml}
            </div>
          </div>
          <div class="bank-row">
            ${rowHtml}
          </div>
        </div>
      `;
}

function updatePresetListPicker() {
  const picker = $('presetListPicker');
  const pillsContainer = $('presetListBankPills');
  const btnAudition = $('btnAuditionPresetList');
  const lblAudition = $('lblAuditionPresetList');

  const allAvailable = state.presets.filter(x => x !== undefined && x !== null);
  if (allAvailable.length === 0) {
    if (picker) picker.innerHTML = '<option value="">(No presets loaded)</option>';
    if (pillsContainer) pillsContainer.innerHTML = '';
    return;
  }

  const selectedNum = state.selectedPresetNumber || allAvailable[0].num;
  const selectedPreset = state.presets[selectedNum] || allAvailable[0];
  const curBank = selectedPreset.bank || Math.ceil(selectedPreset.num / 5);

  if (picker) {
    picker.innerHTML = allAvailable.map(x => `
          <option value="${x.num}" ${x.num === selectedNum ? 'selected' : ''}>
            ${String(x.num).padStart(3, '0')}: ${escapeHtml(x.name || `Preset #${x.num}`)} (B${x.bank || Math.ceil(x.num / 5)}#${x.slot || (((x.num - 1) % 5) + 1)})
          </option>
        `).join('');
  }

  if (pillsContainer) {
    pillsContainer.innerHTML = buildBankSelectorHtml(curBank);
  }
}

function auditionCurrentFromList() {
  const picker = $('presetListPicker');
  const num = picker && picker.value ? parseInt(picker.value, 10) : (state.selectedPresetNumber || 1);
  selectPresetByNum(num);
}

// ── Chromatic Tuner Remote & Live Kemper Pitch Display ────────────────────────
const TUNER_ADDR = {
  mode: [0x7F, 0x7E],
  note: [0x7D, 0x54],
  dev0f: [0x7C, 0x0F],
  dev51: [0x7C, 0x51]
};
const TUNER_NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const TUNER_IN_TUNE_CENTS = 3;

const tunerState = {
  rawNote: null,
  cents: 0,
  shown: 0,
  tNote: 0,
  tDev: 0,
  devHist: [],
  lastToggle: 0,
  devSrc: '51',
  center: 8192,
  range: 50,
  timersStarted: false,
  rafId: null
};

function getTunerNow() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

function isTunerParam(page, param) {
  return (page === 0x7F && param === 0x7E) ||
    (page === 0x7D && param === 0x54) ||
    (page === 0x7C && (param === 0x51 || param === 0x0F));
}

function sendTunerBeacon() {
  if (!state.outPort) return;
  // Kemper SysEx beacon (flags=0x03) tells the Profiler to push live tuner deviation/mode updates
  state.outPort.send([0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, 0x7E, 0x00, 0x40, 0x02, 0x03, 0x05, 0xF7]);
}

function sendTunerParamRequest(page, param) {
  if (!state.outPort) return;
  state.outPort.send([0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, FUNC_PARAM_REQUEST, 0x00, page, param, 0xF7]);
}

function onTunerDevSrcChange() {
  const sel = $('selTunerDevSrc');
  if (!sel) return;
  tunerState.devSrc = sel.value || '51';
  tunerState.devHist.length = 0;
  tunerState.tDev = 0;
  try { localStorage.setItem('kemper_tuner_dev_src', tunerState.devSrc); } catch (e) { }
}

function handleTunerParam(page, param, rawVal) {
  const now = getTunerNow();
  if (page === TUNER_ADDR.note[0] && param === TUNER_ADDR.note[1]) {
    tunerState.rawNote = rawVal;
    tunerState.tNote = now;
  } else if (page === 0x7C && (param === 0x51 || param === 0x0F)) {
    const src = (param === 0x0F) ? '0f' : '51';
    if (src !== tunerState.devSrc) return;
    if (rawVal === 0) {
      // 0 = no signal
      tunerState.tDev = 0;
      tunerState.devHist.length = 0;
      return;
    }
    tunerState.tDev = now;
    tunerState.devHist.push(rawVal);
    if (tunerState.devHist.length > 5) tunerState.devHist.shift();
    const sorted = [...tunerState.devHist].sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    tunerState.cents = ((med - tunerState.center) / 8192) * tunerState.range;
  } else if (page === TUNER_ADDR.mode[0] && param === TUNER_ADDR.mode[1]) {
    // Ignore read-backs right after our own UI toggle
    if (now - tunerState.lastToggle > 1200 && (rawVal === 1) !== state.isTunerEngaged) {
      setTunerUiState(rawVal === 1, { fromDevice: true });
    }
  }
}

function setTunerUiState(engaged, opts = {}) {
  state.isTunerEngaged = !!engaged;
  const btn = $('btnTunerToggle');
  const status = $('tunerStatus');

  if (state.isTunerEngaged) {
    if (btn) {
      btn.textContent = 'Mute & Tuner Active (Click to Disengage)';
      btn.className = 'btn-danger';
    }
    if (status) {
      status.textContent = opts.fromDevice
        ? 'Tuner Active (Hardware Footswitch) • Audio Muted'
        : 'Tuner Active • Stage Audio Muted (CC# 31)';
      status.style.color = 'var(--kemper-amber)';
    }
    if (opts.fromDevice) {
      sendTunerBeacon();
      addDiag('RX', 'Kemper hardware Tuner engaged (7F:7E = 1).');
    }
  } else {
    tunerState.rawNote = null;
    tunerState.devHist.length = 0;
    tunerState.tDev = 0;
    tunerState.shown = 0;
    if (btn) {
      btn.textContent = 'Engage Tuner';
      btn.className = 'btn-primary';
    }
    if (status) {
      status.textContent = 'Ready (Audio Passing)';
      status.style.color = 'var(--kemper-cyan)';
    }
    if (opts.fromDevice) {
      addDiag('RX', 'Kemper hardware Tuner disengaged (7F:7E = 0).');
    }
  }

  renderTunerDisplayNow();
}

function toggleTunerMode() {
  const next = !state.isTunerEngaged;
  tunerState.lastToggle = getTunerNow();
  const ccVal = next ? 127 : 0;

  sendTunerBeacon();
  // Kemper Profiler Remote Tuner CC# 31
  sendMidiCC(31, ccVal);
  setTunerUiState(next);

  if (next) {
    addDiag('MIDI', 'Engaged Profiler Tuner (Sent CC# 31 = 127 + SysEx beacon, Audio Muted).');
  } else {
    addDiag('MIDI', 'Disengaged Profiler Tuner (Sent CC# 31 = 0, Audio Unmuted).');
  }
}

function renderTunerDisplayNow() {
  const noteEl = $('tunerNote');
  const centsEl = $('tunerCents');
  const needleEl = $('tunerNeedle');
  if (!noteEl && !centsEl && !needleEl) return;

  const now = getTunerNow();
  const noteOk = state.isTunerEngaged && tunerState.rawNote !== null && (now - tunerState.tNote < 2500);
  const devOk = state.isTunerEngaged && (now - tunerState.tDev < 700);

  const targetCents = devOk ? tunerState.cents : 0;
  tunerState.shown += (targetCents - tunerState.shown) * 0.25;
  const half = tunerState.range || 50;
  const clamped = Math.max(-half, Math.min(half, tunerState.shown));
  const needlePct = 50 + (clamped / half) * 50;

  if (needleEl) {
    needleEl.style.left = `${needlePct.toFixed(2)}%`;
    needleEl.style.opacity = devOk ? '1' : '0.35';
    const absShown = Math.abs(tunerState.shown);
    needleEl.style.background = !devOk
      ? 'var(--fg-dim)'
      : (absShown <= TUNER_IN_TUNE_CENTS ? 'var(--kemper-green)' : (absShown <= 12 ? 'var(--kemper-amber)' : '#ff5252'));
  }

  if (!state.isTunerEngaged) {
    if (noteEl) {
      noteEl.textContent = '–';
      noteEl.className = 'tuner-note-display';
    }
    if (centsEl) {
      centsEl.textContent = 'Tuner Off';
      centsEl.style.color = 'var(--fg-muted)';
    }
    return;
  }

  if (noteOk) {
    const noteName = TUNER_NOTE_NAMES[((tunerState.rawNote % 12) + 12) % 12];
    if (noteEl) noteEl.textContent = noteName;

    if (devOk) {
      const c = tunerState.cents;
      const abs = Math.abs(c);
      if (noteEl) {
        noteEl.className = 'tuner-note-display ' +
          (abs <= TUNER_IN_TUNE_CENTS ? 'in-tune' : (abs <= 12 ? 'near-tune' : 'out-of-tune'));
      }
      if (centsEl) {
        if (abs <= TUNER_IN_TUNE_CENTS) {
          centsEl.textContent = `IN TUNE (${c > 0 ? '+' : ''}${c.toFixed(1)} ct)`;
          centsEl.style.color = 'var(--kemper-green)';
        } else {
          centsEl.textContent = `${c > 0 ? '+' : ''}${c.toFixed(1)} cents`;
          centsEl.style.color = abs <= 12 ? 'var(--kemper-amber)' : '#fff';
        }
      }
    } else {
      if (noteEl) noteEl.className = 'tuner-note-display out-of-tune';
      if (centsEl) {
        centsEl.textContent = 'No Signal';
        centsEl.style.color = 'var(--fg-muted)';
      }
    }
  } else {
    if (noteEl) {
      noteEl.textContent = '–';
      noteEl.className = 'tuner-note-display';
    }
    if (centsEl) {
      centsEl.textContent = 'Play a string...';
      centsEl.style.color = 'var(--fg-muted)';
    }
  }
}

function startTunerPolling() {
  try {
    const savedSrc = localStorage.getItem('kemper_tuner_dev_src');
    if (savedSrc === '51' || savedSrc === '0f') {
      tunerState.devSrc = savedSrc;
      const sel = $('selTunerDevSrc');
      if (sel) sel.value = savedSrc;
    }
  } catch (e) { }

  if (tunerState.timersStarted) return;
  tunerState.timersStarted = true;

  // Keep push mode alive every 5s only while on the Tuner tab or while Tuner is engaged
  setInterval(() => {
    if (state.outPort && !state.isExtracting && (state.currentMainTab === 'tuner' || state.isTunerEngaged)) {
      sendTunerBeacon();
    }
  }, 5000);

  // Follow the Player's hardware tuner state every 1s while on the Tuner tab or while Tuner is engaged
  setInterval(() => {
    if (state.outPort && !state.isExtracting && (state.currentMainTab === 'tuner' || state.isTunerEngaged)) {
      sendTunerParamRequest(TUNER_ADDR.mode[0], TUNER_ADDR.mode[1]);
    }
  }, 1000);

  // Poll detected note while tuner is active
  setInterval(() => {
    if (state.outPort && state.isTunerEngaged && !state.isExtracting) {
      sendTunerParamRequest(TUNER_ADDR.note[0], TUNER_ADDR.note[1]);
    }
  }, 150);

  if (typeof requestAnimationFrame === 'function') {
    const tick = () => {
      if (state.currentMainTab === 'tuner') {
        renderTunerDisplayNow();
      }
      tunerState.rafId = requestAnimationFrame(tick);
    };
    tunerState.rafId = requestAnimationFrame(tick);
  }
}

// ── Maintenance & Cache Tools ────────────────────────────────────────────────
function clearLocalCache() {
  if (confirm('Clear all cached presets from localStorage and reload defaults?')) {
    try {
      localStorage.removeItem('kemper_player_presets');
      localStorage.removeItem('kemper_active_tab');
    } catch (e) { }
    window.location.reload();
  }
}

// ── UI View Renderers ────────────────────────────────────────────────────────
function setViewMode(mode) {
  if (mode === 'single') {
    switchMainTab('active-preset');
    return;
  }
  state.viewMode = mode;
  ['Bank', 'Grid', 'Table', 'Setlist'].forEach(m => {
    const btn = $(`btnView${m}`);
    if (btn) btn.classList.toggle('active', mode === m.toLowerCase());
  });
  switchMainTab('preset-list');
  renderPresetsView();
}

function openSinglePresetView(num) {
  selectPresetByNum(num, { skipListRender: true });
  switchMainTab('active-preset');
}

function selectPresetByNum(num, options = {}) {
  state.selectedPresetNumber = num;
  state.activePresetNumber = num;

  let preset = state.presets[num];
  if (!preset) {
    const bankNum = Math.ceil(num / 5);
    const slotNum = ((num - 1) % 5) + 1;
    preset = {
      num: num,
      bank: bankNum,
      slot: slotNum,
      name: `Rig ${bankNum}-${slotNum}`,
      amp: 'Profiler Rig',
      cab: 'Cabinet',
      author: 'Kemper Amps',
      gain: 3.5,
      ampVol: 0.0,
      rigVol: 0.0,
      bass: 0.0,
      mid: 0.0,
      treb: 0.0,
      pres: 0.0,
      isEmpty: false
    };
    ensurePresetEffects(preset);
    state.presets[num] = preset;
  }

  const presetName = preset.name || `Preset #${num}`;
  const bank = preset.bank || Math.ceil(num / 5);

  // Auto-align bank tier if selected preset is in a different tier
  currentBankTierStart = Math.min(91, Math.floor((Math.max(1, bank) - 1) / 10) * 10 + 1);

  if ($('metricActiveRig')) $('metricActiveRig').textContent = presetName;
  if ($('metricActiveSlot')) $('metricActiveSlot').textContent = `Slot #${num} (Bank ${bank} • Slot ${preset.slot || (((num - 1) % 5) + 1)})`;

  const badge = $('tabBadgeActiveRig');
  if (badge) {
    badge.textContent = presetName;
  }

  if (!options.skipListRender) {
    renderPresetsView();
    updatePresetListPicker();
  }
  if (state.currentMainTab === 'active-preset') {
    renderActivePresetTab();
  }
  if (!options.skipListRender) {
    highlightActivePresetCard(num);
  }

  // Transmit Program Change to hardware Profiler if switched from app UI (and not from incoming device message)
  if (!options.fromDevice && !options.skipPc && state.outPort) {
    sendProgramChange(num);
  }

  // Only read rig details when explicitly requested (e.g. from buttons with options.readDetails: true)
  if (options.readDetails) {
    loadPresetDetails(num, options);
  }
}

function selectPreviousPreset() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  if (list.length === 0) return;
  const current = state.selectedPresetNumber || 1;
  const idx = list.findIndex(p => p.num === current);
  const prevIdx = idx > 0 ? idx - 1 : list.length - 1;
  selectPresetByNum(list[prevIdx].num);
}

function selectNextPreset() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  if (list.length === 0) return;
  const current = state.selectedPresetNumber || 1;
  const idx = list.findIndex(p => p.num === current);
  const nextIdx = idx >= 0 && idx < list.length - 1 ? idx + 1 : 0;
  selectPresetByNum(list[nextIdx].num);
}

function toggleEffectButton(presetNum, idx) {
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const btn = p.effectButtons[idx];
  if (!btn) return;

  btn.on = !btn.on;
  const ccVal = btn.on ? 127 : 0;
  sendMidiCC(btn.cc, ccVal);

  const el = $(`fx-macro-${presetNum}-${idx}`);
  if (el) {
    el.classList.toggle('is-on', btn.on);
    const badge = el.querySelector('.fx-macro-state');
    if (badge) badge.textContent = btn.on ? 'ON' : 'OFF';
  }
  scheduleSavePresets();
  addDiag('TX', `Effect Button ${['I', 'II', 'III', 'IIII'][idx]} (${btn.label || 'Empty'}) → ${btn.on ? 'ON' : 'OFF'} [CC #${btn.cc} = ${ccVal}]`);
}

function renderEffectButtonsHtml(p) {
  const romans = ['I', 'II', 'III', 'IIII'];
  return (p.effectButtons || []).map((b, idx) => {
    const labelText = b.label ? escapeHtml(b.label) : '(Unused)';
    return `
      <div class="fx-macro-btn ${b.on ? 'is-on' : ''} ${b.label ? '' : 'is-empty'}"
           id="fx-macro-${p.num}-${idx}"
           onclick="toggleEffectButton(${p.num}, ${idx})"
           title="Click to toggle Effect Button ${romans[idx]} (CC #${b.cc})">
        <div class="fx-macro-top">
          <span class="fx-macro-roman">Btn ${romans[idx]} • CC${b.cc}</span>
        </div>
        <div class="fx-macro-label">${labelText}</div>
        <div class="fx-macro-state">${b.on ? 'ON' : 'OFF'}</div>
      </div>
    `;
  }).join('');
}

function toggleEffect(presetNum, slotKey) {
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.effects[slotKey];
  if (!fx) return;

  // No click option or toggle for empty slots
  if (fx.id === 'empty' || fx.category === 'empty') return;

  fx.on = !fx.on;
  const ccVal = fx.on ? 127 : 0;
  sendMidiCC(fx.cc, ccVal);
  sendParamChange(fx.page, 0x03, fx.on ? 1 : 0);
  sendNRPN(fx.page, 0x03, fx.on ? 127 : 0);

  // Targeted DOM update without refreshing the whole screen
  updateEffectPedalDom(presetNum, slotKey, fx);
  scheduleSavePresets();
  addDiag('TX', `${fx.slotLabel} (${fx.name}) switched ${fx.on ? 'ON' : 'OFF'} [CC #${fx.cc} = ${ccVal}]`);
}

function updateEffectPedalDom(presetNum, slotKey, fx) {
  const el = $(`pedal-${presetNum}-${slotKey}`);
  const p = state.presets[presetNum];
  if (!el || !p) {
    // Fallback only if pedal element is not in DOM
    renderPresetsView();
    if (state.currentMainTab === 'active-preset') {
      renderActivePresetTab();
    }
    return;
  }

  const newHtml = renderEffectPedalHtml(p, slotKey, fx);
  const temp = document.createElement('div');
  temp.innerHTML = newHtml.trim();
  const newEl = temp.firstElementChild;
  if (newEl && el.parentNode) {
    el.parentNode.replaceChild(newEl, el);
  } else {
    el.outerHTML = newHtml;
  }
}

function toggleFixedPreEffect(presetNum, fxKey) {
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.fixedPre[fxKey];
  if (!fx) return;

  fx.on = !fx.on;
  const val = fx.on ? 1 : 0;
  if (fx.cc !== null && fx.cc !== undefined) {
    sendMidiCC(fx.cc, fx.on ? 127 : 0);
  }
  sendParamChange(fx.page, fx.param, val);
  sendNRPN(fx.page, fx.param, fx.on ? 127 : 0);

  // Targeted DOM update without refreshing the whole screen
  updateFixedEffectCardDom('pre', presetNum, fxKey, fx);
  scheduleSavePresets();
  addDiag('TX', `Fixed Pre: ${fx.name} switched ${fx.on ? 'ON' : 'OFF'} [Page 0x${fx.page.toString(16).toUpperCase()} Param 0x${fx.param.toString(16).toUpperCase()}]`);
}

function toggleFixedPostEffect(presetNum, fxKey) {
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.fixedPost[fxKey];
  if (!fx) return;

  fx.on = !fx.on;
  const val = fx.on ? 1 : 0;
  if (fx.cc !== null && fx.cc !== undefined) {
    sendMidiCC(fx.cc, fx.on ? 127 : 0);
  }
  sendParamChange(fx.page, fx.param, val);
  sendNRPN(fx.page, fx.param, fx.on ? 127 : 0);

  // Targeted DOM update without refreshing the whole screen
  updateFixedEffectCardDom('post', presetNum, fxKey, fx);
  scheduleSavePresets();
  addDiag('TX', `Fixed Post: ${fx.name} switched ${fx.on ? 'ON' : 'OFF'} [Page 0x${fx.page.toString(16).toUpperCase()} Param 0x${fx.param.toString(16).toUpperCase()}]`);
}

function updateFixedEffectCardDom(sectionType, presetNum, fxKey, fx) {
  const el = $(`fixed-${sectionType}-${presetNum}-${fxKey}`);
  if (!el) {
    renderPresetsView();
    return;
  }

  if (fx.on) {
    el.classList.remove('is-off');
    el.classList.add('is-on');
  } else {
    el.classList.remove('is-on');
    el.classList.add('is-off');
  }

  const badge = el.querySelector('.pedal-state-badge');
  if (badge) {
    badge.textContent = fx.on ? 'ACTIVE' : 'BYPASS';
  }

  const btnSpan = el.querySelector('.fixed-switch-btn span');
  if (btnSpan) {
    btnSpan.textContent = fx.on ? 'ON' : 'OFF';
  }

  (FIXED_EFFECT_PARAM_DEFS[fxKey] || []).forEach(def => {
    const val = (fx.params && fx.params[def.key] !== undefined) ? fx.params[def.key] : def.default;
    const slider = $(`slider-fixed-${sectionType}-${presetNum}-${fxKey}-${def.key}`);
    if (slider) slider.value = val;
    const valEl = $(`val-fixed-${sectionType}-${presetNum}-${fxKey}-${def.key}`);
    if (valEl) valEl.textContent = formatParamValue(val, def.unit);
  });

  if (fxKey === 'wah') {
    const modeSel = $(`select-fixed-${sectionType}-${presetNum}-wah-mode`);
    if (modeSel) {
      modeSel.value = String(fx.pedalMode !== undefined && fx.pedalMode !== null ? fx.pedalMode : 2);
    }
  }
}

function renderFixedEffectCardHtml(p, sectionType, fxKey, fx) {
  if (!fx) return '';
  const colorClass = `fx-color-${fx.color || 'empty'}`;
  const stateClass = fx.on ? 'is-on' : 'is-off';
  const toggleFn = sectionType === 'pre'
    ? `toggleFixedPreEffect(${p.num}, '${fxKey}')`
    : `toggleFixedPostEffect(${p.num}, '${fxKey}')`;

  const paramDefs = FIXED_EFFECT_PARAM_DEFS[fxKey] || [];
  let paramsHtml = '';
  if (fxKey === 'wah') {
    const curMode = fx.pedalMode !== undefined && fx.pedalMode !== null ? fx.pedalMode : 2;
    const modeOpts = WAH_PEDAL_MODES.map((m, idx) =>
      `<option value="${idx}" ${idx === curMode ? 'selected' : ''}>${escapeHtml(m)}</option>`
    ).join('');
    paramsHtml = `
      <div class="pedal-params-wrap" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" onclick="event.stopPropagation()">
        <div class="pedal-param-row">
          <span class="pedal-param-label">Mode</span>
          <select class="pedal-mode-select"
                  id="select-fixed-${sectionType}-${p.num}-wah-mode"
                  onchange="onWahModeChange(${p.num}, this.value, event)"
                  onmousedown="event.stopPropagation()"
                  ontouchstart="event.stopPropagation()"
                  onclick="event.stopPropagation()"
                  title="Wah Activation / Pedal Mode">
            ${modeOpts}
          </select>
        </div>
      </div>
    `;
  } else if (paramDefs.length > 0) {
    const rowsHtml = paramDefs.map(def => {
      const val = (fx.params && fx.params[def.key] !== undefined) ? fx.params[def.key] : def.default;
      const displayVal = formatParamValue(val, def.unit);
      return `
        <div class="pedal-param-row">
          <span class="pedal-param-label">${escapeHtml(def.label)}</span>
          <input type="range" class="pedal-param-slider"
                 id="slider-fixed-${sectionType}-${p.num}-${fxKey}-${def.key}"
                 min="${def.min}" max="${def.max}" step="${def.step}" value="${val}"
                 oninput="onFixedEffectParamTweak(${p.num}, '${sectionType}', '${fxKey}', '${def.key}', this.value, event)"
                 onmousedown="event.stopPropagation()"
                 ontouchstart="event.stopPropagation()"
                 onclick="event.stopPropagation()"
                 title="${escapeHtml(def.label)}: ${displayVal}">
          <span class="pedal-param-val" id="val-fixed-${sectionType}-${p.num}-${fxKey}-${def.key}">${displayVal}</span>
        </div>
      `;
    }).join('');

    paramsHtml = `
      <div class="pedal-params-wrap" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" onclick="event.stopPropagation()">
        ${rowsHtml}
      </div>
    `;
  }

  return `
    <div class="fixed-pedal-card ${colorClass} ${stateClass}" id="fixed-${sectionType}-${p.num}-${fxKey}" onclick="${toggleFn}" style="cursor:pointer;" title="Click to toggle ${escapeHtml(fx.name)}">
      <div class="pedal-stripe"></div>
      
      <div class="fixed-card-header">
        <span class="fixed-card-name" title="${escapeHtml(fx.name)}">${escapeHtml(fx.name)}</span>
        <span class="pedal-state-badge">${fx.on ? 'ACTIVE' : 'BYPASS'}</span>
      </div>

      <div class="fixed-switch-btn" title="Click to toggle ${escapeHtml(fx.name)}">
        <div class="fixed-jewel-led"></div>
        <span>${fx.on ? 'ON' : 'OFF'}</span>
      </div>

      ${paramsHtml}
    </div>
  `;
}

function onFixedEffectParamTweak(presetNum, sectionType, fxKey, paramKey, val, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = sectionType === 'pre'
    ? (p.fixedPre && p.fixedPre[fxKey])
    : (p.fixedPost && p.fixedPost[fxKey]);
  if (!fx) return;

  if (!fx.params) fx.params = {};
  const numVal = parseFloat(val);
  fx.params[paramKey] = numVal;

  const defs = FIXED_EFFECT_PARAM_DEFS[fxKey] || [];
  const def = defs.find(d => d.key === paramKey);

  const valEl = $(`val-fixed-${sectionType}-${p.num}-${fxKey}-${paramKey}`);
  if (valEl && def) {
    valEl.textContent = formatParamValue(numVal, def.unit);
  }

  if (def && def.cc !== undefined && def.cc !== null) {
    const norm = (numVal - def.min) / (def.max - def.min);
    const ccVal = Math.round(Math.max(0, Math.min(127, norm * 127)));
    sendMidiCC(def.cc, ccVal);
  }

  if (def && def.pageParam) {
    const norm = (numVal - def.min) / (def.max - def.min);
    const raw14 = Math.round(Math.max(0, Math.min(16383, norm * 16383)));
    sendParamChange(0x05, def.pageParam, raw14);
    sendNRPN(0x05, def.pageParam, raw14);
  }

  const now = Date.now();
  if (now - lastTweakLogTime > 250 && def) {
    lastTweakLogTime = now;
    addDiag('TX', `Fixed ${sectionType === 'pre' ? 'Pre' : 'Post'} (${fx.name}) ${def.label} → ${formatParamValue(numVal, def.unit)}`);
  }

  scheduleSavePresets();
}

function onWahModeChange(presetNum, modeVal, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.fixedPre && p.fixedPre.wah;
  if (!fx) return;

  const idx = Math.max(0, Math.min(WAH_PEDAL_MODES.length - 1, parseInt(modeVal, 10) || 0));
  fx.pedalMode = idx;
  sendParamChange(0x05, 0x16, idx);
  sendNRPN(0x05, 0x16, idx);
  scheduleSavePresets();
  addDiag('TX', `Fixed Pre (Wah) Mode → ${WAH_PEDAL_MODES[idx]} [Page 0x05 Param 0x16 = ${idx}]`);
}

function changeEffectType(presetNum, slotKey, newTypeId) {
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.effects[slotKey];
  const item = AVAILABLE_EFFECTS.find(e => e.id === newTypeId);
  if (!item) return;

  fx.id = item.id;
  fx.name = item.name;
  fx.category = item.category;
  fx.color = item.color;
  fx.params = {};
  const defs = getEffectParamDefs(fx);
  defs.forEach(d => { fx.params[d.key] = d.default; });
  savePresets();
  renderPresetsView();
  addDiag('SYS', `Assigned ${fx.slotLabel} → "${fx.name}" (Kemper ${fx.color.toUpperCase()})`);
}

let lastTweakLogTime = 0;
function onEffectParamTweak(presetNum, slotKey, paramKey, val, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.effects[slotKey];
  if (!fx) return;

  if (!fx.params) fx.params = {};
  const numVal = parseFloat(val);
  fx.params[paramKey] = numVal;

  const defs = getEffectParamDefs(fx);
  const def = defs.find(d => d.key === paramKey);

  // 1. Immediately update live DOM display badge
  const valEl = $(`val-${p.num}-${slotKey}-${paramKey}`);
  if (valEl && def) {
    valEl.textContent = formatParamValue(numVal, def.unit);
  }

  // 2. Transmit MIDI CC if defined (e.g. Delay Mix CC 68, Reverb Mix CC 70, Wah CC 1)
  if (def && def.cc !== undefined && def.cc !== null) {
    const norm = (numVal - def.min) / (def.max - def.min);
    const ccVal = Math.round(Math.max(0, Math.min(127, norm * 127)));
    sendMidiCC(def.cc, ccVal);
  }

  // 3. Transmit Kemper SysEx Param Change & NRPN if in hardware mode
  if (fx.page && def && def.pageParam) {
    const norm = (numVal - def.min) / (def.max - def.min);
    const raw14 = Math.round(Math.max(0, Math.min(16383, norm * 16383)));
    sendParamChange(fx.page, def.pageParam, raw14);
    sendNRPN(fx.page, def.pageParam, raw14);
  }

  // 4. Throttled activity log (at most once every 250ms)
  const now = Date.now();
  if (now - lastTweakLogTime > 250 && def) {
    lastTweakLogTime = now;
    addDiag('TX', `${fx.slotLabel} (${fx.name}) ${def.label} → ${formatParamValue(numVal, def.unit)}`);
  }

  // 5. Debounce saving presets to avoid disk/localStorage churn while dragging
  scheduleSavePresets();
}

function onWahModeChange(presetNum, modeVal, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.fixedPre && p.fixedPre.wah;
  if (!fx) return;

  const idx = Math.max(0, Math.min(WAH_PEDAL_MODES.length - 1, parseInt(modeVal, 10) || 0));
  fx.pedalMode = idx;
  sendParamChange(0x05, 0x16, idx);
  sendNRPN(0x05, 0x16, idx);
  scheduleSavePresets();
  addDiag('TX', `Fixed Pre (Wah) Mode → ${WAH_PEDAL_MODES[idx]} [Page 0x05 Param 0x16 = ${idx}]`);
}

function onFilterChanged() {
  state.filterQuery = $('txtSearch').value.toLowerCase().trim();
  renderPresetsView();
}

function getKemperBankLeds(bankNum) {
  const bank = Math.max(1, parseInt(bankNum, 10) || 1);
  const colors = ['blue', 'yellow', 'red', 'green', 'purple'];
  // LED 3 (rightmost, Level III 25-bank block): Blue (1-25), Yellow (26-50), Red (51-75), Green (76-100), Purple (101-125)
  const blockIdx = Math.min(4, Math.floor((bank - 1) / 25));
  const led3 = colors[blockIdx];

  // LED 1 & LED 2 (Bank 1-25 within block)
  const b = ((bank - 1) % 25) + 1;
  let led1 = 'off';
  let led2 = 'off';
  if (b <= 5) {
    led1 = colors[b - 1];
    led2 = 'off';
  } else if (b <= 10) {
    led1 = 'off';
    led2 = colors[b - 6];
  } else if (b <= 15) {
    led1 = colors[b - 11];
    led2 = 'white';
  } else if (b <= 20) {
    led1 = 'white';
    led2 = colors[b - 16];
  } else {
    const c = colors[b - 21];
    led1 = c;
    led2 = c;
  }
  return [led1, led2, led3];
}

const KEMPER_LED_HEX = {
  off: null,
  blue: '#3b82f6',
  yellow: '#facc15',
  red: '#ef4444',
  green: '#22c55e',
  purple: '#a855f7',
  white: '#f8fafc'
};

function getKemperPresetLedColor(bankNum) {
  const [led1, led2] = getKemperBankLeds(bankNum);
  return (led1 === 'off' || led1 === 'white') ? led2 : led1;
}

function renderPresetLedHtml(bankNum) {
  const color = getKemperPresetLedColor(bankNum);
  const hex = KEMPER_LED_HEX[color] || KEMPER_LED_HEX.blue;
  return `<span class="bank-led preset-single-led" style="background:${hex};box-shadow:0 0 7px ${hex};" title="Kemper Preset LED: ${color}"></span>`;
}

function renderBankLedsHtml(bankNum) {
  const [led1, led2, led3] = getKemperBankLeds(bankNum);
  const ledHtml = (color, label) => {
    const hex = KEMPER_LED_HEX[color];
    if (!hex) {
      return `<span class="bank-led is-off" title="${label}: Off"></span>`;
    }
    return `<span class="bank-led" style="background:${hex};box-shadow:0 0 7px ${hex};" title="${label}: ${color}"></span>`;
  };
  return `<div class="bank-leds" title="Kemper Bank ${bankNum} LEDs (${led1} / ${led2} / ${led3})">${ledHtml(led1, 'LED 1')}${ledHtml(led2, 'LED 2')}${ledHtml(led3, 'LED 3')}</div>`;
}

function getGainToneTag(gain) {
  const g = (gain !== null && gain !== undefined && !isNaN(gain)) ? gain : 3.5;
  if (g < 4.0) return { key: 'cln', toneClass: 'tone-clean', toneLabel: 'CLN' };
  if (g < 5.0) return { key: 'ucl', toneClass: 'tone-crunch', toneLabel: 'UCL' };
  if (g < 7.5) return { key: 'drv', toneClass: 'tone-lead', toneLabel: 'DRV' };
  return { key: 'hig', toneClass: 'tone-highgain', toneLabel: 'HIG' };
}

function setToneFilter(tone, chipEl) {
  state.toneFilter = tone;
  document.querySelectorAll('.filter-group .chip').forEach(c => c.classList.remove('active'));
  chipEl.classList.add('active');
  renderPresetsView();
}

function onRangePresetChanged() {
  const isCustom = $('selPresetRange').value === 'custom';
  $('customRangeWrap').style.display = isCustom ? 'flex' : 'none';
}

function renderPresetsView() {
  const container = $('viewContainer');
  if (!container) return;
  const filtered = getFilteredPresets();

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM8 15h8v2H8zm0-4h8v2H8zm0-4h8v2H8z"/></svg>
        <div style="font-size:16px;font-weight:600;color:#fff;">No presets to display</div>
        <div style="font-size:13px;">Click "Scan Preset Names" above to scan your Kemper Profiler Player.</div>
      </div>
    `;
    return;
  }

  if (state.viewMode === 'bank') {
    renderBankView(container, filtered);
  } else if (state.viewMode === 'grid') {
    renderGridView(container, filtered);
  } else if (state.viewMode === 'table') {
    renderTableView(container, filtered);
  } else if (state.viewMode === 'setlist') {
    renderSetlistView(container, filtered);
  } else {
    state.viewMode = 'bank';
    renderBankView(container, filtered);
  }
}

// ── Single Preset Mode View ──────────────────────────────────────────────────
function renderSinglePresetView(container, presets) {
  const currentNum = state.selectedPresetNumber || (presets[0] ? presets[0].num : 1);
  const p = state.presets[currentNum] || presets.find(x => x.num === currentNum) || presets[0];

  if (!p) {
    container.innerHTML = `
      <div class="empty-state">
        <div style="font-size:16px;font-weight:600;color:#fff;">No preset selected</div>
      </div>
    `;
    return;
  }

  ensurePresetEffects(p);

  const isActive = state.activePresetNumber === p.num;
  const gain = p.gain !== null && p.gain !== undefined ? p.gain : 3.5;
  const ampVol = p.ampVol !== null && p.ampVol !== undefined ? p.ampVol : 0.0;
  const rigVol = p.rigVol !== null && p.rigVol !== undefined ? p.rigVol : 0.0;
  const bass = p.bass !== null && p.bass !== undefined ? p.bass : 0.0;
  const mid = p.mid !== null && p.mid !== undefined ? p.mid : 0.0;
  const treb = p.treb !== null && p.treb !== undefined ? p.treb : 0.0;
  const pres = p.pres !== null && p.pres !== undefined ? p.pres : 0.0;

  const { toneClass, toneLabel } = getGainToneTag(gain);

  const bank = p.bank || Math.ceil(p.num / 5);
  const slot = p.slot || (((p.num - 1) % 5) + 1);

  // All presets for picker
  const allAvailable = state.presets.filter(x => x !== undefined && x !== null);
  const optionsHtml = allAvailable.map(x => `
    <option value="${x.num}" ${x.num === p.num ? 'selected' : ''}>
      ${String(x.num).padStart(3, '0')}: ${escapeHtml(x.name || `Preset #${x.num}`)} (B${x.bank || Math.ceil(x.num / 5)}#${x.slot || (((x.num - 1) % 5) + 1)})
    </option>
  `).join('');

  // Bank quick pills (2 rows of 10 banks + tier navigation up to 100/125 banks)
  const bankPillsHtml = buildBankSelectorHtml(bank);

  // 1. Fixed Pre-Effects (6 Dedicated Front-of-Rig Blocks: Transpose, Noise Gate, Compressor, Pure Booster, Wah, Vintage Chorus)
  const fixedPreKeys = ['transpose', 'noiseGate', 'compressor', 'pureBoost', 'wah', 'vintageChorus'];
  const fixedPreHtml = fixedPreKeys.map(k => renderFixedEffectCardHtml(p, 'pre', k, p.fixedPre[k])).join('');

  // 2. Pre-Amp Stomp Boxes (Slots A, B, C, D)
  const preStompKeys = ['a', 'b', 'c', 'd'];
  const preStompsHtml = preStompKeys.map(k => renderEffectPedalHtml(p, k, p.effects[k])).join('');

  // 3. Post-Amp Effects Boxes (Slots X, MOD, DLY, REV)
  const postFxKeys = ['x', 'mod', 'dly', 'rev'];
  const postFxHtml = postFxKeys.map(k => renderEffectPedalHtml(p, k, p.effects[k])).join('');

  // 4. Fixed Post-Effects (2 Dedicated End-of-Chain Blocks)
  const fixedPostKeys = ['airChorus', 'doubleTracker'];
  const fixedPostHtml = fixedPostKeys.map(k => renderFixedEffectCardHtml(p, 'post', k, p.fixedPost[k])).join('');

  // Current Bank 5 Slots Ribbon
  const bankStart = (bank - 1) * 5 + 1;
  let ribbonHtml = '';
  for (let s = 1; s <= 5; s++) {
    const slotPresetNum = bankStart + s - 1;
    const slotPreset = state.presets[slotPresetNum];
    const isCurrent = slotPresetNum === p.num;
    ribbonHtml += `
      <div class="ribbon-slot-btn ${isCurrent ? 'active' : ''}" onclick="selectPresetByNum(${slotPresetNum})">
        <span class="ribbon-slot-title">Slot ${s} (#${slotPresetNum})</span>
        <span class="ribbon-slot-name">${slotPreset ? escapeHtml(slotPreset.name) : `Rig ${bank}-${s}`}</span>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="single-preset-wrap">

      <!-- Top Preset Navigation Bar -->
      <div class="single-nav-panel">
        <div class="single-nav-left">
          <button class="btn" onclick="selectPreviousPreset()" title="Previous Preset (Left Arrow)">◀ Prev</button>
          
          <select class="preset-dropdown-picker" onchange="selectPresetByNum(parseInt(this.value, 10))">
            ${optionsHtml}
          </select>
          
          <button class="btn" onclick="selectNextPreset()" title="Next Preset (Right Arrow)">Next ▶</button>

          <button class="btn" onclick="queryCurrentPresetDetails()" title="Query all details from Kemper for this preset" style="padding:7px 14px;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-right:4px;">
              <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
            </svg>
            Query Details
          </button>
        </div>

        <div class="bank-quick-pills">
          ${bankPillsHtml}
        </div>
      </div>

      <!-- Single Preset Hero Card -->
      <div class="single-hero-card">
        <div class="single-hero-left">
          <div class="single-hero-sub">
            <span>Bank ${bank} • Slot ${slot} • PC #${p.num - 1}</span>
            ${renderBankLedsHtml(bank)}
            <span class="tone-badge ${toneClass}" id="heroToneBadge">${toneLabel}</span>
            <span id="rigDetailSyncPill" class="rig-sync-pill"></span>
          </div>
          <h1 class="single-hero-title" id="heroTitle">${escapeHtml(p.name || `Preset #${p.num}`)}</h1>
          <div class="single-hero-meta">
            <span><strong>Amp:</strong> <span id="heroAmp">${escapeHtml(p.amp || '—')}</span></span>
            <span><strong>Cab:</strong> <span id="heroCab">${escapeHtml(p.cab || '—')}</span></span>
            <span><strong>Author:</strong> <span id="heroAuthor">${escapeHtml(p.author || 'Kemper Amps')}</span></span>
            <span id="heroCommentWrap" style="${p.comment ? '' : 'display:none;'}"><span id="heroComment">${escapeHtml(p.comment || '')}</span></span>
          </div>
        </div>

        <div style="display:flex;gap:12px;align-items:center;">
          <div class="metric-card" style="min-width:110px;text-align:center;">
            <span class="metric-lbl">Gain</span>
            <span class="metric-val" id="heroGainVal" style="color:var(--kemper-amber);">${gain.toFixed(1)}</span>
            <span class="metric-sub" id="heroGainSub">${toneLabel}</span>
          </div>
          <div class="metric-card" style="min-width:110px;text-align:center;">
            <span class="metric-lbl">Amp Vol</span>
            <span class="metric-val" id="heroAmpVolVal">${ampVol > 0 ? '+' : ''}${ampVol.toFixed(1)} <span style="font-size:12px;">dB</span></span>
            <span class="metric-sub" id="heroRigVolSub">Rig: ${rigVol > 0 ? '+' : ''}${rigVol} dB</span>
          </div>
        </div>
      </div>

      <!-- Effects Pedalboard Section -->
      <div class="pedalboard-container">
        <!-- 0. EFFECT BUTTONS I–IIII (CC #75–78) -->
        <div class="fixed-fx-section">
          <div class="fixed-fx-header">
            <div class="fixed-fx-title">
              <span>Effect Buttons (I – IIII • MIDI CC #75–78)</span>
              <span class="fixed-fx-pill">Per-Rig Labels</span>
            </div>
            <span style="font-size:11px;color:var(--fg-dim);">Click to toggle CC #75–78 • Click ✎ to label per rig (saved &amp; exported to kp.json)</span>
          </div>
          <div class="fx-buttons-grid" id="fx-macro-grid-${p.num}">
            ${renderEffectButtonsHtml(p)}
          </div>
        </div>

        <!-- 1. FIXED PRE-EFFECTS (6 FIXED BLOCKS) -->
        <div class="fixed-fx-section">
          <div class="fixed-fx-header">
            <div class="fixed-fx-title">
              <span>Stage 1: Fixed Pre-Effects (6 Dedicated Blocks)</span>
              <span class="fixed-fx-pill">Fixed Chain</span>
            </div>
            <span style="font-size:11px;color:var(--fg-dim);">Transpose • Noise Gate • Compressor • Pure Booster • Wah • Vintage Chorus</span>
          </div>
          <div class="fixed-fx-grid-6">
            ${fixedPreHtml}
          </div>
        </div>

        <!-- 2. FLEXIBLE PRE-AMP STOMPS (A, B, C, D) -->
        <div>
          <div class="pedals-row-label" style="margin-bottom:10px;">
            <span>Stage 2: Flexible Pre-Amp Stompboxes (Slots A • B • C • D) — Keys [1] [2] [3] [4]</span>
            <span class="fixed-fx-pill">Assignable</span>
          </div>
          <div class="pedals-grid">
            ${preStompsHtml}
          </div>
        </div>

        <!-- 3. AMP PROFILE & TONE STACK ADJUSTMENTS -->
        <div class="single-tone-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--kemper-amber);letter-spacing:0.06em;">
                Stage 3: Live Amp &amp; Tone Stack Adjustments (Transmits SysEx Real-Time)
              </span>
            </div>
            <div style="display:flex;align-items:center;gap:14px;font-size:13px;">
              <span style="color:#fff;font-weight:700;"><strong style="color:var(--fg-dim);font-weight:600;font-size:11px;text-transform:uppercase;margin-right:4px;">Amp:</strong><span id="ampDividerName">${escapeHtml(p.amp || 'Amp Profile')}</span></span>
              <span style="color:var(--fg-muted);"><strong style="color:var(--fg-dim);font-weight:600;font-size:11px;text-transform:uppercase;margin-right:4px;">Cab:</strong><span id="ampDividerCab">${escapeHtml(p.cab || 'Cabinet')}</span></span>
              <span id="ampDividerGain" style="font-size:12px;color:var(--kemper-amber);font-family:var(--font-mono);font-weight:700;">GAIN: ${gain.toFixed(1)}</span>
            </div>
          </div>
          <div class="knobs-grid">
            <div class="knob-box">
              <span class="knob-title">Gain</span>
              <span class="knob-display" id="knob-disp-gain" style="color:var(--kemper-amber);">${gain.toFixed(1)}</span>
              <input type="range" min="0" max="10" step="0.1" value="${gain}" 
                     oninput="onLiveSliderTweak('gain', this.value, ${p.num})">
            </div>
            <div class="knob-box">
              <span class="knob-title">Amp Vol</span>
              <span class="knob-display" id="knob-disp-ampVol">${ampVol > 0 ? '+' : ''}${ampVol.toFixed(1)} dB</span>
              <input type="range" min="-12" max="12" step="0.5" value="${ampVol}" 
                     oninput="onLiveSliderTweak('ampVol', this.value, ${p.num})">
            </div>
            <div class="knob-box">
              <span class="knob-title">Bass</span>
              <span class="knob-display" id="knob-disp-bass">${bass > 0 ? '+' : ''}${bass.toFixed(1)}</span>
              <input type="range" min="-5" max="5" step="0.2" value="${bass}" 
                     oninput="onLiveSliderTweak('bass', this.value, ${p.num})">
            </div>
            <div class="knob-box">
              <span class="knob-title">Middle</span>
              <span class="knob-display" id="knob-disp-middle">${mid > 0 ? '+' : ''}${mid.toFixed(1)}</span>
              <input type="range" min="-5" max="5" step="0.2" value="${mid}" 
                     oninput="onLiveSliderTweak('middle', this.value, ${p.num})">
            </div>
            <div class="knob-box">
              <span class="knob-title">Treble</span>
              <span class="knob-display" id="knob-disp-treble">${treb > 0 ? '+' : ''}${treb.toFixed(1)}</span>
              <input type="range" min="-5" max="5" step="0.2" value="${treb}" 
                     oninput="onLiveSliderTweak('treble', this.value, ${p.num})">
            </div>
            <div class="knob-box">
              <span class="knob-title">Presence</span>
              <span class="knob-display" id="knob-disp-presence">${pres > 0 ? '+' : ''}${pres.toFixed(1)}</span>
              <input type="range" min="-5" max="5" step="0.2" value="${pres}" 
                     oninput="onLiveSliderTweak('presence', this.value, ${p.num})">
            </div>
          </div>
        </div>

        <!-- 4. FLEXIBLE POST-AMP EFFECTS (X, MOD, DLY, REV) -->
        <div>
          <div class="pedals-row-label" style="margin-bottom:10px;">
            <span>Stage 4: Flexible Post-Amp Effects (Slots X • MOD • DLY • REV) — Keys [5] [6] [7] [8]</span>
            <span class="fixed-fx-pill">Assignable</span>
          </div>
          <div class="pedals-grid">
            ${postFxHtml}
          </div>
        </div>

        <!-- 5. FIXED POST-EFFECTS (2 FIXED BLOCKS) -->
        <div class="fixed-fx-section">
          <div class="fixed-fx-header">
            <div class="fixed-fx-title">
              <span>Stage 5: Fixed Post-Effects (2 Dedicated Blocks)</span>
              <span class="fixed-fx-pill">Fixed Chain</span>
            </div>
            <span style="font-size:11px;color:var(--fg-dim);">Air Chorus • Double Tracker</span>
          </div>
          <div class="fixed-fx-grid-2">
            ${fixedPostHtml}
          </div>
        </div>
      </div>

      <!-- Current Bank 5 Slots Ribbon -->
      <div style="background:var(--panel);border:1px solid var(--border);border-radius:var(--radius-lg);padding:14px 18px;display:flex;flex-direction:column;gap:8px;">
        <span style="font-size:11px;font-weight:700;color:var(--fg-dim);text-transform:uppercase;">Bank ${bank} Rigs (Quick Switch)</span>
        <div class="bank-slots-ribbon">
          ${ribbonHtml}
        </div>
      </div>

    </div>
  `;
}

function renderEffectPedalHtml(p, slotKey, fx) {
  if (!fx) return '';
  const colorClass = `fx-color-${fx.color || 'empty'}`;
  const stateClass = fx.on ? 'is-on' : 'is-off';
  const categoryLabel = (KEMPER_FX_CATEGORIES[fx.category] && KEMPER_FX_CATEGORIES[fx.category].label) || (fx.category || 'EFFECT').toUpperCase();

  const isEmpty = fx.id === 'empty' || fx.category === 'empty';
  const paramDefs = isEmpty ? [] : getEffectParamDefs(fx);

  let paramsHtml = '';
  if (isEmpty) {
    paramsHtml = `
      <div class="pedal-params-wrap pedal-empty-slot">
        <span class="pedal-empty-notice">(Empty Slot)</span>
      </div>
    `;
  } else {
    const rowsHtml = paramDefs.map(def => {
      const val = (fx.params && fx.params[def.key] !== undefined) ? fx.params[def.key] : def.default;
      const displayVal = formatParamValue(val, def.unit);
      return `
        <div class="pedal-param-row">
          <span class="pedal-param-label">${escapeHtml(def.label)}</span>
          <input type="range" class="pedal-param-slider"
                 min="${def.min}" max="${def.max}" step="${def.step}"
                 value="${val}"
                 oninput="onEffectParamTweak(${p.num}, '${slotKey}', '${def.key}', this.value, event)"
                 onmousedown="event.stopPropagation()"
                 ontouchstart="event.stopPropagation()"
                 onclick="event.stopPropagation()"
                 title="${escapeHtml(def.label)}: ${displayVal}">
          <span class="pedal-param-val" id="val-${p.num}-${slotKey}-${def.key}">${displayVal}</span>
        </div>
      `;
    }).join('');

    paramsHtml = `
      <div class="pedal-params-wrap" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" onclick="event.stopPropagation()">
        ${rowsHtml}
      </div>
    `;
  }

  const emptyClass = isEmpty ? 'is-empty-slot' : '';
  const effectTitle = isEmpty ? '(Empty)' : fx.name;
  const headerClickAttr = isEmpty ? '' : `onclick="toggleEffect(${p.num}, '${slotKey}')" style="cursor:pointer;" title="Click to toggle ${escapeHtml(effectTitle)}"`;
  const badgeText = isEmpty ? 'EMPTY' : (fx.on ? 'ON' : 'BYPASS');
  const footswitchClickAttr = isEmpty ? '' : `onclick="toggleEffect(${p.num}, '${slotKey}')" title="Click footswitch to toggle ${escapeHtml(effectTitle)}"`;

  return `
    <div class="effect-pedal ${colorClass} ${stateClass} ${emptyClass}" id="pedal-${p.num}-${slotKey}">
      <div class="pedal-stripe"></div>

      <div class="pedal-header" ${headerClickAttr}>
        <span class="pedal-name" title="${escapeHtml(fx.name)}">${escapeHtml(effectTitle)}</span>
        <span class="pedal-state-badge">${badgeText}</span>
      </div>

      <!-- Stomp Footswitch with Integrated LED -->
      <div class="stomp-switch-wrap ${isEmpty ? 'is-disabled' : ''}" ${footswitchClickAttr}>
        <div class="stomp-button">
          <div class="stomp-inner-bezel">
            <div class="stomp-inner-center stomp-led"></div>
          </div>
        </div>
      </div>

      <!-- Live Performance Parameter Tweaks (Effect selection locked for live play) -->
      ${paramsHtml}
    </div>
  `;
}

function getFilteredPresets() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  return list.filter(p => {
    // Search query
    if (state.filterQuery) {
      const q = state.filterQuery;
      const match = (p.name && p.name.toLowerCase().includes(q)) ||
        (p.amp && p.amp.toLowerCase().includes(q)) ||
        (p.cab && p.cab.toLowerCase().includes(q)) ||
        (p.author && p.author.toLowerCase().includes(q)) ||
        String(p.num) === q;
      if (!match) return false;
    }
    // Tone filter
    if (state.toneFilter !== 'all') {
      const g = p.gain !== null && p.gain !== undefined ? p.gain : 3.0;
      const tag = getGainToneTag(g);
      if (tag.key !== state.toneFilter) return false;
    }
    return true;
  });
}

function renderBankView(container, presets) {
  // Group presets by bank (1 to 10+)
  const banksMap = {};
  presets.forEach(p => {
    const b = p.bank || Math.ceil(p.num / 5);
    if (!banksMap[b]) banksMap[b] = [];
    banksMap[b].push(p);
  });

  let html = '';
  const bankKeys = Object.keys(banksMap).map(Number).sort((a, b) => a - b);

  bankKeys.forEach(bankNum => {
    const rigs = banksMap[bankNum];
    html += `
      <div class="bank-section" id="bank-section-${bankNum}">
        <div class="bank-header">
          <div class="bank-title-group">
            <span class="bank-badge">Bank ${bankNum}</span>
            ${renderBankLedsHtml(bankNum)}
            <span class="bank-name">Bank ${bankNum} (${rigs.length} Rigs)</span>
          </div>
          <span class="bank-summary">Slots ${rigs[0].num} – ${rigs[rigs.length - 1].num}</span>
        </div>
        <div class="bank-rigs-grid">
          ${rigs.map(p => renderPresetCardHtml(p)).join('')}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function renderGridView(container, presets) {
  container.innerHTML = `
    <div class="flat-grid">
      ${presets.map(p => renderPresetCardHtml(p)).join('')}
    </div>
  `;
}

function renderPresetCardHtml(p) {
  const isActive = state.activePresetNumber === p.num;
  const isScanning = state.isExtracting && state.currentScanIndex === p.num;
  const gain = p.gain !== null && p.gain !== undefined ? p.gain : 3.5;
  const { key: toneKey, toneClass, toneLabel } = getGainToneTag(gain);
  const gainPct = Math.min(100, Math.max(0, Math.round((gain / 10) * 100)));

  const bankNum = p.bank || Math.ceil(p.num / 5);
  const slotNum = p.slot || ((p.num - 1) % 5) + 1;
  const presetLedHtml = renderPresetLedHtml(bankNum);

  return `
    <div class="preset-card ${isActive ? 'active-kemper' : ''} ${p.isEmpty ? 'empty-rig' : ''}" 
         id="card-preset-${p.num}"
         onclick="auditionPreset(${p.num})">
      
      <div class="preset-card-top">
        <div class="preset-idx-group">
          <span class="preset-num">${String(p.num).padStart(3, '0')}</span>
          <span class="preset-slot">B${bankNum}#${slotNum}</span>
        </div>
        ${presetLedHtml}
        <span class="tone-badge ${toneClass}">${toneLabel}</span>
      </div>

      <div class="preset-name" title="${escapeHtml(p.name || '')}">${escapeHtml(p.name || `Preset #${p.num}`)}</div>

      <div class="preset-tags">
        <div class="tag-row">
          <span class="tag-val" title="${escapeHtml(p.comment || '')}">${escapeHtml(p.comment || '—')}</span>
        </div>
      </div>

      <div class="preset-card-footer" onclick="event.stopPropagation()">
        <div class="footer-gain" title="Amp Gain: ${gain.toFixed(1)} / 10">
          <span class="footer-gain-label">G ${gain.toFixed(1)}</span>
          <div class="footer-gain-bar">
            <div class="footer-gain-fill ${toneKey}" style="width: ${gainPct}%"></div>
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn-audition" onclick="openSinglePresetView(${p.num})">
            Details
          </button>
        </div>
      </div>

    </div>
  `;
}

function renderTableView(container, presets) {
  let rows = presets.map(p => {
    const gain = p.gain !== null && p.gain !== undefined ? p.gain.toFixed(1) : '—';
    const ampVol = p.ampVol !== null && p.ampVol !== undefined ? (p.ampVol > 0 ? '+' : '') + p.ampVol + ' dB' : '—';
    const rigVol = p.rigVol !== null && p.rigVol !== undefined ? (p.rigVol > 0 ? '+' : '') + p.rigVol + ' dB' : '—';
    const bass = p.bass !== null && p.bass !== undefined ? (p.bass > 0 ? '+' : '') + p.bass : '—';
    const mid = p.mid !== null && p.mid !== undefined ? (p.mid > 0 ? '+' : '') + p.mid : '—';
    const treb = p.treb !== null && p.treb !== undefined ? (p.treb > 0 ? '+' : '') + p.treb : '—';
    const pres = p.pres !== null && p.pres !== undefined ? (p.pres > 0 ? '+' : '') + p.pres : '—';

    return `
      <tr onclick="auditionPreset(${p.num})" style="cursor:pointer;" title="Click to switch preset on Kemper">
        <td style="font-family:var(--font-mono);font-weight:700;">#${p.num}</td>
        <td style="font-weight:600;color:#fff;">${escapeHtml(p.name || '')}</td>
        <td>${escapeHtml(p.amp || '—')}</td>
        <td style="font-family:var(--font-mono);color:var(--kemper-amber);font-weight:700;">${gain}</td>
        <td style="font-family:var(--font-mono);">${ampVol}</td>
        <td style="font-family:var(--font-mono);">${rigVol}</td>
        <td style="font-family:var(--font-mono);color:var(--fg-muted);">${bass} / ${mid} / ${treb} / ${pres}</td>
        <td onclick="event.stopPropagation()">
          <div style="display:flex;gap:4px;">
            <button class="btn-audition" style="padding:2px 8px;" onclick="openSinglePresetView(${p.num})">Details</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Rig Name</th>
            <th>Amp Model</th>
            <th>Gain</th>
            <th>Amp Vol</th>
            <th>Rig Vol</th>
            <th>B / M / T / P</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
}

function renderSetlistView(container, presets) {
  // Group by Bank for quick stage reading
  const banksMap = {};
  presets.forEach(p => {
    const b = p.bank || Math.ceil(p.num / 5);
    if (!banksMap[b]) banksMap[b] = [];
    banksMap[b].push(p);
  });

  let html = '<div class="setlist-view">';
  Object.keys(banksMap).map(Number).sort((a, b) => a - b).forEach(b => {
    const rigs = banksMap[b];
    html += `
      <div class="setlist-bank-card">
        <div class="setlist-bank-title">Bank ${b}</div>
        ${rigs.map(p => `
          <div class="setlist-item" onclick="auditionPreset(${p.num})" style="cursor:pointer;" title="Click to audition">
            <div class="setlist-item-left">
              <span class="setlist-slot-badge">S${p.slot || ((p.num - 1) % 5) + 1}</span>
              <span class="setlist-name">${escapeHtml(p.name)}</span>
            </div>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--kemper-amber);">
              ${p.gain !== null && p.gain !== undefined ? 'G:' + p.gain.toFixed(1) : ''}
            </span>
          </div>
        `).join('')}
      </div>
    `;
  });
  html += '</div>';
  container.innerHTML = html;
}

// ── Interactive Controls: Audition & Tweak ────────────────────────────────────
function auditionPreset(num) {
  selectPresetByNum(num);
}

function highlightActivePresetCard(num) {
  document.querySelectorAll('.preset-card').forEach(c => c.classList.remove('active-kemper'));
  const el = $(`card-preset-${num}`);
  if (el) el.classList.add('active-kemper');
}

// ── Modal Details Inspector ──────────────────────────────────────────────────
function openPresetModal(num) {
  const p = state.presets[num];
  if (!p) return;

  $('modalSlotHeader').textContent = `Bank ${p.bank || Math.ceil(num / 5)} • Slot ${p.slot || ((num - 1) % 5) + 1} • Preset #${num}`;
  $('modalPresetName').textContent = p.name || `Preset #${num}`;

  const gain = p.gain !== null && p.gain !== undefined ? p.gain : 3.5;
  const ampVol = p.ampVol !== null && p.ampVol !== undefined ? p.ampVol : 0.0;
  const rigVol = p.rigVol !== null && p.rigVol !== undefined ? p.rigVol : 0.0;
  const bass = p.bass !== null && p.bass !== undefined ? p.bass : 0.0;
  const mid = p.mid !== null && p.mid !== undefined ? p.mid : 0.0;
  const treb = p.treb !== null && p.treb !== undefined ? p.treb : 0.0;
  const pres = p.pres !== null && p.pres !== undefined ? p.pres : 0.0;

  $('modalBody').innerHTML = `
    <!-- Top info cards -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
      <div class="metric-card">
        <span class="metric-lbl">Amplifier</span>
        <span style="font-size:15px;font-weight:700;color:#fff;">${escapeHtml(p.amp || '—')}</span>
        <span class="metric-sub">${escapeHtml(p.author || 'Author unspecified')}</span>
      </div>
      <div class="metric-card">
        <span class="metric-lbl">Cabinet</span>
        <span style="font-size:15px;font-weight:700;color:#fff;">${escapeHtml(p.cab || '—')}</span>
        <span class="metric-sub">Speaker section</span>
      </div>
    </div>

    <!-- Rotary Knobs & Sliders -->
    <div>
      <h3 style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--fg-muted);letter-spacing:0.05em;margin-bottom:10px;">
        Tone Stack & Gain Settings
      </h3>
      <div class="knobs-grid">
        <div class="knob-box">
          <span class="knob-title">Gain</span>
          <span class="knob-display" style="color:var(--kemper-amber);">${gain.toFixed(1)}</span>
          <input type="range" min="0" max="10" step="0.1" value="${gain}" 
                 oninput="onLiveSliderTweak('gain', this.value, ${num})">
        </div>
        <div class="knob-box">
          <span class="knob-title">Amp Vol</span>
          <span class="knob-display">${ampVol > 0 ? '+' : ''}${ampVol.toFixed(1)} dB</span>
          <input type="range" min="-12" max="12" step="0.5" value="${ampVol}" 
                 oninput="onLiveSliderTweak('ampVol', this.value, ${num})">
        </div>
        <div class="knob-box">
          <span class="knob-title">Bass</span>
          <span class="knob-display">${bass > 0 ? '+' : ''}${bass.toFixed(1)}</span>
          <input type="range" min="-5" max="5" step="0.2" value="${bass}" 
                 oninput="onLiveSliderTweak('bass', this.value, ${num})">
        </div>
        <div class="knob-box">
          <span class="knob-title">Middle</span>
          <span class="knob-display">${mid > 0 ? '+' : ''}${mid.toFixed(1)}</span>
          <input type="range" min="-5" max="5" step="0.2" value="${mid}" 
                 oninput="onLiveSliderTweak('middle', this.value, ${num})">
        </div>
        <div class="knob-box">
          <span class="knob-title">Treble</span>
          <span class="knob-display">${treb > 0 ? '+' : ''}${treb.toFixed(1)}</span>
          <input type="range" min="-5" max="5" step="0.2" value="${treb}" 
                 oninput="onLiveSliderTweak('treble', this.value, ${num})">
        </div>
        <div class="knob-box">
          <span class="knob-title">Presence</span>
          <span class="knob-display">${pres > 0 ? '+' : ''}${pres.toFixed(1)}</span>
          <input type="range" min="-5" max="5" step="0.2" value="${pres}" 
                 oninput="onLiveSliderTweak('presence', this.value, ${num})">
        </div>
      </div>
    </div>

    <!-- Metadata Details -->
    <div style="background:#0c1018;border:1px solid var(--border);border-radius:var(--radius);padding:12px 16px;display:flex;flex-direction:column;gap:6px;font-size:12px;">
      <div><strong style="color:var(--fg-dim);">Creation Date:</strong> ${p.date || '—'}</div>
      <div><strong style="color:var(--fg-dim);">Rig Comment:</strong> ${escapeHtml(p.comment || 'None')}</div>
      <div><strong style="color:var(--fg-dim);">Rig Volume:</strong> ${rigVol > 0 ? '+' : ''}${rigVol} dB</div>
      <div><strong style="color:var(--fg-dim);">MIDI Program Change:</strong> PC #${num - 1}</div>
    </div>

    <!-- Actions -->
    <div style="display:flex;justify-content:flex-end;gap:10px;">
      <button class="btn-primary" onclick="auditionPreset(${num});closePresetModal();">
        Audition this Rig
      </button>
    </div>
  `;

  $('presetModal').classList.add('open');
}

function onLiveSliderTweak(paramKey, val, presetNum) {
  const p = state.presets[presetNum];
  if (!p) return;
  const numVal = parseFloat(val);
  p[paramKey] = numVal;

  // Update live DOM display immediately
  const disp = $(`knob-disp-${paramKey}`);
  if (disp) {
    if (paramKey === 'ampVol') {
      disp.textContent = (numVal > 0 ? '+' : '') + numVal.toFixed(1) + ' dB';
    } else if (paramKey === 'gain') {
      disp.textContent = numVal.toFixed(1);
    } else {
      disp.textContent = (numVal > 0 ? '+' : '') + numVal.toFixed(1);
    }
  }

  // Send real-time Single Parameter Change (Func 0x01)
  if (state.outPort) {
    let page = 0x0A, param = 0x04, rawVal = 0;
    if (paramKey === 'gain') {
      page = ADDR.ampGain.page; param = ADDR.ampGain.param;
      rawVal = Math.round((numVal / 10) * 16383);
    } else if (paramKey === 'ampVol') {
      page = ADDR.ampVolume.page; param = ADDR.ampVolume.param;
      rawVal = Math.round(((numVal + 12) / 24) * 16383);
    } else if (paramKey === 'bass' && ADDR.bass) {
      page = ADDR.bass.page; param = ADDR.bass.param;
      rawVal = Math.round(((numVal + 5) / 10) * 16383);
    } else if (paramKey === 'middle' && ADDR.middle) {
      page = ADDR.middle.page; param = ADDR.middle.param;
      rawVal = Math.round(((numVal + 5) / 10) * 16383);
    } else if (paramKey === 'treble' && ADDR.treble) {
      page = ADDR.treble.page; param = ADDR.treble.param;
      rawVal = Math.round(((numVal + 5) / 10) * 16383);
    } else if (paramKey === 'presence' && ADDR.presence) {
      page = ADDR.presence.page; param = ADDR.presence.param;
      rawVal = Math.round(((numVal + 5) / 10) * 16383);
    }
    const msb = (rawVal >> 7) & 0x7F;
    const lsb = rawVal & 0x7F;
    const msg = [0xF0, ...KEMPER_MANU_ID, PRODUCT_PROFILER, DEVICE_ID_OMNI, FUNC_PARAM_CHANGE, 0x00, page, param, msb, lsb, 0xF7];
    sendRawMidi(msg, `Tweak ${paramKey} to ${val}`);
  }

  scheduleSavePresets();
}

function onWahModeChange(presetNum, modeVal, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const p = state.presets[presetNum];
  if (!p) return;
  ensurePresetEffects(p);
  const fx = p.fixedPre && p.fixedPre.wah;
  if (!fx) return;

  const idx = Math.max(0, Math.min(WAH_PEDAL_MODES.length - 1, parseInt(modeVal, 10) || 0));
  fx.pedalMode = idx;
  sendParamChange(0x05, 0x16, idx);
  sendNRPN(0x05, 0x16, idx);
  scheduleSavePresets();
  addDiag('TX', `Fixed Pre (Wah) Mode → ${WAH_PEDAL_MODES[idx]} [Page 0x05 Param 0x16 = ${idx}]`);
}

function closePresetModal() {
  $('presetModal').classList.remove('open');
}
function closeModalOnBackdrop(e) {
  if (e.target === $('presetModal')) closePresetModal();
}

// ── Metrics Calculation ──────────────────────────────────────────────────────
function updateMetrics() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  $('metricTotal').textContent = list.length;
  const maxNum = list.reduce((m, p) => Math.max(m, p.num || 0), 0) || 100;
  const totalBanks = Math.ceil(maxNum / 5);
  if ($('metricRangeSub')) {
    $('metricRangeSub').textContent = `Slots 1 – ${maxNum} (${totalBanks} Banks)`;
  }

  const extractedCount = list.filter(p => !p.isEmpty).length;
  $('metricExtracted').textContent = extractedCount;
  $('metricExtractedSub').textContent = `${list.length - extractedCount} empty`;

  // Average Gain calculation (if metric element is present)
  if ($('metricAvgGain')) {
    const validGains = list.map(p => p.gain).filter(g => g !== null && g !== undefined);
    if (validGains.length > 0) {
      const avg = validGains.reduce((a, b) => a + b, 0) / validGains.length;
      $('metricAvgGain').textContent = avg.toFixed(1);
    } else {
      $('metricAvgGain').textContent = '—';
    }
  }

  if (state.lastScanTimestamp) {
    const d = new Date(state.lastScanTimestamp);
    $('metricScanDate').textContent = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

// ── Export & Import Utilities ────────────────────────────────────────────────
function exportToJson() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  if (list.length === 0) {
    alert('No extracted presets to export. Please extract or load presets first.');
    return;
  }

  const exportData = {
    generator: "Kemper Profiler Player Preset Extractor",
    exportedAt: new Date().toISOString(),
    totalPresets: list.length,
    presets: list
  };

  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kemper-player-presets-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  addDiag('SYS', `Exported ${list.length} presets to JSON file.`);
}

function exportToCsv() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  if (list.length === 0) {
    alert('No presets to export.');
    return;
  }

  const headers = ['Preset', 'Bank', 'Slot', 'RigName', 'AmpModel', 'Cabinet', 'Author', 'Gain', 'AmpVol_dB', 'RigVol_dB', 'Bass', 'Middle', 'Treble', 'Presence', 'Definition', 'Clarity', 'Date', 'Comment'];
  const rows = list.map(p => [
    p.num,
    p.bank || Math.ceil(p.num / 5),
    p.slot || ((p.num - 1) % 5) + 1,
    `"${(p.name || '').replace(/"/g, '""')}"`,
    `"${(p.amp || '').replace(/"/g, '""')}"`,
    `"${(p.cab || '').replace(/"/g, '""')}"`,
    `"${(p.author || '').replace(/"/g, '""')}"`,
    p.gain !== null && p.gain !== undefined ? p.gain : '',
    p.ampVol !== null && p.ampVol !== undefined ? p.ampVol : '',
    p.rigVol !== null && p.rigVol !== undefined ? p.rigVol : '',
    p.bass !== null && p.bass !== undefined ? p.bass : '',
    p.mid !== null && p.mid !== undefined ? p.mid : '',
    p.treb !== null && p.treb !== undefined ? p.treb : '',
    p.pres !== null && p.pres !== undefined ? p.pres : '',
    p.def !== null && p.def !== undefined ? p.def : '',
    p.clar !== null && p.clar !== undefined ? p.clar : '',
    `"${(p.date || '').replace(/"/g, '""')}"`,
    `"${(p.comment || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kemper-player-presets-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  addDiag('SYS', `Exported ${list.length} presets to CSV spreadsheet.`);
}

function getSetlistEffectShortCode(fx) {
  if (!fx || fx.id === 'empty' || fx.category === 'empty') return '';
  const map = {
    compressor: 'CMP',
    tremolo: 'TRM',
    boost: 'BST',
    distortion: 'DIS',
    overdrive: 'DIS',
    fuzz: 'DIS',
    phaser: 'PHA',
    vibe: 'PHA',
    flanger: 'FLA',
    chorus: 'CHR',
    rotary: 'CHR',
    vibrato: 'CHR',
    delay: 'DLY',
    reverb: 'REV',
    eq: 'EQ',
    wah: 'WAH',
    filter: 'NG',
    pitch: 'PIT',
    transpose: 'PIT'
  };
  if (map[fx.category]) return map[fx.category];
  return (fx.name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
}

function buildFxRow1ForExport(p, bank, slot) {
  const cfgPresets = state.rigPlayerConfig && state.rigPlayerConfig.effectButtons && state.rigPlayerConfig.effectButtons.presets;
  const pgmKey = `${bank}-${slot}`;
  const numKey = String(p.num);
  const hasExplicitCfg = Boolean(
    cfgPresets && (Array.isArray(cfgPresets[pgmKey]) || Array.isArray(cfgPresets[numKey]))
  );

  if (!Array.isArray(p.effectButtons) || p.effectButtons.length === 0) {
    return [];
  }

  const hasCustomLabel = p.effectButtons.some((b, idx) => {
    const lbl = (b && b.label !== undefined ? String(b.label) : '').trim();
    if (!lbl) return false;
    return hasExplicitCfg || lbl !== `FX${idx + 1}`;
  });

  if (!hasCustomLabel) {
    return [];
  }

  const row = p.effectButtons.map(b => {
    const lbl = (b && b.label !== undefined ? String(b.label) : '').trim();
    return { [lbl]: (b && b.on) ? 1 : 0 };
  });

  // Trim trailing unconfigured/empty entries while preserving CC positional indices for earlier buttons
  while (row.length > 0 && Object.keys(row[row.length - 1])[0] === '') {
    row.pop();
  }
  return row;
}

function buildKpPresetsExport(presetsInput) {
  const list = (presetsInput || state.presets)
    .filter(p => p !== undefined && p !== null)
    .slice()
    .sort((a, b) => a.num - b.num);

  return list.map(p => {
    ensurePresetEffects(p);
    const bank = p.bank || Math.ceil(p.num / 5);
    const slot = p.slot || (((p.num - 1) % 5) + 1);
    const pgm = `${bank}-${slot}`;

    if (p.isEmpty) {
      return { pgm, label: '' };
    }

    const fx = p.effects;
    const fxRow1 = buildFxRow1ForExport(p, bank, slot);
    const fxRow2 = ['a', 'b', 'c', 'd', 'x', 'mod', 'dly', 'rev'].map(k => {
      const slotFx = fx[k];
      const code = getSetlistEffectShortCode(slotFx);
      const val = (slotFx && slotFx.id !== 'empty' && slotFx.category !== 'empty' && slotFx.on) ? 1 : 0;
      return { [code]: val };
    });

    return {
      pgm,
      label: p.name || `Rig ${bank}-${slot}`,
      effects: [fxRow1, fxRow2]
    };
  });
}

function exportToSetlistFormat() {
  const list = state.presets.filter(p => p !== undefined && p !== null);
  if (list.length === 0) {
    alert('No extracted presets found. Please extract presets first.');
    return;
  }

  // Format matching devices/kp.json "presets" array schema
  const formatted = buildKpPresetsExport(list);

  const jsonText = JSON.stringify(formatted, null, 2);
  navigator.clipboard.writeText(jsonText).then(() => {
    alert(`Copied ${formatted.length} presets to clipboard in kp.json format!\n\nYou can now paste this directly into the "presets" array of devices/kp.json.`);
    addDiag('SYS', `Copied ${formatted.length} presets in kp.json format to clipboard.`);
  }).catch(err => {
    console.error('Clipboard copy failed:', err);
    // Fallback: download as json
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'setlist-presets-snippet.json';
    a.click();
    URL.revokeObjectURL(url);
    addDiag('SYS', `Downloaded ${formatted.length} presets in Setlist.json format.`);
  });
}

function importFromJson(e) {
  importFromFile(e);
}

function importFromFile(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const text = evt.target.result;
    if (file.name.toLowerCase().endsWith('.csv')) {
      parseAndImportRigManagerCsv(text, file.name);
    } else {
      try {
        const data = JSON.parse(text);
        if (Array.isArray(data.presets)) {
          state.presets = data.presets;
          state.lastScanTimestamp = data.exportedAt || new Date().toISOString();
          state.presets.forEach(p => { if (p) ensurePresetEffects(p); });
          savePresets();
          updateMetrics();
          renderPresetsView();
          addDiag('SYS', `Imported ${data.presets.length} presets from file "${file.name}".`);
        } else {
          alert('Invalid JSON file format: Missing "presets" array.');
        }
      } catch (err) {
        alert('Failed to parse JSON file: ' + err.message);
      }
    }
  };
  reader.readAsText(file);
}

function parseAndImportRigManagerCsv(csvText, fileName) {
  try {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) {
      alert('CSV file is empty or missing data rows.');
      return;
    }

    const parseCsvLine = (line) => {
      const values = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if ((ch === ',' || ch === ';') && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      values.push(current.trim());
      return values;
    };

    const headers = parseCsvLine(lines[0]).map(h => h.replace(/^"|"$/g, '').toLowerCase());
    const findCol = (pattern) => headers.findIndex(h => pattern.test(h));

    const colRigName = findCol(/rig\s*name|^name$/i);
    const colAuthor = findCol(/author/i);
    const colAmp = findCol(/amp(\s*name|\s*model)?$/i);
    const colCab = findCol(/cab(inet)?(\s*name|\s*model)?$/i);
    const colGain = findCol(/gain/i);
    const colComment = findCol(/comment/i);

    let count = 0;
    for (let i = 1; i < lines.length && count < 625; i++) {
      const row = parseCsvLine(lines[i]);
      const rigName = colRigName >= 0 && row[colRigName] ? row[colRigName].replace(/^"|"$/g, '') : '';
      if (!rigName) continue;

      count++;
      const presetNum = count;
      const bank = Math.ceil(presetNum / 5);
      const slot = ((presetNum - 1) % 5) + 1;

      const p = {
        num: presetNum,
        bank,
        slot,
        name: rigName,
        amp: colAmp >= 0 && row[colAmp] ? row[colAmp].replace(/^"|"$/g, '') : 'Kemper Amp',
        cab: colCab >= 0 && row[colCab] ? row[colCab].replace(/^"|"$/g, '') : 'Kemper Cab',
        author: colAuthor >= 0 && row[colAuthor] ? row[colAuthor].replace(/^"|"$/g, '') : 'Rig Manager',
        comment: colComment >= 0 && row[colComment] ? row[colComment].replace(/^"|"$/g, '') : '',
        gain: colGain >= 0 && !isNaN(parseFloat(row[colGain])) ? parseFloat(row[colGain]) : 3.5,
        ampVol: 0.0,
        rigVol: 0.0,
        bass: 0.0, mid: 0.0, treb: 0.0, pres: 0.0, def: 7.0, clar: 7.0
      };
      ensurePresetEffects(p);
      state.presets[presetNum] = p;
    }

    savePresets();
    updateMetrics();
    renderPresetsView();
    addDiag('SYS', `Imported ${count} presets from Rig Manager CSV "${fileName}" (Zero MIDI switching required).`);
    alert(`Successfully imported ${count} presets from Rig Manager CSV "${fileName}"!`);
  } catch (err) {
    alert('Failed to parse Rig Manager CSV: ' + err.message);
  }
}

async function loadFromWorkspaceSetlistJson() {
  try {
    let kp = null;
    // Try loading devices/kp.json directly first
    let kpRes = await fetch('devices/kp.json').catch(() => null);
    if (!kpRes || !kpRes.ok) kpRes = await fetch('../devices/kp.json').catch(() => null);
    if (kpRes && kpRes.ok) {
      kp = await kpRes.json();
    } else {
      let res = await fetch('Setlist.json').catch(() => null);
      if (!res || !res.ok) res = await fetch('../Setlist.json').catch(() => null);
      if (!res.ok) throw new Error('HTTP ' + res.status + ' (' + res.statusText + ')');
      const data = await res.json();
      kp = data.devices && data.devices.find(d => d && typeof d === 'object' && d.name && d.name.toLowerCase().includes('kemper'));
    }
    if (!kp || !Array.isArray(kp.presets) || kp.presets.length === 0) {
      alert('devices/kp.json was read, but no Kemper Profiler Player presets were found.');
      return;
    }

    const fxMap = {
      'CMP': { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'amber' },
      'CMP': { id: 'dyn_compressor', name: 'Compressor', category: 'compressor', color: 'turquoise' },
      'TRM': { id: 'mod_tremolo', name: 'Tube Bias Tremolo', category: 'tremolo', color: 'blue' },
      'BST': { id: 'bst_pure', name: 'Pure Boost', category: 'boost', color: 'red' },
      'BST': { id: 'bst_pure', name: 'Pure Booster', category: 'boost', color: 'red' },
      'DIS': { id: 'drv_greenscream', name: 'Green Scream', category: 'distortion', color: 'red' },
      'PHA': { id: 'mod_phasero', name: 'Phaser O-Type', category: 'phaser', color: 'purple' },
      'PHA': { id: 'mod_phaser', name: 'Phaser', category: 'phaser', color: 'purple' },
      'FLA': { id: 'mod_flanger', name: 'Flanger', category: 'flanger', color: 'purple' },
      'CHR': { id: 'mod_vintagechr', name: 'Vintage Chorus', category: 'chorus', color: 'blue' },
      'DLY': { id: 'dly_tap', name: 'Tap Delay', category: 'delay', color: 'green' },
      'REV': { id: 'rev_spring', name: 'Spring Reverb', category: 'reverb', color: 'green' },
      'DLY': { id: 'dly_single', name: 'Single Delay', category: 'delay', color: 'green' },
      'REV': { id: 'rev_easy', name: 'Easy Reverb', category: 'reverb', color: 'green' },
      'EQ': { id: 'eq_graphic', name: 'Graphic EQ', category: 'eq', color: 'cyan' },
      '': { id: 'empty', name: '(Empty / Bypass)', category: 'empty', color: 'empty' }
    };

    const slotKeys = ['a', 'b', 'c', 'd', 'x', 'mod', 'dly', 'rev'];
    const slotLabels = ['Stomp A', 'Stomp B', 'Stomp C', 'Stomp D', 'Module X', 'Module MOD', 'Delay', 'Reverb'];
    const slotCcs = [17, 18, 19, 20, 22, 24, 27, 29];
    const slotPages = [0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39];

    state.presets = [];
    kp.presets.forEach((rawP, idx) => {
      const presetNum = idx + 1;
      let bank = Math.ceil(presetNum / 5);
      let slot = ((presetNum - 1) % 5) + 1;
      if (rawP.pgm && rawP.pgm.includes('-')) {
        const parts = rawP.pgm.split('-');
        bank = parseInt(parts[0], 10) || bank;
        slot = parseInt(parts[1], 10) || slot;
      }

      const isSolo = rawP.label && /solo/i.test(rawP.label);
      const isLead = rawP.label && /lead|cru/i.test(rawP.label);
      const defaultGain = isSolo ? 7.2 : (isLead ? 5.5 : 2.4);

      const p = {
        num: presetNum,
        bank: bank,
        slot: slot,
        name: rawP.label || `Rig ${bank}-${slot}`,
        amp: rawP.amp || (rawP.label && rawP.label.includes('AC20') ? 'Morgan AC20' : 'Kemper Amp'),
        cab: rawP.cab || 'Kemper Cab',
        author: 'Setlist.json',
        gain: rawP.gain !== undefined ? rawP.gain : defaultGain,
        ampVol: 0.0,
        rigVol: 0.0,
        bass: 0.0, mid: 0.0, treb: 0.0, pres: 0.0, def: 7.5, clar: 7.0
      };

      ensurePresetEffects(p);

      // Map effects from Setlist.json row 2
      if (Array.isArray(rawP.effects) && rawP.effects[1] && Array.isArray(rawP.effects[1])) {
        const row2 = rawP.effects[1];
        slotKeys.forEach((key, slotIdx) => {
          if (row2[slotIdx]) {
            const fxKey = Object.keys(row2[slotIdx])[0] || '';
            const isOn = row2[slotIdx][fxKey] === 1;
            const item = fxMap[fxKey] || fxMap[''];
            p.effects[key] = {
              slot: key,
              slotLabel: slotLabels[slotIdx],
              cc: slotCcs[slotIdx],
              page: slotPages[slotIdx],
              id: item.id,
              name: item.name,
              category: item.category,
              color: item.color,
              on: isOn
            };
          }
        });
      }

      // Map Effect Buttons I-IIII (and legacy fixed effects) from kp.json row 1
      if (Array.isArray(rawP.effects) && rawP.effects[0] && Array.isArray(rawP.effects[0])) {
        const row1 = rawP.effects[0];
        for (let i = 0; i < 4; i++) {
          if (row1[i]) {
            const k = Object.keys(row1[i])[0] || '';
            const val = row1[i][k] === 1;
            p.effectButtons[i] = { label: k, on: val, cc: 75 + i };
          }
        }
        row1.forEach(item => {
          const k = Object.keys(item)[0];
          const val = item[k] === 1;
          if (k === 'PRE-BST' && p.fixedPre && p.fixedPre.pureBoost) p.fixedPre.pureBoost.on = val;
          if (k === 'CHR' && p.fixedPre && p.fixedPre.vintageChorus) p.fixedPre.vintageChorus.on = val;
        });
      }

      state.presets[presetNum] = p;
    });

    state.selectedPresetNumber = 1;
    savePresets();
    updateMetrics();
    renderPresetsView();
    addDiag('SYS', `Loaded ${kp.presets.length} presets directly from Setlist.json.`);
    alert(`Loaded ${kp.presets.length} presets from Setlist.json!`);
  } catch (err) {
    console.error('Failed to load Setlist.json:', err);
    alert('Failed to load Setlist.json: ' + err.message);
  }
}

function openSetlistPrint() {
  setViewMode('setlist');
  setTimeout(() => window.print(), 300);
}

// ── Diagnostics Console Helper ───────────────────────────────────────────────
function addDiag(type, msg) {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  const logEl = $('diagLog');
  if (!logEl) return;

  const div = document.createElement('div');
  div.className = 'log-line';
  div.innerHTML = `
    <span class="log-time">[${time}]</span>
    <span class="log-${type.toLowerCase()}">${type}</span>
    <span class="log-text">${escapeHtml(msg)}</span>
  `;

  if (logEl.prepend) {
    logEl.prepend(div);
  } else if (logEl.appendChild) {
    logEl.appendChild(div);
  }

  if (logEl.children) {
    while (logEl.children.length > 250) {
      logEl.removeChild(logEl.lastChild);
    }
  }
}

function probePostFixedFx() {
  if (!state.outPort) {
    alert('Please connect your Kemper MIDI OUT port first.');
    return;
  }
  addDiag('SYS', 'Probing Kemper Page 5 (0x05) Post-FX parameters 0x24..0x2D (36..45)...');
  for (let p = 0x24; p <= 0x2D; p++) {
    setTimeout(() => {
      sendParamRequest(0x05, p, `Post-FX P:5 N:${p} (0x${p.toString(16).toUpperCase()})`);
    }, (p - 0x24) * 25);
  }
}

function syncFullScreenButton() {
  const btn = $('btnFullScreenToggle');
  if (btn) {
    const isFs = Boolean(document.fullscreenElement);
    btn.setAttribute('aria-pressed', String(isFs));
    btn.textContent = isFs ? '⇙' : '⇗';
  }
  updateScreenInfoMetric();
}

async function toggleFullScreenMode() {
  const isFs = Boolean(document.fullscreenElement);
  try {
    if (!isFs && document.documentElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (isFs && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch (err) {
    console.warn('Fullscreen toggle failed:', err);
  }
  syncFullScreenButton();
}

function closeRigPlayerApp() {
  if (typeof nw !== 'undefined' && nw.Window && typeof nw.Window.get === 'function') {
    nw.Window.get().close();
    return;
  }
  window.close();
}

function updateScreenInfoMetric() {
  const sizeEl = $('metricScreenSize');
  const scaleEl = $('metricScreenScale');
  if (!sizeEl && !scaleEl) return;

  const w = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 0;
  const h = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 0;
  const dprRaw = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
  const dpr = Number(dprRaw).toFixed(2).replace(/\.?0+$/, '');
  const vpScale = (typeof window !== 'undefined' && window.visualViewport && window.visualViewport.scale)
    ? Number(window.visualViewport.scale).toFixed(2).replace(/\.?0+$/, '')
    : null;

  if (sizeEl) sizeEl.textContent = `${w} × ${h}`;
  if (scaleEl) {
    scaleEl.textContent = vpScale && vpScale !== '1'
      ? `Scale: ${dpr}x (Zoom ${vpScale}x)`
      : `Scale: ${dpr}x`;
  }
}

function clearDiagLog() {
  $('diagLog').innerHTML = '';
}

function copyDiagLog() {
  const lines = Array.from($('diagLog').children).map(c => c.textContent).join('\n');
  navigator.clipboard.writeText(lines).then(() => alert('Log copied to clipboard!'));
}

// ── 3. Setlist Tab (mirrors Setlist.html / Setlist.js) ───────────────────────
const setlistTabState = {
  data: null,
  selectedKey: '0:0',
  displayMode: 'setlist', // 'setlist' | 'songs'
  currentSongIdx: 0,
  soloActive: false,
  preSoloPresetNum: null,
  effectGroupIdx: 0,
  zoom: 1.0
};

function parseRigToPresetNum(rigStr) {
  if (!rigStr) return null;
  const s = String(rigStr).trim();
  const m = s.match(/^(\d+)-(\d+)$/);
  if (m) {
    const bank = parseInt(m[1], 10);
    const slot = parseInt(m[2], 10);
    if (bank >= 1 && slot >= 1 && slot <= 5) {
      return (bank - 1) * 5 + slot;
    }
  }
  const n = parseInt(s, 10);
  return (!isNaN(n) && n >= 1) ? n : null;
}

async function loadSetlistTabData() {
  try {
    let savedKey = null;
    let savedZoom = null;
    try {
      savedKey = localStorage.getItem('rig_player_setlist_key');
      savedZoom = parseFloat(localStorage.getItem('rig_player_setlist_zoom'));
    } catch (e) { }
    if (!isNaN(savedZoom) && savedZoom >= 0.7 && savedZoom <= 1.6) {
      setlistTabState.zoom = savedZoom;
    }

    let res = await fetch('Setlist.json').catch(() => null);
    if (!res || !res.ok) res = await fetch('rig-player/Setlist.json').catch(() => null);
    if (!res || !res.ok) return;

    const json = await res.json();
    if (!json || !Array.isArray(json.bands) || json.bands.length === 0) return;
    setlistTabState.data = json;

    const sel = $('slSetlistSelect');
    if (sel) {
      sel.innerHTML = json.bands.map((band, bi) => {
        const sls = Array.isArray(band.setlists) && band.setlists.length > 0
          ? band.setlists
          : [{ name: `${band.name} Songs`, songs: band.songs || [] }];
        const opts = sls.map((sl, si) =>
          `<option value="${bi}:${si}">${escapeHtml(band.name)} — ${escapeHtml(sl.name)}</option>`
        ).join('');
        return `<optgroup label="${escapeHtml(band.name)}">${opts}</optgroup>`;
      }).join('');

      if (savedKey && sel.querySelector(`option[value="${savedKey}"]`)) {
        setlistTabState.selectedKey = savedKey;
      } else {
        setlistTabState.selectedKey = '0:0';
      }
      sel.value = setlistTabState.selectedKey;
    }

    if (state.currentMainTab === 'setlist') {
      renderSetlistTab();
    }
  } catch (err) {
    console.warn('Could not load Setlist.json for 3. Setlist tab:', err);
  }
}

function getSetlistTabBandAndList() {
  const data = setlistTabState.data;
  if (!data || !Array.isArray(data.bands) || data.bands.length === 0) return null;
  const [biRaw, siRaw] = String(setlistTabState.selectedKey || '0:0').split(':');
  const bi = Math.max(0, Math.min(data.bands.length - 1, parseInt(biRaw, 10) || 0));
  const band = data.bands[bi];
  const setlists = Array.isArray(band.setlists) && band.setlists.length > 0
    ? band.setlists
    : [{ name: `${band.name} Songs`, songs: band.songs || [] }];
  const si = Math.max(0, Math.min(setlists.length - 1, parseInt(siRaw, 10) || 0));
  return { band, setlist: setlists[si] };
}

function getSetlistTabResolvedSongs() {
  const ctx = getSetlistTabBandAndList();
  if (!ctx) return [];
  const { band, setlist } = ctx;
  const catalog = Array.isArray(band.songs) ? band.songs : [];
  const byTitle = new Map();
  catalog.forEach(s => {
    if (s && s.title) byTitle.set(String(s.title).trim().toLowerCase(), s);
  });

  if (setlistTabState.displayMode === 'songs') {
    return catalog
      .filter(s => s && s.title && String(s.title).trim().toLowerCase() !== 'break')
      .slice()
      .sort((a, b) => String(a.title).localeCompare(String(b.title)));
  }

  return (setlist.songs || []).map(entry => {
    const title = String((entry && entry.title) || '').trim();
    if (!title || title.toLowerCase() === 'break') {
      return { title: title || 'BREAK', isBreak: true };
    }
    const found = byTitle.get(title.toLowerCase());
    return found ? { ...found, ...entry } : { title };
  });
}

function onSetlistSelectChange(val) {
  setlistTabState.selectedKey = val || '0:0';
  setlistTabState.currentSongIdx = 0;
  setlistTabState.soloActive = false;
  try { localStorage.setItem('rig_player_setlist_key', setlistTabState.selectedKey); } catch (e) { }
  renderSetlistTab();
}

function toggleSetlistDisplayMode() {
  setlistTabState.displayMode = setlistTabState.displayMode === 'setlist' ? 'songs' : 'setlist';
  setlistTabState.currentSongIdx = 0;
  const btn = $('slModeToggleBtn');
  if (btn) btn.textContent = setlistTabState.displayMode === 'setlist' ? 'Mode: Setlist' : 'Mode: All Songs';
  renderSetlistTab();
}

function selectSetlistSong(idx) {
  const songs = getSetlistTabResolvedSongs();
  if (idx < 0 || idx >= songs.length) return;
  const song = songs[idx];
  if (!song || song.isBreak) return;

  setlistTabState.currentSongIdx = idx;
  setlistTabState.soloActive = false;
  setlistTabState.preSoloPresetNum = null;
  setlistTabState.effectGroupIdx = 0;

  const rigStr = song.rig || song.kp;
  const presetNum = parseRigToPresetNum(rigStr);
  if (presetNum) {
    selectPresetByNum(presetNum, { skipListRender: true });
  }

  renderSetlistTab();
}

function setlistPrevSong() {
  const songs = getSetlistTabResolvedSongs();
  for (let i = setlistTabState.currentSongIdx - 1; i >= 0; i--) {
    if (!songs[i].isBreak) {
      selectSetlistSong(i);
      return;
    }
  }
}

function setlistNextSong() {
  const songs = getSetlistTabResolvedSongs();
  for (let i = setlistTabState.currentSongIdx + 1; i < songs.length; i++) {
    if (!songs[i].isBreak) {
      selectSetlistSong(i);
      return;
    }
  }
}

function resolveSetlistSoloRig(band, song) {
  const soloRigs = band && band.cfg && Array.isArray(band.cfg['solo-rigs'])
    ? band.cfg['solo-rigs']
    : ['5-4', '6-4', '6-5'];
  let idx = 0;
  if (song && song.solo !== undefined && song.solo !== null) {
    const parsed = parseInt(song.solo, 10);
    if (!isNaN(parsed)) {
      idx = Math.max(0, Math.min(soloRigs.length - 1, parsed - 1));
    }
  }
  const rigStr = soloRigs[idx] || '5-4';
  return { rigStr, presetNum: parseRigToPresetNum(rigStr) || 24 };
}

function toggleSetlistSolo() {
  const ctx = getSetlistTabBandAndList();
  const songs = getSetlistTabResolvedSongs();
  const song = songs[setlistTabState.currentSongIdx];
  const baseRig = song ? parseRigToPresetNum(song.rig || song.kp) : state.selectedPresetNumber;

  if (!setlistTabState.soloActive) {
    setlistTabState.preSoloPresetNum = state.selectedPresetNumber || baseRig || 1;
    const { presetNum: soloPreset } = resolveSetlistSoloRig(ctx ? ctx.band : null, song);
    setlistTabState.soloActive = true;
    selectPresetByNum(soloPreset, { skipListRender: true });
  } else {
    setlistTabState.soloActive = false;
    const restoreNum = setlistTabState.preSoloPresetNum || baseRig || 1;
    selectPresetByNum(restoreNum, { skipListRender: true });
  }
  renderSetlistTab();
}

function adjustSetlistZoom(delta) {
  const next = Math.max(0.75, Math.min(1.5, Math.round((setlistTabState.zoom + delta * 0.1) * 10) / 10));
  setlistTabState.zoom = next;
  try { localStorage.setItem('rig_player_setlist_zoom', String(next)); } catch (e) { }
  const grid = $('slGrid');
  if (grid) grid.style.setProperty('--sl-zoom', String(next));
}

function openCurrentSetlistSongInActiveRig() {
  const songs = getSetlistTabResolvedSongs();
  const song = songs[setlistTabState.currentSongIdx];
  const presetNum = song ? parseRigToPresetNum(song.rig || song.kp) : null;
  if (presetNum) {
    openSinglePresetView(presetNum);
  } else {
    switchMainTab('active-preset');
  }
}

function getSetlistEffectGroupsForPreset(p) {
  if (!p) return [];
  ensurePresetEffects(p);
  const groups = [];

  // Group 0: Effect Buttons I-IIII (only if configured for this preset)
  const bank = p.bank || Math.ceil(p.num / 5);
  const slot = p.slot || (((p.num - 1) % 5) + 1);
  const fxRow1 = buildFxRow1ForExport(p, bank, slot);
  if (fxRow1.length > 0 && Array.isArray(p.effectButtons)) {
    groups.push({
      type: 'buttons',
      items: p.effectButtons.map((b, idx) => ({
        label: b.label || '',
        on: Boolean(b.on),
        disabled: !b.label || !b.label.trim(),
        idx
      })).filter((_, idx) => idx < fxRow1.length)
    });
  }

  // Group 1: Stomp Slots A..REV
  const slotKeys = ['a', 'b', 'c', 'd', 'x', 'mod', 'dly', 'rev'];
  const slotItems = slotKeys.map(k => {
    const fx = p.effects && p.effects[k];
    const isEmpty = !fx || fx.id === 'empty' || fx.category === 'empty';
    return {
      label: isEmpty ? '—' : getSetlistEffectShortCode(fx),
      title: isEmpty ? '(Empty)' : fx.name,
      on: !isEmpty && Boolean(fx.on),
      disabled: isEmpty,
      slotKey: k
    };
  });
  if (slotItems.some(it => !it.disabled)) {
    groups.push({ type: 'stomps', items: slotItems });
  }

  return groups;
}

function cycleSetlistEffectGroup(delta) {
  const presetNum = state.selectedPresetNumber || 1;
  const p = state.presets[presetNum];
  const groups = getSetlistEffectGroupsForPreset(p);
  if (groups.length <= 1) return;
  setlistTabState.effectGroupIdx = (setlistTabState.effectGroupIdx + delta + groups.length) % groups.length;
  renderSetlistEffectBar(p);
}

function toggleSetlistEffectBarItem(presetNum, type, keyOrIdx) {
  if (type === 'buttons') {
    toggleEffectButton(presetNum, parseInt(keyOrIdx, 10));
  } else {
    toggleEffect(presetNum, keyOrIdx);
  }
  const p = state.presets[presetNum];
  renderSetlistEffectBar(p);
}

function renderSetlistEffectBar(p) {
  const footer = $('slFooter');
  const bar = $('slEffectButtonsBar');
  const leftBtn = $('slFooterLeft');
  const rightBtn = $('slFooterRight');
  if (!footer || !bar) return;

  const groups = getSetlistEffectGroupsForPreset(p);
  if (groups.length === 0) {
    footer.style.display = 'none';
    bar.innerHTML = '';
    return;
  }

  footer.style.display = 'flex';
  if (setlistTabState.effectGroupIdx >= groups.length || setlistTabState.effectGroupIdx < 0) {
    setlistTabState.effectGroupIdx = 0;
  }
  const showNav = groups.length > 1 ? 'inline-flex' : 'none';
  if (leftBtn) leftBtn.style.display = showNav;
  if (rightBtn) rightBtn.style.display = showNav;

  const activeGroup = groups[setlistTabState.effectGroupIdx];
  bar.innerHTML = activeGroup.items.map(it => {
    const keyArg = activeGroup.type === 'buttons' ? it.idx : `'${it.slotKey}'`;
    return `
      <button type="button"
              class="sl-fx-btn ${it.on ? 'is-on' : ''}"
              ${it.disabled ? 'disabled' : `onclick="toggleSetlistEffectBarItem(${p.num}, '${activeGroup.type}', ${keyArg})"`}
              title="${escapeHtml(it.title || it.label)}">
        ${escapeHtml(it.label)}
      </button>
    `;
  }).join('');
}

function renderSetlistTab() {
  const grid = $('slGrid');
  if (grid) grid.style.setProperty('--sl-zoom', String(setlistTabState.zoom || 1));

  const songs = getSetlistTabResolvedSongs();
  const curSongForSolo = songs[setlistTabState.currentSongIdx];
  const ctxBand = getSetlistTabBandAndList();
  const soloBtn = $('slSoloBtn');
  if (soloBtn) {
    soloBtn.classList.toggle('is-active', setlistTabState.soloActive);
    const { rigStr: soloRigLabel } = resolveSetlistSoloRig(ctxBand ? ctxBand.band : null, curSongForSolo && !curSongForSolo.isBreak ? curSongForSolo : null);
    soloBtn.textContent = `SOLO (${soloRigLabel})`;
    soloBtn.title = `Switch to Solo Rig ${soloRigLabel} and back`;
  }

  const listEl = $('slSongList');
  const notesEl = $('slNotesPanel');
  if (!listEl || !notesEl) return;
  if (songs.length === 0) {
    listEl.innerHTML = '<div class="sl-notes-empty">No songs found in Setlist.json.</div>';
    notesEl.innerHTML = '<div class="sl-notes-empty">Load rig-player/Setlist.json via local server to use Setlist mode.</div>';
    renderSetlistEffectBar(null);
    return;
  }

  let songCounter = 0;
  listEl.innerHTML = songs.map((s, idx) => {
    if (s.isBreak) {
      return `<div class="sl-break-row">${escapeHtml(s.title)}</div>`;
    }
    songCounter++;
    const isActive = idx === setlistTabState.currentSongIdx;
    const rigStr = s.rig || s.kp || '';
    const keyTag = s.key ? `<span class="sl-tag">${escapeHtml(s.key)}</span>` : '';
    const capoTag = s.capo ? `<span class="sl-tag capo" title="Capo">${escapeHtml(s.capo)}</span>` : '';
    const rigTag = rigStr ? `<span class="sl-tag rig">${escapeHtml(rigStr)}</span>` : '';
    return `
      <div class="sl-song-row ${isActive ? 'active' : ''}" onclick="selectSetlistSong(${idx})">
        <div class="sl-song-main">
          <span class="sl-song-idx">${String(songCounter).padStart(2, '0')}</span>
          <span class="sl-song-title">${escapeHtml(s.title)}</span>
        </div>
        <div class="sl-song-badges">
          ${keyTag}
          ${capoTag}
          ${rigTag}
        </div>
      </div>
    `;
  }).join('');

  const activeRow = listEl.querySelector ? listEl.querySelector('.sl-song-row.active') : null;
  if (activeRow) {
    if (typeof listEl.scrollTo === 'function' && listEl.clientHeight > 0) {
      const targetTop = activeRow.offsetTop - (listEl.clientHeight / 2) + (activeRow.offsetHeight / 2);
      listEl.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    } else if (typeof activeRow.scrollIntoView === 'function') {
      activeRow.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }
  }

  const cur = songs[setlistTabState.currentSongIdx];
  if (!cur || cur.isBreak) {
    notesEl.innerHTML = '<div class="sl-notes-empty">Select a song to view notes.</div>';
    renderSetlistEffectBar(state.presets[state.selectedPresetNumber || 1]);
    return;
  }

  const rigStr = cur.rig || cur.kp || '';
  const presetNum = parseRigToPresetNum(rigStr);
  const rigObj = presetNum ? state.presets[presetNum] : null;

  notesEl.innerHTML = `
    <div class="sl-notes-body">${cur.notes ? escapeHtml(cur.notes) : '<span style="color:var(--fg-dim);">No notes for this song.</span>'}</div>
  `;

  renderSetlistEffectBar(rigObj || state.presets[state.selectedPresetNumber || 1]);
}

// ── Keyboard Shortcuts (Single Preset Mode & Preset Navigation) ──────────────
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

  if (state.currentMainTab === 'setlist') {
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setlistPrevSong();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setlistNextSong();
      return;
    }
  }

  const currentNum = state.selectedPresetNumber || 1;
  const p = state.presets[currentNum];

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    selectPreviousPreset();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    selectNextPreset();
  } else if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault();
    auditionPreset(currentNum);
  } else if (state.currentMainTab === 'active-preset' && p && p.effects) {
    const slotKeys = ['a', 'b', 'c', 'd', 'x', 'mod', 'dly', 'rev'];
    const keyNum = parseInt(e.key, 10);
    if (keyNum >= 1 && keyNum <= 8) {
      e.preventDefault();
      toggleEffect(currentNum, slotKeys[keyNum - 1]);
    }
  }
});

// ── Utilities ────────────────────────────────────────────────────────────────
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

