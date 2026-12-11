import { EXIT_INTENT_CONFIG } from "../hooks/useExitIntent";

export interface ContactModalState {
  isOpen: boolean;
  source: string;
  triggerEl: HTMLElement | null;
  instantBackdrop: boolean;
}

type ContactModalListener = (state: ContactModalState) => void;

let currentState: ContactModalState = {
  isOpen: false,
  source: "direct",
  triggerEl: null,
  instantBackdrop: false,
};

const listeners = new Set<ContactModalListener>();

function emit(): void {
  listeners.forEach((listener) => listener({ ...currentState }));
}

function safeStorageSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

/**
 * Suppress the exit-intent popup for the rest of this session once the visitor
 * interacts with (dismisses or submits) the contact audit popup.
 */
export function markContactModalInteracted(submitted = false): void {
  if (typeof window === "undefined") return;
  safeStorageSet(
    window.sessionStorage,
    EXIT_INTENT_CONFIG.storageKeys.sessionShown,
    "1"
  );
  if (submitted) {
    safeStorageSet(
      window.localStorage,
      EXIT_INTENT_CONFIG.storageKeys.booked,
      "1"
    );
  }
}

/**
 * Opens the reusable "Book your free process audit" modal from any button or script.
 */
export function openContactModal(
  source = "direct",
  triggerEl?: HTMLElement | null,
  options?: { instantBackdrop?: boolean }
): void {
  const resolvedTrigger =
    triggerEl !== undefined
      ? triggerEl
      : typeof document !== "undefined"
        ? (document.activeElement as HTMLElement | null)
        : null;

  // Close the existing system-flow modal if it happens to be open behind us
  if (typeof document !== "undefined") {
    const sysClose = document.getElementById("cx-modal-close");
    const sysOverlay = document.getElementById("cx-modal-overlay");
    if (sysOverlay && sysOverlay.classList.contains("is-open") && sysClose) {
      sysClose.click();
    }
  }

  currentState = {
    isOpen: true,
    source: source || "direct",
    triggerEl: resolvedTrigger,
    instantBackdrop: Boolean(options?.instantBackdrop),
  };
  emit();
}

/**
 * Closes the "Book your free process audit" modal.
 */
export function closeContactModal(): void {
  if (!currentState.isOpen) return;
  currentState = {
    ...currentState,
    isOpen: false,
    instantBackdrop: false,
  };
  emit();
}

export function getContactModalState(): ContactModalState {
  return { ...currentState };
}

export function subscribeContactModal(listener: ContactModalListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

declare global {
  interface Window {
    openContactModal?: typeof openContactModal;
    closeContactModal?: typeof closeContactModal;
  }
}

let delegationBound = false;

/**
 * Registers global window.openContactModal / closeContactModal helpers and
 * binds a single capture-phase click listener for all [data-contact-modal="true"] triggers.
 */
export function initContactModalTriggers(): void {
  if (typeof window === "undefined") return;

  window.openContactModal = openContactModal;
  window.closeContactModal = closeContactModal;

  if (delegationBound) return;
  delegationBound = true;

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>('[data-contact-modal="true"]');
      if (!trigger) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      // Close mobile nav drawer if a mobile nav CTA was clicked
      const mobileDrawer = document.getElementById("cx-mobile-drawer");
      const mobileBtn = document.getElementById("cx-mobile-menu-btn");
      if (mobileDrawer && mobileDrawer.classList.contains("is-open") && mobileBtn) {
        mobileBtn.click();
      }

      const source = trigger.getAttribute("data-source") || "cta";
      openContactModal(source, trigger);
    },
    true
  );
}
