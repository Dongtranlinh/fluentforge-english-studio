import { useEffect, useId, useRef } from 'react';

export const OVERLAY_Z_INDEX = {
  stickyBar: 100,
  focusExpand: 1100,
  quickDrawer: 1200,
  editorModal: 1300,
  commandPalette: 1400,
} as const;

export const OVERLAY_PRIORITY = {
  focusExpand: 10,
  sidebarSheet: 15,
  quickDrawer: 20,
  editorModal: 30,
  commandPalette: 40,
} as const;

interface EscapeEntry {
  id: string;
  priority: number;
  order: number;
  onClose: () => void;
}

const activeStack: EscapeEntry[] = [];
let orderSequence = 0;
let listenerAttached = false;

function handleGlobalEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || activeStack.length === 0) return;

  // Pick entry with highest priority; break ties by most recently opened (order)
  let topIndex = 0;
  for (let i = 1; i < activeStack.length; i += 1) {
    const candidate = activeStack[i];
    const currentTop = activeStack[topIndex];
    if (
      candidate.priority > currentTop.priority ||
      (candidate.priority === currentTop.priority && candidate.order > currentTop.order)
    ) {
      topIndex = i;
    }
  }

  const target = activeStack[topIndex];
  if (target) {
    e.preventDefault();
    e.stopPropagation();
    target.onClose();
  }
}

function ensureGlobalListener() {
  if (listenerAttached || typeof window === 'undefined') return;
  window.addEventListener('keydown', handleGlobalEscape, true);
  listenerAttached = true;
}

/**
 * Registers an active overlay/drawer/modal on the global Escape stack so pressing Esc
 * closes ONLY the topmost layer (e.g. closing QuickRefDrawer without collapsing FocusExpandBox).
 */
export function useEscapeLayer(isOpen: boolean, onClose: () => void, priority: number): void {
  const id = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    ensureGlobalListener();

    orderSequence += 1;
    const entry: EscapeEntry = {
      id,
      priority,
      order: orderSequence,
      onClose: () => onCloseRef.current(),
    };
    activeStack.push(entry);

    return () => {
      const idx = activeStack.findIndex((item) => item.id === id);
      if (idx >= 0) {
        activeStack.splice(idx, 1);
      }
    };
  }, [id, isOpen, priority]);
}
