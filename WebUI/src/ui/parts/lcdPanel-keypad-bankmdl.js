// LCD panel — keypad listeners: BNK and MDL toggle buttons (part of lcdPanel.js).
export const setupKeypadBankMdl = ({
  btnBnk,
  btnMdl,
  toggleBnkMode,
  toggleMdlMode,
  resetLCDInactivity,
}) => {
  if (btnBnk) {
    btnBnk.addEventListener('click', () => {
      toggleBnkMode();
      resetLCDInactivity();
    });
  }

  if (btnMdl) {
    btnMdl.addEventListener('click', () => {
      toggleMdlMode();
      resetLCDInactivity();
    });
  }
};
