import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Search, X } from 'lucide-react';
import {
  computeHoldProgress,
  computeMagneticOffset,
  computeVelocityTilt,
} from '../utils/motionPhysics';

/**
 * 3) Magnetic button wrapper: subtle spring-damped cursor pull on fine-pointer devices.
 */
interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 4.5,
  className = '',
  style,
  onPointerMove,
  onPointerLeave,
  disabled,
  children,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [engaged, setEngaged] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (disabled || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setEngaged(true);
    setOffset(computeMagneticOffset(e.clientX, e.clientY, rect, strength));
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    setEngaged(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <button
      ref={ref}
      disabled={disabled}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        ...style,
        transform:
          offset.x !== 0 || offset.y !== 0
            ? `translate3d(${offset.x}px, ${offset.y}px, 0)`
            : undefined,
      }}
      className={`${className} ${
        engaged
          ? 'transition-transform duration-75 ease-out'
          : 'transition-transform duration-300 mc-spring-snappy'
      }`}
      {...rest}
    >
      {children}
    </button>
  );
};

/**
 * 2) Hold to confirm button: press-and-hold radial/linear fill prevents accidental destructive triggers.
 * Supports mouse, touch, and keyboard (Space / Enter) hold. Releasing early snaps back with a subtle shake.
 */
interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  holdMs?: number;
  disabled?: boolean;
  label: string;
  holdingLabel?: string;
  icon?: React.ReactNode;
  tone?: 'danger' | 'warning' | 'teal';
  className?: string;
  title?: string;
  ariaLabel?: string;
  type?: 'button' | 'submit';
}

export const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  onConfirm,
  holdMs = 950,
  disabled = false,
  label,
  holdingLabel = 'Hold…',
  icon,
  tone = 'danger',
  className = '',
  title,
  ariaLabel,
  type = 'button',
}) => {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [aborted, setAborted] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const confirmedRef = useRef(false);
  const abortTimerRef = useRef<number | null>(null);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      if (abortTimerRef.current !== null) window.clearTimeout(abortTimerRef.current);
    };
  }, [stopLoop]);

  const finishConfirm = useCallback(() => {
    stopLoop();
    confirmedRef.current = true;
    setHolding(false);
    setProgress(1);
    window.setTimeout(() => {
      setProgress(0);
      confirmedRef.current = false;
    }, 260);
    void onConfirm();
  }, [onConfirm, stopLoop]);

  const startHold = useCallback(() => {
    if (disabled || holding || confirmedRef.current) return;
    setAborted(false);
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      if (startRef.current === null) return;
      const p = computeHoldProgress(now - startRef.current, holdMs);
      setProgress(p);
      if (p >= 1) {
        finishConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holding, holdMs, finishConfirm]);

  const cancelHold = useCallback(() => {
    if (!holding) return;
    const wasPartial = progress > 0.08 && progress < 1;
    stopLoop();
    setHolding(false);
    setProgress(0);
    if (wasPartial && !confirmedRef.current) {
      setAborted(true);
      if (abortTimerRef.current !== null) window.clearTimeout(abortTimerRef.current);
      abortTimerRef.current = window.setTimeout(() => setAborted(false), 320);
    }
  }, [holding, progress, stopLoop]);

  const fillColor =
    tone === 'danger'
      ? 'bg-rose-600/25 dark:bg-rose-500/35'
      : tone === 'warning'
        ? 'bg-amber-500/30 dark:bg-amber-400/35'
        : 'bg-teal-600/25 dark:bg-teal-400/35';

  return (
    <button
      type={type}
      disabled={disabled}
      title={title || `${label} (press and hold)`}
      aria-label={ariaLabel || `${label} (hold to confirm)`}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      className={`relative overflow-hidden select-none touch-none ${className} ${
        aborted ? 'mc-hold-shake' : ''
      } ${holding ? 'scale-[0.97]' : ''}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 origin-left ${fillColor} ${
          holding ? 'transition-none' : 'transition-transform duration-200 mc-spring-transition'
        }`}
        style={{ transform: `scaleX(${progress})` }}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {icon}
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
};

/**
 * 6) Button to progress: morphs cleanly from idle -> animated sweeping progress -> checkmark done -> idle.
 */
interface ProgressActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  busy?: boolean;
  done?: boolean;
  idleIcon?: React.ReactNode;
  idleLabel: string;
  busyLabel?: string;
  doneLabel?: string;
  magnetic?: boolean;
}

