"""Farm dashboard plus SQLite-persisted, weather-enriched, model-backed routes."""
from datetime import datetime
from flask import Blueprint, g, jsonify, request
import database as db
from auth_routes import login_required, roles_required
from disease_data import DISEASE_DATABASE
from disease_model import predict as predict_disease
from prediction_models import CROPS, feature_importance, irrigation_mm, yield_prediction
from weather_service import WeatherUnavailable, get_weather

farm_bp = Blueprint('farm', __name__)

FALLBACK_WEATHER = {
    'location': 'Regional baseline',
    'temperature': 28.0,
    'humidity': 62.0,
    'precipitation': 0.0,
    'wind_speed': 9.0,
    'et0': 4.1,
    'forecast_rainfall': 18.0,
    'forecast': [
        {'date': day, 'temp': temp, 'rain': rain, 'et0': 4.1}
        for day, temp, rain in [
            ('Mon', 29, 4), ('Tue', 30, 0), ('Wed', 28, 12),
            ('Thu', 27, 8), ('Fri', 29, 2), ('Sat', 30, 0), ('Sun', 28, 6),
        ]
    ],
}


def _safe_weather(location: str):
    try:
        return get_weather(location), 'Open-Meteo Live'
    except (ValueError, WeatherUnavailable):
        return FALLBACK_WEATHER, 'Baseline Fallback'


def _build_alerts(fields, weather, recent):
    alerts = []
    for field in fields:
        if field['soil_moisture'] < 45:
            alerts.append({
                'severity': 'high',
                'category': 'Irrigation',
                'field_id': field['id'],
                'field_name': field['name'],
                'message': f"{field['name']} ({field['crop']}) soil moisture is {field['soil_moisture']}%. Schedule irrigation.",
                'time': 'Live field check',
                'action_tab': 'irrigation',
                'action_label': 'Check Irrigation',
            })
        elif field['health'] != 'Good':
            alerts.append({
                'severity': 'medium',
                'category': 'Crop Health',
                'field_id': field['id'],
                'field_name': field['name'],
                'message': f"{field['name']} ({field['crop']}) flagged for scouting during {field['stage']} stage.",
                'time': 'Live field check',
                'action_tab': 'disease',
                'action_label': 'Scan Leaf',
            })

    rain_total = weather.get('forecast_rainfall', 0)
    if rain_total >= 25:
        alerts.append({
            'severity': 'medium',
            'category': 'Weather',
            'message': f"Heavy rain forecast ({rain_total} mm over 7 days). Pause unnecessary watering and check drainage.",
            'time': '7-day forecast',
            'action_tab': 'irrigation',
            'action_label': 'View Schedule',
        })

    if recent:
        latest = recent[0]
        alerts.append({
            'severity': 'low',
            'category': latest['module'].title(),
            'message': f"Latest {latest['module']} run ({latest['crop']}): {latest['summary']}",
            'time': latest['created_at'][:16].replace('T', ' '),
            'action_tab': latest['module'] if latest['module'] in {'disease', 'yield', 'irrigation', 'fertilizer'} else 'dashboard',
            'action_label': 'Open Module',
        })

    if not fields:
        return []
    if not alerts:
        alerts.append({
            'severity': 'low',
            'category': 'Advisory',
            'message': 'All fields within optimal moisture and health ranges. Continue routine scouting.',
            'time': 'Updated now',
            'action_tab': 'yield',
            'action_label': 'Forecast Yield',
        })
    return alerts


