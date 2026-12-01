import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import INSTRUCTOR_CONFIG from '@site/src/data/instructorConfig.json';
import {
  sha256Hex,
  derivePinAuthProof,
  deriveDeckKey,
  deriveDeckVerifier,
  PIN_ITERATIONS,
} from '@site/src/utils/sha256';
import { clearDeckCaches } from '@site/src/utils/deckCache';
import styles from './InstructorModal.module.css';

const AUTH_STORAGE_KEY = 'adk_instructor_auth_v2';
const LEGACY_AUTH_KEY = 'adk_instructor_auth_v1';
const COOLDOWN_STORAGE_KEY = 'adk_instructor_cooldown_until';
const FAILED_ATTEMPTS_KEY = 'adk_instructor_failed_attempts';
const AUTH_TTL_MS = 12 * 60 * 60 * 1000;
const IS_STUDENT_BRANCH =
  !INSTRUCTOR_CONFIG?.pinSha256 || INSTRUCTOR_CONFIG.pinSha256 === 'DISABLED_ON_STUDENT_BRANCH';

const InstructorContext = createContext({
  isInstructor: false,
  deckKey: null,
  isAuthReady: false,
  openUnlockModal: () => {},
  lockInstructor: () => {},
  verifyAndUnlock: () => false,
});

function parseStoredAuth(rawValue) {
  if (!rawValue || IS_STUDENT_BRANCH) return null;
  try {
    const parsed = JSON.parse(rawValue);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.authProof === 'string' &&
      /^[a-f0-9]{64}$/.test(parsed.authProof) &&
      sha256Hex(parsed.authProof) === INSTRUCTOR_CONFIG.pinSha256 &&
      typeof parsed.deckKey === 'string' &&
      /^[a-f0-9]{12}$/.test(parsed.deckKey) &&
      Number.isFinite(parsed.expiresAt) &&
      Date.now() <= parsed.expiresAt
    ) {
      if (
        INSTRUCTOR_CONFIG.deckKeyVerifier &&
        deriveDeckVerifier(parsed.deckKey) !== INSTRUCTOR_CONFIG.deckKeyVerifier
      ) {
        return null;
      }
      return { authProof: parsed.authProof, deckKey: parsed.deckKey };
    }
  } catch (_) {}
  return null;
}

