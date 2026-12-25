// LCD panel — keypad listener: SET button (part of lcdPanel.js).
export const setupKeypadSet = ({ btnSet, toggleSetupMode, resetLCDInactivity }) => {
  if (btnSet) {
    btnSet.addEventListener('click', () => {
      toggleSetupMode();
      resetLCDInactivity();
    });
  }
};
