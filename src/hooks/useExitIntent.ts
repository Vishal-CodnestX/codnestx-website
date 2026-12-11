import { useCallback, useEffect, useRef, useState } from "react";

/* ==========================================================================
   EXIT-INTENT SETTINGS (edit timings, thresholds & rules here)
   ========================================================================== */
export const EXIT_INTENT_CONFIG = {
  /** Desktop: minimum time on site (ms) before top-edge exit can trigger */
  desktopMinTimeMs: 20_000,
  /** Desktop: alternative scroll depth (%) that unlocks top-edge exit */
  desktopMinScrollPercent: 40,
  /** Desktop: cursor Y distance (px) from top of viewport to count as exit */
  desktopTopEdgeThresholdPx: 12,

  /** Mobile: viewport width (px) below which mobile bottom-sheet mode applies */
  mobileBreakpointPx: 768,
  /** Mobile: scroll depth (%) required before inactivity countdown starts */
  mobileMinScrollPercent: 50,
  /** Mobile: inactivity duration (ms) after crossing scroll threshold */
  mobileInactivityMs: 30_000,

  /** Days to suppress the popup after the visitor closes it */
  dismissCooldownDays: 7,

  /** URL pathnames or hashes treated as the booking page (popup won't show) */
  bookingPagePatterns: [
    "/book",
    "/booking",
    "/schedule",
    "/consultation",
    "#cx-cta-section",
  ],

  /** Browser storage keys */
  storageKeys: {
    sessionShown: "cx_exit_intent_shown_session",
    dismissedAt: "cx_exit_intent_dismissed_at",
    booked: "cx_exit_intent_booked",
  },
} as const;

export type ExitIntentEventName = "shown" | "closed" | "completed";

export type ExitIntentCloseReason =
  | "x_button"
  | "dismiss_link"
  | "escape_key"
  | "backdrop_click";

export interface ExitIntentEventPayload {
  event: ExitIntentEventName;
  device: "desktop" | "mobile";
  reason?: ExitIntentCloseReason;
  timestamp: number;
}

export interface UseExitIntentOptions {
  /** Optional analytics callback invoked for 'shown', 'closed', and 'completed' */
  onTrack?: (payload: ExitIntentEventPayload) => void;
  /** Optional override to treat the current page as the booking page */
  isBookingPage?: boolean;
}

export interface UseExitIntentResult {
  isOpen: boolean;
  isMobile: boolean;
  close: (reason?: ExitIntentCloseReason) => void;
  complete: (closeDelayMs?: number) => void;
  markBooked: () => void;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
    __cxMarkBooked?: () => void;
  }
}

const MS_PER_DAY = 86_400_000;

function safeStorageGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeStorageSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

function detectMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  const isNarrow = window.innerWidth < EXIT_INTENT_CONFIG.mobileBreakpointPx;
  const isTouchOnly =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse) and (hover: none)").matches;
  return isNarrow || isTouchOnly;
}

function getScrollPercent(): number {
  if (typeof window === "undefined" || typeof document === "undefined") return 0;
  const docEl = document.documentElement;
  const scrollTop = window.scrollY || docEl.scrollTop || 0;
  const maxScroll = Math.max(docEl.scrollHeight - window.innerHeight, 0);
  if (maxScroll <= 0) return 0;
  return (scrollTop / maxScroll) * 100;
}

function isTypingInForm(): boolean {
  if (typeof document === "undefined") return false;
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  const tag = active.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (active.isContentEditable) {
    return true;
  }
  return Boolean(active.closest('form, [role="textbox"], [contenteditable="true"]'));
}

function isOnBookingPage(override?: boolean): boolean {
  if (typeof override === "boolean") return override;
  if (typeof window === "undefined") return false;
  const pathname = (window.location.pathname || "").toLowerCase();
  const hash = (window.location.hash || "").toLowerCase();
  const combined = `${pathname}${hash}`;
  return EXIT_INTENT_CONFIG.bookingPagePatterns.some((pattern) => {
    const p = pattern.toLowerCase();
    return p.startsWith("#") ? hash === p : pathname.includes(p) || combined.includes(p);
  });
}

