# SasyaVedha Features and API Guide

All API URLs are relative to the Flask server and return JSON. Except for health and authentication, requests need `Authorization: Bearer <session token>`.

---

## Authentication

### `POST /api/auth/signup`
Creates an account and immediately signs the user in.

**Input:**
```json
{
  "username": "string (min 3 chars)",
  "email": "string (valid email)",
  "password": "string (min 6 chars)",
  "account_type": "farmer | enterprise (default: farmer)",
  "organization": "string (optional, for enterprise)"
}
```

**Output:** `success`, safe `user` details, and `session_token`.

**Errors:** 400 (validation), 409 (email/username exists).

**Example:**
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"username":"Asha","email":"asha@example.com","password":"secret1"}'
```

### `POST /api/auth/login`
Signs in using `email` (or `username`) and `password`.

**Input:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Output:** Same shape as signup.

**Errors:** 401 (missing/incorrect credentials).

### `POST /api/auth/logout` and `GET /api/auth/verify`
- **Logout** ends the current session (deletes server-side token).
- **Verify** checks whether a stored token is still valid and returns the current user.

`AuthContext` uses these endpoints; an invalid token returns 401 and clears local storage.

---

## User Management (Owner/Admin Only)

### `GET /api/auth/users`
Lists all users (admin) or managed users (owner).

**Response:**
```json
{
  "success": true,
  "users": [
    {
      "id": "...",
      "username": "...",
      "email": "...",
      "role": "user|owner|admin|manager|supervisor",
      "is_active": true,
      "managed_by": "...",
      "organization": "...",
      "created_at": "...",
      "last_login": "...",
      "field_count": 0,
      "total_area": 0
    }
  ]
}
```

### `POST /api/auth/users`
Adds a team member.

**Input:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string",
  "role": "user|manager|supervisor (owner cannot create owner/admin)",
  "managed_by": "user_id (for admin)",
  "organization": "string"
}
```

**Rules:**
- Owners can only add `user` (farmer) or `staff` (manager/supervisor) accounts
- Owners can only manage farmers assigned to their enterprise

### `GET /api/auth/users/<user_id>/fields`
Returns a managed user's fields and recent advisory activity.

### `PUT /api/auth/users/<user_id>`
Updates a user's role and/or active status.

**Input:**
```json
{
  "role": "user|manager|supervisor",
  "is_active": true|false
}
```

---

## Core Farming Advisory APIs

### `POST /api/detect-disease`
**Used by:** DiseaseDetection page

**Input:**
```json
{
  "crop": "Tomato|Potato|Pepper|Rice|Wheat|Maize|Cotton",
  "image": "base64_string"
}
```

