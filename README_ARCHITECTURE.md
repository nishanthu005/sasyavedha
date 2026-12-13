# SasyaVedha Architecture

SasyaVedha is a React (SPA) and Flask application for farm decision support. The frontend is a single-page application; the backend provides JSON APIs and stores accounts, sessions, farms, fields, advisory history, inventory, API keys, settings, and reports in SQLite (development) with PostgreSQL-ready schema.

## Project Structure

```
frontend/                 React application
  src/pages/              Feature screens (14 pages)
  src/components/         Shared UI pieces (Sidebar, LanguageSwitcher, etc.)
  src/context/            App state: Auth, Language, Location, User, API client
backend/                  Flask application
  app.py                  App factory and startup entry point
  auth_routes.py          Login, signup, logout, session validation, user management
  farm_routes.py          Dashboard, advisory, enterprise, field, history APIs
  disease_model.py        MobileNetV2 CNN inference for leaf disease
  disease_data.py         Curated disease guidance database
  prediction_models.py    scikit-learn yield & irrigation models
  weather_service.py      Open-Meteo weather client
  database.py             SQLite operations (all tables)
  train_disease_model.py  CNN training script (PlantVillage)
```

## Frontend Architecture

### Application Bootstrap (`App.js`)
- `App` wraps providers: `AuthProvider` → `LanguageProvider` → `LocationProvider` → `UserProvider` → `AppWithAuth`
- `AppWithAuth` handles public routes (landing, login, signup) vs authenticated workspace
- `AppInner` renders the authenticated workspace with dual-mode navigation

### Routing & Navigation
- **No URL router** — Sidebar page IDs select components inside the SPA (no browser reload)
- **Two navigation modes**:
  - Standard (farmer): Dashboard, Disease, Yield, Irrigation, Fertilizer, Climate
  - Enterprise (owner/admin/manager/supervisor): Overview, Farms, Analytics, API Keys, Reports, Team, Inventory, Settings
- Admin users can toggle between modes via workspace pill switch in topbar
- Mobile-responsive with collapsible sidebar and backdrop

### State Management (React Context)

| Context | Purpose | Key Exports |
|---------|---------|-------------|
| `AuthContext` | Session token, user object, login/signup/logout, auto-verify on mount | `user`, `isAuthenticated`, `loading`, `login()`, `signup()`, `logout()` |
| `LanguageContext` | 6 languages (en, hi, mr, ta, te, kn), translation functions | `t`, `lang`, `setLang()`, `getCropLabel()`, `getDiseaseLabel()` |
| `LocationContext` | State, district, season, default crop, available crops | `state`, `district`, `season`, `defaultCrop`, `setDefaultCrop()` |
| `UserContext` | User preferences, theme, notification settings | `preferences`, `updatePreferences()` |
| `api.js` (Axios) | Single HTTP client, attaches Bearer token, clears session on 401 | `getDashboard()`, `detectDisease()`, `predictYield()`, etc. |

### Page Components
Pages are feature-focused and receive `setCurrentPage` for cross-navigation (e.g., alert → module). Each page manages its own form/loading/error state. Shared UI components in `M3UI.js` provide consistent cards, tables, charts, modals, toasts.

### Internationalization
- Core translations in `translations.js`
- Landing page in `landingTranslations.js`
- Crop names in `cropLocalization.js`
- Climate terms in `climateLocalization.js`
- Language switcher persists selection in localStorage

## Backend Architecture

### App Factory (`app.py`)
```python
def create_app():
    app = Flask(__name__)
    CORS(app)
    db.init_db()           # Creates tables, seeds admin
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(farm_bp, url_prefix='/api')
    return app
```
- Intentionally small: creates Flask, enables CORS, initializes DB, registers blueprints
- Runs on `0.0.0.0:5000` with debug in development

### Blueprints

#### `auth_routes.py` — Authentication & User Management
- **Session-based auth**: 24-hour tokens stored in `sessions` table
- **Decorators**:
  - `login_required` — validates Bearer token, sets `g.user`
  - `roles_required(*roles)` — enforces role hierarchy
- **Endpoints**:
  - `POST /signup` — creates user, assigns role (owner for enterprise, user for farmer)
  - `POST /login` — verifies credentials, returns token
  - `POST /logout` — deletes session
  - `GET /verify` — validates token, returns user
  - `GET /users` — list users (owner/admin)
  - `POST /users` — add team member (owner/admin)
  - `GET /users/:id/fields` — view managed user's fields
  - `PUT /users/:id` — update role/active status

**Role Hierarchy**: `owner` > `admin` > `manager` > `supervisor` > `user`
- Owners: full enterprise control, manage own team only
- Admins: platform-wide user management
- Managers/Supervisors: farm/analytics/inventory access

#### `farm_routes.py` — Advisory & Enterprise APIs
- **Dashboard** (`GET /dashboard`, `GET /dashboard/field/:id`):
  - Aggregates fields, weather (Open-Meteo), yield prediction, alerts
  - Builds health score, water savings %, yield trend from live weather
  - Caches in browser localStorage for offline display

- **Core Advisory** (all `login_required`):
  - `POST /detect-disease` — CNN inference + curated guidance
  - `POST /predict-yield` — Random Forest + live weather
  - `POST /irrigation` — Extra Trees + ET0/forecast
  - `POST /fertilizer` — NPK gap analysis + cost estimation