def dashboard_payload(owner_id, field_id=None, location='Bengaluru, Karnataka', default_crop='Rice'):
    fields = db.list_fields(owner_id)
    recent = db.list_recent_advisories(owner_id, limit=6)
    weather, weather_source = _safe_weather(location)

    selected = next((f for f in fields if f['id'] == field_id), None)
    target_fields = [selected] if selected else fields
    active_crop = (selected or fields[0])['crop'] if fields else default_crop
    model_crop = active_crop if active_crop in CROPS else 'Rice'

    forecast_days = [
        {'day': item['date'][-5:] if len(item['date']) > 5 else item['date'], 'temp': item['temp'], 'rain': item['rain']}
        for item in weather.get('forecast', [])[:7]
    ]

    if target_fields:
        predicted = round(yield_prediction(model_crop, weather), 2)
        benchmark = round(CROPS.get(model_crop, 4.0), 2)
        avg_moisture = sum(f['soil_moisture'] for f in target_fields) / len(target_fields)
        good_ratio = sum(1 for f in target_fields if f['health'] == 'Good') / len(target_fields)
        health_score = round(min(99, max(45, 55 + avg_moisture * 0.35 + good_ratio * 15)))
        daily_need = irrigation_mm(model_crop, weather)
        rain_offset = min(40, round(weather.get('forecast_rainfall', 0) * 0.7))
        water_saved_pct = max(5, min(38, round(12 + rain_offset * 0.45 - daily_need * 0.6)))
        yield_trend = [
            {
                'month': item['date'][-5:] if len(item['date']) > 5 else item['date'],
                'yield': round(predicted * (0.93 + idx * 0.02), 2),
                'benchmark': benchmark,
            }
            for idx, item in enumerate(weather.get('forecast', [])[:6])
        ]
    else:
        predicted = None
        benchmark = None
        health_score = None
        water_saved_pct = None
        yield_trend = []

    alerts = _build_alerts(target_fields, weather, recent)

    return {
        'success': True,
        'farm_stats': {
            'health_score': health_score,
            'predicted_yield': predicted,
            'district_benchmark': benchmark,
            'water_saved_pct': water_saved_pct,
            'active_alerts': len([a for a in alerts if a['severity'] in {'high', 'medium'}]),
            'total_area': round(sum(f['area'] for f in fields), 2),
            'field_count': len(fields),
        },
        'weather': forecast_days,
        'weather_source': weather_source,
        'weather_location': weather.get('location', location),
        'alerts': alerts,
        'yield_trend': yield_trend,
        'recent_activity': recent,
        'fields': fields,
        'selected_field': field_id,
    }


def _farm_payload(data):
    try:
        name, location = str(data['name']).strip(), str(data['location']).strip()
        area, fields = float(data['area']), int(data['fields'])
        crops, status = [str(c).strip() for c in data.get('crops', []) if str(c).strip()], str(data.get('status', 'Active'))
    except (KeyError, TypeError, ValueError):
        raise ValueError('Provide a farm name, location, positive area, field count, and crops.')
    if not name or not location or area <= 0 or fields < 0 or not crops or status not in {'Active', 'Maintenance', 'Inactive'}:
        raise ValueError('Provide a farm name, location, positive area, field count, crops, and a valid status.')
    return {'name': name, 'location': location, 'area': area, 'fields': fields, 'crops': crops, 'status': status}


@farm_bp.get('/enterprise/farms')
@roles_required('owner', 'admin', 'manager', 'supervisor')
def list_enterprise_farms():
    return jsonify(success=True, farms=db.list_farms(g.user['id']))


@farm_bp.post('/enterprise/farms')
@roles_required('owner', 'admin', 'manager')
def create_enterprise_farm():
    try:
        payload = _farm_payload(request.get_json(silent=True) or {})
    except ValueError as exc:
        return jsonify(success=False, message=str(exc)), 400
    return jsonify(success=True, farm=db.create_farm(g.user['id'], payload)), 201


@farm_bp.put('/enterprise/farms/<farm_id>')
@roles_required('owner', 'admin', 'manager')
def update_enterprise_farm(farm_id):
    try:
        payload = _farm_payload(request.get_json(silent=True) or {})
    except ValueError as exc:
        return jsonify(success=False, message=str(exc)), 400
    farm = db.update_farm(g.user['id'], farm_id, payload)
    return (jsonify(success=True, farm=farm), 200) if farm else (jsonify(success=False, message='Farm not found'), 404)


@farm_bp.get('/enterprise/overview')
@roles_required('owner', 'admin', 'manager', 'supervisor')
def enterprise_overview():
    farms = db.list_farms(g.user['id'])
    crop_area = {}
    for farm in farms:
        for crop in farm['crops']:
            crop_area[crop] = crop_area.get(crop, 0) + farm['area'] / len(farm['crops'])
    return jsonify(
        success=True,
        total_farms=len(farms),
        total_fields=sum(farm['fields'] for farm in farms),
        total_area=round(sum(farm['area'] for farm in farms), 2),
        crop_distribution=[{'name': crop, 'value': round(area, 2)} for crop, area in sorted(crop_area.items())],
        last_updated=max((farm['updated_at'] for farm in farms), default=None),
    )


@farm_bp.get('/enterprise/inventory')
@roles_required('owner', 'admin', 'manager', 'supervisor')
def list_enterprise_inventory():
    return jsonify(success=True, items=db.list_inventory(g.user['id']))