**Output:**
```json
{
  "success": true,
  "crop": "Tomato",
  "disease": "Early Blight",
  "pathogen": "Alternaria solani",
  "confidence": 89.3,
  "severity": "Medium",
  "description": "A fungal leaf disease...",
  "general_measures": "Remove affected leaves...",
  "chemical_treatment": "Use a protectant fungicide...",
  "products": [
    {"name": "Mancozeb", "type": "Fungicide", "use": "Spray when first spots appear..."},
    {"name": "Copper fungicide", "type": "Fungicide", "use": "Alternative protectant..."}
  ],
  "organic_treatment": "...",
  "prevention": "...",
  "model_info": "MobileNetV2 transfer-learning CNN...",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Notes:**
- Uses trained MobileNetV2 CNN (PlantVillage classes)
- Crops filtered to model-supported classes
- Confidence normalized over permitted classes
- Results recorded in advisory history

**Errors:** 400 (no image), 422 (crop not supported), 503 (model not installed)

### `POST /api/predict-yield`
**Used by:** YieldPrediction page

**Input:**
```json
{
  "crop": "Rice|Wheat|Maize|Tomato|Cotton|Sugarcane|Soybean",
  "area": 2.5,
  "location": "Pune, Maharashtra"
}
```

**Output:**
```json
{
  "success": true,
  "crop": "Rice",
  "predicted_yield_per_ha": 4.85,
  "total_yield": 12.12,
  "area": 2.5,
  "district_average": 4.0,
  "vs_district_pct": 21.3,
  "feature_importance": {
    "Crop": 38.2,
    "Temperature": 24.1,
    "Humidity": 12.5,
    "Forecast rainfall": 14.8,
    "Evapotranspiration": 5.2,
    "Wind speed": 5.2
  },
  "weather": { ... },
  "model_info": "Random Forest regression using crop and live Open-Meteo weather features.",
  "monthly_trend": [
    {"month": "Jan", "yield": 4.56},
    {"month": "Feb", "yield": 4.65}
  ]
}
```

**Notes:**
- Fetches live weather for location via Open-Meteo
- Random Forest model trained on synthetic bootstrap data
- Feature importance from `feature_importances_`

### `POST /api/irrigation`
**Used by:** Irrigation page

**Input:**
```json
{
  "crop": "Rice",
  "field_area": 2.5,
  "location": "Pune, Maharashtra"
}
```

**Output:**
```json
{
  "success": true,
  "status": "Irrigation recommended",
  "urgency": "HIGH|MEDIUM|LOW",
  "water_needed_liters": 125000.0,
  "recommended_time": "Irrigate early morning today",
  "moisture_status": "Weather-based water balance",
  "soil_moisture": 0,
  "evapotranspiration_mm": 4.2,
  "optimal_range": "Weather-based",
  "weekly_schedule": [
    {"date": "2024-01-15", "temp": 29, "rain": 0, "irrigate": true},
    {"date": "2024-01-16", "temp": 30, "rain": 4, "irrigate": false}
  ],
  "weather": { ... },
  "water_saving_tip": "Use the forecast schedule...",
  "model_info": "Extra Trees regression using crop and live Open-Meteo weather features."
}
```

**Notes:**
- Uses Extra Trees model for daily net irrigation need (mm)
- Weekly total adjusted for forecast rainfall (45% effectiveness)
- Urgency: HIGH (>22mm), MEDIUM (>8mm), LOW (≤8mm)

### `POST /api/fertilizer`
**Used by:** Fertilizer page

**Input:**
```json
{
  "crop": "Rice",
  "area": 2.5,
  "nitrogen": 80,
  "phosphorus": 35,
  "potassium": 45,
  "ph": 6.5
}
```

**Output:**
```json
{
  "success": true,
  "crop": "Rice",
  "inputs": {"nitrogen": 80, "phosphorus": 35, "potassium": 45, "ph": 6.5, "area": 2.5},
  "recommendations": [
    "Urea: 32.6 kg total for 2.5 ha",
    "DAP: 13.0 kg total for 2.5 ha",
    "MOP: 14.6 kg total for 2.5 ha"
  ],
  "prescription": {
    "nitrogen": "60 kg/ha gap → ~32.6 kg Urea (split 3 doses)",
    "phosphorus": "25 kg/ha gap → ~13.0 kg DAP at basal stage",
    "potassium": "35 kg/ha gap → ~14.6 kg MOP at flowering/tillering",
    "soil_pH": "Soil pH is in the optimal 5.8–7.8 window."
  },
  "organic_option": "Incorporate 2–4 t/ha well-rotted FYM or vermicompost before sowing.",
  "application_schedule": "50% basal at planting, 25% active vegetative, 25% panicle/flowering.",
  "total_cost_inr": 2847
}
```

**Notes:**
- Crop-specific NPK targets (Rice: 140-60-80, Wheat: 130-60-60, etc.)
- Fertilizer calculations: Urea (46% N), DAP (46% P2O5), MOP (60% K2O)
- Cost estimates: Urea ₹6.5/kg, DAP ₹27/kg, MOP ₹34/kg
- pH guidance: <5.8 lime, >7.8 gypsum/compost

### `GET /api/dashboard`
**Used by:** Dashboard page

**Query Params:** `location` (default: "Bengaluru, Karnataka"), `default_crop` (default: "Rice")

**Output:**
```json
{
  "success": true,
  "farm_stats": {
    "health_score": 78,
    "predicted_yield": 4.85,
    "district_benchmark": 4.0,
    "water_saved_pct": 22,
    "active_alerts": 2,
    "total_area": 6.6,
    "field_count": 3
  },
  "weather": [
    {"day": "Mon", "temp": 29, "rain": 4},
    {"day": "Tue", "temp": 30, "rain": 0}
  ],
  "weather_source": "Open-Meteo Live",
  "weather_location": "Pune, Maharashtra, India",
  "alerts": [
    {
      "severity": "high",
      "category": "Irrigation",
      "field_id": "...",
      "field_name": "South Polyhouse",
      "message": "South Polyhouse (Tomato) soil moisture is 41%. Schedule irrigation.",
      "time": "Live field check",
      "action_tab": "irrigation",
      "action_label": "Check Irrigation"
    }
  ],
  "yield_trend": [
    {"month": "Jan", "yield": 4.56, "benchmark": 4.0}
  ],
  "recent_activity": [
    {
      "id": "...",
      "module": "yield",
      "crop": "Rice",
      "summary": "4.85 t/ha (12.12 t total)",
      "payload": {...},
      "created_at": "2024-01-15T10:30:00.000Z"
    }
  ],
  "fields": [
    {
      "id": "...",
      "name": "North Paddy Plot",
      "crop": "Rice",
      "area": 2.4,
      "health": "Good",
      "stage": "Tillering",
      "soil_moisture": 62,
      "updated_at": "..."
    }
  ],
  "selected_field": null
}
```

**Notes:**
- Health score: 45-99 based on avg moisture + health ratio
- Water saved %: derived from rainfall offset vs irrigation need
- Alerts: low moisture (<45%), poor health, heavy rain forecast, recent activity
- Caches in browser localStorage for offline display

### `GET /api/health`
No login needed. Returns `{"success":true,"status":"healthy"}`.

---

## Field Management APIs

### `POST /api/fields`
Creates a user field.

**Input:**
```json
{
  "name": "North Plot",
  "crop": "Rice",
  "area": 2.5,
  "stage": "Vegetative",
  "soil_moisture": 55
}
```

### `POST /api/fields/sample`
Seeds 3 sample fields for the user (if none exist).

### `DELETE /api/fields/<field_id>`
Deletes a field owned by the user.

### `PUT /api/fields/<field_id>/crop`
Updates a field's crop type.

**Input:** `{"crop": "Wheat"}`

### `GET /api/dashboard/field/<field_id>`
Returns dashboard scoped to a single field.

---

## Advisory History APIs

### `GET /api/history`
Lists recent advisory records.

**Query Params:** `module` (disease|yield|irrigation|fertilizer|climate), `limit` (1-50, default 25)

### `POST /api/history`
Creates a manual history entry.

**Input:**
```json
{
  "module": "climate",
  "crop": "Rice",
  "summary": "Moderate (+2°C) · 2050 · Yield 3.8 t/ha (-15%)",
  "payload": { ... }
}
```

### `DELETE /api/history/<record_id>`
Deletes a history entry owned by the user.

---

## Enterprise APIs

All enterprise endpoints require appropriate role (see architecture for role matrix).

### Portfolio Overview
**`GET /api/enterprise/overview`**
Returns farm totals, crop distribution, last updated.

### Farm Management
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/enterprise/farms` | List all farms | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/farms` | Create farm | Owner/Admin/Manager |
| PUT | `/api/enterprise/farms/<id>` | Update farm | Owner/Admin/Manager |

**Farm Payload:**
```json
{
  "name": "Green Valley Estate",
  "location": "Nashik, Maharashtra",
  "area": 12.5,
  "fields": 4,
  "crops": ["Rice", "Tomato", "Wheat"],
  "status": "Active|Maintenance|Inactive"
}
```

### Advanced Analytics
**`GET /api/enterprise/analytics`**
Returns:
- `yieldTrend`: Monthly multi-crop (rice, wheat, cotton, tomato)
- `resourceEfficiency`: Current/target/benchmark for Water, Inventory, Fields, Farms Active
- `farmPerformance`: Per-farm yield, efficiency, sustainability, profitability
- `costAnalysis`: Monthly stacked area (seeds, fertilizer, labor, water)

**Query Params:** `timeRange` (3months|6months|1year)

### Team Management
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/enterprise/team` | List team members | Owner/Admin |
| POST | `/api/enterprise/team/invite` | Invite member | Owner/Admin |
| PUT | `/api/enterprise/team/<id>/role` | Update role | Owner/Admin |

