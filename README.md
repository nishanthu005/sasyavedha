# 🌱 SasyaVedha — Smart Farming Assistant
### Final Year AI Project | React + Flask + Machine Learning

---

## Local Administrator

The backend seeds a local management account on first startup:

- Email: `admin@sasyavedha.com`
- Password: `Admin@123`

Set `SASYAVEDHA_ADMIN_PASSWORD` before starting the backend to replace this development default. New sign-ups always receive the `user` role. Administrators can assign any role; owners can manage non-privileged team accounts, and both owners and administrators can access Enterprise Settings.

## 📌 Project Overview

SasyaVedha is an intelligent platform that helps farmers make data-driven decisions using Artificial Intelligence. It combines Computer Vision, Machine Learning, and IoT sensor integration to provide real-time farming recommendations.

**🆕 NEW FEATURES:** Enterprise-level multi-farm management and Climate Change Impact Simulation for sustainable agriculture planning.

---

## 🎯 Modules

| Module | Technology | Purpose |
|--------|-----------|---------|
| 🔬 Disease Detection | CNN (MobileNetV2 Transfer Learning), PlantVillage | Leaf image analysis → disease identification with treatment guidance |
| 📊 Yield Prediction | Random Forest + Gradient Boosting + Live Weather | Forecast crop yield from soil/weather data with feature importance |
| 💧 Smart Irrigation | Extra Trees Regression + Weather API | Optimal irrigation scheduling based on ET0 and forecast |
| 🧪 Fertilizer Advisor | Rule-based + NPK Analysis + Live Weather | Soil-based fertilizer recommendations with cost estimation |
| 🌍 **Climate Simulation** | IPCC AR6 Models + ML in Browser | Climate change impact analysis & adaptation planning |
| 🏢 **Enterprise Management** | React + Role-based Access + SQLite | Multi-farm operations, team collaboration & analytics |

---

## 🌍 Climate Change Impact Simulation (NEW!)

### 🧠 Research Concept
Recent agriculture research focuses on climate-resilient farming, where AI systems simulate environmental changes to support long-term planning.

### 🔬 Features Implemented
- **Multi-Scenario Analysis**: Optimistic (+1°C), Moderate (+2°C), Pessimistic (+3°C), Extreme (+4°C) + Custom parameters
- **Crop-Specific Modeling**: Rice, Wheat, Maize, Cotton, Tomato, Sugarcane
- **Time Horizon Projections**: 2030, 2040, 2050, 2070, 2100
- **Impact Assessment**: Yield changes, irrigation needs, crop suitability scores
- **Adaptation Recommendations**: AI-powered climate resilience strategies (resilient varieties, drip irrigation, crop rotation, precision agriculture)
- **Scientific Methodology Display**: IPCC AR6 climate models, ML impact algorithms, uncertainty ranges

### 📊 Scientific Methodology
- **Climate Models**: Based on IPCC AR6 scenarios with regional downscaling
- **Impact Algorithms**: ML models trained on historical climate-yield relationships (1960-2020)
- **Uncertainty Range**: ±15% for yield projections, ±10% for irrigation needs

---

## 🏢 Enterprise Features (NEW!)

### 🎯 Multi-Farm Management
- **Farm Portfolio**: Manage unlimited farms and fields with location, area, crops, and status
- **Performance Analytics**: Cross-farm comparison and insights with yield, efficiency, sustainability, profitability
- **Resource Planning**: Centralized resource allocation and inventory management
- **Team Collaboration**: Role-based access control (Owner, Admin, Manager, Supervisor, User)

### 📈 Advanced Analytics
- **Yield Trends**: Multi-crop performance tracking over time (Rice, Wheat, Cotton, Tomato)
- **Resource Efficiency**: Water, inventory, fields, and farm activity benchmarking
- **Cost Analysis**: Operational expense tracking (seeds, fertilizer, labor, water)
- **Farm Performance Radar**: Multi-dimensional comparison (efficiency, sustainability, yield, profitability)

### 👥 User Management System
- **Role-Based Permissions**: Different access levels for team members
- **Enterprise Security**: Secure authentication and authorization with session tokens
- **Subscription Management**: Flexible licensing for different scales
- **API Key Management**: Configure external service keys (weather, etc.)

---

## ⚙ Tech Stack