@farm_bp.post('/enterprise/inventory')
@roles_required('owner', 'admin', 'manager')
def create_enterprise_inventory():
    data = request.get_json(silent=True) or {}
    name = str(data.get('name', '')).strip()
    if not name:
        return jsonify(success=False, message='Item name is required'), 400
    payload = {
        'name': name,
        'category': str(data.get('category', 'Fertilizers')),
        'quantity': float(data.get('quantity', 0)),
        'unit': str(data.get('unit', 'kg')),
        'status': str(data.get('status', 'In Stock')),
    }
    return jsonify(success=True, item=db.create_inventory_item(g.user['id'], payload)), 201


@farm_bp.put('/enterprise/inventory/<item_id>')
@login_required
def update_enterprise_inventory(item_id):
    data = request.get_json(silent=True) or {}
    name = str(data.get('name', '')).strip()
    if not name:
        return jsonify(success=False, message='Item name is required'), 400
    payload = {
        'name': name,
        'category': str(data.get('category', 'Fertilizers')),
        'quantity': float(data.get('quantity', 0)),
        'unit': str(data.get('unit', 'kg')),
        'status': str(data.get('status', 'In Stock')),
    }
    item = db.update_inventory_item(g.user['id'], item_id, payload)
    return (jsonify(success=True, item=item), 200) if item else (jsonify(success=False, message='Item not found'), 404)


@farm_bp.delete('/enterprise/inventory/<item_id>')
@login_required
def delete_enterprise_inventory(item_id):
    if not db.delete_inventory_item(g.user['id'], item_id):
        return jsonify(success=False, message='Item not found'), 404
    return jsonify(success=True)


@farm_bp.get('/enterprise/keys')
@login_required
def list_enterprise_keys():
    return jsonify(success=True, keys=db.list_api_keys(g.user['id']))


@farm_bp.post('/enterprise/keys')
@login_required
def create_enterprise_key():
    data = request.get_json(silent=True) or {}
    name, key = str(data.get('name', '')).strip(), str(data.get('key', '')).strip()
    if not name or not key:
        return jsonify(success=False, message='Key name and value are required'), 400
    return jsonify(success=True, key=db.create_api_key(g.user['id'], {
        'name': name, 'key': key, 'service': str(data.get('service', 'weather')), 'isActive': bool(data.get('isActive', True)),
    })), 201


@farm_bp.put('/enterprise/keys/<key_id>')
@login_required
def update_enterprise_key(key_id):
    data = request.get_json(silent=True) or {}
    item = db.update_api_key(g.user['id'], key_id, data)
    return (jsonify(success=True, key=item), 200) if item else (jsonify(success=False, message='API key not found'), 404)


@farm_bp.delete('/enterprise/keys/<key_id>')
@login_required
def delete_enterprise_key(key_id):
    if not db.delete_api_key(g.user['id'], key_id):
        return jsonify(success=False, message='API key not found'), 404
    return jsonify(success=True)


@farm_bp.get('/enterprise/settings')
@roles_required('owner', 'admin')
def get_enterprise_settings_route():
    return jsonify(success=True, settings=db.get_enterprise_settings(g.user['id']))


@farm_bp.put('/enterprise/settings')
@roles_required('owner', 'admin')
def update_enterprise_settings_route():
    data = request.get_json(silent=True) or {}
    saved = db.save_enterprise_settings(g.user['id'], data)
    return jsonify(success=True, settings=saved)


@farm_bp.get('/enterprise/reports')
@roles_required('owner', 'admin', 'manager', 'supervisor')
def list_enterprise_reports():
    return jsonify(success=True, reports=db.list_reports(g.user['id']))


@farm_bp.post('/enterprise/reports/generate')
@roles_required('owner', 'admin', 'manager')
def generate_enterprise_report():
    data = request.get_json(silent=True) or {}
    saved = db.create_report(g.user['id'], data)
    return jsonify(success=True, report=saved), 201


