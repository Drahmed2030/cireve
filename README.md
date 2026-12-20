# CIREVE

Zero-server, zero-PII Maison Seal & Private Occasion Folio (`cireve.com`). Vite + React 19 + TypeScript + Tailwind.

- `npm run dev` · `npm test` · `npm run build`
- Cards live in `cireve.com/p#<lz-compressed payload>` (fragments never reach a server), signed with native Ed25519 (ECDSA P-256 fallback).
- Local vaults (IndexedDB): Folio, Maison profile/keys, PIN-locked formula vault (AES-GCM), trial photos. `.cireve` backup export/import.
- Deploy: `wrangler pages deploy dist --project-name cireve` (`public/_redirects` handles SPA routing).