### Inventory Management
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/enterprise/inventory` | List items | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/inventory` | Create item | Owner/Admin/Manager |
| PUT | `/api/enterprise/inventory/<id>` | Update item | Owner/Admin/Manager |
| DELETE | `/api/enterprise/inventory/<id>` | Delete item | Owner/Admin/Manager |

**Item Payload:**
```json
{
  "name": "Urea 46%",
  "category": "Fertilizers",
  "quantity": 500,
  "unit": "kg",
  "status": "In Stock|Low Stock|Out of Stock"
}
```

### API Key Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/enterprise/keys` | List keys |
| POST | `/api/enterprise/keys` | Create key |
| PUT | `/api/enterprise/keys/<id>` | Update key |
| DELETE | `/api/enterprise/keys/<id>` | Delete key |

**Key Payload:**
```json
{
  "name": "Weather API",
  "key": "abc123",
  "service": "weather",
  "isActive": true
}
```

### Enterprise Settings
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/enterprise/settings` | Get settings | Owner/Admin |
| PUT | `/api/enterprise/settings` | Save settings | Owner/Admin |

**Settings Object:**
```json
{
  "companyName": "SasyaVedha Farms",
  "email": "admin@sasyavedha.com",
  "phone": "+91 98765 43210",
  "address": "Pune, Maharashtra, India",
  "timezone": "Asia/Kolkata",
  "currency": "INR",
  "notifications": {"email": true, "sms": false, "push": true},
  "security": {"twoFactorAuth": false, "sessionTimeout": "24h", "passwordPolicy": "strong"}
}
```

### Reports
| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/enterprise/reports` | List reports | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/reports/generate` | Generate report | Owner/Admin/Manager |

**Generate Payload:**
```json
{
  "farmId": "...",
  "farmName": "Green Valley Estate",
  "reportType": "comprehensive|yield|irrigation|inventory",
  "reportName": "Q1 2024 Report",
  "...": "additional payload data"
}
```

---

## Climate Simulation APIs

> **Note:** Current implementation runs climate simulation entirely client-side in `ClimateSimulation.js`. These API endpoints are defined in the frontend `api.js` for future backend integration.

### `POST /api/climate/simulation`
Run climate impact simulation.

**Input:**
```json
{
  "crop": "Rice",
  "scenario": "moderate",
  "timeHorizon": "2050",
  "customParameters": {"temperature": 2, "rainfall": -10, "co2": 100}
}
```

### `GET /api/climate/scenarios`
Returns available climate scenarios.

### `GET /api/climate/impact`
Get impact data for crop/scenario/horizon.

### `POST /api/climate/adaptation`
Get adaptation recommendations based on impact data.

### `GET /api/climate/historical`
Get historical climate data for location.

---

## Frontend-Only Features

### Climate Simulation (`ClimateSimulation.js`)
- **Runs entirely in browser** — no backend dependency
- **Models:** Temperature impact, rainfall impact, CO₂ fertilization, irrigation need, suitability score
- **Scenarios:** Optimistic (+1°C), Moderate (+2°C), Pessimistic (+3°C), Extreme (+4°C), Custom
- **Crops:** Rice, Wheat, Maize, Cotton, Tomato, Sugarcane
- **Horizons:** 2030, 2040, 2050, 2070, 2100
- **Outputs:** Yearly projections chart, impact comparison cards, environmental factors, radar chart, adaptation recommendations
- **Persistence:** Save to advisory history via `saveModuleHistory` (backend `/api/history`)

### Farm/Team/Inventory/Settings/Reports Pages
- Currently save workspace data in browser localStorage
- Advanced Analytics shows local data summary
- Export Report downloads current view as JSON
- These features do not rely on server endpoints yet; clearing browser storage removes demo data

### Dashboard Offline Cache
- Last successful `/api/dashboard` response cached in localStorage per user
- Shows cached data immediately on load, then refreshes from server

---

## Error Response Format

All error responses follow:
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

**Common HTTP Status Codes:**
- 200: Success
- 201: Created
- 400: Bad Request (validation error)
- 401: Unauthorized (invalid/expired token)
- 403: Forbidden (insufficient role)
- 404: Not Found
- 409: Conflict (duplicate)
- 422: Unprocessable Entity (crop not supported)
- 500: Server Error
- 502: Bad Gateway (weather service unavailable)
- 503: Service Unavailable (model not installed)

---

## Rate Limits & Constraints

- **Session lifetime:** 24 hours
- **History limit:** 50 records per request
- **File upload:** Base64 encoded images (client handles compression)
- **Weather API:** Open-Meteo free tier (no key, reasonable limits)
- **Database:** SQLite file locking (single writer); PostgreSQL for production concurrency