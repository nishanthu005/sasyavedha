# SasyaVedha — Complete Project Guide & Mentor Presentation Handbook

---

## 1. How to Portray SasyaVedha to Mentors (Presentation Guide)

### Elevator Pitch (30 Seconds)
> *"SasyaVedha is a full-stack precision agriculture platform that brings crop disease vision, live weather-backed yield forecasting, smart irrigation scheduling, soil nutrient planning, and climate impact modeling into one workspace — localized in six Indian languages, isolated per user, and built for both individual farmers and multi-farm agricultural enterprises."*

### Why This Project Stands Out
1. **End-to-End Decision Support, Not Isolated Scripts:** Instead of separate disconnected demos, every advisory module feeds into a **persistent, user-specific history log** and surfaces actionable alerts on the farmer's live dashboard.
2. **Real Live Weather + ML Integration:** Yield prediction and irrigation scheduling pull live 7-day weather and reference evapotranspiration ($\text{ET}_0$) from **Open-Meteo** (no paid API key required) rather than static mock numbers.
3. **3-Tier Role Architecture:** Mirrors real-world agricultural operations — **Independent Farmers** stay private and isolated, **Enterprise Owners** oversee their estates and assigned farmers, and **Super Admins / Developers** govern the whole platform.
4. **Farmer-First Accessibility:** Supports **6 Indian languages** (`English`, `हिंदी`, `मराठी`, `தமிழ்`, `తెలుగు`, `ಕನ್ನಡ`), location/season-aware defaults across 28 Indian states, and offline dashboard caching for low-connectivity rural areas.

### Recommended 5-Minute Live Demo Flow
1. **Start Logged Out on `/` (Landing Page):**
   - Show the 6-language switcher translating the entire page live (e.g., English → हिंदी → English).
   - Scroll through the sticky-title feature timeline explaining the 6 modules.