```
Frontend:  React 18, Recharts, Axios, React Icons, Enterprise UI Components
Backend:   Python Flask, Flask-CORS, SQLite (development), PostgreSQL-ready
ML/AI:     scikit-learn, NumPy, Pandas, TensorFlow/Keras (MobileNetV2 CNN)
Climate:   IPCC AR6 Models, Climate Impact Algorithms (client-side)
Database:  SQLite (dev) / PostgreSQL (production) with migrations
IoT:       MQTT / Arduino / Raspberry Pi (production ready)
Enterprise: Role-based Access, Multi-tenancy, Analytics, Inventory, Reports
Weather:   Open-Meteo API (free, no key required for basic use)
i18n:      Multi-language support (English, Hindi, Marathi, Tamil, Telugu, Kannada)
```

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- Python 3.9+ 
- Node.js 18+
- npm or yarn

### Step 1 — Clone / Extract the project
```bash
cd sasyavedha
```

### Step 2 — Start the Backend (Flask API)
```bash
cd backend
pip install -r requirements.txt
python app.py
```
✅ Backend running at: http://localhost:5000

Test it:
```bash
curl http://localhost:5000/api/health
```

### Step 3 — Start the Frontend (React)
```bash
cd frontend
npm install
npm start
```
✅ Frontend running at: http://localhost:3000

---

## 📡 API Endpoints

### Core APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/health` | Health check | No |
| GET | `/api/dashboard` | Dashboard stats, alerts, weather, yield trend | Yes |
| POST | `/api/detect-disease` | Crop disease detection via CNN | Yes |
| POST | `/api/predict-yield` | Yield prediction with weather data | Yes |
| POST | `/api/irrigation` | Irrigation recommendation | Yes |
| POST | `/api/fertilizer` | Fertilizer recommendation | Yes |

### 🌍 Climate Simulation APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/climate/simulation` | Run climate impact simulation | Yes |
| GET | `/api/climate/scenarios` | Get available climate scenarios | Yes |
| GET | `/api/climate/impact` | Get climate impact data | Yes |
| POST | `/api/climate/adaptation` | Get adaptation recommendations | Yes |
| GET | `/api/climate/historical` | Get historical climate data | Yes |

### 🏢 Enterprise APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/enterprise/overview` | Enterprise dashboard data | Owner/Admin/Manager/Supervisor |
| GET | `/api/enterprise/farms` | Get all farms | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/farms` | Create new farm | Owner/Admin/Manager |
| PUT | `/api/enterprise/farms/:id` | Update farm details | Owner/Admin/Manager |
| GET | `/api/enterprise/analytics` | Advanced analytics | Owner/Admin/Manager/Supervisor |
| GET | `/api/enterprise/team` | Get team members | Owner/Admin |
| POST | `/api/enterprise/team/invite` | Invite team member | Owner/Admin |
| PUT | `/api/enterprise/team/:id/role` | Update team member role | Owner/Admin |
| GET | `/api/enterprise/inventory` | Get inventory data | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/inventory` | Create inventory item | Owner/Admin/Manager |
| PUT | `/api/enterprise/inventory/:id` | Update inventory item | Owner/Admin/Manager |
| DELETE | `/api/enterprise/inventory/:id` | Delete inventory item | Owner/Admin/Manager |
| GET | `/api/enterprise/keys` | Get API keys | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/keys` | Create API key | Owner/Admin/Manager |
| PUT | `/api/enterprise/keys/:id` | Update API key | Owner/Admin/Manager |
| DELETE | `/api/enterprise/keys/:id` | Delete API key | Owner/Admin/Manager |
| GET | `/api/enterprise/settings` | Get enterprise settings | Owner/Admin |
| PUT | `/api/enterprise/settings` | Update enterprise settings | Owner/Admin |
| GET | `/api/enterprise/reports` | Get reports | Owner/Admin/Manager/Supervisor |
| POST | `/api/enterprise/reports/generate` | Generate report | Owner/Admin/Manager |

### User Management APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/auth/users` | List users | Owner/Admin |
| POST | `/api/auth/users` | Add team member | Owner/Admin |
| GET | `/api/auth/users/:id/fields` | Get user's fields | Owner/Admin |
| PUT | `/api/auth/users/:id` | Update user access | Owner/Admin |

### Field Management APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/dashboard/field/:id` | Get field-specific dashboard | Yes |
| PUT | `/api/fields/:id/crop` | Update field crop type | Yes |
| POST | `/api/fields` | Create user field | Yes |
| POST | `/api/fields/sample` | Seed sample fields | Yes |
| DELETE | `/api/fields/:id` | Delete field | Yes |

### History APIs
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/history` | List advisory history | Yes |
| POST | `/api/history` | Create history entry | Yes |
| DELETE | `/api/history/:id` | Delete history entry | Yes |

### Example API Call (Disease Detection)
```bash
curl -X POST http://localhost:5000/api/detect-disease \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <session_token>" \
  -d '{"crop": "Tomato", "image": "<base64_image_string>"}'
