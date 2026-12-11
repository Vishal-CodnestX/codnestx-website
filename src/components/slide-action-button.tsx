"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

type SlideActionButtonProps = {
  children: ReactNode;
  completeLabel?: ReactNode;
  onComplete?: () => void;
  /** Milliseconds before the slider returns to the start */
  resetAfter?: number;
  /** Allow clicking/tapping the arrow button to auto-slide to the right */
  allowClickToSlide?: boolean;
  className?: string;
};

const KNOB = 48;
const INSET = 7;
const THRESHOLD = 0.9; // how far the visitor must drag, from 0 to 1
const CLICK_MOVE_TOLERANCE = 6; // max px movement to treat pointer up as a click
const AUTO_SLIDE_MS = 460; // smooth automatic slide duration when arrow is clicked

export function SlideActionButton({
  children,
  completeLabel = "Ready",
  onComplete,
  resetAfter = 1800,
  allowClickToSlide = true,
  className = "",
}: SlideActionButtonProps) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [autoSliding, setAutoSliding] = useState(false);
  const [done, setDone] = useState(false);

  const track = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const maxDragDelta = useRef(0);
  const offset = useRef(0);
  const finished = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const rafRef = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (rafRef.current !== undefined) {
        window.cancelAnimationFrame(rafRef.current);
      }
    },
    []
  );

  const maxDistance = () =>
    Math.max((track.current?.clientWidth ?? 0) - KNOB - INSET * 2, 0);

  const move = (value: number) => {
    offset.current = value;
    setX(value);
  };

  const complete = () => {
    if (finished.current) return;
    finished.current = true;
    setAutoSliding(false);
    setDone(true);
    onComplete?.();
    timer.current = window.setTimeout(() => {
      finished.current = false;
      setDone(false);
      move(0);
    }, resetAfter);
  };

  const triggerAutoSlide = () => {
    if (finished.current || autoSliding) return;
    const target = maxDistance();
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (target <= 0 || prefersReduced) {
      move(target);
      complete();
      return;
    }

    setAutoSliding(true);
    const startOffset = offset.current;
    const distance = target - startOffset;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / AUTO_SLIDE_MS, 1);
      // Smooth ease-out cubic glide to the right edge
      const eased = 1 - Math.pow(1 - progress, 3);
      move(startOffset + distance * eased);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = undefined;
        complete();
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (finished.current || autoSliding || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    maxDragDelta.current = 0;
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    const distance = e.clientX - startX.current;
    maxDragDelta.current = Math.max(maxDragDelta.current, Math.abs(distance));
    move(Math.min(Math.max(distance, 0), maxDistance()));
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (offset.current >= maxDistance() * THRESHOLD) {
      complete();
    } else if (allowClickToSlide && maxDragDelta.current <= CLICK_MOVE_TOLERANCE) {
      triggerAutoSlide();
    } else {
      move(0);
    }
  };

  const onPointerCancel = () => {
    setDragging(false);
    if (!autoSliding) move(0);
  };

  // Enter, Space and screen readers send a click with detail 0.
  // Clicking the arrow button when allowClickToSlide is true auto-slides right.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (finished.current || autoSliding) return;
    if (e.detail === 0) {
      if (allowClickToSlide) triggerAutoSlide();
      else complete();
    } else if (allowClickToSlide && offset.current === 0) {
      triggerAutoSlide();
    }
  };

  const ease =
    dragging || autoSliding
      ? ""
      : "transition-all duration-300 ease-out motion-reduce:transition-none";

  return (
    <div
      ref={track}
      className={`relative h-[62px] w-full select-none overflow-hidden rounded-full text-[16.5px] font-bold text-white shadow-[0_14px_28px_-10px_rgba(10,18,48,0.45)] ${
        done ? "bg-gradient-to-r from-[#0B6FB8] to-[#2FA2EC]" : "bg-[#0A1230]"
      } ${className}`}
      style={{ fontFamily: "var(--font-jakarta, 'Plus Jakarta Sans'), sans-serif" }}
    >
      {/* blue trail behind the handle */}
      {!done && x > 0 && (
        <div
          aria-hidden="true"
          className={`absolute left-[7px] top-[7px] h-12 rounded-full bg-gradient-to-r from-[#1583D6]/15 to-[#1583D6] ${ease}`}
          style={{ width: x + KNOB }}
        />
      )}

      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap px-14 transition-opacity ${
          !done && x > 0 ? "opacity-40" : "opacity-100"
        }`}
      >
        {done ? completeLabel : children}
      </span>

      {/* chevron hint, hidden on narrow screens */}
      {!done && x === 0 && (
        <svg
          aria-hidden="true"
          viewBox="0 0 34 20"
          className="absolute right-6 top-[21px] hidden h-5 w-[34px] fill-none stroke-[#45A8F2] stroke-[2.2] min-[480px]:block"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 5l5 5-5 5" opacity="0.3" />
          <path d="M14 5l5 5-5 5" opacity="0.6" />
          <path d="M24 5l5 5-5 5" />
        </svg>
      )}

      <button
        type="button"
        aria-label={typeof children === "string" ? children : "Slide to confirm"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClick}
        className={`absolute top-[7px] flex h-12 w-12 touch-none cursor-grab items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#45A8F2]/60 active:cursor-grabbing ${
          done ? "bg-white" : "bg-gradient-to-br from-[#0E7CC8] to-[#35A8EA]"
        } ${dragging ? "ring-4 ring-[#45A8F2]/30" : ""} ${ease}`}
        style={{ left: done ? `calc(100% - ${KNOB + INSET}px)` : INSET + x }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`h-[22px] w-[22px] fill-none stroke-[2.4] ${
            done ? "stroke-[#0E74BC]" : "stroke-white"
          }`}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {done ? <path d="M20 6 9 17l-5-5" /> : <path d="M5 12h14M12 5l7 7-7 7" />}
        </svg>
      </button>

      <span className="sr-only" aria-live="polite">
        {done ? "Action completed" : ""}
      </span>
    </div>
  );
}
