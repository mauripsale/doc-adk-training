# Spec: Suppress Password Managers on Instructor Unlock Modal (`instructor-pin-privacy`)

## 1. Objective
Prevent **1Password**, browser password managers (Chrome, Safari/iCloud Keychain, Firefox, Edge), and autofill extensions (Bitwarden, LastPass, Dashlane, Proton Pass) from popping up over the classroom projector when unlocking Instructor Mode (`Ctrl+Alt+I` / `Option+Click`), while preserving masked bullet characters (`••••••`), clipboard/context-menu projector safety, and full keyboard accessibility.

## 2. Commands
```bash
npm --prefix doc run build
ADK_INSTRUCTOR_PIN="<YOUR_INSTRUCTOR_PIN>" .venv/bin/python scripts/validate_slides.py
.venv/bin/python scripts/validate_vaults.py
```

## 3. Project Structure
- `doc/src/context/InstructorContext.js` — Isolated `<UnlockDialog>` child component using non-form container, `CSS.supports('-webkit-text-security', 'disc')` detection (`type="text"` on modern Chrome/Safari/Firefox 114+/Edge with fail-closed `type="password"` fallback), ephemeral `useId()`, IME-safe `Enter` handling, `readOnly` cooldown focus preservation, context-menu/drag/copy leak protection, and explicit `data-1p-ignore` / `data-bwignore` / `data-lpignore` / `data-protonpass-ignore` / `writingsuggestions="false"` attributes.
- `doc/src/context/InstructorModal.module.css` — `.pinInputMasked` (`-webkit-text-security: disc; -webkit-user-drag: none;`), high-contrast `::placeholder` (`-webkit-text-security: none`), and `:focus-visible` keyboard outlines.

## 4. Boundaries
- **Always do:** Branch off `solution`, verify via live browser User Journey, deploy via `solution`, and sync `main` cleanly via PR without instructor assets.
- **Never do:** Push directly to `main`, alter `sha256.js` static deck key derivation, or expose plaintext characters on screen.

## 5. Success Criteria
- Zero 1Password / native password-manager popups or autofill dropdowns on focus, typing, or Enter submit.
- Characters stay masked (`••••••`) including during IME pre-edit composition, and right-clicking non-empty input never exposes `"Search Google for..."` / macOS `"Look Up"` plaintext on the projector (while still allowing right-click Paste when empty).
