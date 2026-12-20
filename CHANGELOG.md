# BudgetStar Changelog

All notable changes to this project will be documented in this file.

## [v2.6.0] - 2026-12-20

Major public release promoting the full **v2.5.5b–v2.6.0b** beta suite to all users, along with modular Business workspace toggles, unified Budget Pools & Reserves, universal `+` dropdowns, stacked Personal Savings vs. Spending charts, and Light Mode polish.

### Highlights
- **Modular Business Feature & Field Toggles (Small ↔ Large Business Flexibility)**:
  - Per-workspace toggles for **Physical & Storage Locations**, **Listing Channels**, **Tested / Condition Status**, **Categories**, **SKU / Asset Codes**, **Tools & Equipment Tracking**, **Business Miles Driven**, and **Invoice / Order Ref #** — accessible from both the live **Fields** bar on **Inventory** and **Settings → Business Workspace Configuration**.
  - Brand-new Business workspaces start clean and minimal (only **Categories** enabled by default) while existing workspaces preserve their active fields and data.
- **Merged Business "Budget Pools & Reserves" Tab + Inline Pool Editing**:
  - Combined **Department Budget Pools** and **Reserves & Savings** into one unified **Budget Pools & Reserves** tab with sub-tabs for **Budget Pools** and **Reserves & Checkpoints**, plus an **Edit** modal on every pool card to rename, recolor, update descriptions, or switch between **Budget Pool** and **Savings Reserve** without deleting.
- **Universal "+" Method (`CreatableDropdown`) & Blank-by-Default Business Dropdowns**:
  - Made all Business dropdown lists blank-by-default (`sourceLocations`, `listingChannels`, `inventoryCategories`, `toolCategories`, `toolLocations`, `businessLocations`, `businessVendors`, `businessSources`, plus generic `My Business` default name) and rolled out the polished `+` `CreatableDropdown` across Listing Channels, Quick-Create Categories, Personal Categories, Split Breakdown, Recurring Expenses, and Tag Conditions.
  - Unified Transaction **Channel** with Inventory **Listing Channels** and added a **Business Dropdown Lists** manager in Settings (Physical Locations, Channels, Product Categories, Vendors, Tool Categories, Tool Locations).
- **Tags, Auto-Fill Tag Conditions & Paste CSV Preview (Promoted to All Users)**:
  - Promoted transaction **Tags** + **Tag Conditions (Auto-Fill Rules)**, **Paste CSV / Plain Text Import & Live Preview** (with duplicate flagging & LLM markdown cleanup), **Continuous Transactions Log**, **Sidebar Category Filter**, and **Friendly Ordinal Display Dates** to all public users.
- **Personal Charts, Settings Sync & Light Mode Polish**:
  - Updated **Monthly Savings vs. Spending** bar graphs on both Personal **Savings** and **Income & Cashflow / Income & Tithing** pages to stacked green (Savings) + red (Spending) bars.
  - Fixed Light Mode unchecked `Switch` toggle contrast, undefined `--app-text-primary` references, and dark-tinted panels inside Budget Pools & Reserves.
  - Fixed **Settings → Business Funding & Payment Methods** & **Categories** to stay in sync with ledger transactions (excluding synthetic `Internal` transfer markers), hid redundant `Shared` / profile badges on Goals & Assets when multi-user mode is off, and bumped PWA Service Worker cache to `v2.6.0`.

## [v2.6.0b] - 2026-12-20

### Added
- **Modular Business Feature & Field Toggles (Small ↔ Large Business Flexibility)**:
  - Added per-workspace toggles for **Physical & Storage Locations**, **Listing Channels**, **Tested / Condition Status**, **Categories**, **SKU / Asset Codes**, **Tools & Equipment Tracking**, **Business Miles Driven**, and **Invoice / Order Ref #** — accessible via the live **Fields** bar on **Inventory** and inside **Settings → Categories, Accounts & People → Business Workspace Configuration**.
  - Brand-new Business workspaces start clean and minimal (only **Categories** enabled by default; optional catalog & transaction fields toggled on as needed) while existing workspaces preserve their active fields and data.
- **Universal "+" Method (`CreatableDropdown`) & Blank-by-Default Business Dropdowns**:
  - Made all Business Mode dropdown presets blank-by-default (`sourceLocations`, `listingChannels`, `inventoryCategories`, `toolCategories`, `toolLocations`, `businessLocations`, `businessVendors`, `businessSources`, plus generic `My Business` default name) so every new business builds its own lists cleanly via **`+`** while preserving existing accounts' saved lists.
  - Upgraded **Listing Channel** (Inventory Add/Edit & Quick-Create), **Quick-Create Product Category**, **Personal Mode Categories** (Log Transaction, Split Breakdown, Recurring Expenses, and Tag Conditions), and **Payment Methods** (Recurring Expenses & Tag Conditions) to `CreatableDropdown`, polished with a filled teal **`+`** button, case-insensitive deduplication, helper descriptions, and a subtle dropdown footer hint.