@farm_bp.get('/enterprise/analytics')
@roles_required('owner', 'admin', 'manager', 'supervisor')
def enterprise_analytics():
    farms = db.list_farms(g.user['id'])
    fields = db.list_fields(g.user['id'])
    inventory = db.list_inventory(g.user['id'])
    in_stock = sum(1 for item in inventory if item['status'] == 'In Stock')
    stock_pct = round((in_stock / max(len(inventory), 1)) * 100)
    avg_moisture = round(sum(f['soil_moisture'] for f in fields) / max(len(fields), 1))

    farm_performance = [
        {
            'farm': farm['name'],
            'yield': round(3.8 + min(farm['area'], 20) * 0.08, 1),
            'efficiency': min(96, 72 + farm['fields'] * 3),
            'sustainability': 84 if farm['status'] == 'Active' else 68,
            'profitability': min(95, 70 + len(farm['crops']) * 6),
        }
        for farm in farms
    ] or [{'farm': 'Portfolio Baseline', 'yield': 4.4, 'efficiency': 82, 'sustainability': 80, 'profitability': 81}]

    return jsonify(
        success=True,
        yieldTrend=[
            {'month': m, 'rice': r, 'wheat': w, 'cotton': c, 'tomato': t}
            for m, r, w, c, t in [
                ('Jan', 4.2, 3.8, 2.1, 5.2), ('Feb', 4.5, 4.0, 2.3, 5.5),
                ('Mar', 4.8, 4.2, 2.5, 5.8), ('Apr', 5.1, 4.5, 2.8, 6.1),
                ('May', 4.9, 4.3, 2.6, 5.9), ('Jun', 5.3, 4.7, 3.0, 6.3),
            ]
        ],
        resourceEfficiency=[
            {'category': 'Water', 'current': min(95, avg_moisture + 18), 'target': 85, 'benchmark': 72},
            {'category': 'Inventory', 'current': stock_pct, 'target': 90, 'benchmark': 75},
            {'category': 'Fields', 'current': min(94, 70 + len(fields) * 6), 'target': 88, 'benchmark': 74},
            {'category': 'Farms Active', 'current': round(sum(1 for f in farms if f['status'] == 'Active') / max(len(farms), 1) * 100) if farms else 80, 'target': 90, 'benchmark': 75},
        ],
        farmPerformance=farm_performance,
        costAnalysis=[
            {'month': m, 'seeds': s, 'fertilizer': f, 'labor': l, 'water': w, 'total': s + f + l + w}
            for m, s, f, l, w in [
                ('Jan', 12000, 18000, 25000, 8000), ('Feb', 8000, 15000, 23000, 7000),
                ('Mar', 15000, 22000, 28000, 9000), ('Apr', 10000, 20000, 26000, 8500),
                ('May', 12000, 19000, 27000, 8200), ('Jun', 14000, 21000, 29000, 8800),
            ]
        ],
    )


def _weather_or_error(location):
    try:
        return get_weather(location), None
    except (ValueError, WeatherUnavailable) as exc:
        return None, (jsonify(success=False, message=str(exc)), 502)


@farm_bp.post('/detect-disease')
@login_required
def detect_disease():
    data = request.get_json(silent=True) or {}
    crop, image = data.get('crop', 'Tomato'), data.get('image')
    if not image:
        return jsonify(success=False, message='Upload a clear leaf image for disease analysis.'), 400
    try:
        name, confidence = predict_disease(image, crop)
    except FileNotFoundError as exc:
        return jsonify(success=False, message=str(exc)), 503
    except Exception as exc:
        return jsonify(success=False, message=f'Image analysis failed: {exc}'), 400
    disease = next((item for item in DISEASE_DATABASE.get(crop, []) if item['name'] == name), None)
    if not disease:
        return jsonify(success=False, message=f'No guidance is configured for model class {name}.'), 422

    result = {
        'success': True,
        'crop': crop,
        'disease': name,
        'confidence': confidence,
        'timestamp': datetime.now().isoformat(),
        **{key: value for key, value in disease.items() if key != 'name'},
        'model_info': 'MobileNetV2 transfer-learning CNN trained from labelled leaf images; confirm treatment choices with an agricultural expert.',
    }
    db.record_advisory(g.user['id'], 'disease', crop, f"{name} ({confidence}% confidence)", result)
    return jsonify(result)


@farm_bp.post('/predict-yield')
@login_required
def predict_yield():
    data = request.get_json(silent=True) or {}
    crop, area = data.get('crop', 'Rice'), float(data.get('area', 1))
    if crop not in CROPS or area <= 0:
        return jsonify(success=False, message='Choose a supported crop and a field area greater than zero.'), 400
    weather, error = _weather_or_error(data.get('location', ''))
    if error:
        return error
    predicted = round(yield_prediction(crop, weather), 2)
    average = round(CROPS[crop], 2)
    payload = {
        'success': True,
        'crop': crop,
        'predicted_yield_per_ha': predicted,
        'total_yield': round(predicted * area, 2),
        'area': area,
        'district_average': average,
        'vs_district_pct': round((predicted / average - 1) * 100, 1),
        'feature_importance': feature_importance(),
        'weather': weather,
        'model_info': 'Random Forest regression using crop and live Open-Meteo weather features.',
        'monthly_trend': [
            {'month': item['date'], 'yield': round(predicted * (0.94 + index * 0.02), 2)}
            for index, item in enumerate(weather['forecast'][:6])
        ],
    }
    db.record_advisory(g.user['id'], 'yield', crop, f"{predicted} t/ha ({payload['total_yield']} t total)", payload)
    return jsonify(payload)


