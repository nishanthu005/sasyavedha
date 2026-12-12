# SasyaVedha — Clean, Modern UI Revamp Implementation Plan

## 1. Design Direction & Visual System

Replace the current flat, zero-radius monochrome dark UI (`frontend/src/App.css`) with a **warm, high-clarity Precision Agriculture aesthetic** built for readability in both office and outdoor/field conditions.

### Core Design Principles
- **Theme Strategy:** Clean light-first surface hierarchy (warm alabaster `#F7F8F5` canvas, crisp `#FFFFFF` elevated cards, subtle `#E4E8E1` borders) with an optional dark theme toggle.
- **Typography:** `Plus Jakarta Sans` or `Inter` for UI & headings, `JetBrains Mono` / tabular numerals (`font-variant-numeric: tabular-nums`) for yields, moisture %, rainfall, and costs.
- **Geometry & Elevation:** Consistent radius tokens (`--radius-sm: 6px`, `--radius-md: 10px`, `--radius-lg: 14px`, `--radius-pill: 9999px`) and soft, restrained shadows (`0 1px 3px rgba(16, 24, 16, 0.06)`). Remove the global `border-radius: 0 !important` override.
- **Semantic Color Tokens:**
  - Primary Brand (Agronomic Green): `#1E6B43` (hover `#165233`, soft tint `#EAF4EE`)
  - Healthy / Optimal: `#16A34A` (`#DCFCE7` badge)
  - Warning / Medium Urgency: `#D97706` (`#FEF3C7` badge)
  - Critical / High Urgency: `#DC2626` (`#FEE2E2` badge)
  - Water / Weather Accent: `#0284C7` (`#E0F2FE` badge)

---

## 2. Information Architecture & Navigation Overhaul

1. **Unified Responsive App Shell:**
   - Merge `Sidebar.js` and `EnterpriseSidebar.js` into a single `AppShell` (`Sidebar` + `TopBar` + `MobileNav` drawer).
   - Add a **Top Header Bar** displaying: current page title, active **Location & Season pill** (clickable to open `LocationChanger`), **Language Switcher** (`en`, `hi`, `mr`, `ta`, `te`, `kn`), and user profile/role menu.
2. **Role-Aware Mode Defaulting:**
   - Default `user` role accounts to the **Farmer Workspace** (`Dashboard`); show the **Enterprise Workspace** switcher cleanly for `owner`/`admin`/`manager` roles or explicit opt-in.
3. **Client-Side Routing (`react-router-dom`):**
   - Replace `activeTab` state in `App.js` with proper routes (`/dashboard`, `/disease`, `/yield`, `/irrigation`, `/fertilizer`, `/climate`, `/enterprise/*`) so browser back/forward and deep links work.

---

## 3. Page-by-Page UI & Visualization Revamp

### A. Authentication (`Login.js`, `Signup.js`)
- Split-panel layout: left brand panel summarizing SasyaVedha's field intelligence + right clean card form with inline field validation, password visibility toggle, and clear role/demo info.

### B. Farmer Dashboard (`Dashboard.js`)
- **KPI Strip (4 Cards):** Farm Health Score, Predicted Yield, Water Saved %, Active Alerts — with clean trend deltas and semantic icons instead of neon-tinted gradients.
- **Live Weather & Field Strip:** 7-day weather forecast cards with precipitation/temperature icons and interactive **Field Cards** showing crop, growth stage, soil moisture progress bar, and inline crop-edit modal/popover.
- **Unified Recharts Theme:** Shared `ChartCard` wrapper and `ChartTooltip` component using design tokens, smooth area/bar gradients, and legible axis labels.

### C. Disease Detection (`DiseaseDetection.js` & `DiseaseAdvice.js`)
- **Two-Column Workflow:** Left panel for crop selector + drag-and-drop / camera-friendly leaf photo dropzone with instant preview; Right panel for diagnosis results.
- **Structured Diagnosis Card:** Confidence ring/meter, severity badge, pathogen & symptom summary, and tabbed guidance (**General & Organic Measures** | **Chemical Treatment** | **Recommended Products**).
- **Graceful Model State:** If the CNN weights are not yet trained (`503`), render a clear, non-breaking setup banner explaining how to run `train_disease_model.py`.

### D. Yield Prediction & Smart Irrigation (`YieldPrediction.js`, `Irrigation.js`)
- **Input-to-Insight Split:** Clean parameter form on the left; live weather badge, primary metric hero card, and Recharts visualizations (district comparison bar chart, feature importance horizontal bars, 7-day irrigation schedule pills) on the right.

### E. Fertilizer & Climate Simulation (`Fertilizer.js`, `ClimateSimulation.js`)
- **Fertilizer:** Visual N-P-K ratio bars, split-application timeline cards, and organic alternative callout.
- **Climate Simulation:** Scenario selector pills (`+1°C` to `+4°C`), time-horizon slider (`2030`–`2100`), multi-line yield/water projection chart, and adaptation checklist cards.

### F. Enterprise Suite (`EnterpriseOverview.js`, `FarmManagement.js`, `TeamManagement.js`, etc.)
- Clean, filterable data tables, farm portfolio cards with crop-distribution donut chart, and a subtle **"Local Workspace" indicator** on screens backed by `localStorage` until server persistence is added.

---

## 4. Phased Execution Roadmap

| Phase | Scope | Key Deliverables |
|---|---|---|
| **Phase 1: Foundation** | Design system & App Shell | Create `styles/tokens.css` & `styles/components.css`; remove `App.css` `!important` reset; install `react-router-dom`; build unified `AppShell`, `TopBar`, and responsive `Sidebar`. |
| **Phase 2: Core Farmer Views** | Auth + 5 Core Modules | Revamp `Login`, `Signup`, `Dashboard`, `DiseaseDetection` + `DiseaseAdvice`, `YieldPrediction`, `Irrigation`, and `Fertilizer` with shared `ChartCard`, `StatCard`, and `EmptyState` components. |
| **Phase 3: Climate & Enterprise** | Simulation + Multi-Farm UI | Revamp `ClimateSimulation` and Enterprise pages (`EnterpriseOverview`, `FarmManagement`, `AdvancedAnalytics`, `TeamManagement`, `InventoryManagement`, `ReportGeneration`, `EnterpriseSettings`). |
| **Phase 4: Polish & QA** | Responsiveness, i18n, Build | Verify all 6 languages (`en`, `hi`, `mr`, `ta`, `te`, `kn`) fit without layout overflow; test mobile/tablet breakpoints; run `npm run build` and verify against running Flask backend. |