- **Business Dropdown Lists Manager (Business Settings)**:
  - Added a dedicated **Business Dropdown Lists** card inside **Settings → Categories, Accounts & People** with tabs for **Physical Locations**, **Channels**, **Product Categories**, **Vendors**, **Tool Categories**, and **Tool Locations** so users can add or prune saved options anytime.
- **Inline Edit on Budget Pools**:
  - Added an **Edit** button on each Budget Pool card inside **Budget Pools & Reserves** to rename, recolor, update descriptions, or switch pools between **Budget Pool** and **Savings Reserve** without deleting and recreating them.

### Changed & Fixed
- **Merged Business "Budget Pools" & "Reserves & Savings" Into One Unified Tab**:
  - Combined **Department Budget Pools** and **Reserves & Savings** into a single **Budget Pools & Reserves** sidebar tab in Business Mode with sub-tabs for **Budget Pools** and **Reserves & Checkpoints**, while keeping Personal Mode's **Savings** tab untouched.
- **Unified Transaction Channels with Inventory Listing Channels**:
  - Renamed Transaction **Location / Channel** to **Channel** and unified its options with **Listing Channels** (one shared **`+`** list managed in Settings), while clearly separating it from **Physical Location** / **Storage Location**.
  - Fixed **Transaction Quick-Create Product** (on Sales, Restocks, and Business Expenses) so it no longer copies a transaction's marketplace channel into the product's **Physical Location**, and added **Listing Channel** directly to Quick-Create.
  - Normalized legacy listing channel values (`inventory`/`Inventory`, `Facebook`/`Facebook Marketplace`) across dropdowns, filters, and color-coded table badges.
- **Fixed Payment Methods & Categories Sync in Settings**:
  - Filtered the synthetic `Internal` transfer marker out of active payment methods (`allMethods`) while keeping internal transfers visible in the ledger.
  - Updated **Settings → Business Funding & Payment Methods** (and Personal Payment Methods & Categories) to show methods/categories detected in existing transactions alongside saved ones, with 1-click **`+`** pinning and **Save all to list**.
- **Personal Mode Stacked Savings vs. Spending Charts & Light Mode Toggle Contrast**:
  - Updated **Monthly Savings vs. Spending** bar graphs on both Personal **Savings** and **Income & Cashflow / Income & Tithing** pages to stacked bars — showing money saved (green) on bottom with spending (red) stacked on top so the relative split is immediately obvious (and fixed chart axis stroke contrast in Light Mode).
  - Fixed Light Mode unchecked `Switch` toggle styling in `index.css` with a clearly visible track (`#C7C2B6`), crisp border (`#8F8A7D`), hover feedback, and shadowed white thumb so toggled-off options never look disabled or faded out.

## [v2.5.7b] - 2026-12-15

### Added
- **Quick-Create Inventory Product on Business Expenses**: Added a **New Product** button next to **New Tool** when logging a Business Mode expense transaction, allowing users to create and link a new inventory product directly from the expense form (via **Create & Link** or automatically on **Log Transaction**).

### Changed
- **Business Mode Categories (`+` CreatableDropdown & No Defaults)**:
  - Removed `DEFAULT_BUSINESS_CATEGORIES` so new Business Mode workspaces start with no pre-populated default categories, and prevented personal defaults like `Groceries` from carrying over when switching to Business Mode.
  - Replaced Business Mode Category selectors with `CreatableDropdown` (`+` add-on-the-fly) across **Log Transaction**, **Split Breakdown**, **Recurring Expenses**, and **Tag Conditions**.
  - Preserved all existing user categories stored in `settings.businessCategories` or present in existing business transactions (never deleted or overwritten).

## [v2.5.6b] - 2026-12-06

### Added
- **Paste CSV / Plain Text Import & Live Preview Modal**: Added a **Paste CSV Text** button inside **Settings → AI, Prompts & Beta** (right next to the Bank Screenshot LLM prompt), **Settings → Data, Import & Backups**, and the **Transactions Log** toolbar so users can paste ChatGPT / Claude / Gemini plain-text CSV output directly without saving a `.csv` file first.
  - **Smart LLM Output Cleanup**: Automatically strips markdown code fences (```` ```csv ... ``` ````) and ignores conversational intro/outro lines around the CSV block.
  - **Live Preview Table & Row Selection**: Displays every parsed transaction (Date, Description, Category, Tag, Method, Stars/Pool, Amount) before importing, with individual row checkboxes and a **Load `.csv` File** option inside the same modal.
  - **Duplicate Detection & Auto-Fill Rules**: Automatically flags likely duplicates matching existing transactions (same Date + Amount), auto-unchecks exact Date+Amount+Description matches so you don't double-import screenshots, and applies configured **Tag Conditions** automatically.
  - **Strictly Additive**: Always appends checked transactions onto your existing ledger (never replaces data).