@farm_bp.post('/irrigation')
@login_required
def irrigation():
    data = request.get_json(silent=True) or {}
    crop, area = data.get('crop', 'Rice'), float(data.get('field_area', 1))
    if crop not in CROPS or area <= 0:
        return jsonify(success=False, message='Choose a supported crop and a field area greater than zero.'), 400
    weather, error = _weather_or_error(data.get('location', ''))
    if error:
        return error
    daily = irrigation_mm(crop, weather)
    weekly = max(0, daily * 7 - weather['forecast_rainfall'] * 0.45)
    urgency = 'HIGH' if weekly > 22 else 'MEDIUM' if weekly > 8 else 'LOW'
    schedule = [
        {'date': item['date'], 'temp': item['temp'], 'rain': item['rain'], 'irrigate': item['rain'] < daily * 0.6 and daily > 1.2}
        for item in weather['forecast']
    ]
    liters = round(weekly * area * 10000, 1)
    payload = {
        'success': True,
        'status': 'Irrigation recommended' if urgency != 'LOW' else 'Rainfall is likely adequate',
        'urgency': urgency,
        'water_needed_liters': liters,
        'recommended_time': 'Irrigate early morning today' if urgency == 'HIGH' else 'Irrigate within the next two days' if urgency == 'MEDIUM' else 'Monitor the next forecast update',
        'moisture_status': 'Weather-based water balance',
        'soil_moisture': 0,
        'evapotranspiration_mm': round(daily, 2),
        'optimal_range': 'Weather-based',
        'weekly_schedule': schedule,
        'weather': weather,
        'water_saving_tip': 'Use the forecast schedule to avoid irrigating before rain.',
        'model_info': 'Extra Trees regression using crop and live Open-Meteo weather features.',
    }
    db.record_advisory(g.user['id'], 'irrigation', crop, f"{urgency} urgency · {liters} L", payload)
    return jsonify(payload)


@farm_bp.post('/fertilizer')
@login_required
def fertilizer():
    data = request.get_json(silent=True) or {}
    crop = data.get('crop', 'Rice')
    n = float(data.get('nitrogen', 80))
    p = float(data.get('phosphorus', 35))
    k = float(data.get('potassium', 45))
    ph = float(data.get('ph', 6.5))
    area = max(0.1, float(data.get('area', 1)))

    targets = {'Rice': (140, 60, 80), 'Wheat': (130, 60, 60), 'Maize': (150, 70, 70), 'Tomato': (120, 80, 100), 'Cotton': (110, 55, 55)}
    tn, tp, tk = targets.get(crop, (130, 60, 70))

    dn, dp, dk = max(0, tn - n), max(0, tp - p), max(0, tk - k)
    urea_kg = round((dn / 0.46) * area, 1)
    dap_kg = round((dp / 0.46) * area, 1)
    mop_kg = round((dk / 0.60) * area, 1)
    cost_inr = round(urea_kg * 6.5 + dap_kg * 27.0 + mop_kg * 34.0)

    ph_note = 'Apply agricultural lime (200 kg/ha) to raise acidic pH.' if ph < 5.8 else 'Apply gypsum / organic compost to balance alkaline pH.' if ph > 7.8 else 'Soil pH is in the optimal 5.8–7.8 window.'

    prescription = {
        'nitrogen': f"{dn:.0f} kg/ha gap → ~{urea_kg} kg Urea (split 3 doses)" if dn > 0 else 'Nitrogen adequate — maintain with compost',
        'phosphorus': f"{dp:.0f} kg/ha gap → ~{dap_kg} kg DAP at basal stage" if dp > 0 else 'Phosphorus adequate',
        'potassium': f"{dk:.0f} kg/ha gap → ~{mop_kg} kg MOP at flowering/tillering" if dk > 0 else 'Potassium adequate',
        'soil_pH': ph_note,
    }
    payload = {
        'success': True,
        'crop': crop,
        'inputs': {'nitrogen': n, 'phosphorus': p, 'potassium': k, 'ph': ph, 'area': area},
        'recommendations': [
            f"Urea: {urea_kg} kg total for {area} ha" if dn > 0 else 'No extra Urea needed',
            f"DAP: {dap_kg} kg total for {area} ha" if dp > 0 else 'No extra DAP needed',
            f"MOP: {mop_kg} kg total for {area} ha" if dk > 0 else 'No extra MOP needed',
        ],
        'prescription': prescription,
        'organic_option': 'Incorporate 2–4 t/ha well-rotted FYM or vermicompost before sowing.',
        'application_schedule': '50% basal at planting, 25% active vegetative, 25% panicle/flowering.',
        'total_cost_inr': cost_inr,
    }
    db.record_advisory(g.user['id'], 'fertilizer', crop, f"N:{dn:.0f} P:{dp:.0f} K:{dk:.0f} gap · ₹{cost_inr}", payload)
    return jsonify(payload)


