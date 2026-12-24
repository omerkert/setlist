function formatModel(value) {
  const seen = new WeakSet();
  return `${value.constructor.name} ${JSON.stringify(value, (key, nestedValue) => {
    if (nestedValue && typeof nestedValue === 'object') {
      if (key === 'prev' || key === 'next') {
        return nestedValue.pgm || nestedValue.title || '[Linked]';
      }
      if (seen.has(nestedValue)) {
        return '[Circular]';
      }
      seen.add(nestedValue);
    }
    return nestedValue;
  })}`;
}

/**
 * Single guitar/equipment d (e.g., "profiler", "Ampero", "Valeton GP-150")
 * Contains its own set of presets
 */
class Device {
  constructor(data = {}) {
    this.name = data.name || '';
    this.id = data.id || '';
    this.description = data.description || '';
    this.tunerCc = data['tuner-cc'] !== undefined ? String(data['tuner-cc']) : '';
    const rawSoloPgm = data['solo-presets'] !== undefined
      ? data['solo-presets']
      : (data['solo-pgm'] !== undefined ? data['solo-pgm'] : data.soloPgm);
    if (Array.isArray(rawSoloPgm)) {
      this.soloPresetPgms = rawSoloPgm
        .map((item) => (item !== undefined && item !== null ? String(item).trim() : ''))
        .filter(Boolean);
    } else if (rawSoloPgm !== undefined && rawSoloPgm !== null && String(rawSoloPgm).trim() !== '') {
      this.soloPresetPgms = [String(rawSoloPgm).trim()];
    } else {
      this.soloPresetPgms = [];
    }
    this.soloPresetPgm = this.soloPresetPgms.length > 0 ? this.soloPresetPgms[0] : '';
    const sceneCcValue = Number(data['scene-cc']);
    this.sceneCc = Number.isInteger(sceneCcValue) && sceneCcValue >= 0 && sceneCcValue <= 127
      ? sceneCcValue
      : null;
    const rawEffectsCc = data['effects-cc'] !== undefined ? data['effects-cc'] : data.effects;
    this.effectsCc = Array.isArray(rawEffectsCc)
      ? rawEffectsCc.map((group) => {
          if (Array.isArray(group)) {
            return group.map((cc) => Number(cc)).filter(Number.isFinite);
          }
          return [];
        })
      : [];
    this.effectBtnsCc = Array.isArray(data['effectBtns-cc'])
      ? data['effectBtns-cc'].map((cc) => Number(cc)).filter(Number.isFinite)
      : [];
    this.modEffectsCc = Array.isArray(data['modEffects-cc'])
      ? data['modEffects-cc'].map((cc) => Number(cc)).filter(Number.isFinite)
      : [];
    const bankSizeValue = Number(data['bank-size'] ?? data.bankSize);
    this.bankSize = Number.isFinite(bankSizeValue) && bankSizeValue > 0 ? bankSizeValue : null;
    console.log(`Device created: name="${this.name}", id="${this.id}", description="${this.description}", tunerCc="${this.tunerCc}", effectGroupCount="${this.effectsCc.length}", bankSize="${this.bankSize ?? 'n/a'}"`);
    const midiOutIds = data['midi-out-id'] || data.midiOutId || [];
    this.midiOutIds = Array.isArray(midiOutIds)
      ? midiOutIds.filter(Boolean).map(String)
      : (midiOutIds ? [String(midiOutIds)] : []);
    this.presets = (data.presets || []).map(preset => new Preset(preset, this.bankSize));
    
    // Set index and circular navigation for presets within this device
    this.presets.forEach((preset, index) => {
      preset.index = index;
      preset.prev = this.presets.length > 0 ? this.presets[(index - 1 + this.presets.length) % this.presets.length] : null;
      preset.next = this.presets.length > 0 ? this.presets[(index + 1) % this.presets.length] : null;
    });
  }

  getPresetCount() {
    return this.presets.length;
  }

  getPreset(index) {
    if (index >= 0 && index < this.presets.length) {
      return this.presets[index];
    }
    return null;
  }