- **Sidebar Category Filter**: Added a persistent **Categories** filter section to the sidebar with category color dots, multi-select checkboxes, a 1-click **`only`** isolate button, and **`All` / `Clear`** toggles.
- **Friendly Ordinal Display Dates**: Formatted user-facing dates across tables, logs, history lists, date pickers, and CSV previews as friendly ordinal dates (e.g., `Dec 5th 2026`), while keeping database storage, API payloads, chronological sorting, and CSV exports strictly `YYYY-MM-DD`.

### Changed & Fixed
- **Continuous Transactions Log**: Removed 20-row pagination and the `"Showing X–Y of Z"` status bar so the Transactions / Purchase Log renders as one continuous scrollable list.
- **CSV Import/Export & Filter Audit Fixes**: Normalized parsed CSV dates to `YYYY-MM-DD`, added the `Tag` column to CSV export/import, switched CSV downloads to reliable `Blob` exports, automatically applied **Tag Conditions** during direct `.csv` file uploads as well as Paste CSV previews, prevented `Clear` from snapping back to all-selected filters, and auto-reset the Tag filter when switching between Personal and Business modes.
- **Averages & Trends / Income / Savings Consistency & Tab Cleanup**:
  - Moved **Monthly Savings vs. Spending** out of **Averages & Trends** into the Personal **Savings** tab alongside a new 3-KPI savings summary strip (Total Saved, Avg Monthly Saved, Savings Rate).
  - Refocused Personal **Averages & Trends** on **Monthly Spending & Rolling Average** and **Category Necessity & Consistency** (or **Category Monthly Averages** when necessity ratings are hidden), fixed Business **Averages & Trends** chart axes/tooltips, and renamed the Business breakdown section to **Budget Pool & Category Profit/Spend Breakdown**.
  - Unified income/sale detection (`sales revenue`, `sales / revenue`, `income`, `transaction_type === 'sale'`), excluded internal transfers, honored `incomeTrackingMode === 'none'` (returning `$0` rather than fabricating manual income), and applied sidebar Payment Method, Tag, and Category filters consistently across Averages, Trends, Income, and Savings.
  - Added **Monthly Income vs. Spending Comparison** (now available in Manual mode as well as Tithing mode) and Personal **Income Breakdown** to **Income & Cashflow**, plus a **Business Bank Savings Checkpoints History** table to Business **Savings**.

## [v2.5.5b] - 2026-12-06

### Added
- **Transaction Tags (Sub-Categories)**: Added a blank-by-default **Tag (Sub-Category)** `CreatableDropdown` (`+` add-on-the-fly) to **Log Transaction** (Personal & Business modes), clickable `#Tag` badges in the **Transactions Log**, tag search, and a Tag filter selector.
- **Tag Conditions (Auto-Fill Rules)**: Added a **Tags & Conditions (Auto-Fill Rules)** manager in **Settings → Categories, Accounts & People** so users can define rules like *"If Tag is `Decoration` → Category: `Living/Utilities`, `3★`"* (or Budget Pool in Business Mode, plus optional Payment Method) that automatically apply while logging a transaction.

## [v2.5.4] - 2026-12-05

Public release promoting the full **v2.5.1b–v2.5.3b** beta suite to all users, along with Dashboard customization, blank-by-default payment methods, Nextcloud Settings UX, and pre-release security hardening.

### Highlights
- **Customizable Dashboard Layout & Widgets**: Added **Settings → Display & Navigation → Dashboard Layout & Widgets** (plus a **Customize Dashboard** quick button on the Dashboard) so users can toggle and reorder KPI metric cards per mode (including **Workshop Tools & Equipment**, **Inventory Stock Count**, **Inventory Retail Value**, **Net Profit & Margin**, **Business Reserves**, **Pending Reimbursements**, **Employee Payouts**, **Transactions Logged**, **Monthly Subscriptions**, **Total Savings**, and **Total Asset Value**) and independently toggle Dashboard sections (including a new optional **Recent Transactions** quick list).
- **Full Nextcloud WebDAV Integration (Promoted to All Users)**: Moved Nextcloud WebDAV configuration into **Settings → Data, Import & Backups** with a step-by-step setup guide, encrypted App Password storage at rest, live Connection Test & automatic folder creation, 1-click receipt uploads (up to 20 MB) & Nextcloud File Browser in **Log Transaction**, authenticated inline Receipt Preview Modal in the Transactions Log, and 1-click full JSON backups to Nextcloud.
- **Inventory & Tools Full Filter & Sorter (Promoted to All Users)**: Collapsible **Filters** drawer, **Sort By** + direction toggle, clickable sortable column headers, **Inventory** tab rename, and blank-by-default Tool Category/Location dropdowns.
- **Quick-Create & Auto-Link Workshop Tool on Business Expenses (Promoted to All Users)**: Link existing tools or create & link a new tool right inside Business Expense logging.
- **Blank-by-Default Payment Methods**: Removed confusing hardcoded default payment methods for new users so they start blank with `+` add-on-the-fly in Log Transaction and Settings, while preserving all existing users' saved payment methods.
- **Security & API Polish**: Hardened Nextcloud SSRF validation to block private RFC1918/Tailscale IPs in hosted multi-tenant mode (with `NEXTCLOUD_ALLOWED_HOSTS` / `NEXTCLOUD_ALLOW_PRIVATE_IPS` overrides), set FastAPI `root_path="/api"` so live `/api/docs` works cleanly behind nginx, migrated Pydantic schemas to `from_attributes = True`, fixed `'Operating Expenses'` → `'Operations'` category fallback, and bumped PWA Service Worker cache to `v2.5.4`.

