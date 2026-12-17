# Ponytail Audit Execution Plan — attire-lounge

Generated: 2026-12-17 (Conference mode: PREVIEW ONLY — no files will be edited until you say go.)

## Findings ranked (biggest cut first)

| # | Tag | What | File | Est. lines | Verification status |
|---|-----|------|------|------------|---------------------|
| 1 | yagni | Repository abstraction layer — 4 Eloquent repos, zero `interface` declarations anywhere in `app/`, each with exactly one service caller. AppointmentService docblock claims "Inject the Repository Interface" but none exists. | `app/Repositories/Eloquent/*.php` + call sites in `app/Services/*` | ~373 (repos) + service call sites | Repos confirmed concrete classes, no interfaces. Single-caller each confirmed via grep. |
| 2 | shrink | GiftRequestService — 3 of 4 methods (`getAllGiftRequests`, `updateStatus`, `deleteGiftRequest`) are pure delegates to `GiftRequestRepository`; only `createGiftRequest` adds the event dispatch. | `app/Services/GiftRequestService.php` | 56 | Confirmed by reading file; `createGiftRequest` has the `event(...)` call, rest delegate. |
| 3 | shrink | CustomerProfileService — `getAllCustomerProfiles`, `updateCustomerProfile`, `deleteCustomerProfile`, `getCustomerProfileById` are all pure delegates; only `createCustomerProfile` adds logging/try-catch. | `app/Services/CustomerProfileService.php` | 61 | Confirmed by reading file; logging/try-catch only in `createCustomerProfile`. |
| 4 | delete | `ProductFilterDTO::with()` dead method — zero callers across all PHP. | `app/DTOs/ProductFilterDTO.php:48-62` | ~15 | Grep for `ProductFilterDTO::with` and `->with(` on DTO: 0 results. Safe to drop. |
| 5 | delete | Empty directory `resources/js/services/` — no files, no purpose. | `resources/js/services/` | 0 | Confirmed empty via directory listing. |

## Execution order (dependency order per skill)

1. Delete `ProductFilterDTO::with()` method (leaf, no dependents).
2. Collapse `CustomerProfileService` thin wrappers (update controller call sites if any).
3. Collapse `GiftRequestService` thin delegates (keep `createGiftRequest` event logic).
4. Collapse repository layer: inline Eloquent queries into services or call models directly from controllers; then delete the 4 `Eloquent/*.php` repo files.
5. Delete empty `resources/js/services/` directory.

## Build / test gate (project's real tools, per skill step 4)

After each batch:
- PHP: `php -l <file>` on every edited PHP file.
- Full: `composer run test` → `@php artisan config:clear --ansi` then `@php artisan test`.
- JS/TS: `npm run build` (tailwindcss minify + esbuild bundle/minify).
- Do NOT adopt a new type-checker/linter the repo doesn't already keep green.

## Final sweep (per skill step 6)

Grep for each deleted name across ALL file types (`.php`, `.js`, `.jsx`, `.tsx`, `.md`, `.yml`, `Dockerfile`, `.sh`, `.ps1`, `.bat`) including comments and docs, before committing.

## Commit (per skill step 6)

Conventional message, e.g.:
`refactor: collapse single-implementation repository layer and dead DTO method`

Offer to push only after you confirm.

---

**Next step:** Reply with which findings to keep / which to nuke, or say "go" to execute all of them. Nothing is touched yet. (◕‿◕) ~♪