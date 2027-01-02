# Local case cabinet core — experimental

The `packages/case-cabinet/index.ts` module provides an in-memory case register: title and status, notes, tasks (optional user-entered date and completion flag), opaque version markers only. It has no document uploads/bodies, user accounts/authentication, server route, notifications, actual legal-deadline engine or automated storage. The separate P2 UI candidate connects this exact core to a local Case cabinet screen in both public and loopback builds; not yet published.

```ts
import { CaseCabinet } from "../packages/case-cabinet/index.ts";
const cabinet=new CaseCabinet();
const id=cabinet.createCase("Synthetic matter");
cabinet.addNote(id,"Synthetic note");
cabinet.addTask(id,"Check documents","2027-03-15");
cabinet.addVersion(id); // opaque ID and creation timestamp; no file content
// Explicit user-instructed encrypted export, caller must handle saving. Export captures the invocation-time snapshot.
// Passphrase should be entered by user in a dedicated local UI, never hardcoded.
const backup=await cabinet.exportEncrypted(passphrase);
const restored=await CaseCabinet.importEncrypted(backup,passphrase);
// This returns a NEW cabinet; original remains intact. Explicit adoption required.
```

- Default empty state; page close/reload loses in-memory changes. No localStorage, IndexedDB, cookies, filesystem, network, automatic export or integration. The explicit snapshot getter returns a detached plaintext copy in memory; never auto-persist/log it. Render all text as text nodes/escaped text, not HTML.
- Explicit encrypted backup envelope v1: WebCrypto AES-256-GCM, 128-bit tag, fresh random 16-byte salt and 12-byte IV for each export, PBKDF2-HMAC-SHA-256 fixed 600,000 iterations. Envelope header format/version/algorithm parameters/salt/IV authenticated as AAD. Strict compact canonical JSON/base64, strict fields/version and schema, bounded payload and only one concurrent KDF. No arbitrary KDF iteration count, downgrade, remote recovery or recovery after losing the passphrase. User chooses a strong unique passphrase (at least 12 Unicode code points and at most 256 UTF-16 code units; exact nonblank well-formed Unicode string, no normalization, no entropy test). Do not send it to anyone. Browser secure context/WebCrypto required; refuse if unsupported. No external dependencies.
- WebCrypto key material nonextractable; no persistent key/password. Temporary encoded plaintext/password bytes cleared where feasible; JS strings, runtime/GC, clipboard, browser OS swap/session recovery, screen and other local copies cannot be securely erased by JavaScript. No claim of secure-memory wiping or secure deletion; clear/deletion remove live references only. Backups remain until user removes them. Encrypted backup length is visible. Weak passphrases remain vulnerable to offline guessing. Compromised device/extension/app origin can access plaintext; encryption protects a saved backup at rest, not open session. This is not a certified vault and does not satisfy legal confidentiality requirements by itself.
- Maximum 100 cases, 50 notes/100 tasks/100 version markers per case; notes 4,000 UTF-16 code units, title 200, task title 300; aggregate plaintext UTF-8 500,000 bytes, backup text 700,000 characters, strict UUID v4 and no duplicate IDs, strict UTC ISO timestamp and civil input date. Invalid mutations fail atomically. Import verifies and validates decrypted content before returning a separate register; no automatic merging/overwriting. Unknown versions/fields are rejected. No legal inference from dates.
- Synthetic Node WebCrypto and UI adapter/source tests executed; mobile/browser secure-context support, actual UI and accessibility, user acceptance, external security review and any server/account features remain unverified. Do not offer real client storage before those checks.

Design references: [W3C Web Cryptography API](https://www.w3.org/TR/WebCryptoAPI/), [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) for the PBKDF2 iteration baseline (password storage reference, not a certification of this encrypted backup).

## P2 case cabinet UI candidate
The eighth navigation tab opens an in-memory case list, rename/status controls, notes, tasks with optional user-entered date and completion flag, and opaque version markers. The case object belongs to the top-level app, survives navigation between its tabs, and is lost on reload/closing. No document file upload, account, notification, legal deadline, auto-storage or server route. Notes/tasks can be added or deleted, task completion toggled, cases renamed; there is no note/task editing beyond deletion and re-entry. Deletion (including clear all) requires explicit confirmation.

The backup form requires a matching explicit passphrase for encryption and clears uncontrolled password DOM fields before awaiting operations, again on completion/failure, and on leaving the view. Local browser secure context and WebCrypto are required; no insecure fallback. Export offers only an authenticated encrypted file, with success phrased as download offered (not verified saved). Import reads a bounded local backup (700 KB, strict UTF-8), decrypts to a separate register, and presents case titles, counts and inspectable content. Current register is unchanged until an explicit checkbox and Replace action; cancel leaves it intact. Mutations are disabled during encryption/decryption, delete confirmation or restore preview. A late operation after leaving the view is ignored (no download/adoption), though WebCrypto cannot be canceled in-flight; exact password strings may remain in JS memory until GC. The user must verify downloads and safeguard passphrases; no recovery, no certified vault, no secure-memory erase.

Local Node tests and TypeScript build only at this stage; a synthetic mobile Playwright scenario has been authored for CI. Real iPhone/Telegram secure context, picker/download and accessibility still unverified. Use synthetic data only.
