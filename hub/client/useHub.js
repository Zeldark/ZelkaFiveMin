// Hook común del hub: conexión Socket.IO, reconexión y estado de la sala.
import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

let shared;
export function getSocket() {
  shared ??= io({ transports: ['websocket', 'polling'], reconnectionDelayMax: 3000 });
  return shared;
}

export const storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(`zelka:${key}`));
    } catch {
      return null;
    }
  },
  set(key, value) {
    if (value == null) localStorage.removeItem(`zelka:${key}`);
    else localStorage.setItem(`zelka:${key}`, JSON.stringify(value));
  },
};

export function emitAck(event, payload = {}) {
  return new Promise((resolve) => {
    getSocket()
      .timeout(8000)
      .emit(event, payload, (err, res) => resolve(err ? { ok: false, error: 'Sin respuesta del servidor' } : res));
  });
}

/**
 * Estado común de una sala para host o jugador.
 * @param {() => Promise<any>} resume se llama al conectar y en cada reconexión para volver a la sala
 */
export function useHub(resume) {
  const socket = getSocket();
  const [connected, setConnected] = useState(socket.connected);
  const [room, setRoom] = useState(null);
  const [view, setView] = useState(null);
  const [closed, setClosed] = useState(null); // motivo si nos echan / se cierra la sala
  const effectListeners = useRef(new Set());
  const resumeRef = useRef(resume);
  resumeRef.current = resume;

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      resumeRef.current?.();
    };
    const onDisconnect = () => setConnected(false);
    const onRoom = (r) => {
      setRoom(r);
      if (r.phase === 'lobby') setView(null);
    };
    const onEffect = (e) => effectListeners.current.forEach((fn) => fn(e));
    const reasons = { 'room:closed': 'La sala se ha cerrado', 'room:kicked': 'Te han sacado de la sala', 'room:replaced': 'Has abierto el juego en otra pestaña' };
    const closers = Object.entries(reasons).map(([evt, msg]) => [evt, () => setClosed(msg)]);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoom);
    socket.on('game:view', setView);
    socket.on('game:effect', onEffect);
    closers.forEach(([e, fn]) => socket.on(e, fn));
    if (socket.connected) onConnect();

    // al desbloquear el móvil, forzar reconexión inmediata
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !socket.connected) socket.connect();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoom);
      socket.off('game:view', setView);
      socket.off('game:effect', onEffect);
      closers.forEach(([e, fn]) => socket.off(e, fn));
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [socket]);

  const onEffect = useCallback((fn) => {
    effectListeners.current.add(fn);
    return () => effectListeners.current.delete(fn);
  }, []);

  const action = useCallback((a) => emitAck('game:action', a), []);

  return { socket, connected, room, setRoom, view, closed, setClosed, onEffect, action };
}

/** Suscribirse a efectos puntuales del juego (sonidos, vibración...). */
export function useEffectListener(hub, fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => hub.onEffect((e) => ref.current(e)), [hub.onEffect]);
}