- **Field Management**:
  - `POST /fields` — create field
  - `POST /fields/sample` — seed 3 demo fields
  - `DELETE /fields/:id` — delete field
  - `PUT /fields/:id/crop` — change crop

- **History**:
  - `GET /history` — filter by module, limit
  - `POST /history` — manual entry
  - `DELETE /history/:id` — remove entry

- **Enterprise** (role-gated):
  - `/enterprise/overview` — portfolio totals, crop distribution
  - `/enterprise/farms` — CRUD for farms
  - `/enterprise/analytics` — yield trends, resource efficiency, farm performance radar, cost analysis
  - `/enterprise/inventory` — CRUD for inventory items
  - `/enterprise/keys` — API key management
  - `/enterprise/settings` — company config (owner/admin)
  - `/enterprise/reports` — list/generate reports
  - `/enterprise/team` — team listing (via auth_routes)

### Data Flow & Request Lifecycle

1. User signs in → Flask creates DB-backed session token
2. Frontend stores token in localStorage via `AuthContext`
3. Feature page calls function in `context/api.js`
4. Axios sends token in `Authorization: Bearer <token>`
5. `login_required` validates session, exposes `g.user` to route
6. Route validates input, computes/retrieves result, returns JSON
7. Page renders loading → result → error state

**Dashboard caching**: Last successful response cached in browser localStorage per user for offline display.

### Database Layer (`database.py`)

- **Connection**: `get_db()` returns `sqlite3.Connection` with `row_factory=sqlite3.Row` and `PRAGMA foreign_keys=ON`
- **Initialization**: `init_db()` creates all tables, adds migration columns (`is_active`, `managed_by`, `organization`), seeds admin account
- **Passwords**: Werkzeug `generate_password_hash` (PBKDF2) / `check_password_hash`
- **Sessions**: 24-hour lifetime, auto-cleanup on verify
- **Helpers**: Row-to-dict converters for all entities (`_user_row_to_dict`, `_farm_to_dict`, etc.)

### ML/AI Integration

#### Disease Detection (`disease_model.py`)
```python
# MobileNetV2 transfer learning
- Base: MobileNetV2 (ImageNet, frozen initially)
- Head: GlobalAveragePooling2D → Dropout(0.25) → Dense(softmax)
- Input: 224x224 RGB, base64 decoded
- Training: Two-phase (frozen → fine-tune last 30 layers)
- Inference: Crop-filtered class selection, confidence normalization
```

#### Yield & Irrigation (`prediction_models.py`)
```python
# Random Forest (yield) + Extra Trees (irrigation)
- Features: [crop, temperature, humidity, forecast_rainfall, et0, wind_speed]
- OneHotEncoder for crop, passthrough for numeric
- Trained on synthetic bootstrap data (180 rows/crop, 7 crops)
- feature_importance() returns normalized percentages
```

#### Weather Service (`weather_service.py`)
- Open-Meteo geocoding + forecast (free, no API key)
- Returns current conditions + 7-day forecast + ET0 (FAO evapotranspiration)
- Fallback to baseline data on failure

### Disease Knowledge Base (`disease_data.py`)
- Structured entries: name, pathogen, symptoms, severity, description, measures, chemical_treatment, products[]
- Products include: name, type, use (application guidance)
- "Healthy" entry appended to each crop's disease list
- Separates curated knowledge from request handling for safe model replacement

## Design Decisions

1. **Blueprint Split** — HTTP setup, authentication, and farming logic independent
2. **Session Tokens** — DB-backed, 24-hour expiry, validated on every request
3. **Disease Records** — Include explanation, non-chemical measures, chemical guidance, product-use notes so UI never assembles unsafe free text
4. **Advisory Values Demonstrative** — Product labels, local registration, weather, crop stage, and agricultural advisor must be checked before field use
5. **SQLite for Development** — Zero-config, portable; schema uses standard SQL for PostgreSQL migration
6. **No Frontend Router** — SPA with sidebar state avoids reload complexity; history API used only for public/auth routes
7. **Client-Side Climate Simulation** — Runs in browser (no server dependency), uses IPCC AR6 parameters
8. **Role-Based API Gating** — `roles_required` decorator enforces permissions at route level

## Security Considerations

- Passwords never leave client (hashed on server)
- Session tokens are cryptographically random (32 bytes)
- CORS enabled for development; restrict origins in production
- Role checks on every privileged endpoint
- Input validation on all POST/PUT bodies
- SQL parameterization throughout (no string interpolation)

## Deployment Notes

### Development
```bash
# Backend
cd backend && python app.py

# Frontend
cd frontend && npm start
```

### Production
- **Backend**: Gunicorn + Flask (`gunicorn -w 4 -b 0.0.0.0:5000 app:app`)
- **Database**: PostgreSQL (update `DATABASE_URL`, run migrations)
- **Frontend**: `npm run build` → serve static files via Nginx
- **Environment**: Set `FLASK_ENV=production`, `SECRET_KEY`, `SASYAVEDHA_ADMIN_PASSWORD`
- **HTTPS**: Terminate at reverse proxy (Nginx/Cloudflare)