  findPresetByPgm(pgm) {
    const requestedPgm = String(pgm ?? '');
    const requestedBasePgm = requestedPgm.split('.')[0];
    const preset = this.presets.find((candidate) => candidate.pgm.split('.')[0] === requestedBasePgm) || null;
    if (!preset) {
      return null;
    }

    const sceneMatch = requestedPgm.match(/\.(\d+)$/);
    if (!sceneMatch || preset.sceneIndex === Number(sceneMatch[1])) {
      return preset;
    }

    return Object.assign(Object.create(Object.getPrototypeOf(preset)), preset, {
      pgm: requestedPgm,
      sceneIndex: Number(sceneMatch[1])
    });
  }

  getSoloPgm(songOrSolo = null) {
    let list = Array.isArray(this.soloPresetPgms) ? this.soloPresetPgms : [];
    if (list.length === 0 && this.soloPresetPgm) {
      list = [this.soloPresetPgm];
    }
    if (list.length === 0) {
      return '';
    }

    // If the array has multiple entries and a "song" in a "setlist" has a "solo" attribute:
    // use the number in this attribute as array index (1-based index)
    if (list.length > 1 && songOrSolo !== null && songOrSolo !== undefined) {
      let soloValue = null;
      if (typeof songOrSolo === 'object') {
        soloValue = songOrSolo.solo;
      } else if (typeof songOrSolo === 'number' || typeof songOrSolo === 'string') {
        soloValue = songOrSolo;
      }

      if (soloValue !== null && soloValue !== undefined && String(soloValue).trim() !== '') {
        const parsedIndex = parseInt(soloValue, 10);
        if (Number.isInteger(parsedIndex) && parsedIndex >= 1 && parsedIndex <= list.length) {
          return list[parsedIndex - 1];
        }
      }
    }

    // Default is using the first entry of the array for all other cases
    return list[0];
  }

  getSoloPreset(presetsAndSetlist, songOrSolo = null) {
    if (!presetsAndSetlist) {
      return null;
    }
    const soloPgm = this.getSoloPgm(songOrSolo);
    if (!soloPgm) {
      return null;
    }
    const preset = this.findPresetByPgm(soloPgm)
      || presetsAndSetlist.findPresetByPgmInDevice(soloPgm, this);
    if (!preset) {
      console.warn(`[SetlistModels] Solo preset "${soloPgm}" not defined in presets for device "${this.name}" (${this.id})`);
    }
    return preset;
  }

  getPresetsForBank(bank) {
    return this.presets.filter(preset => preset.pgm && preset.bank === bank);
  }

  getUniqueBanks() {
    const banks = new Set();
    this.presets.forEach(preset => {
      if (preset.pgm) {
        banks.add(preset.bank);
      }
    });
    return Array.from(banks).sort((a, b) => a - b);
  }

  matchesMidiOutputName(outputName) {
    const haystack = String(outputName || '').toLowerCase();
    return this.midiOutIds.some((midiOutId) => {
      const needle = String(midiOutId || '').toLowerCase();
      return needle && haystack.includes(needle);
    });
  }

  getEffectGroupCount() {
    return Array.isArray(this.effectsCc) ? this.effectsCc.length : 0;
  }

  getEffectGroupCcNums(groupIndex) {
    const groups = Array.isArray(this.effectsCc) ? this.effectsCc : [];
    const group = groups[groupIndex];
    return Array.isArray(group)
      ? group.map((cc) => Number(cc)).filter(Number.isFinite)
      : [];
  }

  toString() {
    return formatModel(this);
  }
}

// ----------------------------------------------------------------------------

/**
 * preset or "patch" or "program"
 */
