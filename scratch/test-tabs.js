const fs = require('fs');
const html = fs.readFileSync('rig-player/index.html', 'utf8');
const js = fs.readFileSync('rig-player/rig-player.js', 'utf8');

const requiredHtmlIds = [
  'tabBtn_preset_list', 'tabBtn_active_preset', 'tabBtn_tuner', 'tabBtn_etc',
  'tabPanel_preset_list', 'tabPanel_active_preset', 'tabPanel_tuner', 'tabPanel_etc',
  'tabBadgeActiveRig', 'presetListNavWrap', 'presetListPicker', 'presetListBankPills',
  'btnAuditionPresetList', 'lblAuditionPresetList', 'viewContainer', 'activePresetContainer',
  'btnTunerToggle', 'tunerNote', 'tunerStatus', 'tunerNeedle', 'diagLog'
];

let missingHtml = [];
requiredHtmlIds.forEach(id => {
  if (!html.includes('id="' + id + '"')) missingHtml.push(id);
});

console.log('Missing HTML IDs:', missingHtml.length === 0 ? 'None (ALL PRESENT!)' : missingHtml);
if (missingHtml.length > 0) process.exit(1);

const requiredFunctions = [
  'switchMainTab', 'renderActivePresetTab', 'updatePresetListPicker',
  'auditionCurrentFromList', 'toggleTunerMode', 'clearLocalCache',
  'selectPresetByNum', 'openSinglePresetView', 'setViewMode', 'renderPresetsView'
];

let missingFunctions = [];
requiredFunctions.forEach(fn => {
  if (!js.includes('function ' + fn)) missingFunctions.push(fn);
});

console.log('Missing JS Functions:', missingFunctions.length === 0 ? 'None (ALL PRESENT!)' : missingFunctions);
if (missingFunctions.length > 0) process.exit(1);

console.log('ALL HTML IDs AND JS FUNCTIONS VERIFIED SUCCESSFULLY!');
