# BudgetStar Changelog

All notable changes to this project will be documented in this file.

## [v2.3.2b] - 2026-11-11

### Added
- Added account-level Beta Channel gating so public and standard signed-in users remain on `v2.3.0` Stable while allowlisted beta accounts (`elric.projects@gmail.com`) receive `v2.3.2b` Beta with a channel toggle switch in Settings.
- Added dedicated top-level Budget Pools tab with interactive Recharts donut/pie distribution chart, live spend tracking, and inline percentage tuning.
- Built a dynamic Income & Cash Simulator for budget pools to estimate exact dollar budgets per category from any simulated cash amount (e.g. $100 base) or live balances.
- Added dedicated Business Reserves & Savings tab (`view === 'savings'`) that automatically routes income and cash into protected savings pools (e.g. 15% Taxes & Reserves automatically setting aside $45.00 from $300.00 cash on hand), complete with cashflow partition bars and an automated reserve inflow ledger.
- Added pool classification support (`type: 'savings'` vs `type: 'budget'`) cleanly distinguishing automated cash set-aside reserves from operational spending allowances.
- Integrated spreadsheet-aligned business transaction attributes, including business driving mileage tracking (`miles`), marketplace/channel attribution (`location`), Nextcloud receipt attachments (`nextcloud_file_url`), and out-of-pocket owner reimbursement tracking (`is_reimbursed`).
- Added inventory catalog attributes for hardware testing status (`tested_status`), source location (`source_location`), and listing channel (`listing_channel`).
- Added a toggle switch in Settings for Product SKU & Item Codes (off by default), cleanly hiding SKU input fields and table columns across products and inventory for name-focused hardware catalogs.
- Implemented an automated spreadsheet migration pipeline (`POST /business/import-spreadsheet`) that parses and imports workshop transaction and inventory records directly from Susan inbox (`Logs_1794426150860.xlsx`).
- Added Available Funds metric to the main Business Dashboard (calculating net cash balance minus automated savings set-asides) with one-click navigation to Reserves & Savings, plus a real-time cashflow partition formula banner.
- Added Available Funds as a base mode option in the Dedicated Budget Pools simulator to evaluate instant category allocations against unrestricted operating capital.

### Changed
- Merged Department Budgets and Budget Pools in Business Mode into a single unified "Department Budget Pools" navigation tab, eliminating duplicate goal battery sections from the main dashboard.
- Aligned Budget Pools to calculate category budgets directly from the live net cash balance (e.g., 20% of $300 cash = $60 available budget for Operations & Tools), ensuring pool budgets always correspond directly to the company's liquid cash on hand.
- Standardized revenue transaction logging so Department / Budget Pool automatically designates as `N/A (Auto-Allocated Across Pools)`, reflecting that incoming business revenue is automatically partitioned across all active budget pools according to their target percentages, while expense transactions allow selecting and deducting from a specific budget pool.
- Streamlined transaction ledger display with an `AUTO-ALLOCATED` badge for all revenue transactions and consistent pool name badges for business expenses.
- Replaced "Owner Draw" with "Pay Employee" across categories, budget pools, transaction types, and reporting metrics.
- Added employee selection dropdown in transaction forms that automatically appears when the "Pay Employee" category is chosen.
- Moved Dedicated Budget Pools from Settings into its own full-featured navigation window with real-time spending progress bars.
- Refactored Business Mode Dashboard from discretionary personal spending pace to true business budget tracking with 5 key metrics: Gross Revenue, Total Expenses, Net Cash Balance, Business Miles, and Inventory Asset Value.
- Refined reimbursement architecture in Business Mode to model employer-to-employee repayments rather than personal expense deductions, cleanly distinguishing direct company payments (`Company Credit Card`, `Company Debit Card`, `Business Checking`) from employee out-of-pocket expenses (`Employee Reimbursement`).
- Polished Settings and navigation in Business Mode: removed personal tithing controls, scoped Payment Methods to company funding channels (`businessPaymentMethods`), and renamed member attribution to "Team Members & Payroll Profiles".
- Added interactive one-click reimbursement status toggles on business log items (`REIMBURSED` vs `PENDING`) and restricted pending reimbursement metrics exclusively to unpaid employee out-of-pocket expenses.
- Added tactile workspace mode-switching controls to both the header and sidebar navigation, enabling instant, one-click switching between Personal Finance and Business Workshop while maintaining strict database ledger isolation.

### Fixed
- Corrected offline-to-cloud account synchronization across transactions, products, goals, recurrings, and savings so signing into an account never overwrites or wipes out local data, automatically migrating offline records up to the cloud account.
- Restored interactive Account Workspace Mode switching across the top header, sidebar navigation, and Settings panel, allowing users to toggle seamlessly between Personal Finance and Business Workshop ledgers without data loss or permanent lock-in.
- Fixed account mode initialization for authenticated users so business transactions and inventory are immediately visible on login, and expanded beta eligibility across all Serpilas accounts.
- Fixed reimbursement expense calculation across trends, cashflow, category charts, and goals in Business Mode so company repayments are counted as actual business costs.
- Corrected Business Mode cash balance and expense tracking so reimbursed owner expenses count as actual business costs, accurately calculating the Net Cash Balance as $300.00 ($527.13 revenue minus $227.13 expenses) matching the spreadsheet.

### Removed
- Removed the separate "Department Budgets" tab in Business Mode, unifying all department budget allocation and tracking under "Department Budget Pools".
- Removed the personal Savings view when operating in Business Mode, replacing it with the dedicated Business Reserves & Savings dashboard.

---

## [v2.3.1b] - 2026-11-10

### Changed
- Scoped the Personal vs. Business workspace onboarding modal exclusively to signed-in Clerk accounts so anonymous local users are never interrupted on initial page load.
- Added explicit Clerk Bearer token forwarding on account settings requests to prevent race conditions before the Axios request interceptor attaches.

### Fixed
- Resolved a Settings view crash when signed in and added fallback defaults (`DEFAULT_BUSINESS_DEPARTMENTS`, `DEFAULT_BUSINESS_CATEGORIES`, `users`, `paymentMethods`, and `customCategories`) when merging older cloud account settings from `/api/settings/`.

---

## [v2.3.0] - 2026-11-10

### Added
- Added Business & Inventory operating mode alongside Personal Finance mode, complete with a first-run workspace selector on account sign-up.
- Implemented strict ledger isolation (`ledger_scope`) across transactions, budget goals, and recurring expenses so personal and business finances never mix.
- Built a dedicated Products & Inventory management view for tracking SKUs, unit cost (COGS), selling price, unit margins, stock quantities, and low-stock reorder thresholds.
- Added automated stock lifecycle hooks and an `InventoryMovement` audit log that decrement stock on sales, increment stock on restocks, enforce non-negative stock floors, and reverse stock changes when transactions are edited or deleted.
- Expanded Business Mode transaction logging with Transaction Type (`expense`, `sale`, `restock`, `owner_draw`, `transfer`), Department attribution, To/Vendor, From/Account, Customer, Invoice/PO Reference, and direct SKU linking.

### Changed
- Hid 1★ to 5★ necessity ratings across forms, tables, and trend sheets when operating in Business Mode, replacing them with Revenue, COGS, Operating Expense, Net Margin, and Department Budget pacing views.

---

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