class Preset {
  constructor(data = {}, bankSize = null) {
    this.pgm = data.pgm !== undefined && data.pgm !== null ? String(data.pgm) : '';
    this.bankSize = Number.isFinite(Number(bankSize)) && Number(bankSize) > 0 ? Number(bankSize) : null;
    this.bank = 0;
    this.indexInBank = 0;

    const pgmText = this.pgm.trim();
    const sceneMatch = pgmText.match(/\.(\d+)$/);
    this.sceneIndex = sceneMatch ? Number(sceneMatch[1]) : null;
    if (pgmText.includes('-')) {
      const [bankText, indexText] = pgmText.split('-');
      this.bank = parseInt(bankText, 10) || 0;
      this.indexInBank = parseInt(indexText, 10) || 0;
    } else if (this.bankSize) {
      const presetNumber = parseInt(pgmText, 10);
      if (Number.isFinite(presetNumber) && presetNumber > 0) {
        this.bank = Math.floor((presetNumber - 1) / this.bankSize) + 1;
        this.indexInBank = ((presetNumber - 1) % this.bankSize) + 1;
      }
    } else {
      this.bank = parseInt(pgmText, 10) || 0;
    }

    this.label = data.label || '';

    this.effects = Array.isArray(data.effects) ? data.effects : [];
    this.effectBtns = Array.isArray(data.effectBtns) ? data.effectBtns : [];
    this.fixEffects = Array.isArray(data.fixEffects) ? data.fixEffects : [];
    this.modEffects = Array.isArray(data.modEffects)
      ? data.modEffects.map((entry) => {
          if (typeof entry === 'string') {
            return { label: entry || '', state: 0 };
          }
          if (entry && typeof entry === 'object') {
            const [name, value] = Object.entries(entry)[0] || [null, 0];
            return {
              label: name || '',
              state: Number(value) === 1 ? 1 : 0
            };
          }
          return null;
        }).filter(Boolean)
      : [];

    this.channel = 1;
    this.bankMSB = data.bankMSB;
    this.bankLSB = data.bankLSB;
  }

  // e.g. 2-1 => (2-1)*bankSize + 1 = 6 when bankSize is 5
  calculatePatchIndex() {
    if (this.pgm.includes('-')) {
      const parts = this.pgm.split('-');
      const before = parseInt(parts[0], 10);
      const after = parseInt(parts[1], 10);
      const size = this.bankSize && this.bankSize > 0 ? this.bankSize : 5;
      return (before - 1) * size + after;
    }
    return parseInt(this.pgm, 10);
  }

  toString() {
    return formatModel(this);
  }
}

// ----------------------------------------------------------------------------

/**
 * Band (e.g., "UJ", "CN") with master song definitions and setlists
 */
class Band {
  constructor(data = {}) {
    this.name = data.name || '';
    
    // Master song definitions for this band (used as defaults for songs in setlists)
    this.bandSongs = (data.songs || []).map(song => ({
      ...song,
      title: song.title || '',
      pgm: song.pgm || null,
      key: song.key || '',
      capo: song.capo || '',
      notes: song.notes || '',
      solo: song.solo !== undefined ? song.solo : null,
      noPause: song.noPause !== undefined ? song.noPause : (song['no-pause'] || 0),
      'no-pause': song['no-pause'] !== undefined ? song['no-pause'] : (song.noPause || 0)
    }));
    
    // Setlists for this band (will be populated by PresetsAndSetlists)
    this.setlists = [];
  }
  
  /**
   * Find a song definition in this band's master songs list
   */
  findBandSong(title) {
    const lowerTitle = title.toLowerCase();
    return this.bandSongs.find(song => song.title.toLowerCase() === lowerTitle) || null;
  }
  
  getSetlistCount() {
    return this.setlists.length;
  }

  toString() {
    return formatModel(this);
  }
}

// ----------------------------------------------------------------------------

/**
 * single song within a setlist
 */
class Song {
  constructor(data = {}, presetsAndSetlist, band = null) {
    // First, get any defaults from the band's master songs list
    let bandDefaults = {};
    if (band) {
      const bandSong = band.findBandSong(data.title);
      if (bandSong) {
        bandDefaults = { ...bandSong };
      }
    }
    
    // Apply band defaults first, then override with setlist-specific data
    this.title = data.title || '';

    const mergedSong = { ...bandDefaults, ...data };
    const deviceIds = presetsAndSetlist.devices.map(device => device.id).filter(Boolean);
    this.devicePgm = {};
    let firstDevicePgm = null;
    deviceIds.forEach(deviceId => {
      const explicitValue = mergedSong[deviceId];
      const legacyValue = mergedSong[deviceId.toUpperCase()];
      const deviceValue = explicitValue !== undefined ? explicitValue : (legacyValue !== undefined ? legacyValue : null);
      this.devicePgm[deviceId] = deviceValue;
      if (firstDevicePgm === null && deviceValue !== null && deviceValue !== '') {
        firstDevicePgm = deviceValue;
      }
    });

    const explicitKpValue = mergedSong.kp !== undefined ? mergedSong.kp : null;
    const explicitLegacyPgm = mergedSong.pgm !== undefined ? mergedSong.pgm : null;
    this.pgm = explicitKpValue !== null && explicitKpValue !== undefined && explicitKpValue !== ''
      ? explicitKpValue
      : (explicitLegacyPgm !== null && explicitLegacyPgm !== undefined && explicitLegacyPgm !== ''
        ? explicitLegacyPgm
        : (firstDevicePgm || ''));

    this.notes = data.notes !== undefined ? data.notes : (bandDefaults.notes || '');
    const rawSolo = mergedSong.solo;
    const parsedSolo = parseInt(rawSolo, 10);
    this.solo = Number.isInteger(parsedSolo) ? parsedSolo : null;
    this.break = data.break !== undefined ? data.break : (bandDefaults.break || 0);
    if (this.title && this.title.trim().toLowerCase() === 'break') {
      this.break = 1;
    }
    this.noPause = data['no-pause'] !== undefined ? data['no-pause'] : (data.noPause !== undefined ? data.noPause : (bandDefaults.noPause || 0));
    this.capo = data.capo !== undefined ? data.capo : (bandDefaults.capo || '');
    this.key = data.key !== undefined ? data.key : (bandDefaults.key || '');

    this.preset = null;

    // this.index + this.prev + this.next will be set by the Setlist constructor after all songs are created

    //console.info("Created Song - title:", this.title, ", pgm:", this.pgm, ", presetLabel=" + (this.preset ? this.preset.label : "none"));
  }