export const ProgressActionButton: React.FC<ProgressActionButtonProps> = ({
  busy = false,
  done = false,
  idleIcon,
  idleLabel,
  busyLabel,
  doneLabel = 'Done',
  magnetic = false,
  className = '',
  disabled,
  onClick,
  ...rest
}) => {
  const [autoDone, setAutoDone] = useState(false);
  const wasBusyRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (wasBusyRef.current && !busy) {
      setAutoDone(true);
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = window.setTimeout(() => setAutoDone(false), 1250);
    }
    wasBusyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  const showDone = done || (!busy && autoDone);

  const inner = (
    <>
      {busy && (
        <span
          aria-hidden="true"
          className="mc-progress-sweep pointer-events-none absolute inset-0"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
        ) : showDone ? (
          <Check className="h-3.5 w-3.5 shrink-0 mc-check-pop" />
        ) : (
          idleIcon
        )}
        <span
          key={busy ? 'busy' : showDone ? 'done' : 'idle'}
          className="mc-anim-fade"
        >
          {busy ? busyLabel || idleLabel : showDone ? doneLabel : idleLabel}
        </span>
      </span>
    </>
  );

  if (magnetic) {
    return (
      <MagneticButton
        disabled={disabled || busy}
        onClick={onClick}
        className={`relative overflow-hidden ${className}`}
        {...rest}
      >
        {inner}
      </MagneticButton>
    );
  }

  return (
    <button
      disabled={disabled || busy}
      onClick={onClick}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      {inner}
    </button>
  );
};

/**
 * 8) Search expand: spring-expanding search input with animated focus icon & clear trigger.
 */
interface ExpandableSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
  collapsedWidthClass?: string;
  expandedWidthClass?: string;
  mono?: boolean;
}

