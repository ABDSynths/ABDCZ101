// WebUI/src/app/lcd.js — Referencias perezosas del panel LCD (extraído de app.js).
// Se asignan desde bootstrap.js tras crear createLcdPanel().
export let updateLCD = () => {};
export let resetLCDInactivity = () => {};
export let syncLCDMode = () => {};
export let syncModePanels = () => {};
export let rebuildLcdMenu = () => {};
export let toggleSetupMode = () => {};
export let exitWriteMode = () => {};
export let activeMenuParameters = () => [];
export let currentOperationMode = () => 0;
export let compareManager = null;
export let writeManager = null;
export let normalLine2 = null;
export let lcdParamRawValues = {};
export let getLcdMenuIndex = () => 0;
export let setLcdMenuIndex = () => {};
export let getLcdCompareMode = () => false;
export let setLcdCompareMode = () => {};
export let getLcdSetupMode = () => false;
export let getLcdBnkMode = () => false;
export let getLcdMdlMode = () => false;
export let getMenuParameters = () => [];
export let renderBnkLcd = () => {};
export function setRenderBnkLcd(fn) { renderBnkLcd = fn; }