## [v2.5.3b] - 2026-12-05

### Added
- **Full Nextcloud WebDAV API Integration**:
  - **Encrypted Credential Storage**: Added `GET/PUT/DELETE /nextcloud/config` backed by Fernet symmetric encryption at rest (tokens are never returned in API responses) plus SSRF-safe URL validation and path-traversal protection.
  - **Live Connection Test & Auto-Folder Setup**: Added `POST /nextcloud/test` to verify Nextcloud URL, username, and App Password via WebDAV `PROPFIND`, detect Nextcloud server version, and automatically create the configured receipts folder via recursive `MKCOL`.
  - **Direct Receipt Upload & File Browser**: Added `POST /nextcloud/upload` (up to 20 MB, with `client_max_body_size 25m` in nginx) and `GET /nextcloud/files` with a full Nextcloud File Browser modal and 1-click **Upload** / **Browse** buttons inside **Log Transaction** (in both Personal and Business modes).
  - **Authenticated Inline Receipt Preview**: Added `GET /nextcloud/preview` (with safe inline/attachment MIME enforcement) and a **Receipt Preview Modal** so images and PDFs attached to transactions open securely right inside BudgetStar from the Transactions Log.
  - **1-Click Cloud Backup to Nextcloud**: Added `POST /nextcloud/backup` and a **Backup Now to Nextcloud** button in Settings to save a full, restorable BudgetStar JSON backup directly into `{ReceiptsFolder}/Backups/`.

## [v2.5.2b] - 2026-12-05

### Added
- **Inventory & Tools Full Filter & Sorter**: Added a collapsible **Filters** drawer (with active filter count badge and 1-click **Reset**), **Sort By** selector + Asc/Desc direction toggle, and clickable sortable table column headers to both **Inventory** and **Tools & Equipment** catalogs. Dynamic filter options (Category, Location, State/Channel, Tested Status, Item Type / Stock, Quantity, Low Stock, and Show Sold) are built strictly from items actually in your catalog with natural alphanumeric & numeric sorting (including Unit Margin `$`).

### Changed
- **Renamed "For Sale" Tab to "Inventory"**: Renamed the Business Mode sub-tab and catalog labels from **For Sale** to **Inventory** so build parts and supplies (cables, adapters, spare components) fit naturally alongside items listed for sale.
- **Blank-by-Default Tool Dropdowns**: Removed pre-populated default lists for Tool Category and Tool Location so both start blank with a `+` button in `CreatableDropdown` to add options on demand.

## [v2.5.1b] - 2026-12-05

### Added
- **Quick-Create & Auto-Link Workshop Tool on Business Expenses**: Added a **Link to Workshop Tool** selector and **New Tool** quick-creator right inside the **Log Business Transaction** drawer when logging or editing a Business Expense. Pre-fills Tool Name and Purchase Cost from the expense, creates and links the new tool in one step (either via **Create & Link Tool** or automatically on **Save Transaction**), and displays a teal **`Tool: <name>`** badge in the Transactions Log without double-incrementing tool quantity.

## [v2.5.0] - 2026-12-03

Public release promoting the full **v2.4.5b–v2.4.9b** beta suite to all users, along with pre-release security, theme, and public-readiness polish.

### Highlights
- **Split Transactions (Personal & Business Mode)**: Split a single multi-item receipt across multiple categories (and Budget Pools / Allocations in Business Mode) with live balance tracking, 1-click **Fill remaining**, clickable **`Split X/Y`** log badges, and atomic split editing/deletion.
- **Business Mode Tools & Equipment + One-Off vs. Stock Items**: Dedicated **Tools & Equipment** sub-tab (strictly separated from For-Sale products, KPIs, and sale pickers), **Stock Item (Restockable)** toggle so one-off items never trigger low-stock alerts, and automatic hiding of sold/sold-out items with a **Show sold** toggle.
- **Income / Revenue Breakdown Pie Chart**: Added to **Averages & Trends** with a **Pie Chart | Rankings** toggle and **Group by** selector (`By Channel`, `By Payment Method`, `By Allocation`, `By Category` / `By Source`, `By Member`).
- **Hideable Sidebar Tabs & 2-Column Mobile Drawer**: Hide/show eye toggle next to the up/down arrows in **Settings → Sidebar Tab Order & Visibility**, plus a 2-column mobile navigation drawer with inline Reorder mode.
- **Cross-Theme Dropdown & UI Polish**: Unified input, popover, menu, and `CreatableDropdown` styling across **Dark**, **Deep Dark**, **Slate Dark**, and **Light** themes; compact Business Dashboard pool cards; context-aware **Log Business Transaction** fields; and Light Mode readability fixes.
- **Promoted Personal Mode Controls**: Made the 3-way **Personal Income Tracking Mode** (`Expenses Only` / `Manual` / `Record Tithing`), unified **Income & Tithing** tab, and **Necessity Star Ratings** toggle + category defaults available to all public users.
- **Security & Accounting Hardening**: Locked down the server-side inbox spreadsheet fallback to admin/beta accounts only (adding standard user `.xlsx` upload in Business Settings), removed hardcoded personal placeholders, fixed duplicate COGS counting across frontend & backend, and excluded internal transfers from spending charts.