export const ExpandableSearchInput: React.FC<ExpandableSearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  className = '',
  inputClassName = '',
  collapsedWidthClass = 'w-full sm:w-52',
  expandedWidthClass = 'w-full sm:w-80',
  mono = false,
}) => {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const expanded = focused || value.length > 0;

  return (
    <div
      className={`relative transition-[width,flex-grow] duration-300 mc-spring-transition ${
        expanded ? expandedWidthClass : collapsedWidthClass
      } ${className}`}
    >
      <Search
        className={`h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-200 mc-spring-transition ${
          focused
            ? 'text-teal-700 dark:text-teal-400 scale-110'
            : 'text-[#7a847e] dark:text-[#7f8f88] scale-100'
        }`}
      />
      <input
        ref={inputRef}
        type="text"
        aria-label={ariaLabel}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[#d6dad2] dark:border-[#2a3530] bg-[#f9faf8] dark:bg-[#0b0e0d] pl-8.5 pr-8 text-[#141816] dark:text-white placeholder:text-[#7a847e] focus:border-teal-700 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 ${
          mono ? 'font-mono text-xs' : 'text-xs sm:text-sm'
        } ${inputClassName}`}
      />
      {value.length > 0 && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="mc-anim-pop absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[#e2e5df] dark:bg-[#232c28] text-[#525c57] dark:text-[#94a39c] hover:text-[#141816] dark:hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
};

/**
 * 9) Velocity tilt card: applies subtle 3D momentum tilt proportional to horizontal pointer velocity.
 */
interface VelocityTiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  maxDeg?: number;
  children: React.ReactNode;
}

export const VelocityTiltCard: React.FC<VelocityTiltCardProps> = ({
  maxDeg = 3.2,
  className = '',
  style,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}) => {
  const [tilt, setTilt] = useState(0);
  const [active, setActive] = useState(false);
  const lastRef = useRef<{ x: number; t: number } | null>(null);
  const decayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (decayTimerRef.current !== null) window.clearTimeout(decayTimerRef.current);
    };
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (lastRef.current) {
      const dt = Math.max(8, now - lastRef.current.t);
      const vx = ((e.clientX - lastRef.current.x) / dt) * 1000;
      const deg = computeVelocityTilt(vx, maxDeg);
      setActive(true);
      setTilt(deg);
      if (decayTimerRef.current !== null) window.clearTimeout(decayTimerRef.current);
      decayTimerRef.current = window.setTimeout(() => {
        setActive(false);
        setTilt(0);
      }, 95);
    }
    lastRef.current = { x: e.clientX, t: now };
  };

  const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    lastRef.current = null;
    if (decayTimerRef.current !== null) window.clearTimeout(decayTimerRef.current);
    setActive(false);
    setTilt(0);
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        ...style,
        transform:
          tilt !== 0
            ? `perspective(900px) rotateY(${tilt}deg) rotateZ(${(tilt * 0.22).toFixed(2)}deg) translate3d(0, -1.5px, 0)`
            : undefined,
      }}
      className={`${className} ${
        active
          ? 'transition-transform duration-75 ease-out'
          : 'transition-transform duration-350 mc-spring-snappy'
      }`}
      {...rest}
    >
      {children}
    </div>
  );
};

/**
 * 10) Liquid heart favorite button: rising liquid fill + pop + micro-droplet burst.
 */
interface LiquidHeartButtonProps {
  active: boolean;
  onToggle: () => void;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const LiquidHeartButton: React.FC<LiquidHeartButtonProps> = ({
  active,
  onToggle,
  label = 'Favorite',
  size = 'sm',
  className = '',
}) => {
  const [burstKey, setBurstKey] = useState(0);
  const rawId = React.useId();
  const clipId = `heart-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!active) {
      setBurstKey((k) => k + 1);
    }
    onToggle();
  };

  const btnSize = size === 'md' ? 'h-9 w-9' : 'h-7 w-7';
  const iconSize = size === 'md' ? 'h-4.5 w-4.5' : 'h-4 w-4';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? `Remove ${label} from favorites` : `Add ${label} to favorites`}
      title={active ? 'Favorited' : 'Favorite'}
      className={`relative shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors ${btnSize} ${
        active
          ? 'border-rose-300/70 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
          : 'border-transparent hover:border-[#d6dad2] dark:hover:border-[#2a3530] hover:bg-[#eceee9]/70 dark:hover:bg-[#1b2320] text-[#7a847e] dark:text-[#7f8f88] hover:text-rose-600 dark:hover:text-rose-400'
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        data-heart-svg="true"
        className={`${iconSize} overflow-hidden ${active ? 'mc-heart-pop' : ''}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.6l-1.45-1.32C5.4 14.6 2 11.52 2 7.75 2 4.67 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.42 5.5 5.5 0 3.77-3.4 6.85-8.55 11.54L12 20.6z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="-4"
            y="0"
            width="32"
            height="26"
            className="fill-rose-500 dark:fill-rose-400 mc-liquid-fill"
            style={{
              transform: active ? 'translateY(0px)' : 'translateY(24px)',
            }}
          />
          {active && (
            <path
              key={burstKey}
              d="M-6 12 Q 0 9, 6 12 T 18 12 T 30 12 V 28 H -6 Z"
              className="fill-rose-400/55 dark:fill-rose-300/45 mc-liquid-wave"
            />
          )}
        </g>
        <path
          d="M12 20.6l-1.45-1.32C5.4 14.6 2 11.52 2 7.75 2 4.67 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.42 5.5 5.5 0 3.77-3.4 6.85-8.55 11.54L12 20.6z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>

      {burstKey > 0 && active && (
        <span key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <span
              key={deg}
              style={{ '--drop-angle': `${deg}deg` } as React.CSSProperties}
              className="mc-droplet absolute left-1/2 top-1/2 h-1.5 w-1.5 -ml-[3px] -mt-[3px] rounded-full bg-rose-500 dark:bg-rose-400"
            />
          ))}
        </span>
      )}
    </button>
  );
};

/**
 * 5) Skeleton handoff: smoothly cross-fades from shimmering skeleton placeholders to loaded content.
 */
interface SkeletonHandoffProps {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SkeletonHandoff: React.FC<SkeletonHandoffProps> = ({
  loading,
  skeleton,
  children,
  className = '',
}) => {
  return (
    <div className={className}>
      {loading ? (
        <div key="skeleton" className="mc-anim-fade" aria-busy="true" aria-live="polite">
          {skeleton}
        </div>
      ) : (
        <div key="content" className="mc-handoff-in">
          {children}
        </div>
      )}
    </div>
  );
};

export const SkeletonRows: React.FC<{ count?: number; heightClass?: string }> = ({
  count = 4,
  heightClass = 'h-14',
}) => (
  <div className="space-y-2.5">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        style={{ '--stagger-i': i } as React.CSSProperties}
        className={`mc-stagger mc-shimmer rounded-xl border border-[#e2e5df]/70 dark:border-[#232c28] bg-[#eceee9]/80 dark:bg-[#1a221f] ${heightClass}`}
      />
    ))}
  </div>
);
