import { createContext, useContext, useEffect, useState } from 'react';

/*
 * Workspace memory.
 *
 * Each Array operation (Traversal, Searching, ...) is its own route, so moving
 * between operations unmounts one workspace and mounts the other, which used to
 * throw away everything the user had set up. ArrayDashboard stays mounted the
 * whole time, so it owns one memory record per operation and shares them through
 * this context. A workspace starts from its record and writes its state back as
 * it changes, so returning to an operation restores it exactly as it was left.
 *
 * Memory lives in the dashboard, in memory only: reloading the page or leaving
 * the dashboard starts fresh, and nothing is written to localStorage.
 */
export const WorkspaceMemoryContext = createContext(null);

/* Creates the store; called once by ArrayDashboard. */
export function useWorkspaceMemoryStore() {
  const [store] = useState(() => new Map());
  return store;
}

/* The memory record of one operation, or null when rendered outside the dashboard. */
export function useWorkspaceMemory(operation) {
  const store = useContext(WorkspaceMemoryContext);
  if (!store) return null;
  if (!store.has(operation)) store.set(operation, {});
  return store.get(operation);
}

/* Like useState, but starts from the remembered value and remembers every change. */
export function useRememberedState(memory, key, initial) {
  const [value, setValue] = useState(() => {
    if (memory && Object.prototype.hasOwnProperty.call(memory, key)) return memory[key];
    return typeof initial === 'function' ? initial() : initial;
  });
  useEffect(() => {
    if (memory) memory[key] = value;
  }, [memory, key, value]);
  return [value, setValue];
}