## [v2.4.9b] - 2026-12-02

### Added
- **Split Transactions (Personal & Business Mode)**: Added a **Split across categories** toggle in the Log Transaction drawer so a single multi-item store receipt can be split across multiple categories (and Budget Pools / Income Allocations in Business Mode) with live remaining-balance tracking, a 1-click **Fill remaining** helper, optional per-line item labels and star ratings, atomic `POST`/`PUT`/`DELETE /transactions/split` endpoints (`split_group_id`), clickable **`Split X/Y`** badges in the Purchase/Transactions Log, and full split-receipt editing/deletion without multiplying business mileage.
- **Income / Revenue Breakdown Pie Chart in Averages & Trends**: Added an interactive **Revenue Breakdown** (Business Mode) / **Income Breakdown** (Personal Mode) donut pie chart + Rankings toggle to **Averages & Trends**, with a **Group by** selector (`By Channel`, `By Payment Method`, `By Allocation`, `By Category` in Business Mode; `By Source`, `By Payment Method`, `By Member` in Personal Mode) and automatic case-normalization for channel names.
- **Hideable Sidebar Tabs (`hiddenTabs`)**: Added a show/hide eye toggle button next to the up/down arrows in **Settings → Sidebar Tab Order & Visibility** so users can hide any optional tab they don't use (synced across desktop sidebar, mobile drawer, and cloud settings, with `Dashboard` and `Settings` protected and **Reset order** restoring both order and visibility).

### Changed
- **Strictly Separated Product & Tool Forms**: Split **Tools & Equipment** into its own dedicated form state (`toolForm`), submit handler (`handleToolSubmit`), and UI panel completely independent of **For-Sale Products**, and removed irrelevant `Tested Status` / `Condition` fields, filters, columns, and KPI cards from Tools.
- **Removed Redundant "Revenue & Cashflow" Tab in Business Mode**: Removed the duplicate **Revenue & Cashflow** sidebar tab in Business Mode (all metrics already live on the Business **Dashboard**), while preserving Personal Mode's **Income & Cashflow** / **Income & Tithing** tab.
- **Context-Aware Business Transaction Form & Settings Cleanup**: Hid irrelevant fields per transaction type in **Log Business Transaction** (hiding Category, Payment Method, Channel, Miles, Invoice, Receipt, and Inventory Link on Internal Transfers; hiding Vendor on Sales and Pay Employee; hiding Channel/Miles on Pay Employee; scoping Inventory Link to Sales & Restocks), renamed Inventory `Source Location / Origin` to **Location**, and removed dead/legacy **Monthly Revenue Baseline Target** and **Business Departments** controls from Business Settings.

### Fixed
- **Fixed Tool Creation Saving as Product**: Resolved a tab key mismatch (`'tools'` vs `'tool'`) that previously caused clicking **Add Tool** to open the Product form and save tools under `item_type = 'inventory'`.
- **Excluded Internal Transfers from Spending & Cashflow Charts**: Updated `isNonExpenseIncome` so internal pool-to-pool transfers (`transaction_type === 'transfer'`) are no longer counted as expenses in **Revenue & Cashflow**, **Spending by Category**, or **Averages & Trends**.
- **Prevented Double-Counting Inventory COGS Across Frontend & Backend**: Removed duplicate `unit_cost_at_sale` COGS deduction on linked sales in Business Mode `businessStats` (`App.jsx`) and unified `/transactions/summary` (`backend/main.py`) into mutually exclusive cash buckets so inventory purchases logged as `Inventory / COGS` expenses or `restock` transactions are counted once—never double-subtracted from Net Cash Balance or Net Profit when the item later sells. Added a backend regression test covering the full buy-and-sell cycle.

## [v2.4.8b] - 2026-12-02