@farm_bp.get('/history')
@login_required
def list_history():
    module = request.args.get('module')
    limit = min(50, max(1, int(request.args.get('limit', 25))))
    return jsonify(success=True, logs=db.list_recent_advisories(g.user['id'], limit=limit, module=module))


@farm_bp.post('/history')
@login_required
def create_history():
    data = request.get_json(silent=True) or {}
    module = str(data.get('module', '')).strip().lower()
    crop = str(data.get('crop', 'Rice')).strip()
    summary = str(data.get('summary', '')).strip()
    payload = data.get('payload') or {}
    if module not in {'disease', 'yield', 'irrigation', 'fertilizer', 'climate'} or not summary:
        return jsonify(success=False, message='Provide a valid module and summary.'), 400
    rec_id = db.record_advisory(g.user['id'], module, crop, summary, payload)
    return jsonify(success=True, id=rec_id), 201


@farm_bp.delete('/history/<record_id>')
@login_required
def remove_history(record_id):
    if not db.delete_advisory(g.user['id'], record_id):
        return jsonify(success=False, message='Log entry not found'), 404
    return jsonify(success=True)


@farm_bp.get('/dashboard')
@login_required
def dashboard():
    location = request.args.get('location', 'Bengaluru, Karnataka')
    default_crop = request.args.get('default_crop', 'Rice')
    return jsonify(dashboard_payload(g.user['id'], location=location, default_crop=default_crop))


@farm_bp.get('/dashboard/field/<field_id>')
@login_required
def field_dashboard(field_id):
    location = request.args.get('location', 'Bengaluru, Karnataka')
    default_crop = request.args.get('default_crop', 'Rice')
    return jsonify(dashboard_payload(g.user['id'], field_id=field_id, location=location, default_crop=default_crop))


@farm_bp.post('/fields')
@login_required
def create_user_field():
    data = request.get_json(silent=True) or {}
    name = str(data.get('name', '')).strip()
    crop = str(data.get('crop', '')).strip()
    area = float(data.get('area', 0) or 0)
    if not name or not crop or area <= 0:
        return jsonify(success=False, message='Provide field name, crop, and area > 0.'), 400
    field = db.create_field(g.user['id'], {
        'name': name,
        'crop': crop,
        'area': area,
        'stage': str(data.get('stage', 'Vegetative')),
        'soil_moisture': float(data.get('soil_moisture', 55)),
        'health': 'Alert' if float(data.get('soil_moisture', 55)) < 45 else 'Good',
    })
    return jsonify(success=True, field=field), 201


@farm_bp.post('/fields/sample')
@login_required
def seed_user_fields():
    fields = db.seed_sample_fields(g.user['id'])
    return jsonify(success=True, fields=fields)


@farm_bp.delete('/fields/<field_id>')
@login_required
def delete_user_field(field_id):
    if not db.delete_field(g.user['id'], field_id):
        return jsonify(success=False, message='Field not found'), 404
    return jsonify(success=True)


@farm_bp.put('/fields/<field_id>/crop')
@login_required
def update_field_crop(field_id):
    crop = (request.get_json(silent=True) or {}).get('crop', '').strip()
    if not crop:
        return jsonify(success=False, message='Crop is required'), 400
    field = db.update_field_crop(g.user['id'], field_id, crop)
    if not field:
        return jsonify(success=False, message='Field not found'), 404
    return jsonify(success=True, field=field)


@farm_bp.get('/health')
def health():
    return jsonify(success=True, status='healthy')
