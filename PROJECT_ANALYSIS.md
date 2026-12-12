# SasyaVedha — Project Analysis

## 1. Main Purpose & Vision

**SasyaVedha** (*Smart Farming Assistant*) is a full-stack React + Flask agricultural decision-support platform designed to help both **individual farmers** and **multi-farm agricultural enterprises** make data-driven decisions across crop health, yield forecasting, irrigation, soil nutrition, and long-term climate adaptation.

---

## 2. How SasyaVedha Helps Farmers

The platform is structured around six core capabilities plus localization and offline resilience:

| Module | Intended Value to Farmers | Current Implementation |
|---|---|---|
| **Disease Detection** | Upload a leaf photo to identify crop diseases early and receive treatment, prevention, and product-use guidance. | `POST /api/detect-disease` uses a MobileNetV2 Keras classifier (`backend/disease_model.py`) paired with curated guidance in `backend/disease_data.py` (Tomato, Rice, Wheat, Maize, Cotton + Healthy). **Gap:** `backend/models/leaf_disease_mobilenetv2.keras` is not bundled; returns `503` until trained via `backend/train_disease_model.py`. |
| **Yield Prediction** | Forecast per-hectare and total crop yield compared against district averages using live weather. | `POST /api/predict-yield` combines live Open-Meteo weather (`backend/weather_service.py`) with a `RandomForestRegressor` (`backend/prediction_models.py`) for 7 crops (Rice, Wheat, Maize, Tomato, Cotton, Sugarcane, Soybean). **Gap:** Trained at startup on synthetic bootstrap data (`_training_rows()`), not real farm records. |
| **Smart Irrigation** | Schedule watering based on evapotranspiration, forecast rainfall, and field area to conserve water. | `POST /api/irrigation` uses live Open-Meteo `et0_fao_evapotranspiration` + 7-day rainfall with an `ExtraTreesRegressor` to output urgency (`HIGH`/`MEDIUM`/`LOW`), liters needed, and a 7-day schedule. **Gap:** Also trained on synthetic bootstrap data; soil moisture is not sensor-backed. |
| **Fertilizer Advisor** | Get NPK prescriptions, organic alternatives, and cost estimates from soil-test values. | `POST /api/fertilizer` is currently a **static stub** returning generic split-dose text and `total_cost_inr: 0`. |
| **Climate Simulation** | Model multi-decade climate impacts (+1°C to +4°C scenarios through 2100) and plan adaptation strategies. | Implemented **entirely in the browser** (`frontend/src/pages/ClimateSimulation.js`); no backend endpoint exists. |
| **Enterprise Management** | Manage multiple farms, fields, teams, inventory, analytics, and reports with role-based access. | Farm CRUD + overview (`GET/POST/PUT /api/enterprise/farms`, `/api/enterprise/overview`) and user RBAC (`owner`, `admin`, `manager`, `supervisor`, `user`) are SQLite-backed. Analytics, Team, Inventory, Reports, and Settings are **frontend-only** (`localStorage`). |

### Supporting Farmer-Focused Features
- **6-Language Localization (`frontend/src/context/translations.js`):** English (`en`), Hindi (`hi`), Marathi (`mr`), Tamil (`ta`), Telugu (`te`), and Kannada (`kn`).
- **Location & Season Context (`LocationContext.js`):** Tracks State, District, and cropping season (`Kharif`, `Rabi`, `Boro`, etc.).
- **Offline Dashboard Resilience (`Dashboard.js`):** Caches the last successful `/api/dashboard` response in `localStorage` so farmers in low-connectivity areas still see recent metrics.

---

## 3. Current Architecture & Tech Stack

- **Frontend (`frontend/`):** React 18 (`react-scripts` 5.0.1), Axios (`context/api.js`), Recharts 2.10, `react-icons`, `jspdf` + `html2canvas`. State is managed via React Context (`AuthContext`, `LanguageContext`, `LocationContext`, `UserContext`). No URL router is used; navigation switches an `activeTab` state in `App.js`.
- **Backend (`backend/`):** Python Flask + Flask-CORS (`app.py`), SQLite (`database.py` with PBKDF2 password hashing and 24-hour bearer token sessions), `scikit-learn` (`prediction_models.py`), `tensorflow` (`disease_model.py`), and `urllib`-based Open-Meteo client (`weather_service.py`).

---

## 4. Key Gaps & Technical Debt to Address in the Revamp

### Backend & Data Gaps
1. **Unwired API declarations:** `frontend/src/context/api.js` declares `/enterprise/analytics`, `/enterprise/team`, `/enterprise/inventory`, `/enterprise/reports`, and `/climate/*` endpoints that do not exist in `backend/farm_routes.py`.
2. **Hardcoded Dashboard:** `GET /api/dashboard` returns static sample fields, weather, and alerts instead of user farms and live Open-Meteo weather.
3. **Stubbed Fertilizer & Synthetic ML:** Fertilizer logic is a placeholder; Yield and Irrigation regressors are trained on synthetic data at module import.
4. **Missing CNN Weights:** `leaf_disease_mobilenetv2.keras` is absent, blocking out-of-the-box disease detection unless a fallback or trained weights are provided.

### Frontend & Visual Gaps (Why the UI Feels Lacking)
1. **Forced Brutalist Reset (`frontend/src/App.css`):** Line 150 applies `*, *::before, *::after { border-radius: 0 !important; }`, stripping all softness and modern card/button geometry.
2. **Flat Monochrome Dark Theme:** Surfaces (`#141414`, `#1d1d1d`, `#262626`) and buttons (`.btn-green` renders white-on-black, `.tag-*` badges all share the same gray background) flatten visual hierarchy and hide semantic meaning (healthy vs. alert vs. critical).
3. **Inconsistent Inline Styling:** Pages like `Dashboard.js` mix hardcoded slate tooltip colors (`#1E293B`) and inline gradients with CSS variables.
4. **Duplicated Navigation & Poor Defaults:** `Sidebar.js` and `EnterpriseSidebar.js` are separate components, and `App.js` defaults `isEnterpriseMode` to `true` even for standard `user` accounts.
5. **No URL Routing or Mobile Drawer:** Fixed `230px` sidebar with no responsive collapse makes field use on mobile/tablet screens cramped, and lack of `react-router-dom` breaks browser navigation.