### Added
- **Business Mode Tools & Equipment Tracking**: Added a **Tools & Equipment** sub-tab inside **Inventory & Tools** backed by the shared `products` table (`item_type = 'tool'`), allowing non-sellable workshop tools, diagnostic gear, and equipment to be tracked alongside inventory with dedicated KPIs (Tracked Tools, Total Units Owned, Tool Investment), storage locations, purchase cost, and quick `-1` / `+1` quantity controls.
- **One-Off vs. Stock Item Toggle (`is_stock_item`)**: Added a **Stock Item (Restockable)** switch in the Add/Edit Product form, Quick-Create panel, and as a 1-click row toggle in the Inventory table. One-off items (`is_stock_item = false`, default) never trigger Low Stock alerts and show clean `AVAILABLE` / `SOLD` badges, while restockable stock items track reorder thresholds and `IN STOCK` / `LOW STOCK` / `SOLD OUT` states.
- **Auto-Hide Sold & Sold-Out Items**: The For-Sale Inventory catalog now automatically hides items with `0` quantity by default without deleting them, with a **Show sold** toggle (showing the hidden count) in the toolbar to reveal past sold or sold-out items anytime. Sold items are also filtered out of the Sale transaction product picker.
- **For-Sale Isolation & Sales Guard**: Excluded `tool` items from For-Sale inventory cost/retail valuation, low-stock alert counts, `GET /products/?low_stock=true`, and the Business Transaction **Link to Inventory Product** picker (with a backend `400` safeguard preventing tools from being linked to sales), while exposing separate tool metrics in `/transactions/summary` and MCP tools.

### Changed
- **Collapsible Add Product / Add Tool Form**: Replaced the permanently expanded form above the Inventory table with a toggleable **Add Product** / **Add Tool** drawer (auto-opening when editing an existing item) so the catalog table stays front and center.
- **Space-Efficient Business Dashboard Budget Pool Cards**: Removed verbose per-pool description text (e.g. *"Online ads, marketplace listings, promotion"*) and redundant sub-captions/duplicate `+` button prefixes from the Dashboard's **Available Cash by Budget Pool** cards while keeping full pool descriptions on the **Department Budget Pools** tab.
- **Cross-Theme Dropdown & Input Cleanup**: Unified input, popover, menu, `MultiSelect` pill, and `SegmentedControl` styling across **Dark**, **Deep Dark**, **Slate Dark**, and **Light** themes; replaced `CreatableDropdown`'s floating `+` button with an inline Mantine `Combobox` `+ Add "..."` flow; upgraded **Link to Inventory Product** options with structured two-line badges and concise selected labels; and cleaned up hardcoded dark inline border/background hex colors.

## [v2.4.7b] - 2026-11-25

### Changed
- **Space-Efficient 2-Column Mobile Drawer**: Redesigned the mobile hamburger drawer so navigation tabs render in a 2-column grid instead of a single narrow list, cutting vertical height in half and making full use of the drawer width.
- **Inline Mobile Tab Reordering**: Added a `Reorder` toggle directly in the mobile drawer navigation header so users can reorder tabs on the spot (synced with `tabOrder` and **Settings → Sidebar Tab Order**).
- **2-Column Mobile Drawer Filters**: Arranged **Payment Methods** checkboxes and **Custom Range** From/To date pickers into 2 columns on mobile viewports for tighter vertical ergonomics.

## [v2.4.6b] - 2026-11-25

### Fixed
- **Mobile Header & Hamburger Menu Visibility**: Fixed `<AppShell.Header>` flex groups wrapping vertically on mobile viewports, which previously pushed the `<Burger>` navigation toggle above the top of the viewport (`y < 0`) and made it unreachable. Enforced single-row `nowrap` header layout with compact mobile controls (`Log`, `Sync`, compact brand sizing, and inline mobile business indicator) so the hamburger menu is always visible and centered on all phone widths.
- **Mobile Aspect Ratios & Chart Overflow**: Replaced hardcoded desktop chart heights and fixed pixel pie radii (`outerRadius={115}`) with responsive mobile heights and percentage radii across Dashboard Spending Pie/Rankings, Monthly Trend, Business Pools Donut, Trends, and Cashflow/Tithing charts, preventing clipped pie labels and card bottom overflow on narrow viewports.
- **Mobile Layout Polish**: Added vertical mobile orientation for 3-option income mode `SegmentedControl`s, refined 2-column mobile KPI card padding/typography so large dollar amounts fit cleanly without clipping, and added horizontal overflow containment (`overflow-x: clip`, `min-width: 0`) to prevent mobile viewport zoom-out.

## [v2.4.5b] - 2026-11-16

### Added
- **Pool Allocation Warning Banner**: Added a non-blocking warning banner in **Pool Management** whenever pool percentages do not total `100%` (over-allocated or under-allocated), informing the user that recorded income will be normalized proportionally.

### Fixed
- **Live Pool Summary Fallback Normalization**: Updated `autoAllocatedRevenue` and `poolableNetCash` in the live pool summary to divide by `totalPoolPct` instead of `100` so non-snapshot calculations match recorded snapshot normalization.

## [v2.4.4] - 2026-11-16

Public release of the v2.4.x series (including v2.4.0b–v2.4.4b).

## [v2.4.4b] - 2026-11-16

### Fixed
- **BudgetStar Business Pool Auto-Allocation Rounding**: Fixed uneven pool percentage splits (e.g. `33% / 33% / 34%`) losing cents due to independent `.toFixed(2)` rounding. Auto-allocation now calculates in integer cents and distributes 100% of recorded income, assigning any remainder cents one at a time to eligible pools sorted by lowest percentage first.