2. **Demo a Managed Farmer (`ramesh@sasyavedha.com` / `Farmer@123`):**
   - Show that Ramesh lands directly on `/dashboard` with **only Farmer tools** (no Enterprise switcher or access to other farmers' data).
   - Point out his own fields (`Riverbend Paddy`, `Greenhouse Plot A`), live Open-Meteo weather chart, Yield Trend vs. District Benchmark, and actionable Smart Alerts (`Check Irrigation`).
   - Open **Yield Prediction**, **Smart Irrigation**, or **Fertilizer Advisor**, run a calculation, and show the **Saved Run Logs** table (clicking **View** restores any previous run).
   - Open the **Location Selector** from the top bar to switch State, District, Season, and Default Crop.
3. **Demo an Enterprise Owner (`sahyadri@sasyavedha.com` / `Owner@123`):**
   - Show that Sahyadri lands directly in **SasyaVedha Pro** (`Farm Overview` + crop area distribution).
   - Open **Farm Management** (`Sahyadri North Estate`, `Western Ghats Nursery`) and **Inventory & Resources**.
   - Open **Farmers & Team** (`Team Management`): show that Sahyadri sees **only** its assigned farmers (`ramesh_farmer`, `priya_farmer`) — not other enterprises' farmers — and click **Fields** on `ramesh_farmer` to inspect his field health live.
4. **Demo a Super Admin (`admin@sasyavedha.com` / `Admin@123`):**
   - Point out the exclusive **Farmer | Enterprise** switcher in the top bar (visible **only** to `admin`).
   - Open **System Users & Access** to show platform-wide governance across admins, enterprise owners, and farmers.

### Anticipated Mentor Questions & Answers
- **Q: Is the disease detection model running live?**
  *A: The inference pipeline (`MobileNetV2`) and curated treatment database are integrated end-to-end. Because `.keras` model weights are too large for Git, we provide a ready-to-run Google Colab GPU notebook (`colab/SasyaVedha_Colab_Training.ipynb`) that trains on PlantVillage and exports `leaf_disease_mobilenetv2.keras` + `leaf_disease_classes.json` directly into `backend/models/`.*
- **Q: Where does the weather data come from?**
  *A: Live geocoding and 7-day forecast + $\text{ET}_0$ evapotranspiration come from Open-Meteo in real time, with a graceful regional baseline fallback if the server is offline.*
- **Q: How do you prevent farmers from seeing other farmers' data?**
  *A: Every field, run log, farm, and inventory record is scoped to its owner's account, and role checks ensure farmers cannot access Enterprise or other users' endpoints, while Enterprise Owners can inspect only farmers explicitly linked to their enterprise.*

---

## 2. User-Level Architecture & Flows

### High-Level Platform Flow

```mermaid
flowchart LR
    U["User (Browser SPA)"] -->|"1. Opens /"| LP["6-Language Landing Page"]
    LP -->|"Sign Up / Login"| AUTH["Session Authentication"]
    AUTH -->|"Role = user"| FW["Farmer Workspace (/dashboard)"]
    AUTH -->|"Role = owner / manager"| EW["Enterprise Workspace"]
    AUTH -->|"Role = admin"| SW["Admin Switcher (Farmer + Enterprise)"]

    FW --> MODS["6 Core Modules (Disease, Yield, Irrigation, Fertilizer, Climate, Fields)"]
    MODS -->|"Live Forecast & ET0"| OM["Open-Meteo Weather API"]
    MODS -->|"Persisted Runs & Fields"| STORE["User-Scoped Workspace Storage"]
    EW -->|"Manages Linked Farmers"| FW
```

### 3-Tier Role & Isolation Model

```mermaid
flowchart TD
    ADMIN["Super Admin / Developer (admin)"] -->|"Full Platform Access"| ALL["All Users, Roles, Enterprises & Both Workspaces"]
    OWNER["Enterprise Owner (owner)"] -->|"Owns & Manages"| ENT["Farms, Inventory, Analytics, Reports, API Keys"]
    OWNER -->|"Oversees Linked Team"| F1["Assigned Farmer A (ramesh_farmer)"]
    OWNER -->|"Oversees Linked Team"| F2["Assigned Farmer B (priya_farmer)"]
    F1 -.->|"Isolated (No Cross-Farmer Access)"| F2
    SOLO["Independent Farmer (kiran_solo)"] -->|"Own Fields & Logs Only"| PRIV["Private Farmer Workspace"]
```

### Authentication & Route Guard Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant App as "React App"
    participant Auth as "Auth API"

    User->>App: Visits / , /login , or /signup
    alt Already Signed In
        App->>Auth: Verify Bearer Session Token
        Auth-->>App: Valid User + Role
        App-->>User: Redirects straight to /dashboard (Public pages hidden)
    else Not Signed In
        App-->>User: Shows Landing / Login / Signup
        User->>App: Submits Credentials
        App->>Auth: POST /api/auth/login
        Auth-->>App: Session Token + Role
        App-->>User: Loads Role-Appropriate Workspace
    end
```

---

## 3. Detailed User-Level Module Guide

### 3.1 Landing Page & Localization
- **Purpose:** Introduces SasyaVedha cleanly before sign-in with zero clutter.
- **6-Language Support:** Users can switch anytime between **English (`en`)**, **Hindi (`hi`)**, **Marathi (`mr`)**, **Tamil (`ta`)**, **Telugu (`te`)**, and **Kannada (`kn`)** using the header dropdown.
- **Timeline Overview:** Sticky left title with a scrolling 6-step overview of every farming tool.

### 3.2 Farm Dashboard (`/dashboard`)
- **Personalized Farm Overview:** Fresh accounts start completely clean (`0` fields, `--` KPIs, `0` alerts) so no user ever sees placeholder metrics from another account.
- **Field Management:** Farmers can add their own plots (Name, Crop, Area in hectares, Soil Moisture %, Growth Stage), edit a field's crop inline, delete fields, or opt in to sample fields.
- **Visual Insights:**
  - **Yield Sparkline Card:** Shows predicted yield (t/ha) against the district average benchmark with `3D` / `6D` toggles and interactive tooltips.
  - **Tonal KPI Tiles:** Crop Health Score, Water Saved %, and Active Alerts.
  - **Weekly Weather Chart:** 7-day temperature and rainfall bars powered by live Open-Meteo data.
  - **Actionable Smart Alerts:** Automatically highlights low soil moisture (`< 45%`), heavy rain forecasts, or recent module runs with one-click buttons (e.g., **Check Irrigation**) that jump directly to the relevant module.

### 3.3 Crop Disease Detection
- **Workflow:** Select crop (`Tomato`, `Rice`, `Wheat`, `Maize`, `Cotton`) → upload or drag-and-drop a clear leaf photograph → run MobileNetV2 CNN inspection.
- **Output:** Displays predicted disease, scientific pathogen name, confidence meter, severity badge, and structured tabs:
  1. **Symptoms:** Overview and visual symptoms to confirm locally.
  2. **Treatment:** Non-chemical prevention/organic measures and chemical guidance.
  3. **Products:** Specific product types and safe application notes.
- **Logs:** Every scan is recorded in **Disease Detection Logs** so farmers can revisit past diagnoses.

### 3.4 Yield Prediction
- **Workflow:** Choose crop, farm location (auto-filled from top bar), and field area (hectares).
- **Output:** Predicts yield per hectare (t/ha), total production (tons), estimated revenue, % difference vs. district average, a 6-step trend area chart, and a horizontal **Feature Importance** bar chart showing how weather and crop factors drove the estimate.
- **Logs:** Every forecast is saved to **Yield Prediction Logs** with one-click **View** restoration.

### 3.5 Smart Irrigation
- **Workflow:** Choose crop, location, and field area.
- **Output:** Combines crop water demand with live Open-Meteo evapotranspiration ($\text{ET}_0$) and 7-day rainfall forecasts to show:
  - **Urgency (`HIGH` / `MEDIUM` / `LOW`)** and recommended timing.
  - **Water Needed (Liters)** and **Daily $\text{ET}_0$ (mm)**.
  - **7-Day Rainfall & Temperature Chart** + **7-Day Daily Schedule** (`Irrigate`, `Skip`, or forecasted `Rain mm`).
- **Logs:** Saved in **Smart Irrigation Logs**.

### 3.6 Fertilizer Advisor
- **Workflow:** Enter soil test values (`Nitrogen`, `Phosphorus`, `Potassium`, `Soil pH`, `Area`).
- **Output:**
  - **Soil N-P-K vs. Target Bar Chart** visually highlighting nutrient deficits.
  - **Visual Soil pH Scale** showing acidic, optimal (`5.8–7.8`), or alkaline status.
  - **Prescription & Cost:** Calculates Urea, DAP, and MOP quantities, split application schedule (`50% basal / 25% vegetative / 25% flowering`), organic FYM/vermicompost alternative, and estimated cost in INR.
- **Logs:** Saved in **Fertilizer Advisor Logs** (restores both inputs and results on click).

### 3.7 Climate Change Impact Simulation
- **Workflow:** Select crop, climate scenario (`Optimistic +1°C`, `Moderate +2°C`, `Pessimistic +3°C`, `Extreme +4°C`, or `Custom` sliders), and target horizon (`2030`–`2100`).
- **Output:** Multi-year projection curves (yield, irrigation demand, crop suitability), environmental change area chart, multi-factor radar analysis, and priority-ranked adaptation strategies.
- **Logs:** Clicking **Run Simulation** saves the scenario run to **Climate Simulation Logs**.

### 3.8 Enterprise Operations (Owners & Admins)
- **Farm Overview & Management:** Portfolio totals (total farms, total fields, total hectares), crop-area distribution donut chart, and add/edit farm workflows.
- **Farmers & Team Management:** Enterprise Owners add and manage their assigned farmers/employees and inspect any farmer's field list and moisture status in one click. Super Admins manage all users across the entire system.
- **Inventory, Analytics, Reports, API Keys & Settings:** Track stock levels (`In Stock`, `Low Stock`, `Out of Stock`), compare cross-farm performance and operational costs, generate downloadable PDF/Excel/JSON reports, store integration keys, and configure organization preferences.

---

## 4. Setup, Seed Accounts & Colab Training

### Local Quick Start
1. **Backend:** `cd backend && pip install -r requirements.txt && python app.py` (runs at `http://localhost:5000`).
2. **Seed Mock Users (Optional for Demo):** `python backend/seed_mock_users.py`
3. **Frontend:** `cd frontend && npm install && npm start` (runs at `http://localhost:3000`).

### Seeded Demo Credentials
- **Super Admin / Developer:** `admin@sasyavedha.com` / `Admin@123` (or `dev@sasyavedha.com` / `Dev@123`)
- **Enterprise Owners:** `sahyadri@sasyavedha.com` / `Owner@123`, `greenvalley@sasyavedha.com` / `Owner@123`
- **Enterprise Farmers:** `ramesh@sasyavedha.com` / `Farmer@123`, `priya@sasyavedha.com` / `Farmer@123`, `suresh@sasyavedha.com` / `Farmer@123`
- **Independent Farmer:** `kiran@sasyavedha.com` / `Farmer@123`

### Google Colab Disease Model Training
Use [`colab/SasyaVedha_Colab_Training.ipynb`](colab/SasyaVedha_Colab_Training.ipynb) on a free Colab **T4 GPU** runtime to download PlantVillage, organize `<Crop>__<Disease>` classes, train MobileNetV2, and export `leaf_disease_mobilenetv2.keras` + `leaf_disease_classes.json` into `backend/models/`.