function hasAlreadyBooked(): boolean {
  if (typeof window === "undefined") return false;
  if (safeStorageGet(window.localStorage, EXIT_INTENT_CONFIG.storageKeys.booked) === "1") {
    return true;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get("booked") === "true" || params.get("booked") === "1";
}

function isWithinDismissCooldown(): boolean {
  if (typeof window === "undefined") return false;
  const raw = safeStorageGet(
    window.localStorage,
    EXIT_INTENT_CONFIG.storageKeys.dismissedAt
  );
  if (!raw) return false;
  const dismissedAt = Number(raw);
  if (!Number.isFinite(dismissedAt)) return false;
  return Date.now() - dismissedAt < EXIT_INTENT_CONFIG.dismissCooldownDays * MS_PER_DAY;
}

function hasShownThisSession(): boolean {
  if (typeof window === "undefined") return false;
  return (
    safeStorageGet(window.sessionStorage, EXIT_INTENT_CONFIG.storageKeys.sessionShown) === "1"
  );
}

function defaultTrackEvent(payload: ExitIntentEventPayload): void {
  if (typeof window === "undefined") return;
  const analyticsEvent = `exit_intent_${payload.event}`;

  if (typeof window.gtag === "function") {
    window.gtag("event", analyticsEvent, {
      event_category: "exit_intent_popup",
      device: payload.device,
      ...(payload.reason ? { close_reason: payload.reason } : {}),
    });
  }

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: analyticsEvent,
      device: payload.device,
      ...(payload.reason ? { close_reason: payload.reason } : {}),
    });
  }

  window.dispatchEvent(
    new CustomEvent("codnestx:exit-intent", {
      detail: payload,
    })
  );
}