## [v2.4.3b] - 2026-11-15

### Added
- Added **Deep Dark** (`#070708` matte obsidian) and **Slate Dark** (`#0E1116` cool slate) surface themes plus 4 new accent colors (**Deep Teal**, **Burnt Ochre**, **Muted Coral**, and **Dusty Rose**) in **Settings → Display & Navigation → Theme & Appearance**.

### Changed
- Merged **Income & Cashflow** and **Income & Tithing** into a single unified sidebar tab in Beta mode (`Income & Tithing` when Record Tithing mode is active, `Income & Cashflow` otherwise), combining the 3-way income mode selector, 5-card KPI summary, Monthly Income vs. Spending chart, interactive planner, inference guide, and reimbursed log in one view.
- Changed **Eat out** in **Default Star Ratings by Category** to default to `3★` (alongside `Fun` at `3★`, `Tithing` and `Rent` at `5★`, and all other categories at `4★`).
- Locked Tithing income inference to a fixed **10%** rate and removed the **Tithing Percentage (%)** selector from Settings and the unified **Income & Tithing** tab.
- Removed the cross-domain surface/accent sync note from **Theme & Appearance** so Settings reflects that cross-site sync only carries Light/Dark polarity.

### Fixed
- Treated `Tithing` transactions strictly as income-driving entries (never expenses) when Tithing mode is active across Dashboard KPIs (`TOTAL SPEND`, `SPENT THIS MONTH`, `AVG. / MONTH`, `MONTHLY PACE`), Spending by Category Pie/Ranking charts, Monthly Trend charts, the unified Income/Tithing comparison bars, `Budget Goals` (unless targeting Tithing), `Purchase Log` income formatting (`+$...`), and `/api/transactions/summary`.

## [v2.4.2b] - 2026-11-15

### Changed
- Renamed **TOTAL LIVING EXPENSES** on the **Income & Cashflow** tab to **TOTAL EXPENSES** so users do not confuse overall expenses with the `Living/Utilities` category.

## [v2.4.1b] - 2026-11-15

### Added
- Added a **Default Star Ratings by Category** subsection directly under **Settings → Features & Income → Necessity Star Ratings (`1★–5★`)** so Personal Mode users can customize the default `1★–5★` rating per category (or reset to defaults).

### Changed
- Changed Personal Mode default category necessity ratings to `4★` across all categories by default, with `Tithing` at `5★`, `Rent` at `5★`, and `Fun` at `3★`, applied automatically across the transaction form, **LOG TITHING**, recurring auto-logs, and CSV imports.

## [v2.4.0b] - 2026-11-15

### Changed
- Automatically defaulted Necessity Rating to `5★` whenever a user selects the **Tithing** category in Personal Mode, clicks **LOG TITHING** from **Income & Cashflow**, or logs/imports a **Tithing** recurring or CSV entry without an explicit rating.

### Fixed
- Fixed Personal Mode's initial transaction form state defaulting `method` to `"Company Cash"` instead of the active Personal payment method (`"Cash"`), which could create a Personal transaction under `"Company Cash"` and show it in the sidebar filter without appearing in Personal Settings.

## [v2.3.9b] - 2026-11-15

### Added
- Added a **Frequency** selector (`Monthly`, `Weekly`, `Yearly`, defaulting to `Monthly`) to the **Subscriptions / Recurring Overhead** form, with frequency-aware schedule parsing for weekly auto-logging, monthly billing dates, and yearly renewal dates (plus normalized `/mo`, `/wk`, and `/yr` display badges and monthly equivalent totals).

## [v2.3.8b] - 2026-11-15

### Added
- Added a **Necessity Star Ratings (1★–5★)** toggle in **Settings → Features & Income → Feature Modules & Simplicity** so Personal Mode users can completely disable star ratings across the transaction form, Purchase Log, and Averages & Trends.
- Added **Payment Method** selection, billing day/weekday autocomplete (`1st`, `15th`, `Friday`, `Last Day`, etc.), automatic transaction creation on due billing days, and a one-click **LOG NOW** button on the **Subscriptions / Recurring Overhead** tab.

### Changed
- Expanded default payment methods for fresh Personal Mode setups from `["Cash"]` to `["Cash", "Debit Card", "Credit Card", "Bank Transfer"]`.
- Updated `Reimbursed Expense?` label to `Reimbursed Transaction?` and hid Necessity Rating and Reimbursed fields when logging `Income` in Personal Mode.