  getPatchForDevice(device) {
    if (!device || !device.id) {
      return this.pgm;
    }

    const devicePatch = this.devicePgm[device.id];
    return (devicePatch !== null && devicePatch !== undefined && devicePatch !== '') ? devicePatch : null;
  }

  getPreset(device) {
    if (device) {
      return this.getPatchForDevice(device) || '';
    }
    return this.pgm || '';
  }

  getPresetForDevice(presetsAndSetlist, device) {
    const patch = this.getPatchForDevice(device);
    if (!patch) {
      return null;
    }

    const deviceId = device && device.id ? device.id : null;
    const devicePreset = deviceId ? presetsAndSetlist.findPresetByPgmInDevice(patch, device) : null;
    return devicePreset || null;
  }

  hasNotes() {
    return this.notes && this.notes.length > 0;
  }

  isBreak() {
    const titleIsBreak = typeof this.title === 'string' && this.title.trim().toLowerCase() === 'break';
    return titleIsBreak || Number(this.break) > 0;
  }

  hasNoPause() {
    return this.noPause > 0;
  }

  hasCapo() {
    return this.capo && String(this.capo).trim().length > 0;
  }

  hasSolo() {
    return Number.isInteger(this.solo);
  }

  getSoloPreset(presetsAndSetlist, deviceIdentifier = null) {
    if (!presetsAndSetlist) {
      return null;
    }
    let device = deviceIdentifier;
    if (typeof deviceIdentifier === 'string') {
      device = presetsAndSetlist.findDeviceById(deviceIdentifier) || presetsAndSetlist.findDeviceByName(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'number') {
      device = presetsAndSetlist.getDevice(deviceIdentifier);
    } else if (!deviceIdentifier) {
      device = presetsAndSetlist.getCurrentDevice();
    }
    return device && device.getSoloPreset ? device.getSoloPreset(presetsAndSetlist, this) : null;
  }

  getSoloPgmForDevice(device) {
    return device && device.getSoloPgm ? device.getSoloPgm(this) : '';
  }

  toString() {
    return formatModel(this);
  }
}

// ----------------------------------------------------------------------------

/**
 * single setlist with its configuration and songs
 */
class Setlist {
  constructor(data = {}, presetsAndSetlist, band = null) {
    this.band = band;
    this.name = data.name || '';
    this.songs = (data.songs || []).map(song => new Song(song, presetsAndSetlist, band));
    this.songs.forEach((song, index) => {
      song.index = index;
      song.prev = index > 0 ? this.songs[index - 1] : null;
      song.next = index < this.songs.length - 1 ? this.songs[index + 1] : null;
    });
  }

  getSoloPresetForDevice(device, presetsAndSetlist, song = null) {
    let resolvedDevice = device;
    if (presetsAndSetlist && (typeof device === 'string' || typeof device === 'number')) {
      resolvedDevice = typeof device === 'number'
        ? presetsAndSetlist.getDevice(device)
        : (presetsAndSetlist.findDeviceById(device) || presetsAndSetlist.findDeviceByName(device));
    }
    let resolvedSong = song;
    if (typeof song === 'number' && this.songs && song >= 0 && song < this.songs.length) {
      resolvedSong = this.songs[song];
    }
    return resolvedDevice && resolvedDevice.getSoloPreset
      ? resolvedDevice.getSoloPreset(presetsAndSetlist, resolvedSong)
      : null;
  }

