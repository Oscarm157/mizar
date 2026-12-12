"use client";

import { useSyncExternalStore } from "react";

// Lecturas de estado del navegador sin setState dentro de effects
// (react-hooks/set-state-in-effect). En SSR devuelven el valor del servidor y
// React re-renderiza al hidratar.

const noop = () => () => {};

/** true solo en el cliente, después de hidratar. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * Valor crudo de localStorage[key]. Se actualiza con el evento `storage` (otras
 * pestañas) y con los eventos de ventana que se pasen (cambios en esta pestaña).
 */
export function useLocalStorage(key: string, events: string[] = []): string | null {
  return useStorage("local", key, events);
}

/** Igual que useLocalStorage, sobre sessionStorage. */
export function useSessionStorage(key: string, events: string[] = []): string | null {
  return useStorage("session", key, events);
}

function useStorage(kind: "local" | "session", key: string, events: string[]): string | null {
  return useSyncExternalStore(
    (cb) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) cb();
      };
      window.addEventListener("storage", onStorage);
      for (const ev of events) window.addEventListener(ev, cb);
      return () => {
        window.removeEventListener("storage", onStorage);
        for (const ev of events) window.removeEventListener(ev, cb);
      };
    },
    () => {
      try {
        return (kind === "local" ? window.localStorage : window.sessionStorage).getItem(key);
      } catch {
        return null;
      }
    },
    () => null
  );
}
