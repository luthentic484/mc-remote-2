import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { detectSwipeAxisLock, evaluateSheetDismiss, type SwipeAxisLock } from '../utils/swipeGestures';
import { HoldToConfirmButton } from './MotionPrimitives';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'teal';
  busy?: boolean;
  holdToConfirm?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  holdToConfirm,
  onConfirm,
  onCancel,
}) => {
  const useHold = holdToConfirm ?? tone === 'danger';
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    lock: SwipeAxisLock;
  } | null>(null);
  const [sheetDragY, setSheetDragY] = useState(0);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !busy) {
          onCancel();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
    setSheetDragY(0);
    dragRef.current = null;
    if (rendered) {
      setClosing(true);
      const id = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 155);
      return () => window.clearTimeout(id);
    }
  }, [open, busy, onCancel, rendered]);

  if (!rendered) return null;

  const confirmStyle =
    tone === 'danger'
      ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600'
      : tone === 'warning'
        ? 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700 dark:bg-amber-500 dark:text-[#111614] dark:hover:bg-amber-400'
        : 'bg-teal-700 text-white border-teal-800 hover:bg-teal-800 dark:bg-teal-500 dark:text-[#0b0e0d] dark:hover:bg-teal-400';

  const iconWrap =
    tone === 'danger'
      ? 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30'
        : 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30';

  const backdropAlpha = sheetDragY > 0 ? Math.max(0.15, 0.5 - sheetDragY / 600) : 0.5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      data-swipe-ignore="true"
      style={{ backgroundColor: `rgba(0, 0, 0, ${backdropAlpha.toFixed(3)})` }}
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-xs p-0 sm:p-4 ${
        closing ? 'mc-anim-backdrop-exit pointer-events-none' : 'mc-anim-backdrop'
      }`}
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        style={sheetDragY > 0 ? { transform: `translate3d(0, ${sheetDragY}px, 0)` } : undefined}
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#151b19] border border-[#e2e5df] dark:border-[#232c28] px-6 pt-3 pb-6 sm:p-6 shadow-2xl ${
          closing
            ? 'mc-anim-modal-exit'
            : sheetDragY > 0
              ? 'transition-none'
              : 'mc-anim-modal transition-transform duration-200 mc-spring-transition'
        }`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          if (busy || e.touches.length !== 1) return;
          const t = e.touches[0];
          dragRef.current = {
            startX: t.clientX,
            startY: t.clientY,
            lastY: t.clientY,
            lastTime: performance.now(),
            velY: 0,
            lock: 'pending',
          };
        }}
        onTouchMove={(e) => {
          const st = dragRef.current;
          if (!st || busy || e.touches.length !== 1) return;
          const t = e.touches[0];
          const dx = t.clientX - st.startX;
          const dy = t.clientY - st.startY;
          if (st.lock === 'pending') {
            if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
            const lock = detectSwipeAxisLock(dy, dx, 8);
            st.lock = lock;
          }
          if (st.lock !== 'horizontal') return;
          const now = performance.now();
          const dt = Math.max(8, now - st.lastTime);
          st.velY = (t.clientY - st.lastY) / dt;
          st.lastY = t.clientY;
          st.lastTime = now;
          if (dy > 0) {
            setSheetDragY(Math.round(dy));
          }
        }}
        onTouchEnd={() => {
          const st = dragRef.current;
          dragRef.current = null;
          if (!st || busy) {
            setSheetDragY(0);
            return;
          }
          const evalRes = evaluateSheetDismiss(st.lastY - st.startY, st.velY, 88);
          setSheetDragY(0);
          if (st.lock === 'horizontal' && evalRes.dismiss) {
            onCancel();
          }
        }}
        onTouchCancel={() => {
          dragRef.current = null;
          setSheetDragY(0);
        }}
      >
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto mb-3.5 h-1 w-10 rounded-full bg-[#d6dad2] dark:bg-[#2a3530]"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconWrap}`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="confirm-modal-title" className="text-base font-bold text-[#141816] dark:text-[#eef2f0]">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#525c57] dark:text-[#94a39c]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close confirmation dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#525c57] dark:text-[#94a39c] hover:bg-[#eceee9] dark:hover:bg-[#1b2320] hover:text-[#141816] dark:hover:text-white active:scale-95 transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] rounded-xl border border-[#e2e5df] dark:border-[#232c28] bg-[#f4f5f2] dark:bg-[#1b2320] px-4 py-2.5 text-sm font-semibold text-[#141816] dark:text-[#eef2f0] hover:bg-[#eceee9] dark:hover:bg-[#232d29] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          {useHold && !busy ? (
            <HoldToConfirmButton
              onConfirm={onConfirm}
              holdMs={850}
              label={confirmLabel}
              holdingLabel="Keep holding…"
              tone={tone}
              className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${confirmStyle}`}
            />
          ) : (
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-semibold active:scale-[0.98] transition-all whitespace-nowrap ${confirmStyle}`}
            >
              {busy ? 'Working...' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