  getSoloPgmForDevice(device, presetsAndSetlist = null, song = null) {
    let resolvedDevice = device;
    if (presetsAndSetlist && (typeof device === 'string' || typeof device === 'number')) {
      resolvedDevice = typeof device === 'number'
        ? presetsAndSetlist.getDevice(device)
        : (presetsAndSetlist.findDeviceById(device) || presetsAndSetlist.findDeviceByName(device));
    } else if (!resolvedDevice && presetsAndSetlist) {
      resolvedDevice = presetsAndSetlist.getCurrentDevice();
    }
    let resolvedSong = song;
    if (typeof song === 'number' && this.songs && song >= 0 && song < this.songs.length) {
      resolvedSong = this.songs[song];
    }
    return resolvedDevice && typeof resolvedDevice.getSoloPgm === 'function'
      ? resolvedDevice.getSoloPgm(resolvedSong)
      : (resolvedDevice && resolvedDevice.soloPresetPgm ? resolvedDevice.soloPresetPgm : '');
  }

  getSongCount() {
    return this.songs.length;
  }

  firstSong() {
    return this.songs.length > 0 ? this.songs[0] : null;
  }

  getSong(index) {
    if (index >= 0 && index < this.songs.length) {
      return this.songs[index];
    }
    return null;
  }

  findSongByTitle(title) {
    const lowerTitle = title.toLowerCase();
    return this.songs.find(song => song.title.toLowerCase() === lowerTitle) || null;
  }

  getSongsSorted() {
    return [...this.songs].sort((a, b) => a.title.localeCompare(b.title));
  }

  getSongsWithBreaks() {
    return this.songs.filter(song => song.isBreak());
  }

  toString() {
    return formatModel(this);
  }
}

// ----------------------------------------------------------------------------

/**
 * presets, bands, and all setlists
 */
class PresetsAndSetlists {
  constructor(data = {}) {
    // Handle devices structure
    this.devices = (data.devices || []).map(deviceData => new Device(deviceData));
    
    // Track currently selected device (default to first device)
    this.currentDeviceIndex = 0;
    this.activeMidiOutputDevice = null;
    
    // Build flat presets array from all devices (for backward compatibility)
    this.presets = [];
    this.devices.forEach(device => {
      this.presets.push(...device.presets);
    });
    
    // Set flat-list indexes without replacing each device's circular navigation.
    this.presets.forEach((preset, index) => {
      preset.index = index;
    });

    // Handle bands structure - create Band instances and their setlists
    this.bands = [];
    this.setlists = [];
    
    (data.bands || []).forEach(bandData => {
      const band = new Band(bandData);
      this.bands.push(band);
      
      // Extract setlists from this band
      const bandSetlists = (bandData.setlists || [])
        .map(setlistData => new Setlist(setlistData, this, band));
      band.setlists = bandSetlists;
      this.setlists.push(...bandSetlists);
    });
  }

  getSetlistCount() {
    return this.setlists.length;
  }

  getSetlist(index) {
    if (index >= 0 && index < this.setlists.length) {
      return this.setlists[index];
    }
    return null;
  }

  findSetlistByName(name) {
    const lowerName = name.toLowerCase();
    return this.setlists.find(sl => sl.name.toLowerCase() === lowerName) || null;
  }

  getSetlistNames() {
    return this.setlists.map(sl => sl.name);
  }

  getPresetCount() {
    return this.presets.length;
  }

  getPreset(index) {
    if (index >= 0 && index < this.presets.length) {
      return this.presets[index];
    }
    return null;
  }

  findPresetByPgm(pgm) {
    return this.presets.find(preset => preset.pgm === pgm) || null;
  }

  getPresetsForBank(bank) {
    const result = [];
    for (let i = 0; i < this.getPresetCount(); i++) {
      const preset = this.getPreset(i);
      if (preset && preset.pgm &&preset.bank === bank) {
        result.push(preset);
      }
    }
    return result;
  }

