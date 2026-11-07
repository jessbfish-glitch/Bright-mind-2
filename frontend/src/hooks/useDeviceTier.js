import { useEffect, useState } from 'react';

// Lighter visuals on older/low-memory devices, data-saver, or low battery while unplugged.
export function useDeviceTier() {
  const [lowPower, setLowPower] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const cores = navigator.hardwareConcurrency || 8;
    const mem = navigator.deviceMemory || 8;
    const saveData = navigator.connection?.saveData;
    return cores <= 4 || mem <= 3 || !!saveData;
  });

  useEffect(() => {
    if (!navigator.getBattery) return undefined;
    let battery;
    const update = () => {
      if (battery && !battery.charging && battery.level <= 0.2) setLowPower(true);
    };
    navigator.getBattery().then((b) => {
      battery = b;
      update();
      b.addEventListener('levelchange', update);
      b.addEventListener('chargingchange', update);
    }).catch(() => {});
    return () => {
      if (!battery) return;
      battery.removeEventListener('levelchange', update);
      battery.removeEventListener('chargingchange', update);
    };
  }, []);

  return { lowPower };
}

export default useDeviceTier;
