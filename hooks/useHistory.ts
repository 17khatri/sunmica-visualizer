"use client";

import { useState } from "react";

type HistoryState<T> = {
  past: T[];
  present: T;
  future: T[];
};

export function useHistory<T>(initialPresent: T) {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initialPresent,
    future: [],
  });

  function set(nextPresent: T) {
    setHistory((current) => ({
      ...current,
      present: nextPresent,
    }));
  }

  function commit(nextPresent: T) {
    setHistory((current) => ({
      past: [...current.past, current.present],
      present: nextPresent,
      future: [],
    }));
  }

  function undo() {
    setHistory((current) => {
      if (current.past.length === 0) {
        return current;
      }

      const previous = current.past[current.past.length - 1];
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }

  function redo() {
    setHistory((current) => {
      if (current.future.length === 0) {
        return current;
      }

      const next = current.future[0];
      return {
        past: [...current.past, current.present],
        present: next,
        future: current.future.slice(1),
      };
    });
  }

  function reset(nextPresent: T) {
    setHistory({
      past: [],
      present: nextPresent,
      future: [],
    });
  }

  return {
    ...history,
    set,
    commit,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