### Fixed
- Fixed Light Mode table header contrast across Inventory, Department Breakdown, Category Necessity, and Transaction Log tables by using `var(--app-text)` instead of hardcoded `#FFFFFF`.
- Fixed dark-on-dark Recharts hover tooltip text in Dashboard Pie, Ranking, and Monthly Trend charts by applying theme-aware `contentStyle`, `itemStyle`, and `labelStyle` text colors.
- Upgraded `IMPORT CSV` with a quote-safe CSV parser and header-aware column mapping so files exported from `EXPORT CSV`, 10-column LLM CSVs, and descriptions containing commas all import accurately with proper `Income` transaction typing.
- Fixed a local-timezone off-by-one-day bug (`new Date("YYYY-MM-DD")` UTC parsing and `DateInput` string parsing) that could save transactions one day earlier than selected.
- Automatically enabled newly added payment methods in the sidebar **Payment Methods** filter so new cards/methods appear immediately without manual filter toggling.

## [v2.3.7b] - 2026-11-15

### Added
- Added a **Bank Screenshot to BudgetStar CSV (LLM Prompt)** helper under **Serpilas AI & Model Context Protocol (MCP)** with 3-step instructions, copyable prompt tailored to the user's active categories and payment methods, and a quick **IMPORT CSV NOW** button.

### Changed
- Changed Personal Mode entry button and form labels from "Log expense" / "SAVE EXPENSE" to "Log transaction" / "SAVE TRANSACTION" since entries can be either income or expenses.
- Reorganized the **Settings** accordion into 5 clearer sections: **Display & Navigation**, **Features & Income**, **Categories, Accounts & People**, **Data, Import & Backups**, and **AI, Prompts & Beta**.

### Fixed
- Fixed **LOG INCOME** and **LOG TITHING** quick-action buttons on **Income & Cashflow** to toggle the entry form drawer cleanly via `toggleForm()`.

## [v2.3.6b] - 2026-11-15

### Added
- Added the 3-way **Personal Income Tracking Mode** selector (`Expenses Only (No Income)`, `Add Income Manually`, `Record Tithing`) directly inside the **Income & Cashflow** tab with quick **LOG INCOME** and **LOG TITHING** actions.

### Changed
- Removed the separate **Income & Baseline Settings** accordion section from Personal accounts so it only appears in Business Mode, keeping Personal income options in **Income & Cashflow** and **Feature Modules & Simplicity**.

## [v2.3.5b] - 2026-11-15

### Added
- Added a 3-way **Personal Income Tracking Mode** selector (`Expenses Only (None)`, `Add Income Manually`, `Record Tithing`) under **Settings → Income & Baseline Settings** so Personal Mode users can track expenses without income, log income manually, or infer income from tithing.

### Changed
- Automatically hid the **Income & Cashflow** and **Income & Tithing** navigation tabs when **Expenses Only (None)** is selected.

## [v2.3.4] - 2026-11-15

### Added
- Released **Tithing & Income Inference** to the public: toggleable switch in **Feature Modules & Simplicity** and **Income & Baseline Settings** (with configurable percentage, defaulting to `10%`), dedicated **Income & Tithing** navigation tab, 5-card KPI summary, Monthly Income vs. Spending bar chart, interactive Tithing & Income Planner, and automatic `'Tithing'` category provisioning.

### Changed
- Excluded `Tithing` and `Giving` transactions from the 3-month variable spending pacing baseline when Tithing & Income Inference is enabled.

### Fixed
- Filtered out offline sample/demo records (`is_sample: true` / `Sample demonstration record`) during automatic offline-to-cloud sign-up migration so previewing sample data never populates a brand-new cloud account.

## [v2.3.3] - 2026-11-15

### Changed
- Promoted the `v2.3.1b`–`v2.3.3b` beta suite (Business Workshop mode, True Envelope Department Budget Pools, Business Reserves & Savings, Income Allocation, inline New Product quick-creator, searchable creatable business dropdowns, toggleable SKUs, and employee reimbursement reconciliation) to the public `v2.3.3` stable release.

## [v2.3.3b] - 2026-11-13

### Added
- Added an Income Allocation selector on Business Mode sale transactions to choose between **Auto-Split Across Pools** (default percentage split) or **Custom: Direct to \<Pool\>** (routing 100% of that income directly into a single budget pool).
- Added an inline **New Product** quick-creator inside the transaction modal so you can create and immediately link a new inventory product while logging an expense or restock.
- Added searchable, creatable dropdowns (`+` button) for **Source Location / Origin**, **Location / Channel**, **To (Vendor / Payee)**, and **From (Account / Source)**, persisting new entries in settings for future reuse.

### Changed
- Overhauled **Department Budget Pools** to default to a **True Envelope** model (with a **True Envelope** vs. **Cash Snapshot** toggle): income adds to each pool by percentage or 100% direct routing, and expenses/disbursements deduct only from their own pool for both operating budgets and savings reserves.
- Updated the **Budget Pool Distribution** donut chart to plot **Live Balances ($)** by default with a toggle to **Target % Split**, and replaced the 4-way base mode switcher with live pool balances plus an optional collapsible **What-If Calculator**.
- Updated the transaction ledger and edit modal to display and preserve `Direct: <Pool>` vs. `Auto-Split (Pools)` allocation on business income records.
- Hid the **Customer / Client** field on non-sale business transactions (expenses, restocks, employee payouts, and transfers) so it only appears when logging sales.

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
