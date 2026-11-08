# BudgetStar Changelog

All notable changes to this project will be documented in this file.

## [v2.2.4] - 2026-11-07

### Added
- Integrated clickable version indicator under the primary BudgetStar header branding that routes directly to the Changelog & About view.
- Added comprehensive Theme & Appearance customization panel in Settings featuring 6 curated Serpilas themes (Matte Charcoal, Deep Obsidian, Matte Graphite, Light Paper, Warm Amber, Muted Sage) and 7 accent color styles.
- Added automated backend schema migration and REST endpoints (`GET /settings/`, `PUT /settings/`) to isolate and synchronize user settings.
- Implemented bare-metal cloud synchronization for interface preferences and theme settings on authenticated Serpilas accounts.

### Changed
- Updated application settings model to persist and synchronize theme, accent color, and interface preferences across browser sessions and devices.
- Refactored core layout, card surfaces, and modal dialogs to dynamically respond to chosen color schemes and contrast modes.

---

## [v2.2.3] - 2026-11-02

### Changed
- Removed redundant BudgetStar and Personal Budget branding container from the left navigation sidebar.
- Designated the global top header as the singular branding and home anchor with tactile click-to-dashboard navigation.
- Aligned sidebar primary navigation items cleanly beneath the top bar with streamlined `px="sm" py="xs"` padding.

---

## [v2.2.2] - 2026-11-02

### Fixed
- Fixed SQLite operational error (`no such column: goals.user_id`) by implementing automated startup migrations for `user_id` across all database tables.
- Re-ordered startup initialization routines to guarantee schema migrations execute before any ORM database queries.
- Ensured missing `user` column on `recurrings` table is automatically provisioned for existing databases.

---

## [v2.2.1] - 2026-11-02

### Added
- Added Feature Modules & Simplicity settings panel with switches to toggle advanced tools on or off.
- Added support for single-user and multi-user operating modes with responsive form, table, and filter adaptations.

### Changed
- Simplified default experience by toggling off Assets & Net Worth tracking by default.
- Set default household profile to 1 user and disabled multi-user profile switching until explicitly enabled in Settings.
- Consolidated category "Giving" to "Gifts" across category palettes, settings defaults, and legacy migration handlers.
- Adjusted default baseline monthly income cashflow target to $0 (previously defaulted to $3500).

### Fixed
- Resolved category duplication between "Gift" and "Giving" by standardizing on "Gifts".
- Eliminated unwanted $3500 baseline income assumption when calculating initial net cashflow.

---

## [v2.1.0] - 2026-11-02

### Added
- Integrated Clerk authentication supporting passkeys, email magic links, and Google login via modal sign-in.
- Implemented multi-tenant cloud synchronization on Susan bare-metal storage with cryptographic JWT signature validation.
- Added hardware disclosure modal explaining dual desktop hosting and minimal RAID redundancy for authenticated cloud accounts.
- Enforced a 1 GB fair-use storage quota per user with real-time usage monitoring in Settings.
- Added dedicated Workshop Dispatches subscription API endpoint (`/dispatches/subscribe`).

### Changed
- Preserved complete offline-first operation in browser storage (`localStorage`) for anonymous visitors with zero forced accounts.
- Updated database models with indexed `user_id` attributes and composite unique constraints to isolate multi-tenant records.

### Fixed
- Restricted hardware disclosure modal strictly to authenticated cloud sessions, preventing popups for anonymous local users.
- Filtered sidebar hardware notice navigation item to display only when an account is actively signed in.

---

## [v2.0.0] - 2026-09-30

### Added
- Released generic open-source architecture with dynamic household profiles, custom payment methods, and multi-category battery goals.
- Added real-time keyword search across transaction history and mobile drawer filtering.
- Integrated one-click demo data seeding and reset tools for local exploration.
- Added JSON import and export handlers for full local backup portability.

---

## [v1.5.0] - 2026-09-15

### Added
- Added multi-category goals, category necessity matrix, and battery color progression with charge date tracking.

---

## [v1.4.0] - 2026-08-20

### Added
- Added variable spending isolation from fixed living bills, purchase log search, and mobile drawer navigation.