export function useExitIntent(options: UseExitIntentOptions = {}): UseExitIntentResult {
  const { onTrack, isBookingPage } = options;

  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobileViewport());

  const shownInMemoryRef = useRef(false);
  const desktopTimeReadyRef = useRef(false);
  const desktopScrollReadyRef = useRef(false);
  const mobileScrollReadyRef = useRef(false);
  const mobileInactivityTimerRef = useRef<number | undefined>(undefined);
  const completeHideTimerRef = useRef<number | undefined>(undefined);
  const isOpenRef = useRef(false);
  const isMobileRef = useRef(isMobile);

  isOpenRef.current = isOpen;
  isMobileRef.current = isMobile;

  const emitTrack = useCallback(
    (event: ExitIntentEventName, reason?: ExitIntentCloseReason) => {
      const payload: ExitIntentEventPayload = {
        event,
        device: isMobileRef.current ? "mobile" : "desktop",
        ...(reason ? { reason } : {}),
        timestamp: Date.now(),
      };
      defaultTrackEvent(payload);
      onTrack?.(payload);
    },
    [onTrack]
  );

  const canShowNow = useCallback((): boolean => {
    if (isOpenRef.current) return false;
    if (shownInMemoryRef.current || hasShownThisSession()) return false;
    if (isWithinDismissCooldown()) return false;
    if (hasAlreadyBooked()) return false;
    if (isTypingInForm()) return false;
    if (isOnBookingPage(isBookingPage)) return false;
    return true;
  }, [isBookingPage]);

  const triggerShow = useCallback(() => {
    if (!canShowNow()) return;
    shownInMemoryRef.current = true;
    safeStorageSet(
      window.sessionStorage,
      EXIT_INTENT_CONFIG.storageKeys.sessionShown,
      "1"
    );
    setIsOpen(true);
    emitTrack("shown");
  }, [canShowNow, emitTrack]);

  const markBooked = useCallback(() => {
    safeStorageSet(window.localStorage, EXIT_INTENT_CONFIG.storageKeys.booked, "1");
  }, []);

  const close = useCallback(
    (reason: ExitIntentCloseReason = "x_button") => {
      if (!isOpenRef.current) return;
      window.clearTimeout(completeHideTimerRef.current);
      safeStorageSet(
        window.localStorage,
        EXIT_INTENT_CONFIG.storageKeys.dismissedAt,
        String(Date.now())
      );
      setIsOpen(false);
      emitTrack("closed", reason);
    },
    [emitTrack]
  );

  const complete = useCallback(
    (closeDelayMs = 650) => {
      markBooked();
      emitTrack("completed");
      window.clearTimeout(completeHideTimerRef.current);
      if (closeDelayMs <= 0) {
        setIsOpen(false);
      } else {
        completeHideTimerRef.current = window.setTimeout(() => {
          setIsOpen(false);
        }, closeDelayMs);
      }
    },
    [emitTrack, markBooked]
  );

  useEffect(() => {
    return () => {
      window.clearTimeout(completeHideTimerRef.current);
    };
  }, []);

  // Expose helper so external booking confirmations on the site can also mark the visitor as booked
  useEffect(() => {
    window.__cxMarkBooked = markBooked;
    return () => {
      if (window.__cxMarkBooked === markBooked) {
        delete window.__cxMarkBooked;
      }
    };
  }, [markBooked]);

  // Keep mobile/desktop mode in sync on resize
  useEffect(() => {
    const onResize = () => {
      setIsMobile(detectMobileViewport());
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Main trigger listeners (desktop + mobile)
  useEffect(() => {
    if (hasAlreadyBooked()) {
      markBooked();
      return;
    }

    // Desktop 20s qualification timer
    const desktopTimer = window.setTimeout(() => {
      desktopTimeReadyRef.current = true;
    }, EXIT_INTENT_CONFIG.desktopMinTimeMs);

    const clearMobileTimer = () => {
      if (mobileInactivityTimerRef.current !== undefined) {
        window.clearTimeout(mobileInactivityTimerRef.current);
        mobileInactivityTimerRef.current = undefined;
      }
    };

    const scheduleMobileInactivity = () => {
      clearMobileTimer();
      if (!isMobileRef.current || !mobileScrollReadyRef.current) return;
      mobileInactivityTimerRef.current = window.setTimeout(() => {
        if (isMobileRef.current && mobileScrollReadyRef.current) {
          triggerShow();
        }
      }, EXIT_INTENT_CONFIG.mobileInactivityMs);
    };

    const checkScrollThresholds = () => {
      const percent = getScrollPercent();
      if (percent >= EXIT_INTENT_CONFIG.desktopMinScrollPercent) {
        desktopScrollReadyRef.current = true;
      }
      if (percent >= EXIT_INTENT_CONFIG.mobileMinScrollPercent) {
        mobileScrollReadyRef.current = true;
      }
      if (isMobileRef.current && mobileScrollReadyRef.current) {
        scheduleMobileInactivity();
      }
    };

    // Desktop: cursor leaves through the top of the viewport
    const handleMouseOut = (event: MouseEvent) => {
      if (isMobileRef.current) return;
      if (event.relatedTarget !== null) return;
      if (event.clientY > EXIT_INTENT_CONFIG.desktopTopEdgeThresholdPx) return;
      if (!desktopTimeReadyRef.current && !desktopScrollReadyRef.current) return;
      triggerShow();
    };

    const handleMouseLeave = (event: MouseEvent) => {
      if (isMobileRef.current) return;
      if (event.clientY > EXIT_INTENT_CONFIG.desktopTopEdgeThresholdPx) return;
      if (!desktopTimeReadyRef.current && !desktopScrollReadyRef.current) return;
      triggerShow();
    };

    // Mobile: reset inactivity countdown on visitor interaction once past 50% scroll
    const handleMobileActivity = () => {
      if (!isMobileRef.current || !mobileScrollReadyRef.current) return;
      scheduleMobileInactivity();
    };

    checkScrollThresholds();

    window.addEventListener("scroll", checkScrollThresholds, { passive: true });
    document.addEventListener("mouseout", handleMouseOut);
    document.documentElement.addEventListener("mouseleave", handleMouseLeave);

    const activityEvents: Array<keyof WindowEventMap> = [
      "touchstart",
      "touchmove",
      "pointerdown",
      "keydown",
      "click",
    ];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, handleMobileActivity, { passive: true })
    );

    return () => {
      window.clearTimeout(desktopTimer);
      clearMobileTimer();
      window.removeEventListener("scroll", checkScrollThresholds);
      document.removeEventListener("mouseout", handleMouseOut);
      document.documentElement.removeEventListener("mouseleave", handleMouseLeave);
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, handleMobileActivity)
      );
    };
  }, [markBooked, triggerShow]);

  return {
    isOpen,
    isMobile,
    close,
    complete,
    markBooked,
  };
}
