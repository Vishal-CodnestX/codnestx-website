import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  closeContactModal,
  getContactModalState,
  markContactModalInteracted,
  subscribeContactModal,
  type ContactModalState,
} from "../lib/contactModal";

/** Swap this placeholder with your live contact/booking API endpoint */
export const CONTACT_API_ENDPOINT = "/api/contact";

const SYSTEM_OPTIONS = [
  "CRM & Sales",
  "ERP & Inventory",
  "HRMS & Payroll",
  "AI Automation",
  "Not sure yet",
] as const;

const TEAM_SIZE_OPTIONS = ["1–20", "21–100", "101–500", "500+"] as const;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

declare global {
  interface Window {
    __cxLenis?: {
      stop?: () => void;
      start?: () => void;
    };
  }
}

interface FormValues {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  systems: string[];
  teamSize: string;
  notes: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  systems?: string;
}

const INITIAL_FORM: FormValues = {
  fullName: "",
  email: "",
  company: "",
  phone: "",
  systems: [],
  teamSize: "",
  notes: "",
};

/** Three isometric stacked layers with gentle float + staggered per-layer breathing */
function AnimatedStackedLayersIcon() {
  return (
    <div className="cx-stack-float-wrap pointer-events-none">
      <svg
        aria-hidden="true"
        viewBox="0 0 120 106"
        fill="none"
        className="h-[88px] w-[100px] sm:h-[96px] sm:w-[110px]"
      >
        <defs>
          <filter
            id="cx-contact-stack-shadow"
            x="4"
            y="4"
            width="112"
            height="100"
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="6"
              floodColor="#0B1638"
              floodOpacity="0.16"
            />
          </filter>
          <linearGradient
            id="cx-contact-navy"
            x1="24"
            y1="52"
            x2="96"
            y2="92"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#162859" />
            <stop offset="100%" stopColor="#0B1638" />
          </linearGradient>
          <linearGradient
            id="cx-contact-blue"
            x1="24"
            y1="34"
            x2="96"
            y2="74"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#46B1FF" />
            <stop offset="100%" stopColor="#1E8FE1" />
          </linearGradient>
          <linearGradient
            id="cx-contact-top"
            x1="28"
            y1="12"
            x2="92"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F2F8FF" />
          </linearGradient>
        </defs>

        <g filter="url(#cx-contact-stack-shadow)">
          {/* Bottom navy layer */}
          <g className="cx-stack-layer-bot">
            <path
              d="M55.2 50.4C58.2 48.7 61.8 48.7 64.8 50.4L95.2 67.9C99.3 70.3 99.3 76.2 95.2 78.6L64.8 96.1C61.8 97.8 58.2 97.8 55.2 96.1L24.8 78.6C20.7 76.2 20.7 70.3 24.8 67.9L55.2 50.4Z"
              fill="url(#cx-contact-navy)"
            />
          </g>

          {/* Middle blue layer */}
          <g className="cx-stack-layer-mid">
            <path
              d="M55.2 33.4C58.2 31.7 61.8 31.7 64.8 33.4L95.2 50.9C99.3 53.3 99.3 59.2 95.2 61.6L64.8 79.1C61.8 80.8 58.2 80.8 55.2 79.1L24.8 61.6C20.7 59.2 20.7 53.3 24.8 50.9L55.2 33.4Z"
              fill="url(#cx-contact-blue)"
            />
          </g>

          {/* Top white layer with blue tiles */}
          <g className="cx-stack-layer-top">
            <path
              d="M55.2 14.4C58.2 12.7 61.8 12.7 64.8 14.4L95.2 31.9C99.3 34.3 99.3 40.2 95.2 42.6L64.8 60.1C61.8 61.8 58.2 61.8 55.2 60.1L24.8 42.6C20.7 40.2 20.7 34.3 24.8 31.9L55.2 14.4Z"
              fill="url(#cx-contact-top)"
              stroke="#DCE8F6"
              strokeWidth="1"
            />
            {/* Top-right primary blue pill tile */}
            <path
              d="M58.8 21.1C60.1 20.3 61.7 20.3 63 21.1L83.4 32.9C84.8 33.7 84.8 35.8 83.4 36.6L80.4 38.3C79.1 39.1 77.5 39.1 76.2 38.3L55.8 26.5C54.4 25.7 54.4 23.6 55.8 22.8L58.8 21.1Z"
              fill="#1E8FE1"
            />
            {/* Left light-blue tile */}
            <path
              d="M46.6 28.2C48 27.4 49.7 27.4 51.1 28.2L58.7 32.6C60.2 33.5 60.2 35.7 58.7 36.6L47.6 43C46.2 43.8 44.5 43.8 43.1 43L35.5 38.6C34 37.7 34 35.5 35.5 34.6L46.6 28.2Z"
              fill="#CFE6F8"
            />
            {/* Bottom-right light-blue tile */}
            <path
              d="M61.8 37C63.2 36.2 64.9 36.2 66.3 37L73.9 41.4C75.4 42.3 75.4 44.5 73.9 45.4L62.8 51.8C61.4 52.6 59.7 52.6 58.3 51.8L50.7 47.4C49.2 46.5 49.2 44.3 50.7 43.4L61.8 37Z"
              fill="#CFE6F8"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}

/* ---- Small blue input field icons matching image_f659c6.jpg ---- */
function UserFieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-[16px] w-[16px] shrink-0">
      <circle cx="10" cy="10" r="8" fill="#E6F2FF" stroke="#46B1FF" strokeWidth="1.4" />
      <circle cx="10" cy="8.2" r="2.4" fill="#1E8FE1" />
      <path d="M5.8 15.2c.9-1.8 2.4-2.7 4.2-2.7s3.3.9 4.2 2.7" stroke="#1E8FE1" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function MailFieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-[16px] w-[16px] shrink-0">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2.5" fill="#E6F2FF" stroke="#46B1FF" strokeWidth="1.4" />
      <path d="M4 6.5 10 10.7 16 6.5" stroke="#1E8FE1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CompanyFieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-[16px] w-[16px] shrink-0">
      <rect x="3.5" y="3" width="13" height="14" rx="2" fill="#E6F2FF" stroke="#46B1FF" strokeWidth="1.4" />
      <path d="M7 7h2M11 7h2M7 10.5h2M11 10.5h2M8.5 17v-3h3v3" stroke="#1E8FE1" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PhoneFieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-[16px] w-[16px] shrink-0">
      <path
        d="M5.2 3.8h2.6l1.1 3-1.5 1.1a9.5 9.5 0 0 0 4.7 4.7l1.1-1.5 3 1.1v2.6a1.4 1.4 0 0 1-1.5 1.4C8.4 16 4 11.6 3.8 5.3a1.4 1.4 0 0 1 1.4-1.5Z"
        fill="#E6F2FF"
        stroke="#1E8FE1"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PencilFieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-[2px] h-[15px] w-[15px] shrink-0">
      <path
        d="M13.6 3.6 16.4 6.4 7.5 15.3 4 16l.7-3.5 8.9-8.9Z"
        fill="#E6F2FF"
        stroke="#1E8FE1"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---- Slide-to-submit control (85% threshold, 50px blue circle, spinner state) ---- */
const SLIDER_KNOB = 50;
const SLIDER_INSET = 6;
const SLIDER_THRESHOLD = 0.85;

interface AuditSlideSubmitProps {
  submitting: boolean;
  onAttemptSubmit: () => boolean;
}

function AuditSlideSubmit({ submitting, onAttemptSubmit }: AuditSlideSubmitProps) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const offsetRef = useRef(0);

  const maxDistance = () =>
    Math.max((trackRef.current?.clientWidth ?? 0) - SLIDER_KNOB - SLIDER_INSET * 2, 1);

  const move = (val: number) => {
    offsetRef.current = val;
    setX(val);
  };

  // Reset slider position whenever submitting finishes (e.g. on error)
  useEffect(() => {
    if (!submitting) {
      move(0);
      setDragging(false);
    }
  }, [submitting]);

  const triggerSubmit = () => {
    if (submitting) return;
    const accepted = onAttemptSubmit();
    if (!accepted) {
      move(0);
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (submitting || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging || submitting) return;
    const dist = e.clientX - startXRef.current;
    move(Math.min(Math.max(dist, 0), maxDistance()));
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (offsetRef.current >= maxDistance() * SLIDER_THRESHOLD) {
      triggerSubmit();
    } else {
      move(0);
    }
  };

  const onPointerCancel = () => {
    setDragging(false);
    move(0);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerSubmit();
    }
  };

  const ease = dragging
    ? ""
    : "transition-all duration-300 ease-out motion-reduce:transition-none";

  return (
    <div
      ref={trackRef}
      className="relative h-[62px] w-full select-none overflow-hidden rounded-full bg-[#0B1638] text-[15.5px] font-bold text-white shadow-[0_14px_30px_-8px_rgba(11,22,56,0.48)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Blue drag trail */}
      {!submitting && x > 0 && (
        <div
          aria-hidden="true"
          className={`absolute left-[6px] top-[6px] h-[50px] rounded-full bg-gradient-to-r from-[#1E8FE1]/20 to-[#1E8FE1] ${ease}`}
          style={{ width: x + SLIDER_KNOB }}
        />
      )}

      {/* Centered label */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap px-16 transition-opacity ${
          !submitting && x > 0 ? "opacity-45" : "opacity-100"
        }`}
      >
        {submitting ? "Booking your audit…" : "Slide to book free audit"}
      </span>

      {/* Right light-blue chevrons ››› */}
      {!submitting && x === 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 items-center gap-[1px] text-[18px] font-semibold leading-none tracking-[1px] text-[#46B1FF] min-[420px]:flex"
        >
          <span className="opacity-35">›</span>
          <span className="opacity-65">›</span>
          <span>›</span>
        </span>
      )}

      {/* Draggable / keyboard-focusable 50px blue circle handle */}
      <button
        type="button"
        disabled={submitting}
        aria-label="Book free audit"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onKeyDown={onKeyDown}
        className={`absolute top-[6px] flex h-[50px] w-[50px] touch-none items-center justify-center rounded-full bg-gradient-to-br from-[#1E8FE1] to-[#46B1FF] text-white outline-none focus-visible:ring-4 focus-visible:ring-[#46B1FF]/60 ${
          submitting ? "cursor-wait" : "cursor-grab active:cursor-grabbing"
        } ${dragging ? "ring-4 ring-[#46B1FF]/35" : ""} ${ease}`}
        style={{
          left: submitting
            ? `calc(100% - ${SLIDER_KNOB + SLIDER_INSET}px)`
            : SLIDER_INSET + x,
        }}
      >
        {submitting ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="cx-audit-spinner h-[22px] w-[22px] fill-none stroke-white stroke-[2.5]"
          >
            <circle cx="12" cy="12" r="9" strokeOpacity="0.28" />
            <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-[21px] w-[21px] fill-none stroke-white stroke-[2.4]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        )}
      </button>

      <span className="sr-only" aria-live="polite">
        {submitting ? "Booking your audit" : ""}
      </span>
    </div>
  );
}

export function ContactAuditModal() {
  const [modalState, setModalState] = useState<ContactModalState>(() =>
    getContactModalState()
  );
  const [mounted, setMounted] = useState(modalState.isOpen);
  const [closing, setClosing] = useState(false);

  const [values, setValues] = useState<FormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const firstChipRef = useRef<HTMLButtonElement>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const mountedRef = useRef(false);
  const pointerDownInsideRef = useRef(false);

  useEffect(() => {
    return subscribeContactModal((next) => {
      setModalState(next);
    });
  }, []);

  // Handle animated mount / unmount (250ms close reversal)
  useEffect(() => {
    window.clearTimeout(closeTimerRef.current);

    if (modalState.isOpen) {
      returnFocusRef.current = modalState.triggerEl;
      mountedRef.current = true;
      setMounted(true);
      setClosing(false);
      // Reset form state on fresh open so reopening starts clean
      setValues(INITIAL_FORM);
      setErrors({});
      setSubmitError(null);
      setSubmitted(false);
      setSubmitting(false);
    } else if (mountedRef.current) {
      setClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        mountedRef.current = false;
        setMounted(false);
        setClosing(false);
        const target = returnFocusRef.current;
        if (target && typeof target.focus === "function" && document.contains(target)) {
          target.focus({ preventScroll: true });
        }
        returnFocusRef.current = null;
      }, 250);
    }

    return () => {
      window.clearTimeout(closeTimerRef.current);
    };
  }, [modalState.isOpen, modalState.triggerEl]);

  const handleClose = useCallback(() => {
    if (submitting) return;
    markContactModalInteracted(submitted);
    closeContactModal();
  }, [submitting, submitted]);

  // Sticky-safe scroll lock (keeps body overflow untouched so position:sticky never breaks),
  // Lenis pause, initial focus on first input, Escape close & focus trap
  useEffect(() => {
    if (!mounted) return;

    window.__cxLenis?.stop?.();

    const handleWheel = (event: WheelEvent) => {
      const scroller = scrollAreaRef.current;
      if (scroller && scroller.contains(event.target as Node)) {
        const canScroll = scroller.scrollHeight > scroller.clientHeight + 1;
        if (canScroll) {
          const atTop = scroller.scrollTop <= 0;
          const atBottom =
            scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
          if ((event.deltaY < 0 && !atTop) || (event.deltaY > 0 && !atBottom)) {
            return;
          }
        }
      }
      event.preventDefault();
    };

    const handleTouchMove = (event: TouchEvent) => {
      const scroller = scrollAreaRef.current;
      if (
        scroller &&
        scroller.contains(event.target as Node) &&
        scroller.scrollHeight > scroller.clientHeight + 1
      ) {
        return;
      }
      event.preventDefault();
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });

    const focusPrimary = () => {
      if (!modalState.isOpen) return;
      if (submitted) {
        doneButtonRef.current?.focus({ preventScroll: true });
      } else {
        nameInputRef.current?.focus({ preventScroll: true });
      }
    };
    focusPrimary();
    const rafId = window.requestAnimationFrame(focusPrimary);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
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
      window.__cxLenis?.start?.();
    };
  }, [mounted, modalState.isOpen, submitted, handleClose]);

  const handleOverlayPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      pointerDownInsideRef.current = e.target !== e.currentTarget;
    },
    []
  );

  const handleOverlayClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const startedInside = pointerDownInsideRef.current;
      pointerDownInsideRef.current = false;
      if (!startedInside && e.target === e.currentTarget) {
        handleClose();
      }
    },
    [handleClose]
  );

  const toggleSystem = (label: string) => {
    if (submitting) return;
    setValues((prev) => {
      const exists = prev.systems.includes(label);
      const nextSystems = exists
        ? prev.systems.filter((item) => item !== label)
        : [...prev.systems, label];
      return { ...prev, systems: nextSystems };
    });
    setErrors((prev) => (prev.systems ? { ...prev, systems: undefined } : prev));
  };

  const selectTeamSize = (size: string) => {
    if (submitting) return;
    setValues((prev) => ({
      ...prev,
      teamSize: prev.teamSize === size ? "" : size,
    }));
  };

  const validateAndSubmit = useCallback((): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedName = values.fullName.trim();
    const trimmedEmail = values.email.trim();

    if (!trimmedName) {
      nextErrors.fullName = "Enter your full name";
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a work email like name@company.com";
    }
    if (values.systems.length === 0) {
      nextErrors.systems = "Select at least one option";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError(null);

      // Move focus to the first invalid field
      if (nextErrors.fullName) {
        nameInputRef.current?.focus();
      } else if (nextErrors.email) {
        emailInputRef.current?.focus();
      } else if (nextErrors.systems) {
        firstChipRef.current?.focus();
      }
      return false;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    const payload = {
      fullName: trimmedName,
      email: trimmedEmail,
      company: values.company.trim(),
      phone: values.phone.trim(),
      systems: values.systems,
      teamSize: values.teamSize,
      notes: values.notes.trim(),
      source: modalState.source,
    };

    void (async () => {
      try {
        const response = await fetch(CONTACT_API_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        markContactModalInteracted(true);
        setSubmitting(false);
        setSubmitted(true);
        setValues(INITIAL_FORM);
      } catch {
        setSubmitting(false);
        setSubmitError(
          "Couldn't send your request. Check your connection and try again."
        );
      }
    })();

    return true;
  }, [values, modalState.source]);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  const inputBaseClass =
    "h-[46px] w-full rounded-[14px] border pl-[38px] pr-3.5 text-[13.5px] font-medium text-[#0B1638] outline-none transition-all placeholder:text-[#94A3BD] disabled:cursor-not-allowed disabled:opacity-60";

  return createPortal(
    <div className="cx-popup-scope cx-contact-modal-root">
    <div
      className={`fixed inset-0 z-[10000] flex items-center justify-center p-0 sm:p-4 ${
        closing
          ? "cx-contact-overlay-exit"
          : modalState.instantBackdrop
            ? ""
            : "cx-contact-overlay-enter"
      }`}
      style={{
        backgroundColor: "rgba(11, 22, 56, 0.5)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
      onPointerDown={handleOverlayPointerDown}
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cx-contact-modal-title"
        tabIndex={-1}
        data-contact-source={modalState.source}
        className={`relative mx-[12px] w-[calc(100%-24px)] max-w-[540px] rounded-[30px] border border-[#DCE8F6] bg-white shadow-[0_28px_72px_-12px_rgba(11,22,56,0.36)] outline-none sm:mx-0 sm:w-full ${
          closing ? "cx-contact-card-exit" : "cx-contact-card-enter"
        }`}
        style={{
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Top soft blue gradient + faint white concentric ring arcs clipped strictly above title */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[140px] overflow-hidden rounded-t-[30px]"
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, #E6F2FF 0%, rgba(230, 242, 255, 0.45) 55%, rgba(255, 255, 255, 0) 100%)",
            }}
          />
          <svg
            viewBox="0 0 540 140"
            fill="none"
            className="absolute inset-x-0 top-0 h-full w-full"
            preserveAspectRatio="xMidYMin slice"
          >
            <circle
              cx="270"
              cy="4"
              r="92"
              stroke="rgba(255,255,255,0.82)"
              strokeWidth="1.25"
            />
            <circle
              cx="270"
              cy="4"
              r="142"
              stroke="rgba(255,255,255,0.62)"
              strokeWidth="1.25"
            />
            <circle
              cx="270"
              cy="4"
              r="194"
              stroke="rgba(255,255,255,0.38)"
              strokeWidth="1.25"
            />
          </svg>
        </div>

        {/* Floating 3-layer isometric icon overhanging top edge (~half outside) */}
        <div className="pointer-events-none absolute -top-[44px] left-1/2 z-30 -translate-x-1/2 sm:-top-[48px]">
          <AnimatedStackedLayersIcon />
        </div>

        {/* 40px white circle close button (always reachable above scroll area) */}
        <button
          type="button"
          onClick={handleClose}
          disabled={submitting}
          aria-label="Close booking popup"
          className="absolute right-4 top-4 z-30 flex h-[40px] w-[40px] items-center justify-center rounded-full border border-[#0B1638]/[0.06] bg-white text-[#0B1638] shadow-[0_4px_14px_rgba(11,22,56,0.10)] transition-colors hover:bg-[#F7FBFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E8FE1] focus-visible:ring-offset-2 disabled:opacity-50 sm:right-5 sm:top-5"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-[17px] w-[17px] fill-none stroke-current stroke-[2.2]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {/* Scrollable inner content area on short/mobile viewports */}
        <div
          ref={scrollAreaRef}
          className="relative z-10 max-h-[calc(100dvh-88px)] overflow-y-auto overscroll-contain px-5 pb-6 pt-[54px] sm:max-h-[calc(100dvh-110px)] sm:px-8 sm:pb-7 sm:pt-[60px]"
        >
          {submitted ? (
            /* ---- Success state inside the same card (floating icon preserved) ---- */
            <div className="py-5 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F2FF] text-[#1E8FE1]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-6 w-6 fill-none stroke-current stroke-[2.4]"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <h2
                id="cx-contact-modal-title"
                className="text-[27px] font-bold leading-[1.2] tracking-[-0.6px] text-[#0B1638]"
              >
                Audit request received
              </h2>
              <p className="mx-auto mt-2.5 max-w-[380px] text-[14.5px] font-medium leading-[1.55] text-[#55627E]">
                An engineering lead will email you within 24 hours with a few call
                times.
              </p>
              <button
                ref={doneButtonRef}
                type="button"
                onClick={handleClose}
                className="mt-7 inline-flex h-[48px] min-w-[160px] items-center justify-center rounded-full bg-[#0B1638] px-8 text-[15px] font-bold text-white shadow-[0_12px_24px_-8px_rgba(11,22,56,0.42)] transition-colors hover:bg-[#13224E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E8FE1] focus-visible:ring-offset-2"
              >
                Done
              </button>
            </div>
          ) : (
            /* ---- Audit Booking Form ---- */
            <form
              onSubmit={(e) => {
                e.preventDefault();
                validateAndSubmit();
              }}
              noValidate
            >
              <div className="text-center">
                <h2
                  id="cx-contact-modal-title"
                  className="text-[24px] font-bold leading-[1.2] tracking-[-0.6px] text-[#0B1638] sm:text-[27px]"
                >
                  Book your free process audit
                </h2>
                <p className="mt-1.5 text-[13.5px] font-medium text-[#55627E] sm:text-[14px]">
                  Two minutes. An engineering lead reads every request.
                </p>
              </div>

              {/* 2-column input grid (1-column below 640px) */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Full name */}
                <div>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2">
                      <UserFieldIcon />
                    </span>
                    <input
                      ref={nameInputRef}
                      type="text"
                      name="fullName"
                      autoComplete="name"
                      disabled={submitting}
                      aria-label="Full name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? "cx-err-name" : undefined}
                      placeholder="Full name"
                      value={values.fullName}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, fullName: e.target.value }));
                        if (errors.fullName) {
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }
                      }}
                      className={`${inputBaseClass} ${
                        errors.fullName
                          ? "border-[#DC2626] bg-white shadow-[0_0_0_4px_rgba(220,38,38,0.08)]"
                          : "border-[#DCE8F6] bg-[#F7FBFF] focus:border-[#1E8FE1] focus:bg-white focus:shadow-[0_0_0_4px_rgba(30,143,225,0.1)]"
                      }`}
                    />
                  </div>
                  {errors.fullName && (
                    <p
                      id="cx-err-name"
                      role="alert"
                      className="mt-1 text-left text-[12px] font-medium text-[#DC2626]"
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Work email */}
                <div>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2">
                      <MailFieldIcon />
                    </span>
                    <input
                      ref={emailInputRef}
                      type="email"
                      name="email"
                      autoComplete="email"
                      disabled={submitting}
                      aria-label="Work email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "cx-err-email" : undefined}
                      placeholder="Work email"
                      value={values.email}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, email: e.target.value }));
                        if (errors.email) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      className={`${inputBaseClass} ${
                        errors.email
                          ? "border-[#DC2626] bg-white shadow-[0_0_0_4px_rgba(220,38,38,0.08)]"
                          : "border-[#DCE8F6] bg-[#F7FBFF] focus:border-[#1E8FE1] focus:bg-white focus:shadow-[0_0_0_4px_rgba(30,143,225,0.1)]"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p
                      id="cx-err-email"
                      role="alert"
                      className="mt-1 text-left text-[12px] font-medium text-[#DC2626]"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Company name */}
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2">
                    <CompanyFieldIcon />
                  </span>
                  <input
                    type="text"
                    name="company"
                    autoComplete="organization"
                    disabled={submitting}
                    aria-label="Company name"
                    placeholder="Company name"
                    value={values.company}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, company: e.target.value }))
                    }
                    className={`${inputBaseClass} border-[#DCE8F6] bg-[#F7FBFF] focus:border-[#1E8FE1] focus:bg-white focus:shadow-[0_0_0_4px_rgba(30,143,225,0.1)]`}
                  />
                </div>

                {/* Phone / WhatsApp */}
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2">
                    <PhoneFieldIcon />
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    disabled={submitting}
                    aria-label="Phone / WhatsApp"
                    placeholder="Phone / WhatsApp"
                    value={values.phone}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className={`${inputBaseClass} border-[#DCE8F6] bg-[#F7FBFF] focus:border-[#1E8FE1] focus:bg-white focus:shadow-[0_0_0_4px_rgba(30,143,225,0.1)]`}
                  />
                </div>
              </div>

              {/* Multi-select chips: What do you want to build? */}
              <div className="mt-4 text-left">
                <div className="mb-2 text-[13px] font-bold text-[#0B1638]">
                  What do you want to build?
                </div>
                <div
                  role="group"
                  aria-label="What do you want to build?"
                  className="flex flex-wrap gap-2"
                >
                  {SYSTEM_OPTIONS.map((option, idx) => {
                    const selected = values.systems.includes(option);
                    return (
                      <button
                        key={option}
                        ref={idx === 0 ? firstChipRef : undefined}
                        type="button"
                        disabled={submitting}
                        aria-pressed={selected}
                        onClick={() => toggleSystem(option)}
                        className={`rounded-full border px-3.5 py-[7px] text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E8FE1] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${
                          selected
                            ? "border-[#0B1638] bg-[#0B1638] text-white"
                            : errors.systems
                              ? "border-[#DC2626]/70 bg-white text-[#0B1638] hover:border-[#1E8FE1]"
                              : "border-[#DCE8F6] bg-white text-[#0B1638] hover:border-[#1E8FE1]/70"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                {errors.systems && (
                  <p
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#DC2626]"
                  >
                    {errors.systems}
                  </p>
                )}
              </div>

              {/* Single-select chips: Team size */}
              <div className="mt-4 text-left">
                <div className="mb-2 text-[13px] font-bold text-[#0B1638]">
                  Team size
                </div>
                <div
                  role="group"
                  aria-label="Team size"
                  className="flex flex-wrap gap-2"
                >
                  {TEAM_SIZE_OPTIONS.map((size) => {
                    const selected = values.teamSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={submitting}
                        aria-pressed={selected}
                        onClick={() => selectTeamSize(size)}
                        className={`rounded-full border px-3.5 py-[7px] text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E8FE1] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${
                          selected
                            ? "border-[#0B1638] bg-[#0B1638] text-white"
                            : "border-[#DCE8F6] bg-white text-[#0B1638] hover:border-[#1E8FE1]/70"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional textarea */}
              <div className="relative mt-4">
                <span className="pointer-events-none absolute left-3.5 top-3.5">
                  <PencilFieldIcon />
                </span>
                <textarea
                  name="notes"
                  rows={3}
                  disabled={submitting}
                  aria-label="Where does work get stuck?"
                  placeholder="Where does work get stuck? e.g. orders on WhatsApp, copied into Excel"
                  value={values.notes}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  className="min-h-[84px] w-full resize-none rounded-[14px] border border-[#DCE8F6] bg-[#F7FBFF] py-3 pl-[38px] pr-3.5 text-[13.5px] font-medium leading-[1.45] text-[#0B1638] outline-none transition-all placeholder:text-[#94A3BD] focus:border-[#1E8FE1] focus:bg-white focus:shadow-[0_0_0_4px_rgba(30,143,225,0.1)] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {/* Submission network/server error message above slider */}
              {submitError && (
                <p
                  role="alert"
                  className="mt-3 text-center text-[13px] font-medium text-[#DC2626]"
                >
                  {submitError}
                </p>
              )}

              {/* Slide-to-submit control */}
              <div className="mt-4">
                <AuditSlideSubmit
                  submitting={submitting}
                  onAttemptSubmit={validateAndSubmit}
                />
              </div>

              {/* Footer note + dismiss button */}
              <div className="mt-3 text-center">
                <p className="text-[12.5px] font-medium text-[#94A3BD]">
                  No commitment · We never share your details
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClose}
                  className="mt-2 inline-flex items-center justify-center rounded-md px-3 py-1 text-[13px] font-semibold text-[#55627E] transition-colors hover:text-[#0B1638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E8FE1] focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  No thanks, I&apos;ll pass
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
    </div>,
    document.body
  );
}

export default ContactAuditModal;