  getUniqueBanks() {
    const banks = new Set();
    for (let i = 0; i < this.getPresetCount(); i++) {
      const preset = this.getPreset(i);
      if (preset && preset.pgm) {
        const bank = parseInt(preset.pgm.split('-')[0], 10);
        banks.add(bank);
      }
    }
    return Array.from(banks).sort((a, b) => a - b);
  }

  // ========== Band-related methods ==========

  getBandCount() {
    return this.bands.length;
  }

  getBand(index) {
    if (index >= 0 && index < this.bands.length) {
      return this.bands[index];
    }
    return null;
  }

  findBandByName(name) {
    const lowerName = name.toLowerCase();
    return this.bands.find(band => band.name.toLowerCase() === lowerName) || null;
  }

  getBandNames() {
    return this.bands.map(band => band.name);
  }

  /**
   * Get setlists for a specific band
   * @param {string|number} bandIdentifier - Band name or index
   */
  getSetlistsForBand(bandIdentifier) {
    let band;
    if (typeof bandIdentifier === 'number') {
      band = this.getBand(bandIdentifier);
    } else if (typeof bandIdentifier === 'string') {
      band = this.findBandByName(bandIdentifier);
    }
    return band ? band.setlists : [];
  }

  /**
   * Get songs for a specific band
   * @param {string|number} bandIdentifier - Band name or index
   */
  getSongsForBand(bandIdentifier) {
    let band;
    if (typeof bandIdentifier === 'number') {
      band = this.getBand(bandIdentifier);
    } else if (typeof bandIdentifier === 'string') {
      band = this.findBandByName(bandIdentifier);
    }
    return band ? band.bandSongs : [];
  }

  // ========== Device-related methods ==========

  getDeviceCount() {
    return this.devices.length;
  }

  getDevice(index) {
    if (index >= 0 && index < this.devices.length) {
      return this.devices[index];
    }
    return null;
  }

  findDeviceByName(name) {
    const lowerName = name.toLowerCase();
    return this.devices.find(device => device.name.toLowerCase() === lowerName) || null;
  }

  findDeviceById(id) {
    return this.devices.find(device => device.id === id) || null;
  }

  getDeviceNames() {
    return this.devices.map(device => device.name);
  }

  /**
   * Get the currently selected device
   * @returns {Device} The currently selected device
   */
  getCurrentDevice() {
    return this.activeMidiOutputDevice || this.getDevice(this.currentDeviceIndex);
  }

  updateActiveMidiOutputDevice(midiOutputs = []) {
    const outputNames = Array.isArray(midiOutputs)
      ? midiOutputs.map((output) => output && output.name ? output.name : output).filter(Boolean)
      : [];

    for (let i = 0; i < this.devices.length; i++) {
      const device = this.devices[i];
      if (outputNames.some((outputName) => device.matchesMidiOutputName(outputName))) {
        this.currentDeviceIndex = i;
        this.activeMidiOutputDevice = device;
        return device;
      }
    }

    return null;
  }

  getActiveMidiOutputDevice() {
    return this.activeMidiOutputDevice || this.getCurrentDevice();
  }

  /**
   * Set the currently selected device
   * @param {string|number} deviceIdentifier - Device name, id, or index
   */
  setCurrentDevice(deviceIdentifier) {
    let index = -1;
    if (typeof deviceIdentifier === 'number') {
      index = deviceIdentifier;
    } else if (typeof deviceIdentifier === 'string') {
      const device = this.findDeviceByName(deviceIdentifier) || this.findDeviceById(deviceIdentifier);
      if (device) {
        index = this.devices.indexOf(device);
      }
    }
    if (index >= 0 && index < this.devices.length) {
      this.currentDeviceIndex = index;
    }
  }

  /**
   * Get presets for the currently selected device
   * @returns {Array} Array of presets from the current device
   */
  getPresetsForCurrentDevice() {
    const device = this.getCurrentDevice();
    return device ? device.presets : [];
  }

  /**
   * Get unique banks for the currently selected device
   * @returns {Array} Array of bank numbers used in the current device
   */
  getUniqueBanksForCurrentDevice() {
    const device = this.getCurrentDevice();
    return device ? device.getUniqueBanks() : [];
  }

