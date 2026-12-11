import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { BlueprintIcon, CallIcon, NoLockIcon } from "./popup-icons";
import { SlideActionButton } from "./slide-action-button";
import {
  useExitIntent,
  type ExitIntentEventPayload,
} from "../hooks/useExitIntent";
import { openContactModal } from "../lib/contactModal";

/** Replace with your live booking URL (e.g. Cal.com / Calendly link) */
export const BOOKING_URL = "[YOUR BOOKING LINK]";

export interface ExitIntentPopupProps {
  bookingUrl?: string;
  onTrack?: (payload: ExitIntentEventPayload) => void;
  isBookingPage?: boolean;
}

declare global {
  interface Window {
    __cxLenis?: {
      stop?: () => void;
      start?: () => void;
    };
  }
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * High-precision 3D extruded isometric 3-layer blueprint emblem matching Popup Final.png.
 * Uses generous viewBox padding and a smooth radial contact shadow so nothing ever clips.
 */
function StackedLayersEmblem({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 196"
      fill="none"
      overflow="visible"
      className={className}
      shapeRendering="geometricPrecision"
    >
      <defs>
        {/* Smooth ambient contact shadow under the stack (zero filter box clipping) */}
        <radialGradient
          id="cx-emblem-ambient"
          cx="50%"
          cy="50%"
          r="50%"
        >
          <stop offset="0%" stopColor="#071230" stopOpacity="0.22" />
          <stop offset="48%" stopColor="#0A1A44" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#0A1A44" stopOpacity="0" />
        </radialGradient>

        {/* Bottom navy layer gradients */}
        <linearGradient id="cx-navy-edge" x1="42" y1="118" x2="178" y2="156" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#04081A" />
          <stop offset="50%" stopColor="#091538" />
          <stop offset="100%" stopColor="#030716" />
        </linearGradient>
        <linearGradient id="cx-navy-face" x1="46" y1="88" x2="174" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#162A5B" />
          <stop offset="55%" stopColor="#0B183B" />
          <stop offset="100%" stopColor="#060D24" />
        </linearGradient>

        {/* Middle CodnestX blue layer gradients */}
        <linearGradient id="cx-blue-edge" x1="42" y1="90" x2="178" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A6BB2" />
          <stop offset="50%" stopColor="#085C9E" />
          <stop offset="100%" stopColor="#07528F" />
        </linearGradient>
        <linearGradient id="cx-blue-face" x1="46" y1="58" x2="174" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#46BAFA" />
          <stop offset="48%" stopColor="#1E98DF" />
          <stop offset="100%" stopColor="#0D78C4" />
        </linearGradient>

        {/* Top crisp white blueprint card gradients */}
        <linearGradient id="cx-white-edge" x1="42" y1="60" x2="178" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D7E7F6" />
          <stop offset="50%" stopColor="#C3DCF2" />
          <stop offset="100%" stopColor="#B8D4EE" />
        </linearGradient>
        <linearGradient id="cx-white-face" x1="50" y1="22" x2="170" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#FAFDFE" />
          <stop offset="100%" stopColor="#EFF6FD" />
        </linearGradient>
        <linearGradient id="cx-tile-blue" x1="98" y1="32" x2="158" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#28A4EB" />
          <stop offset="100%" stopColor="#0D7BC8" />
        </linearGradient>
        <linearGradient id="cx-tile-pale" x1="64" y1="44" x2="138" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D6ECFC" />
          <stop offset="100%" stopColor="#C3E1F8" />
        </linearGradient>
      </defs>

      {/* Soft ambient shadow — cleanly contained inside viewBox */}
      <ellipse cx="110" cy="158" rx="68" ry="20" fill="url(#cx-emblem-ambient)" />

      {/* ===== LAYER 1 (BOTTOM — DEEP NAVY WITH 3D THICKNESS) ===== */}
      <g className="cx-stack-layer cx-stack-layer--1">
        <path
          d="M101.6 93.4C106.8 90.4 113.2 90.4 118.4 93.4L172.2 124.5C178.4 128.1 178.4 137.1 172.2 140.7L118.4 171.8C113.2 174.8 106.8 174.8 101.6 171.8L47.8 140.7C41.6 137.1 41.6 128.1 47.8 124.5L101.6 93.4Z"
          fill="url(#cx-navy-edge)"
        />
        <path
          d="M101.6 86.2C106.8 83.2 113.2 83.2 118.4 86.2L172.2 117.3C178.4 120.9 178.4 129.9 172.2 133.5L118.4 164.6C113.2 167.6 106.8 167.6 101.6 164.6L47.8 133.5C41.6 129.9 41.6 120.9 47.8 117.3L101.6 86.2Z"
          fill="url(#cx-navy-face)"
        />
      </g>

      {/* ===== LAYER 2 (MIDDLE — CODNESTX BLUE WITH 3D THICKNESS) ===== */}
      <g className="cx-stack-layer cx-stack-layer--2">
        <path
          d="M101.6 64.2C106.8 61.2 113.2 61.2 118.4 64.2L172.2 95.3C178.4 98.9 178.4 107.9 172.2 111.5L118.4 142.6C113.2 145.6 106.8 145.6 101.6 142.6L47.8 111.5C41.6 107.9 41.6 98.9 47.8 95.3L101.6 64.2Z"
          fill="url(#cx-blue-edge)"
        />
        <path
          d="M101.6 57.2C106.8 54.2 113.2 54.2 118.4 57.2L172.2 88.3C178.4 91.9 178.4 100.9 172.2 104.5L118.4 135.6C113.2 138.6 106.8 138.6 101.6 135.6L47.8 104.5C41.6 100.9 41.6 91.9 47.8 88.3L101.6 57.2Z"
          fill="url(#cx-blue-face)"
        />
        <path
          d="M101.6 57.2C106.8 54.2 113.2 54.2 118.4 57.2L172.2 88.3C178.4 91.9 178.4 100.9 172.2 104.5L118.4 135.6C113.2 138.6 106.8 138.6 101.6 135.6L47.8 104.5C41.6 100.9 41.6 91.9 47.8 88.3L101.6 57.2Z"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
      </g>

      {/* ===== LAYER 3 (TOP — WHITE BLUEPRINT CARD WITH 3D THICKNESS) ===== */}
      <g className="cx-stack-layer cx-stack-layer--3">
        <path
          d="M101.6 32.8C106.8 29.8 113.2 29.8 118.4 32.8L172.2 63.9C178.4 67.5 178.4 76.5 172.2 80.1L118.4 111.2C113.2 114.2 106.8 114.2 101.6 111.2L47.8 80.1C41.6 76.5 41.6 67.5 47.8 63.9L101.6 32.8Z"
          fill="url(#cx-white-edge)"
        />
        <path
          d="M101.6 26.2C106.8 23.2 113.2 23.2 118.4 26.2L172.2 57.3C178.4 60.9 178.4 69.9 172.2 73.5L118.4 104.6C113.2 107.6 106.8 107.6 101.6 104.6L47.8 73.5C41.6 69.9 41.6 60.9 47.8 57.3L101.6 26.2Z"
          fill="url(#cx-white-face)"
          stroke="#E4EFFA"
          strokeWidth="1"
        />
        {/* Crisp blueprint UI tiles on the top isometric plane */}
        <path
          d="M107.8 36.8C110 35.5 112.7 35.5 114.9 36.8L152.2 58.3C154.7 59.8 154.7 63.4 152.2 64.9L146.9 68C144.7 69.3 142 69.3 139.8 68L102.5 46.5C100 45 100 41.4 102.5 39.9L107.8 36.8Z"
          fill="url(#cx-tile-blue)"
        />
        <path
          d="M86.2 49.4C88.6 48 91.5 48 93.9 49.4L107.8 57.4C110.5 59 110.5 62.9 107.8 64.5L88.1 75.9C85.7 77.3 82.8 77.3 80.4 75.9L66.5 67.9C63.8 66.3 63.8 62.4 66.5 60.8L86.2 49.4Z"
          fill="url(#cx-tile-pale)"
        />
        <path
          d="M113.2 65C115.6 63.6 118.5 63.6 120.9 65L134.8 73C137.5 74.6 137.5 78.5 134.8 80.1L115.1 91.5C112.7 92.9 109.8 92.9 107.4 91.5L93.5 83.5C90.8 81.9 90.8 78 93.5 76.4L113.2 65Z"
          fill="url(#cx-tile-pale)"
        />
      </g>
    </svg>
  );
}

const VALUE_CARDS = [
  { id: "call", label: "30 min call", Icon: CallIcon },
  { id: "blueprint", label: "Workflow blueprint", Icon: BlueprintIcon },
  { id: "no-lock", label: "Zero lock-in", Icon: NoLockIcon },
] as const;

export function ExitIntentPopup({
  bookingUrl = BOOKING_URL,
  onTrack,
  isBookingPage,
}: ExitIntentPopupProps) {
  const { isOpen, isMobile, close, complete } = useExitIntent({
    onTrack,
    isBookingPage,
  });

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const handedOffRef = useRef(false);
  const pointerDownInsideRef = useRef(false);

  // Lock page scroll & manage keyboard focus trap + Escape close while open
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    window.__cxLenis?.stop?.();

    const handleWheel = (event: WheelEvent) => {
      const dialogEl = dialogRef.current;
      if (dialogEl && dialogEl.contains(event.target as Node)) {
        const canScroll = dialogEl.scrollHeight > dialogEl.clientHeight + 1;
        if (canScroll) {
          const atTop = dialogEl.scrollTop <= 0;
          const atBottom =
            dialogEl.scrollTop + dialogEl.clientHeight >= dialogEl.scrollHeight - 1;
          if ((event.deltaY < 0 && !atTop) || (event.deltaY > 0 && !atBottom)) {
            return;
          }
        }
      }
      event.preventDefault();
    };

    const handleTouchMove = (event: TouchEvent) => {
      const dialogEl = dialogRef.current;
      if (
        dialogEl &&
        dialogEl.contains(event.target as Node) &&
        dialogEl.scrollHeight > dialogEl.clientHeight + 1
      ) {
        return;
      }
      event.preventDefault();
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });

    const rafId = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close("escape_key");
        return;
      }

      if (event.key !== "Tab") return;

      const dialogEl = dialogRef.current;
      if (!dialogEl) return;

      const focusables = Array.from(
        dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter(
        (el) =>
          !el.hasAttribute("disabled") &&
          el.getAttribute("aria-hidden") !== "true" &&
          el.offsetParent !== null
      );

      if (focusables.length === 0) {
        event.preventDefault();
        dialogEl.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !dialogEl.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (!active || active === last || !dialogEl.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleTouchMove);
      if (handedOffRef.current) {
        handedOffRef.current = false;
        previousFocusRef.current = null;
        return;
      }
      window.__cxLenis?.start?.();

      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === "function" && document.contains(prev)) {
        prev.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    };
  }, [isOpen, close]);

  const handleBackdropPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      pointerDownInsideRef.current = event.target !== event.currentTarget;
    },
    []
  );

  const handleBackdropClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      const startedInside = pointerDownInsideRef.current;
      pointerDownInsideRef.current = false;
      if (!startedInside && event.target === event.currentTarget) {
        close("backdrop_click");
      }
    },
    [close]
  );

  const handleSliderComplete = useCallback(() => {
    handedOffRef.current = true;
    complete(0);
    openContactModal("exit-intent", previousFocusRef.current, {
      instantBackdrop: true,
    });
  }, [complete]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="cx-popup-scope cx-exit-popup-root">
      <div
        className={`cx-exit-backdrop-enter fixed inset-0 z-[9999] flex justify-center bg-[#060821]/60 backdrop-blur-[6px] ${
          isMobile ? "items-end p-0" : "items-center p-4 sm:p-6"
        }`}
        onPointerDown={handleBackdropPointerDown}
        onClick={handleBackdropClick}
        role="presentation"
      >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cx-exit-popup-title"
        aria-describedby="cx-exit-popup-desc"
        tabIndex={-1}
        className={`relative w-full bg-white text-center outline-none ${
          isMobile
            ? "cx-exit-sheet-enter max-h-[92vh] overflow-y-auto rounded-t-[28px] px-5 pb-7 pt-4 shadow-[0_-16px_48px_rgba(6,8,33,0.28)]"
            : "cx-exit-modal-enter max-w-[590px] rounded-[32px] px-8 pb-7 pt-16 shadow-[0_28px_72px_-12px_rgba(6,8,33,0.42)] sm:px-11"
        }`}
        style={{
          fontFamily: "'Inter', 'Plus Jakarta Sans', -apple-system, sans-serif",
        }}
      >
        {/* Seamless top radial sky-blue wash + concentric hairline rings that feather smoothly into pure white */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[310px] overflow-hidden ${
            isMobile ? "rounded-t-[28px]" : "rounded-t-[32px]"
          }`}
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 96%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 96%)",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 84% 88% at 50% -6%, rgba(132, 198, 246, 0.78) 0%, rgba(176, 219, 250, 0.58) 38%, rgba(216, 238, 254, 0.30) 68%, rgba(255, 255, 255, 0) 94%)",
            }}
          />
          <svg
            viewBox="0 0 590 310"
            fill="none"
            className="absolute inset-x-0 top-0 h-full w-full"
            preserveAspectRatio="xMidYMin slice"
          >
            <circle
              cx="295"
              cy="8"
              r="116"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="1.25"
            />
            <circle
              cx="295"
              cy="8"
              r="176"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1.25"
            />
            <circle
              cx="295"
              cy="8"
              r="236"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="1.25"
            />
          </svg>
        </div>

        {/* Mobile bottom-sheet handle bar */}
        {isMobile && (
          <div
            aria-hidden="true"
            className="relative z-10 mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300/90"
          />
        )}

        {/* Floating 3-layer isometric emblem */}
        {isMobile ? (
          <div className="relative z-10 mx-auto mb-1 flex justify-center">
            <StackedLayersEmblem className="h-[88px] w-[100px]" />
          </div>
        ) : (
          <div className="pointer-events-none absolute -top-[74px] left-1/2 z-20 -translate-x-1/2">
            <StackedLayersEmblem className="h-[146px] w-[164px]" />
          </div>
        )}

        {/* Close (X) button */}
        <button
          type="button"
          onClick={() => close("x_button")}
          aria-label="Close popup"
          className={`absolute z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#060821]/[0.08] bg-white text-[#0A1230] shadow-[0_4px_14px_rgba(6,8,33,0.10)] transition-colors hover:bg-[#F4F8FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1998DC] focus-visible:ring-offset-2 ${
            isMobile ? "right-4 top-4" : "right-5 top-5"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 fill-none stroke-current stroke-[2.2]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {/* Headline */}
        <h2
          id="cx-exit-popup-title"
          className={`relative z-10 font-bold tracking-[-0.025em] text-[#0A1230] ${
            isMobile
              ? "mt-1 text-[24px] leading-[1.2]"
              : "mt-8 text-[33px] leading-[1.14] sm:text-[36px]"
          }`}
          style={{
            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
          }}
        >
          {isMobile ? (
            <>
              Before you go, get a{" "}
              <span
                className="inline-block"
                style={{
                  backgroundImage: "linear-gradient(90deg, #0B74C4 0%, #2DA5EE 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                free process audit
              </span>
            </>
          ) : (
            <>
              Wait, don’t leave without
              <br />
              your{" "}
              <span
                className="inline-block"
                style={{
                  backgroundImage: "linear-gradient(90deg, #0B74C4 0%, #2DA5EE 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                free process audit
              </span>
            </>
          )}
        </h2>

        {/* Subcopy */}
        <p
          id="cx-exit-popup-desc"
          className={`relative z-10 mx-auto max-w-[440px] text-[#546078] ${
            isMobile
              ? "mt-2.5 text-[14px] leading-[1.55]"
              : "mt-3.5 text-[15px] leading-[1.58]"
          }`}
        >
          Book a focused 30-minute call with our engineering leads this week.
          Walk away with a tailored{" "}
          <strong className="font-semibold text-[#0A1230]">
            workflow blueprint
          </strong>{" "}
          and a clear delivery timeline. No commitment.
        </p>

        {/* Three value highlight cards */}
        <div
          className={`relative z-10 grid grid-cols-3 ${
            isMobile ? "mt-5 gap-2" : "mt-6 gap-3.5"
          }`}
        >
          {VALUE_CARDS.map(({ id, label, Icon }) => (
            <div
              key={id}
              className={`flex flex-col items-center justify-center rounded-2xl border border-[#D8E9F8] bg-gradient-to-b from-white to-[#F7FBFF] shadow-[0_2px_10px_rgba(6,8,33,0.03)] ${
                isMobile ? "gap-2 px-1.5 py-3" : "gap-2.5 px-3 py-4"
              }`}
            >
              <Icon
                width={isMobile ? 30 : 34}
                height={isMobile ? 30 : 34}
                className="shrink-0"
              />
              <span
                className={`font-semibold text-[#0A1230] ${
                  isMobile
                    ? "text-[11.5px] leading-tight"
                    : "whitespace-nowrap text-[13px] leading-snug"
                }`}
                style={{
                  fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                }}
              >
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Slide CTA using the existing SlideActionButton component */}
        <div className={`relative z-10 ${isMobile ? "mt-5" : "mt-6"}`}>
          <SlideActionButton
            onComplete={handleSliderComplete}
            completeLabel="Opening booking..."
          >
            Slide to book free audit
          </SlideActionButton>
        </div>

        {/* Secondary dismiss action */}
        <button
          type="button"
          onClick={() => close("dismiss_link")}
          className="relative z-10 mt-4 inline-flex items-center justify-center rounded-md px-3 py-1 text-[13.5px] font-medium text-[#64748B] transition-colors hover:text-[#0A1230] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1998DC] focus-visible:ring-offset-2"
        >
          No thanks, I&apos;ll pass
        </button>
      </div>
      </div>
    </div>,
    document.body
  );
}

export default ExitIntentPopup;
