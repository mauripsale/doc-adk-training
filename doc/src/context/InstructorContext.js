import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  useId,
} from 'react';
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

let cachedTextSecuritySupport = null;
export function supportsWebkitTextSecurity() {
  if (!ExecutionEnvironment.canUseDOM) return true;
  if (cachedTextSecuritySupport === null) {
    cachedTextSecuritySupport =
      typeof window.CSS?.supports === 'function' &&
      window.CSS.supports('-webkit-text-security', 'disc');
  }
  return cachedTextSecuritySupport;
}

const InstructorContext = createContext({
  isInstructor: false,
  deckKey: null,
  isAuthReady: false,
  isCoolingDown: false,
  errorMsg: '',
  isStudentBranch: IS_STUDENT_BRANCH,
  openUnlockModal: () => {},
  lockInstructor: () => {},
  verifyAndUnlock: () => false,
  clearErrorMsg: () => {},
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

function UnlockDialog({
  isCoolingDown,
  errorMsg,
  onClearError,
  onClose,
  onVerify,
}) {
  const [codeValue, setCodeValue] = useState('');
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const ephemeralInputId = useId();
  const useMaskedText = supportsWebkitTextSecurity();

  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || !dialogRef.current) return undefined;
    const dlg = dialogRef.current;
    if (!dlg.open) {
      dlg.showModal();
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
    const handleNativeClose = () => {
      dlg.returnValue = '';
      setCodeValue('');
      onClose();
    };
    dlg.addEventListener('close', handleNativeClose);
    return () => dlg.removeEventListener('close', handleNativeClose);
  }, [onClose]);

  const submitCurrentValue = () => {
    if (isCoolingDown) return;
    const candidate = inputRef.current?.value ?? codeValue;
    const ok = onVerify(candidate);
    if (!ok) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.authDialog}
      aria-labelledby="instructor-auth-title"
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          if (dialogRef.current.open) {
            dialogRef.current.close();
          } else {
            onClose();
          }
        }
      }}
    >
      <div className={styles.dialogInner} data-1p-ignore="true" data-form-type="other">
        <span className={styles.kicker}>👨‍🏫 Classroom Mode</span>
        <h2 id="instructor-auth-title" className={styles.dialogHeading}>
          Unlock Classroom Presentation Mode
        </h2>
        <p className={styles.dialogSub}>
          Enter your Classroom Code to enable 16:9 Web Presentations, Dual-Screen Presenter Console, and native PowerPoint exports in this session.
        </p>
        <div>
          <input
            ref={inputRef}
            id={ephemeralInputId}
            name="classroomCode"
            type={useMaskedText ? 'text' : 'password'}
            className={`${styles.pinInput} ${useMaskedText ? styles.pinInputMasked : ''}`}
            placeholder="Enter Classroom Code..."
            value={codeValue}
            readOnly={isCoolingDown}
            aria-disabled={isCoolingDown}
            aria-invalid={Boolean(errorMsg)}
            aria-label="Classroom Code"
            aria-describedby="instructor-pin-error"
            onChange={(e) => {
              setCodeValue(e.target.value);
              if (errorMsg && !isCoolingDown) onClearError();
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
              if (e.key === 'Enter' && !isCoolingDown) {
                e.preventDefault();
                submitCurrentValue();
              }
            }}
            onCopy={(e) => e.preventDefault()}
            onCut={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            onContextMenu={(e) => {
              if (e.currentTarget.value.length > 0) {
                e.preventDefault();
              }
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            writingsuggestions="false"
            data-1p-ignore="true"
            data-lpignore="true"
            data-bwignore="true"
            data-protonpass-ignore="true"
            data-form-type="other"
            autoFocus
          />
          <div id="instructor-pin-error" className={styles.errorSlot} aria-live="polite">
            {errorMsg}
          </div>
          <div className={styles.actionsRow}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => {
                if (dialogRef.current?.open) {
                  dialogRef.current.close();
                } else {
                  onClose();
                }
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.unlockBtn}
              disabled={isCoolingDown}
              onClick={submitCurrentValue}
            >
              {isCoolingDown ? 'Please Wait...' : 'Unlock Classroom Mode'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function InstructorProvider({ children }) {
  const [isInstructor, setIsInstructor] = useState(false);
  const [deckKey, setDeckKey] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCoolingDown, setIsCoolingDown] = useState(false);

  const failedAttemptsRef = useRef(0);
  const isCoolingDownRef = useRef(false);
  const isModalOpenRef = useRef(false);
  const cooldownTimerRef = useRef(null);

  isModalOpenRef.current = isModalOpen;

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
      sessionStorage.removeItem(FAILED_ATTEMPTS_KEY);
      const savedFailures = Number(localStorage.getItem(FAILED_ATTEMPTS_KEY) || 0);
      if (Number.isFinite(savedFailures) && savedFailures > 0) {
        failedAttemptsRef.current = savedFailures;
      }
      const savedCooldown = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || 0);
      if (savedCooldown > Date.now()) {
        isCoolingDownRef.current = true;
        setIsCoolingDown(true);
        cooldownTimerRef.current = setTimeout(() => {
          isCoolingDownRef.current = false;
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
        if (!nextAuth) {
          clearDeckCaches();
          window.performance?.clearResourceTimings?.();
        }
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
    if (!ExecutionEnvironment.canUseDOM || IS_STUDENT_BRANCH || isModalOpenRef.current) return;
    setErrorMsg('');
    setIsModalOpen(true);
  }, []);

  const closeUnlockModal = useCallback(() => {
    setErrorMsg('');
    setIsModalOpen(false);
  }, []);

  const clearErrorMsg = useCallback(() => {
    setErrorMsg('');
  }, []);

  const lockInstructor = useCallback(() => {
    if (!ExecutionEnvironment.canUseDOM) return;
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (_) {}
    clearDeckCaches();
    window.performance?.clearResourceTimings?.();
    setIsInstructor(false);
    setDeckKey(null);
    dispatchAuthChange(false);
  }, [dispatchAuthChange]);

  const verifyAndUnlock = useCallback(
    (candidatePin) => {
      if (isCoolingDownRef.current) return false;
      if (IS_STUDENT_BRANCH) {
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
          localStorage.removeItem(FAILED_ATTEMPTS_KEY);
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
        failedAttemptsRef.current = 0;
        isCoolingDownRef.current = false;
        setIsCoolingDown(false);
        setDeckKey(derivedKey);
        setIsInstructor(true);
        dispatchAuthChange(true);
        closeUnlockModal();
        return true;
      }

      const nextFailures = failedAttemptsRef.current + 1;
      failedAttemptsRef.current = nextFailures;
      try {
        localStorage.setItem(FAILED_ATTEMPTS_KEY, String(nextFailures));
      } catch (_) {}
      if (nextFailures >= 3) {
        const delayMs = Math.min(7500, (nextFailures - 2) * 1500);
        try {
          localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now() + delayMs));
        } catch (_) {}
        isCoolingDownRef.current = true;
        setIsCoolingDown(true);
        setErrorMsg(
          `Invalid Classroom Code. Please wait ${(delayMs / 1000).toFixed(1)}s before trying again.`
        );
        if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = setTimeout(() => {
          isCoolingDownRef.current = false;
          setIsCoolingDown(false);
          setErrorMsg('Invalid Classroom Code. Please try again.');
        }, delayMs);
      } else {
        setErrorMsg('Invalid Classroom Code. Please try again.');
      }
      return false;
    },
    [closeUnlockModal, dispatchAuthChange]
  );

  // Non-conflicting classroom shortcuts: Ctrl+Alt+I + Alt+Click on .navbar__brand
  useEffect(() => {
    if (!ExecutionEnvironment.canUseDOM || IS_STUDENT_BRANCH) return undefined;

    const handleKeyDown = (e) => {
      if (!e.ctrlKey || !e.altKey || e.metaKey || e.code !== 'KeyI') return;
      const tag = document.activeElement?.tagName;
      if (
        !isInstructor &&
        (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (isInstructor) {
        document.activeElement?.blur?.();
        lockInstructor();
      } else {
        openUnlockModal();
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

  const contextValue = useMemo(
    () => ({
      isInstructor,
      deckKey,
      isAuthReady,
      isCoolingDown,
      errorMsg,
      isStudentBranch: IS_STUDENT_BRANCH,
      openUnlockModal,
      lockInstructor,
      verifyAndUnlock,
      clearErrorMsg,
    }),
    [
      isInstructor,
      deckKey,
      isAuthReady,
      isCoolingDown,
      errorMsg,
      openUnlockModal,
      lockInstructor,
      verifyAndUnlock,
      clearErrorMsg,
    ]
  );

  return (
    <InstructorContext.Provider value={contextValue}>
      {children}
      {isModalOpen && (
        <UnlockDialog
          isCoolingDown={isCoolingDown}
          errorMsg={errorMsg}
          onClearError={clearErrorMsg}
          onClose={closeUnlockModal}
          onVerify={verifyAndUnlock}
        />
      )}
    </InstructorContext.Provider>
  );
}

export function useInstructor() {
  return useContext(InstructorContext);
}