```

### Example Response
```json
{
  "success": true,
  "crop": "Tomato",
  "disease": "Early Blight",
  "pathogen": "Alternaria solani",
  "confidence": 89.3,
  "severity": "Medium",
  "description": "A fungal leaf disease that can reduce foliage and fruit yield.",
  "general_measures": "Remove affected leaves, rotate crops, mulch soil, and avoid wet foliage.",
  "chemical_treatment": "Use a protectant fungicide before disease spreads; follow the label interval.",
  "products": [
    {"name": "Mancozeb", "type": "Fungicide", "use": "Spray a labelled formulation when first spots appear; repeat only as label permits."},
    {"name": "Copper fungicide", "type": "Fungicide", "use": "Use as an alternative protectant in a rotation program."}
  ],
  "organic_treatment": "Copper-based fungicide...",
  "prevention": "Crop rotation, resistant varieties...",
  "model_info": "MobileNetV2 transfer-learning CNN trained from labelled leaf images; confirm treatment choices with an agricultural expert."
}
```

---

## 🤖 Integrating Real CNN Model (TensorFlow/Keras)

The project includes a complete MobileNetV2 transfer learning pipeline:

### Training the Disease Model
```bash
cd backend
python train_disease_model.py path/to/plantvillage_dataset [epochs]
```

**Requirements:**
- Dataset organized in class folders (e.g., `Tomato___Early_blight`, `Tomato___healthy`)
- Minimum 2 classes required
- Uses ImageNet pretrained MobileNetV2 with data augmentation

### Model Architecture
```python
# In backend/disease_model.py
- Base: MobileNetV2 (ImageNet weights, frozen initially)
- Head: GlobalAveragePooling2D → Dropout(0.25) → Dense(softmax)
- Input: 224x224 RGB images
- Training: Two-phase (transfer learning → fine-tuning last 30 layers)
```

### Inference
```python
from disease_model import predict

disease, confidence = predict(base64_image, crop="Tomato")
```

**Model Files Generated:**
- `backend/models/leaf_disease_mobilenetv2.keras` — Trained model
- `backend/models/leaf_disease_classes.json` — Class labels

---

## 🤖 Yield Prediction Model (scikit-learn)

### Model Details
```python
# In backend/prediction_models.py
- Algorithm: RandomForestRegressor (240 estimators, min_samples_leaf=3)
- Features: crop, temperature, humidity, forecast_rainfall, et0, wind_speed
- Target: Yield (t/ha) per crop
- Irrigation Model: ExtraTreesRegressor for daily water need (mm)
```

### Feature Importance
The model provides SHAP-like feature importance:
- Crop type: ~40%
- Temperature: ~25%
- Forecast Rainfall: ~15%
- Humidity: ~10%
- Evapotranspiration: ~5%
- Wind Speed: ~5%

---

## 🗃 Database Schema (SQLite / PostgreSQL)

```sql
-- Users & Authentication
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',  -- owner, admin, manager, supervisor, user
    is_active INTEGER NOT NULL DEFAULT 1,
    managed_by TEXT REFERENCES users(id),
    organization TEXT,
    created_at TEXT NOT NULL,
    last_login TEXT
);

