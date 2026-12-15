// Utilidades de dispositivo móvil: vibración y mantener la pantalla encendida.
import { useEffect } from 'react';

/** Vibra si el móvil lo permite (Android sí; iPhone/Safari lo ignora). */
export function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* sin vibración */
  }
}

/** Mientras `active`, pide al navegador que no apague la pantalla. */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock;
    let cancelled = false;
    const request = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        /* denegado o sin soporte */
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && !cancelled && request();
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => {});
    };
  }, [active]);
}