export function InstructorProvider({ children }) {
  const [isInstructor, setIsInstructor] = useState(false);
  const [deckKey, setDeckKey] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isCoolingDown, setIsCoolingDown] = useState(false);

  const dialogRef = useRef(null);
  const pinInputRef = useRef(null);
  const cooldownTimerRef = useRef(null);

  const dispatchAuthChange = useCallback((unlocked) => {
    if (!ExecutionEnvironment.canUseDOM) return;
    try {
      window.dispatchEvent(
        new CustomEvent('adk-instructor-changed', {
          detail: { isInstructor: unlocked },
        })
      );
      window.dispatchEvent(new CustomEvent('adk-instructor-updated'));
    } catch (_) {}
  }, []);

  // Load persisted v2 auth token on mount
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || IS_STUDENT_BRANCH) {
      setIsAuthReady(true);
      return undefined;
    }
    try {
      localStorage.removeItem(LEGACY_AUTH_KEY);
      const savedFailures = Number(sessionStorage.getItem(FAILED_ATTEMPTS_KEY) || 0);
      if (Number.isFinite(savedFailures) && savedFailures > 0) {
        setFailedAttempts(savedFailures);
      }
      const savedCooldown = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
      if (savedCooldown > Date.now()) {
        setIsCoolingDown(true);
        cooldownTimerRef.current = setTimeout(() => {
          setIsCoolingDown(false);
        }, savedCooldown - Date.now());
      }
      const auth = parseStoredAuth(localStorage.getItem(AUTH_STORAGE_KEY));
      if (auth) {
        setIsInstructor(true);
        setDeckKey(auth.deckKey);
        dispatchAuthChange(true);
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (_) {}
    setIsAuthReady(true);

    const onStorage = (e) => {
      if (e.key === AUTH_STORAGE_KEY) {
        const nextAuth = parseStoredAuth(e.newValue);
        setIsInstructor(Boolean(nextAuth));
        setDeckKey(nextAuth ? nextAuth.deckKey : null);
        dispatchAuthChange(Boolean(nextAuth));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, [dispatchAuthChange]);

  const openUnlockModal = useCallback(() => {
    if (!ExecutionEnvironment.canUseDOM) return;
    setPinValue('');
    setErrorMsg('');
    setIsModalOpen(true);
  }, []);

  const closeUnlockModal = useCallback(() => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    } else {
      setIsModalOpen(false);
    }
    setPinValue('');
    setErrorMsg('');
  }, []);

  // Imperatively open native <dialog> only while mounted (zero SSG HTML when closed)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !isModalOpen || !dialogRef.current) {
      return undefined;
    }
    const dlg = dialogRef.current;
    if (!dlg.open) {
      dlg.showModal();
      requestAnimationFrame(() => {
        pinInputRef.current?.focus();
      });
    }
    const onClose = () => {
      dlg.returnValue = '';
      setPinValue('');
      setErrorMsg('');
      setIsModalOpen(false);
    };
    dlg.addEventListener('close', onClose);
    return () => dlg.removeEventListener('close', onClose);
  }, [isModalOpen]);

  const lockInstructor = useCallback(() => {
    if (!ExecutionEnvironment.canUseDOM) return;
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (_) {}
    clearDeckCaches();
    setIsInstructor(false);
    setDeckKey(null);
    dispatchAuthChange(false);
  }, [dispatchAuthChange]);

  const verifyAndUnlock = useCallback(
    (candidatePin) => {
      if (isCoolingDown) return false;
      if (
        !INSTRUCTOR_CONFIG?.pinSha256 ||
        INSTRUCTOR_CONFIG.pinSha256 === 'DISABLED_ON_STUDENT_BRANCH'
      ) {
        setErrorMsg('Instructor Mode is disabled on the public student branch.');
        return false;
      }

      const clean = String(candidatePin || '').trim();
      const iterations = Number(INSTRUCTOR_CONFIG.iterations) || PIN_ITERATIONS;
      const authProof = derivePinAuthProof(clean, INSTRUCTOR_CONFIG.salt || '', iterations);
      const digest = sha256Hex(authProof);

      if (digest === INSTRUCTOR_CONFIG.pinSha256) {
        const derivedKey = deriveDeckKey(clean);
        try {
          localStorage.removeItem(COOLDOWN_STORAGE_KEY);
          sessionStorage.removeItem(FAILED_ATTEMPTS_KEY);
          localStorage.setItem(
            AUTH_STORAGE_KEY,
            JSON.stringify({
              authProof,
              deckKey: derivedKey,
              expiresAt: Date.now() + AUTH_TTL_MS,
            })
          );
        } catch (_) {}
        setFailedAttempts(0);
        setIsCoolingDown(false);
        setDeckKey(derivedKey);
        setIsInstructor(true);
        dispatchAuthChange(true);
        closeUnlockModal();
        return true;
      }

      const nextFailures = failedAttempts + 1;
      setFailedAttempts(nextFailures);
      try {
        sessionStorage.setItem(FAILED_ATTEMPTS_KEY, String(nextFailures));
      } catch (_) {}
      if (nextFailures >= 3) {
        const delayMs = Math.min(7500, (nextFailures - 2) * 1500);
        try {
          localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now() + delayMs));
        } catch (_) {}
        setIsCoolingDown(true);
        setErrorMsg(
          `Invalid Instructor PIN. Please wait ${(delayMs / 1000).toFixed(1)}s before trying again.`
        );
        if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = setTimeout(() => {
          setIsCoolingDown(false);
          setErrorMsg('Invalid Instructor PIN. Please try again.');
        }, delayMs);
      } else {
        setErrorMsg('Invalid Instructor PIN. Please try again.');
      }
      return false;
    },
    [isCoolingDown, failedAttempts, closeUnlockModal, dispatchAuthChange]
  );

  // Non-conflicting classroom shortcuts: Ctrl+Alt+I + Alt+Click on .navbar__brand
  // (Never intercepts Cmd/Ctrl+Shift+I so DevTools & macOS Mail work natively)
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || IS_STUDENT_BRANCH) return undefined;

    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
        return;
      }
      const isCtrlAltI = e.ctrlKey && e.altKey && !e.metaKey && e.code === 'KeyI';
      if (isCtrlAltI) {
        e.preventDefault();
        e.stopPropagation();
        if (isInstructor) {
          lockInstructor();
        } else {
          openUnlockModal();
        }
      }
    };

    const handleDocumentClick = (e) => {
      if (!e.altKey) return;
      const brand = e.target?.closest?.('.navbar__brand');
      if (!brand) return;
      e.preventDefault();
      e.stopPropagation();
      if (isInstructor) {
        lockInstructor();
      } else {
        openUnlockModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [isInstructor, lockInstructor, openUnlockModal]);

  const handleSubmit = (e) => {
    e.preventDefault();
    verifyAndUnlock(pinValue);
  };

  const contextValue = useMemo(
    () => ({
      isInstructor,
      deckKey,
      isAuthReady,
      openUnlockModal,
      lockInstructor,
      verifyAndUnlock,
    }),
    [isInstructor, deckKey, isAuthReady, openUnlockModal, lockInstructor, verifyAndUnlock]
  );

  return (
    <InstructorContext.Provider value={contextValue}>
      {children}
      {isModalOpen && (
        <dialog
          ref={dialogRef}
          className={styles.authDialog}
          aria-labelledby="instructor-auth-title"
        >
          <div className={styles.dialogInner}>
            <span className={styles.kicker}>👨‍🏫 Classroom Mode</span>
            <h2 id="instructor-auth-title" className={styles.dialogHeading}>
              Unlock Instructor Deck &amp; Vaults
            </h2>
            <p className={styles.dialogSub}>
              Enter your Instructor PIN to enable 16:9 Web Presentations, Dual-Screen Presenter Console, and native PowerPoint exports on this browser.
            </p>
            <form onSubmit={handleSubmit}>
              <input
                ref={pinInputRef}
                type="password"
                className={styles.pinInput}
                placeholder="Enter Instructor PIN..."
                value={pinValue}
                disabled={isCoolingDown}
                onChange={(e) => {
                  setPinValue(e.target.value);
                  if (errorMsg && !isCoolingDown) setErrorMsg('');
                }}
                aria-label="Instructor PIN"
                aria-describedby="instructor-pin-error"
                autoComplete="off"
                autoFocus
              />
              <div id="instructor-pin-error" className={styles.errorSlot} aria-live="polite">
                {errorMsg}
              </div>
              <div className={styles.actionsRow}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={closeUnlockModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.unlockBtn}
                  disabled={isCoolingDown}
                >
                  {isCoolingDown ? 'Please Wait...' : 'Unlock Classroom Mode'}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </InstructorContext.Provider>
  );
}

export function useInstructor() {
  return useContext(InstructorContext);
}