  /**
   * Get presets for a specific device
   * @param {string|number} deviceIdentifier - Device name, id, or index
   */
  getPresetsForDevice(deviceIdentifier) {
    let device;
    if (typeof deviceIdentifier === 'number') {
      device = this.getDevice(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'string') {
      device = this.findDeviceByName(deviceIdentifier) || this.findDeviceById(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'object' && deviceIdentifier !== null) {
      device = deviceIdentifier;
    }
    return device ? device.presets : [];
  }

  /**
   * Find preset by pgm within a specific device
   * @param {string} pgm - Preset program identifier (e.g., "1-1")
   * @param {string|number|object} deviceIdentifier - Device name, id, index, or device object
   */
  findPresetByPgmInDevice(pgm, deviceIdentifier) {
    let device;
    if (typeof deviceIdentifier === 'number') {
      device = this.getDevice(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'string') {
      device = this.findDeviceByName(deviceIdentifier) || this.findDeviceById(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'object' && deviceIdentifier !== null) {
      device = deviceIdentifier;
    }
    return device ? device.findPresetByPgm(pgm) : null;
  }

  /**
   * Get solo preset for a specific device, optionally for a specific song
   * @param {string|number|object} deviceIdentifier - Device name, id, index, or device object
   * @param {Song|object|number} [song=null] - Song object, song with solo attribute, or 1-based solo index
   */
  getSoloPresetForDevice(deviceIdentifier, song = null) {
    let device;
    if (typeof deviceIdentifier === 'number') {
      device = this.getDevice(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'string') {
      device = this.findDeviceByName(deviceIdentifier) || this.findDeviceById(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'object' && deviceIdentifier !== null) {
      device = deviceIdentifier;
    } else {
      device = this.getCurrentDevice();
    }
    return device && device.getSoloPreset ? device.getSoloPreset(this, song) : null;
  }

  getSoloPgmForDevice(deviceIdentifier = null, song = null) {
    let device;
    if (typeof deviceIdentifier === 'number') {
      device = this.getDevice(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'string') {
      device = this.findDeviceByName(deviceIdentifier) || this.findDeviceById(deviceIdentifier);
    } else if (typeof deviceIdentifier === 'object' && deviceIdentifier !== null) {
      device = deviceIdentifier;
    } else {
      device = this.getCurrentDevice();
    }
    return device && typeof device.getSoloPgm === 'function'
      ? device.getSoloPgm(song)
      : (device && device.soloPresetPgm ? device.soloPresetPgm : '');
  }

  /**
   * Validate the setlist data for common issues
   * @returns {Array} Array of validation warning objects with {type, message, details}
   */
  validate() {
    const warnings = [];

    // Check 1: Device solo-presets references undefined preset
    for (let i = 0; i < this.devices.length; i++) {
      const device = this.devices[i];
      const soloPgms = Array.isArray(device.soloPresetPgms) && device.soloPresetPgms.length > 0
        ? device.soloPresetPgms
        : (device.soloPresetPgm ? [device.soloPresetPgm] : []);

      for (const soloPgm of soloPgms) {
        if (soloPgm && !device.findPresetByPgm(soloPgm)) {
          warnings.push({
            type: 'UNDEFINED_SOLO_PRESET',
            message: `Device "${device.name}" (${device.id}) defines solo-presets "${soloPgm}" which is not defined in its presets`,
            details: {
              deviceId: device.id,
              deviceName: device.name,
              soloPresetPgm: soloPgm
            }
          });
        }
      }
    }

    // Iterate through all setlists
    for (let i = 0; i < this.setlists.length; i++) {
      const setlist = this.setlists[i];
      const bandName = setlist.band ? setlist.band.name : 'Unknown';

      for (let j = 0; j < setlist.songs.length; j++) {
        const song = setlist.songs[j];

        // Check 2: Song references undefined preset
        const songPatch = song.pgm || (song.devicePgm ? Object.values(song.devicePgm).find(value => value) : null);
        if (songPatch && !this.findPresetByPgm(songPatch)) {
          warnings.push({
            type: 'UNDEFINED_PRESET',
            message: `Undefined preset reference in setlist "${setlist.name}"`,
            details: {
              setlist: setlist.name,
              songIndex: j,
              songTitle: song.title,
              pgm: songPatch,
              band: bandName
            }
          });
        }

        // Check 3: Song not in band's master songs list
        if (setlist.band && !setlist.band.findBandSong(song.title) && !song.isBreak()) {
          warnings.push({
            type: 'MISSING_BAND_SONG',
            message: `Song not found in band's master songs list for setlist "${setlist.name}"`,
            details: {
              setlist: setlist.name,
              songIndex: j,
              songTitle: song.title,
              band: bandName
            }
          });
        }
      }
    }

    return warnings;
  }

  /**
   * Validate and log warnings to console
   * @returns {boolean} True if validation passed (no warnings)
   */
  validateAndLog() {
    const warnings = this.validate();

    if (warnings.length === 0) {
      console.info('✓ Setlist validation passed - no issues found');
      return true;
    }

    console.error(`❌ SETLIST VALIDATION ERRORS: ${warnings.length} issue(s) found`);

    const undefinedSoloPresets = warnings.filter(w => w.type === 'UNDEFINED_SOLO_PRESET');
    const undefinedPresets = warnings.filter(w => w.type === 'UNDEFINED_PRESET');
    const missingBandSongs = warnings.filter(w => w.type === 'MISSING_BAND_SONG');

    if (undefinedSoloPresets.length > 0) {
      console.error(`\n📍 ${undefinedSoloPresets.length} Undefined Solo Preset(s):`);
      undefinedSoloPresets.forEach((warning, index) => {
        console.error(`  [${index + 1}] Device "${warning.details.deviceName}" (${warning.details.deviceId}) references solo-presets "${warning.details.soloPresetPgm}" which is not defined in its presets`);
      });
    }

    if (undefinedPresets.length > 0) {
      console.error(`\n📍 ${undefinedPresets.length} Undefined Preset(s):`);
      undefinedPresets.forEach((warning, index) => {
        console.error(`  [${index + 1}] "${warning.details.songTitle}" in setlist "${warning.details.setlist}" references pgm "${warning.details.pgm}" (band: ${warning.details.band})`);
      });
    }

    if (missingBandSongs.length > 0) {
      console.error(`\n📍 ${missingBandSongs.length} Song(s) Missing from Band Master List:`);
      missingBandSongs.forEach((warning, index) => {
        console.error(`  [${index + 1}] "${warning.details.songTitle}" in setlist "${warning.details.setlist}" not found in band "${warning.details.band}" master songs`);
      });
    }

    return false;
  }

  /**
   * Load from a JSON object (typically from Setlist.json)
   * @static
   */
  static fromJSON(jsonData) {
    return new PresetsAndSetlists(jsonData);
  }

  /**
   * Load setlists from a JSON file (for Node.js and Browser)
   * Resolves string entries in `data.devices` from `devices/<id>.json`.
   * @static
   */
  static async loadFromFile(filePath) {
    if (typeof require !== 'undefined') {
      // Node.js environment
      const fs = require('fs');
      const path = require('path');
      const fullPath = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath);
      const baseDir = path.dirname(fullPath);
      const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      if (Array.isArray(data.devices)) {
        data.devices = data.devices.map((entry) => {
          if (typeof entry === 'string') {
            const devPath = path.join(baseDir, 'devices', `${entry}.json`);
            return JSON.parse(fs.readFileSync(devPath, 'utf8'));
          }
          return entry;
        });
      }
      return new PresetsAndSetlists(data);
    } else if (typeof fetch !== 'undefined') {
      // Browser environment (bypass HTTP cache so edits to Setlist.json / devices/*.json take effect on reload)
      const response = await fetch(filePath, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (Array.isArray(data.devices)) {
        const lastSlash = filePath.lastIndexOf('/');
        const basePrefix = lastSlash >= 0 ? filePath.slice(0, lastSlash + 1) : '';
        data.devices = await Promise.all(data.devices.map(async (entry) => {
          if (typeof entry === 'string') {
            const devUrl = `${basePrefix}devices/${encodeURIComponent(entry)}.json`;
            const devResp = await fetch(devUrl, { cache: 'no-store' });
            if (!devResp.ok) throw new Error(`HTTP ${devResp.status} loading ${devUrl}`);
            return await devResp.json();
          }
          return entry;
        }));
      }
      return new PresetsAndSetlists(data);
    } else {
      throw new Error('Unable to load file: no file system or fetch available');
    }
  }

  toString() {
    return formatModel(this);
  }

}

// ----------------------------------------------------------------------------

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Setlist, Setlists: PresetsAndSetlists, Song, Preset, Device, Band };
} else if (typeof window !== 'undefined') {
  window.Setlist = Setlist;
  window.Setlists = PresetsAndSetlists;
  window.Song = Song;
  window.Preset = Preset;
  window.Device = Device;
  window.Band = Band;
}