CREATE TABLE sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Enterprise Farms
CREATE TABLE farms (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    area_hectares REAL NOT NULL,
    field_count INTEGER NOT NULL DEFAULT 0,
    crops_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'Active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- User Fields (for agronomy modules)
CREATE TABLE fields (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    crop TEXT NOT NULL,
    area_hectares REAL NOT NULL,
    health TEXT NOT NULL DEFAULT 'Good',
    stage TEXT NOT NULL DEFAULT 'Vegetative',
    soil_moisture REAL NOT NULL DEFAULT 55,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Advisory History
CREATE TABLE advisory_history (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    module TEXT NOT NULL,  -- disease, yield, irrigation, fertilizer, climate
    crop TEXT NOT NULL,
    summary TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Inventory
CREATE TABLE inventory_items (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'kg',
    status TEXT NOT NULL DEFAULT 'In Stock',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- API Keys
CREATE TABLE api_keys (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    api_key TEXT NOT NULL,
    service TEXT NOT NULL DEFAULT 'weather',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    last_used TEXT,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Enterprise Settings
CREATE TABLE enterprise_settings (
    owner_id TEXT PRIMARY KEY,
    settings_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Reports
CREATE TABLE enterprise_reports (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    farm_id TEXT,
    farm_name TEXT NOT NULL,
    report_type TEXT NOT NULL,
    report_name TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## 📁 Project Structure

```
sasyavedha/
├── backend/
│   ├── app.py                     # Flask app factory & entry point
│   ├── requirements.txt           # Python dependencies
│   ├── database.py                # SQLite operations (users, farms, fields, history, inventory, keys, settings, reports)
│   ├── auth_routes.py             # Auth blueprint (signup, login, logout, verify, user management)
│   ├── farm_routes.py             # Farm blueprint (dashboard, advisory, enterprise, fields, history)
│   ├── disease_model.py           # MobileNetV2 CNN inference
│   ├── disease_data.py            # Curated disease guidance database
│   ├── prediction_models.py       # scikit-learn yield & irrigation models
│   ├── weather_service.py         # Open-Meteo weather client
│   ├── train_disease_model.py     # CNN training script (PlantVillage)
│   ├── seed_mock_users.py         # Development seeding
│   ├── models/
│   │   ├── leaf_disease_mobilenetv2.keras    # Trained CNN model
│   │   └── leaf_disease_classes.json         # Class labels
│   └── sasyavedha.db              # SQLite database
├── frontend/
│   ├── public/index.html
│   ├── package.json
│   ├── build/                     # Production build
│   └── src/
│       ├── App.js                 # Main app, routing, enterprise toggle
│       ├── App.css                # Global styles (Material 3 inspired)
│       ├── index.js               # Entry point
│       ├── components/
│       │   ├── Sidebar.js              # Standard navigation
│       │   ├── EnterpriseSidebar.js    # Enterprise navigation
│       │   ├── LanguageSwitcher.js     # Multi-language (6 languages)
│       │   ├── LocationChanger.js      # State/district/season selector
│       │   ├── DiseaseAdvice.js        # Treatment display component
│       │   └── M3UI.js                 # Reusable UI components
│       ├── pages/
│       │   ├── Dashboard.js              # Farm overview + field management
│       │   ├── DiseaseDetection.js       # CNN disease analysis
│       │   ├── YieldPrediction.js        # ML yield forecasting
│       │   ├── Irrigation.js             # Smart irrigation scheduling
│       │   ├── Fertilizer.js             # NPK fertilizer advisor
│       │   ├── ClimateSimulation.js      # IPCC AR6 climate impact
│       │   ├── EnterpriseOverview.js     # Enterprise portfolio dashboard
│       │   ├── FarmManagement.js         # Multi-farm CRUD
│       │   ├── AdvancedAnalytics.js      # Cross-farm analytics
│       │   ├── TeamManagement.js         # User/role management
│       │   ├── InventoryManagement.js    # Inventory CRUD
│       │   ├── ApiManagement.js          # API key management
│       │   ├── EnterpriseSettings.js     # Enterprise config
│       │   ├── ReportGeneration.js       # Report builder
│       │   ├── Login.js                  # Authentication
│       │   ├── Signup.js                 # Registration (farmer/enterprise)
│       │   └── Landing.js                # Public landing page
│       └── context/
│           ├── api.js                  # Axios client with auth interceptors
│           ├── AuthContext.js          # Authentication state
│           ├── LanguageContext.js      # i18n (6 languages)
│           ├── LocationContext.js      # Geographic preferences
│           ├── UserContext.js          # User preferences
│           ├── translations.js         # Core translations
│           ├── landingTranslations.js  # Landing page translations
│           ├── cropLocalization.js     # Crop name translations
│           └── climateLocalization.js  # Climate UI translations
└── README.md
```

---

## 🔧 Environment Variables

Create `backend/.env`:
```
FLASK_ENV=development
DATABASE_URL=postgresql://user:pass@localhost/agromind
WEATHER_API_KEY=your_openweathermap_key (optional - Open-Meteo is free)
SECRET_KEY=your-secret-key
SASYAVEDHA_ADMIN_PASSWORD=secure-password
```

---

## 🎓 For Final Year Viva/Presentation

### Key AI Concepts to Explain:
1. **CNN Architecture** — MobileNetV2 depthwise separable convolutions extract spatial features from leaf images
2. **Transfer Learning** — ImageNet pretrained weights, fine-tuned on PlantVillage (38+ classes)
3. **Ensemble Learning** — Random Forest (yield) + Extra Trees (irrigation) for robust predictions
4. **Feature Importance** — Built-in feature_importances_ explains which weather parameters matter most
5. **IoT Integration** — Soil sensors send MQTT messages → Flask processes → React displays
6. **🆕 Climate-Resilient AI** — IPCC AR6 models simulate environmental changes for long-term planning
7. **🆕 Multi-Tenant Architecture** — Role-based access control for enterprise scalability
8. **🆕 Climate Impact Modeling** — Temperature/rainfall/CO₂ effects on crop yields and irrigation needs
9. **Weather Data Integration** — Open-Meteo API provides live ET0, forecast, historical data

### 🌍 Climate Simulation Research Points:
- **"Climate-aware AI systems"** for sustainable agriculture
- **"Precision agriculture under climate uncertainty"** with adaptation strategies
- **"Multi-factor environmental impact modeling"** using IPCC scenarios
- **"AI-powered climate resilience planning"** for farmers
- **Crop-specific sensitivity matrices** for temperature, rainfall, CO₂

### 🏢 Enterprise Innovation Points:
- **"Multi-farm management platform"** with centralized analytics
- **"Role-based collaboration system"** for agricultural teams
- **"Cross-farm performance benchmarking"** for optimization
- **"Scalable SaaS architecture"** for agricultural enterprises
- **SQLite-backed persistence** with PostgreSQL migration path

### Datasets Used:
- **Disease**: [PlantVillage](https://www.kaggle.com/datasets/emmarex/plantdisease) (54,306 images, 38 classes)
- **Yield**: [Crop Yield Prediction](https://www.kaggle.com/datasets/patelris/crop-yield-prediction-dataset)
- **Fertilizer**: [Fertilizer Recommendation](https://www.kaggle.com/datasets/gdabhishek/fertilizer-prediction)
- **🆕 Climate Data**: IPCC AR6 scenarios, CMIP6 projections, historical weather data (1960-2020)
- **Weather**: Open-Meteo (free, no API key required)

### 🎯 Innovation Highlights:
- **First-of-its-kind climate simulation** for Indian agriculture with IPCC AR6
- **Enterprise-grade multi-farm management** with AI insights
- **Real-time field selection** with responsive data updates
- **Multi-language support** (English, Hindi, Marathi, Tamil, Telugu, Kannada)
- **Role-based access control** for team collaboration
- **Scientific methodology** with IPCC-based climate models
- **Offline-capable dashboard** with localStorage caching
- **Transfer learning CNN** with two-phase training (frozen → fine-tune)

---

## 👨‍💻 Built With

- **Frontend**: React 18 + Recharts (interactive charts) + Enterprise UI Components + React Icons
- **Backend**: Flask + scikit-learn + TensorFlow/Keras + Enterprise APIs
- **AI/ML**: PlantVillage MobileNetV2 CNN + Climate Impact Algorithms + Yield/Irrigation Models
- **Climate Science**: IPCC AR6 scenarios + CMIP6 projections + Environmental modeling
- **Enterprise**: Role-based Access + Multi-tenancy + Advanced Analytics + Inventory + Reports
- **External APIs**: OpenWeatherMap API (optional) / Open-Meteo (primary, free)
- **Internationalization**: Multi-language support (6 Indian languages)
- **Database**: SQLite (dev) → PostgreSQL (prod) with SQL migrations

---

## 🚀 Key Features Summary

### 🌾 Core Farming Features
- **Disease Detection** — AI-powered plant disease identification with treatment guidance
- **Yield Prediction** — Machine learning crop forecasting with feature importance
- **Smart Irrigation** — Optimal water management using ET0 and weather forecast
- **Fertilizer Advisor** — Soil nutrient recommendations with cost estimation
- **Field Management** — Real-time field selection, crop changes, soil moisture tracking

### 🌍 Climate Innovation (NEW!)
- **Climate Change Impact Simulation** — Future scenario analysis (2030-2100)
- **Adaptation Recommendations** — AI-powered resilience strategies
- **Multi-Crop Modeling** — Crop-specific climate sensitivity
- **Time Horizon Planning** — 2030, 2040, 2050, 2070, 2100 projections
- **Scientific Methodology** — IPCC AR6 based models with uncertainty ranges

### 🏢 Enterprise Platform (NEW!)
- **Multi-Farm Management** — Unlimited farm portfolio with CRUD
- **Advanced Analytics** — Performance insights, benchmarking, cost analysis
- **Team Collaboration** — Role-based access control (5 roles)
- **Resource Planning** — Centralized inventory and resource management
- **Scalable Architecture** — Enterprise-grade SaaS platform with API keys, settings, reports

### 🌐 Accessibility Features
- **Multi-Language Support** — English, Hindi, Marathi, Tamil, Telugu, Kannada
- **Responsive Design** — Works on all devices (mobile-first)
- **Mode Switching** — Standard vs Enterprise views (admin toggle)
- **Real-Time Updates** — Live data synchronization
- **Offline Dashboard** — Cached data when network unavailable

---

*SasyaVedha — Empowering Indian farmers with Artificial Intelligence & Climate Resilience* 🇮🇳🌍