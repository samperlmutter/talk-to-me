"use client";

import { useState, useCallback, useRef } from "react";

interface UndoAction {
  type: "delete-message" | "delete-note";
  data: any;
  onUndo: () => void;
  onCommit: () => void;
}

export function useUndo() {
  const [pendingAction, setPendingAction] = useState<UndoAction | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const registerDelete = useCallback(
    (action: UndoAction, timeoutMs: number = 5000) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setPendingAction(action);

      timeoutRef.current = setTimeout(() => {
        action.onCommit();
        setPendingAction(null);
      }, timeoutMs);
    },
    []
  );

  const undo = useCallback(() => {
    if (pendingAction && timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      pendingAction.onUndo();
      setPendingAction(null);
    }
  }, [pendingAction]);

  const dismiss = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (pendingAction) {
      pendingAction.onCommit();
      setPendingAction(null);
    }
  }, [pendingAction]);

  return {
    pendingAction,
    registerDelete,
    undo,
    dismiss,
  };
}
