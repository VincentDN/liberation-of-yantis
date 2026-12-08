// Gun definitions as data: fire modes, rate, magazine, damage, recoil and handling. Tuned by feel, not by spec sheets.
export const GUNS = {
  ak47: {
    name: 'AK-47', slot: 'primary', modes: ['semi', 'auto'], rpm: 600, mag: 30, reload: 2.6, reloadEmpty: 3.2,
    damage: 38, range: 300, spread: 0.0025, hipSpread: 0.018,
    recoil: { pitch: 0.022, yaw: 0.008, recover: 7 }, kick: 0.045, ads: 0.22, adsFov: 52, tracerEvery: 4,
  },
  pm: {
    name: 'PM pistol', slot: 'sidearm', modes: ['semi'], rpm: 400, mag: 8, reload: 1.7, reloadEmpty: 2.0,
    damage: 24, range: 60, spread: 0.004, hipSpread: 0.012,
    recoil: { pitch: 0.03, yaw: 0.01, recover: 10 }, kick: 0.06, ads: 0.15, adsFov: 60, tracerEvery: 0,
  },
};
