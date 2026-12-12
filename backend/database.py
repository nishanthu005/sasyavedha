"""
SasyaVedha - SQLite-backed authentication storage.

Handles the users and sessions tables used by the auth system in app.py.
Uses werkzeug's password hashing (PBKDF2) so plaintext passwords are never stored.
"""
import sqlite3
import secrets
import os
from datetime import datetime, timedelta
from pathlib import Path

from werkzeug.security import generate_password_hash, check_password_hash

DB_PATH = Path(__file__).parent / "sasyavedha.db"

SESSION_LIFETIME_HOURS = 24
VALID_ROLES = {"owner", "admin", "manager", "supervisor", "user"}
SEED_ADMIN_EMAIL = "admin@sasyavedha.com"
SEED_ADMIN_USERNAME = "admin"


def get_db():
    """Open a new connection with row access by column name."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """Create the users and sessions tables if they don't already exist."""
    conn = get_db()
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                created_at TEXT NOT NULL,
                last_login TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS farms (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                area_hectares REAL NOT NULL CHECK(area_hectares > 0),
                field_count INTEGER NOT NULL DEFAULT 0 CHECK(field_count >= 0),
                crops_json TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS fields (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                name TEXT NOT NULL,
                crop TEXT NOT NULL,
                area_hectares REAL NOT NULL CHECK(area_hectares > 0),
                health TEXT NOT NULL DEFAULT 'Good',
                stage TEXT NOT NULL DEFAULT 'Vegetative',
                soil_moisture REAL NOT NULL DEFAULT 55,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS advisory_history (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                module TEXT NOT NULL,
                crop TEXT NOT NULL,
                summary TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS inventory_items (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                quantity REAL NOT NULL DEFAULT 0,
                unit TEXT NOT NULL DEFAULT 'kg',
                status TEXT NOT NULL DEFAULT 'In Stock',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS api_keys (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                name TEXT NOT NULL,
                api_key TEXT NOT NULL,
                service TEXT NOT NULL DEFAULT 'weather',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                last_used TEXT,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS enterprise_settings (
                owner_id TEXT PRIMARY KEY,
                settings_json TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS enterprise_reports (
                id TEXT PRIMARY KEY,
                owner_id TEXT NOT NULL,
                farm_id TEXT,
                farm_name TEXT NOT NULL,
                report_type TEXT NOT NULL,
                report_name TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
            )
        """)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(users)")}
        if "is_active" not in columns:
            conn.execute("ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1")
        if "managed_by" not in columns:
            conn.execute("ALTER TABLE users ADD COLUMN managed_by TEXT")
        if "organization" not in columns:
            conn.execute("ALTER TABLE users ADD COLUMN organization TEXT")

        admin = conn.execute("SELECT id FROM users WHERE email = ?", (SEED_ADMIN_EMAIL,)).fetchone()
        if admin is None:
            now = datetime.now().isoformat()
            conn.execute(
                """INSERT INTO users (id, username, email, password_hash, role, created_at, last_login, is_active)
                   VALUES (?, ?, ?, ?, 'admin', ?, ?, 1)""",
                (secrets.token_hex(16), SEED_ADMIN_USERNAME, SEED_ADMIN_EMAIL,
                 generate_password_hash(os.environ.get("SASYAVEDHA_ADMIN_PASSWORD", "Admin@123")), now, now),
            )
        conn.commit()
    finally:
        conn.close()


def _user_row_to_dict(row):
    if row is None:
        return None
    keys = row.keys()
    return {
        "id": row["id"],
        "username": row["username"],
        "name": row["username"],  # alias kept for components that read user.name
        "email": row["email"],
        "role": row["role"],
        "created_at": row["created_at"],
        "last_login": row["last_login"],
        "is_active": bool(row["is_active"]) if "is_active" in keys else True,
        "managed_by": row["managed_by"] if "managed_by" in keys else None,
        "organization": row["organization"] if "organization" in keys else None,
    }


def create_user(username, email, password, role="user", managed_by=None, organization=None):
    """Create a new user with a securely hashed password.

    Returns (user_dict, error_message). On success error_message is None.
    """
    if role not in VALID_ROLES:
        role = "user"
    conn = get_db()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ? OR username = ?",
            (email, username),
        ).fetchone()
        if existing:
            return None, "An account with that email or username already exists"

        user_id = secrets.token_hex(16)
        password_hash = generate_password_hash(password)
        created_at = datetime.now().isoformat()

        conn.execute(
            """INSERT INTO users (id, username, email, password_hash, role, created_at, last_login, is_active, managed_by, organization)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)""",
            (user_id, username, email, password_hash, role, created_at, created_at, managed_by, organization),
        )
        conn.commit()

        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _user_row_to_dict(row), None
    finally:
        conn.close()


def verify_user_credentials(identifier, password):
    """Look up a user by email or username and verify the password.

    Returns (user_dict, error_message).
    """
    conn = get_db()
    try:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ? OR username = ?",
            (identifier, identifier),
        ).fetchone()
        if row is None:
            return None, "No account found with that email/username"

        if not row["is_active"]:
            return None, "This account has been deactivated"

        if not check_password_hash(row["password_hash"], password):
            return None, "Incorrect password"

        now = datetime.now().isoformat()
        conn.execute("UPDATE users SET last_login = ? WHERE id = ?", (now, row["id"]))
        conn.commit()

        user = _user_row_to_dict(row)
        user["last_login"] = now
        return user, None
    finally:
        conn.close()


def get_user_by_id(user_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _user_row_to_dict(row)
    finally:
        conn.close()


def create_session(user_id):
    conn = get_db()
    try:
        token = secrets.token_hex(32)
        created_at = datetime.now()
        expires_at = created_at + timedelta(hours=SESSION_LIFETIME_HOURS)
        conn.execute(
            "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (token, user_id, created_at.isoformat(), expires_at.isoformat()),
        )
        conn.commit()
        return token
    finally:
        conn.close()


def get_session_user(token):
    """Return the user dict for a valid, non-expired session token, else None."""
    if not token:
        return None
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM sessions WHERE token = ?", (token,)).fetchone()
        if row is None:
            return None
        if datetime.fromisoformat(row["expires_at"]) < datetime.now():
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            return None

        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (row["user_id"],)).fetchone()
        return _user_row_to_dict(user_row)
    finally:
        conn.close()


def delete_session(token):
    conn = get_db()
    try:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()
    finally:
        conn.close()


def list_users(managed_by=None):
    conn = get_db()
    try:
        if managed_by:
            rows = conn.execute(
                "SELECT * FROM users WHERE managed_by = ? ORDER BY created_at DESC",
                (managed_by,),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM users ORDER BY created_at DESC").fetchall()
        result = []
        for row in rows:
            u = _user_row_to_dict(row)
            field_stats = conn.execute(
                "SELECT COUNT(*) AS cnt, COALESCE(SUM(area_hectares), 0) AS area FROM fields WHERE owner_id = ?",
                (u["id"],),
            ).fetchone()
            u["field_count"] = field_stats["cnt"] if field_stats else 0
            u["total_area"] = round(field_stats["area"], 2) if field_stats else 0
            result.append(u)
        return result
    finally:
        conn.close()


def update_user_access(user_id, role=None, is_active=None):
    if role is not None and role not in VALID_ROLES:
        return None, "Invalid role"
    if role is None and is_active is None:
        return None, "No user changes were supplied"
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if row is None:
            return None, "User not found"
        updates, values = [], []
        if role is not None:
            updates.append("role = ?")
            values.append(role)
        if is_active is not None:
            updates.append("is_active = ?")
            values.append(1 if is_active else 0)
        values.append(user_id)
        conn.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values)
        conn.commit()
        return _user_row_to_dict(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()), None
    finally:
        conn.close()


def _farm_to_dict(row):
    import json
    return {"id": row["id"], "name": row["name"], "location": row["location"], "area": row["area_hectares"], "fields": row["field_count"], "crops": json.loads(row["crops_json"]), "status": row["status"], "created_at": row["created_at"], "updated_at": row["updated_at"]}


def list_farms(owner_id):
    conn = get_db()
    try:
        return [_farm_to_dict(row) for row in conn.execute("SELECT * FROM farms WHERE owner_id = ? ORDER BY updated_at DESC", (owner_id,))]
    finally:
        conn.close()


def create_farm(owner_id, data):
    import json
    now, farm_id = datetime.now().isoformat(), secrets.token_hex(12)
    conn = get_db()
    try:
        conn.execute("INSERT INTO farms (id, owner_id, name, location, area_hectares, field_count, crops_json, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", (farm_id, owner_id, data["name"], data["location"], data["area"], data["fields"], json.dumps(data["crops"]), data["status"], now, now))
        conn.commit()
        return _farm_to_dict(conn.execute("SELECT * FROM farms WHERE id = ?", (farm_id,)).fetchone())
    finally:
        conn.close()


def update_farm(owner_id, farm_id, data):
    import json
    now = datetime.now().isoformat()
    conn = get_db()
    try:
        conn.execute("UPDATE farms SET name = ?, location = ?, area_hectares = ?, field_count = ?, crops_json = ?, status = ?, updated_at = ? WHERE id = ? AND owner_id = ?", (data["name"], data["location"], data["area"], data["fields"], json.dumps(data["crops"]), data["status"], now, farm_id, owner_id))
        conn.commit()
        row = conn.execute("SELECT * FROM farms WHERE id = ? AND owner_id = ?", (farm_id, owner_id)).fetchone()
        return _farm_to_dict(row) if row else None
    finally:
        conn.close()


def _field_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "crop": row["crop"],
        "area": row["area_hectares"],
        "health": row["health"],
        "stage": row["stage"],
        "soil_moisture": row["soil_moisture"],
        "updated_at": row["updated_at"],
    }


def list_fields(owner_id):
    """Return only fields owned by this user."""
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT * FROM fields WHERE owner_id = ? ORDER BY updated_at DESC, name ASC",
            (owner_id,),
        ).fetchall()
        return [_field_to_dict(row) for row in rows]
    finally:
        conn.close()


def create_field(owner_id, data):
    now = datetime.now().isoformat()
    field_id = secrets.token_hex(10)
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO fields (id, owner_id, name, crop, area_hectares, health, stage, soil_moisture, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                field_id,
                owner_id,
                data["name"],
                data["crop"],
                data["area"],
                data.get("health", "Good"),
                data.get("stage", "Vegetative"),
                data.get("soil_moisture", 55),
                now,
            ),
        )
        conn.commit()
        return _field_to_dict(conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone())
    finally:
        conn.close()


def seed_sample_fields(owner_id):
    existing = list_fields(owner_id)
    if existing:
        return existing
    starters = [
        {"name": "North Paddy Plot", "crop": "Rice", "area": 2.4, "health": "Good", "stage": "Tillering", "soil_moisture": 62},
        {"name": "South Polyhouse", "crop": "Tomato", "area": 1.2, "health": "Alert", "stage": "Flowering", "soil_moisture": 41},
        {"name": "East Wheat Block", "crop": "Wheat", "area": 3.0, "health": "Good", "stage": "Vegetative", "soil_moisture": 58},
    ]
    return [create_field(owner_id, item) for item in starters]


def delete_field(owner_id, field_id):
    conn = get_db()
    try:
        cur = conn.execute("DELETE FROM fields WHERE id = ? AND owner_id = ?", (field_id, owner_id))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def update_field_crop(owner_id, field_id, crop):
    now = datetime.now().isoformat()
    conn = get_db()
    try:
        conn.execute(
            "UPDATE fields SET crop = ?, updated_at = ? WHERE id = ? AND owner_id = ?",
            (crop, now, field_id, owner_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM fields WHERE id = ? AND owner_id = ?", (field_id, owner_id)
        ).fetchone()
        return _field_to_dict(row) if row else None
    finally:
        conn.close()


def record_advisory(owner_id, module, crop, summary, payload):
    import json
    now = datetime.now().isoformat()
    rec_id = secrets.token_hex(12)
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO advisory_history (id, owner_id, module, crop, summary, payload_json, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (rec_id, owner_id, module, crop, summary, json.dumps(payload), now),
        )
        conn.commit()
        return rec_id
    finally:
        conn.close()


def list_recent_advisories(owner_id, limit=20, module=None):
    import json
    conn = get_db()
    try:
        if module:
            rows = conn.execute(
                "SELECT * FROM advisory_history WHERE owner_id = ? AND module = ? ORDER BY created_at DESC LIMIT ?",
                (owner_id, module, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM advisory_history WHERE owner_id = ? ORDER BY created_at DESC LIMIT ?",
                (owner_id, limit),
            ).fetchall()
        return [
            {
                "id": row["id"],
                "module": row["module"],
                "crop": row["crop"],
                "summary": row["summary"],
                "payload": json.loads(row["payload_json"]),
                "created_at": row["created_at"],
            }
            for row in rows
        ]
    finally:
        conn.close()


def delete_advisory(owner_id, record_id):
    conn = get_db()
    try:
        cur = conn.execute(
            "DELETE FROM advisory_history WHERE id = ? AND owner_id = ?",
            (record_id, owner_id),
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def _inventory_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "quantity": row["quantity"],
        "unit": row["unit"],
        "status": row["status"],
        "lastUpdated": row["updated_at"][:10],
    }


def list_inventory(owner_id):
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT * FROM inventory_items WHERE owner_id = ? ORDER BY updated_at DESC",
            (owner_id,),
        ).fetchall()
        return [_inventory_to_dict(row) for row in rows]
    finally:
        conn.close()


def create_inventory_item(owner_id, data):
    now = datetime.now().isoformat()
    item_id = secrets.token_hex(10)
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO inventory_items (id, owner_id, name, category, quantity, unit, status, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (item_id, owner_id, data["name"], data["category"], data["quantity"], data["unit"], data["status"], now),
        )
        conn.commit()
        return _inventory_to_dict(conn.execute("SELECT * FROM inventory_items WHERE id = ?", (item_id,)).fetchone())
    finally:
        conn.close()


def update_inventory_item(owner_id, item_id, data):
    now = datetime.now().isoformat()
    conn = get_db()
    try:
        conn.execute(
            """UPDATE inventory_items SET name = ?, category = ?, quantity = ?, unit = ?, status = ?, updated_at = ?
               WHERE id = ? AND owner_id = ?""",
            (data["name"], data["category"], data["quantity"], data["unit"], data["status"], now, item_id, owner_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM inventory_items WHERE id = ? AND owner_id = ?", (item_id, owner_id)).fetchone()
        return _inventory_to_dict(row) if row else None
    finally:
        conn.close()


def delete_inventory_item(owner_id, item_id):
    conn = get_db()
    try:
        cur = conn.execute("DELETE FROM inventory_items WHERE id = ? AND owner_id = ?", (item_id, owner_id))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def _key_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "key": row["api_key"],
        "service": row["service"],
        "isActive": bool(row["is_active"]),
        "createdAt": row["created_at"],
        "lastUsed": row["last_used"],
    }


def list_api_keys(owner_id):
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT * FROM api_keys WHERE owner_id = ? ORDER BY created_at DESC",
            (owner_id,),
        ).fetchall()
        return [_key_to_dict(row) for row in rows]
    finally:
        conn.close()


def create_api_key(owner_id, data):
    now = datetime.now().isoformat()
    key_id = secrets.token_hex(10)
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO api_keys (id, owner_id, name, api_key, service, is_active, created_at, last_used)
               VALUES (?, ?, ?, ?, ?, ?, ?, NULL)""",
            (key_id, owner_id, data["name"], data["key"], data["service"], 1 if data.get("isActive", True) else 0, now),
        )
        conn.commit()
        return _key_to_dict(conn.execute("SELECT * FROM api_keys WHERE id = ?", (key_id,)).fetchone())
    finally:
        conn.close()


def update_api_key(owner_id, key_id, data):
    conn = get_db()
    try:
        conn.execute(
            """UPDATE api_keys SET name = ?, api_key = ?, service = ?, is_active = ?
               WHERE id = ? AND owner_id = ?""",
            (data["name"], data["key"], data["service"], 1 if data.get("isActive", True) else 0, key_id, owner_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM api_keys WHERE id = ? AND owner_id = ?", (key_id, owner_id)).fetchone()
        return _key_to_dict(row) if row else None
    finally:
        conn.close()


def delete_api_key(owner_id, key_id):
    conn = get_db()
    try:
        cur = conn.execute("DELETE FROM api_keys WHERE id = ? AND owner_id = ?", (key_id, owner_id))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def get_enterprise_settings(owner_id):
    import json
    conn = get_db()
    try:
        row = conn.execute("SELECT settings_json FROM enterprise_settings WHERE owner_id = ?", (owner_id,)).fetchone()
        if row:
            return json.loads(row["settings_json"])
        return {
            "companyName": "SasyaVedha Farms",
            "email": "admin@sasyavedha.com",
            "phone": "+91 98765 43210",
            "address": "Pune, Maharashtra, India",
            "timezone": "Asia/Kolkata",
            "currency": "INR",
            "notifications": {"email": True, "sms": False, "push": True},
            "security": {"twoFactorAuth": False, "sessionTimeout": "24h", "passwordPolicy": "strong"},
        }
    finally:
        conn.close()


def save_enterprise_settings(owner_id, settings):
    import json
    now = datetime.now().isoformat()
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO enterprise_settings (owner_id, settings_json, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(owner_id) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at""",
            (owner_id, json.dumps(settings), now),
        )
        conn.commit()
        return settings
    finally:
        conn.close()


def list_reports(owner_id):
    import json
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT * FROM enterprise_reports WHERE owner_id = ? ORDER BY created_at DESC LIMIT 20",
            (owner_id,),
        ).fetchall()
        return [
            {
                "id": row["id"],
                "farmId": row["farm_id"],
                "farmName": row["farm_name"],
                "reportType": row["report_type"],
                "reportName": row["report_name"],
                "generatedAt": row["created_at"],
                **json.loads(row["payload_json"]),
            }
            for row in rows
        ]
    finally:
        conn.close()


def create_report(owner_id, report):
    import json
    now = datetime.now().isoformat()
    rep_id = secrets.token_hex(10)
    meta = {k: v for k, v in report.items() if k not in {"id", "farmId", "farmName", "reportType", "reportName", "generatedAt"}}
    conn = get_db()
    try:
        conn.execute(
            """INSERT INTO enterprise_reports (id, owner_id, farm_id, farm_name, report_type, report_name, payload_json, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                rep_id,
                owner_id,
                report.get("farmId", ""),
                report.get("farmName", "Portfolio"),
                report.get("reportType", "comprehensive"),
                report.get("reportName", f"Report_{now[:10]}"),
                json.dumps(meta),
                now,
            ),
        )
        conn.commit()
        return {**report, "id": rep_id, "generatedAt": now}
    finally:
        conn.close()
