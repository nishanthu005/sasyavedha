"""Portable seed script for SasyaVedha mock users, enterprises, farmers, and sample fields.

Usage:
    python seed_mock_users.py          # Seed missing mock accounts (idempotent)
    python seed_mock_users.py --reset  # Clear mock accounts and re-seed fresh
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import database as db  # noqa: E402


MOCK_ADMINS = [
    ("admin", "admin@sasyavedha.com", "Admin@123", "admin", "SasyaVedha Core"),
    ("developer", "dev@sasyavedha.com", "Dev@123", "admin", "SasyaVedha Dev"),
]

MOCK_ENTERPRISES = [
    {
        "username": "sahyadri_owner",
        "email": "sahyadri@sasyavedha.com",
        "password": "Owner@123",
        "organization": "Sahyadri Agro Estates",
        "farms": [
            {"name": "Sahyadri North Estate", "location": "Pune, Maharashtra", "area": 18.5, "fields": 4, "crops": ["Rice", "Sugarcane", "Tomato"], "status": "Active"},
            {"name": "Western Ghats Nursery", "location": "Nashik, Maharashtra", "area": 9.2, "fields": 2, "crops": ["Tomato", "Wheat"], "status": "Active"},
        ],
        "inventory": [
            {"name": "Organic NPK 19-19-19", "category": "Fertilizers", "quantity": 650, "unit": "kg", "status": "In Stock"},
            {"name": "Drip Lateral Tubing", "category": "Equipment", "quantity": 240, "unit": "m", "status": "Low Stock"},
        ],
        "farmers": [
            {
                "username": "ramesh_farmer",
                "email": "ramesh@sasyavedha.com",
                "password": "Farmer@123",
                "fields": [
                    {"name": "Riverbend Paddy", "crop": "Rice", "area": 3.2, "stage": "Tillering", "soil_moisture": 64, "health": "Good"},
                    {"name": "Greenhouse Plot A", "crop": "Tomato", "area": 1.4, "stage": "Flowering", "soil_moisture": 40, "health": "Alert"},
                ],
            },
            {
                "username": "priya_farmer",
                "email": "priya@sasyavedha.com",
                "password": "Farmer@123",
                "fields": [
                    {"name": "Terrace Sugarcane", "crop": "Sugarcane", "area": 4.8, "stage": "Vegetative", "soil_moisture": 69, "health": "Good"},
                ],
            },
        ],
    },
    {
        "username": "greenvalley_owner",
        "email": "greenvalley@sasyavedha.com",
        "password": "Owner@123",
        "organization": "Green Valley Co-op",
        "farms": [
            {"name": "Kaveri Basin Collective", "location": "Mysuru, Karnataka", "area": 24.0, "fields": 5, "crops": ["Rice", "Maize"], "status": "Active"},
        ],
        "inventory": [
            {"name": "Hybrid Maize Seed", "category": "Seeds", "quantity": 400, "unit": "kg", "status": "In Stock"},
        ],
        "farmers": [
            {
                "username": "suresh_farmer",
                "email": "suresh@sasyavedha.com",
                "password": "Farmer@123",
                "fields": [
                    {"name": "South Maize Block", "crop": "Maize", "area": 2.8, "stage": "Vegetative", "soil_moisture": 57, "health": "Good"},
                ],
            },
        ],
    },
]

MOCK_SOLO_FARMERS = [
    {
        "username": "kiran_solo",
        "email": "kiran@sasyavedha.com",
        "password": "Farmer@123",
        "fields": [
            {"name": "Homestead Wheat", "crop": "Wheat", "area": 1.8, "stage": "Vegetative", "soil_moisture": 54, "health": "Good"},
        ],
    },
]


def _get_user_by_email(email: str):
    conn = db.get_db()
    try:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email.lower(),)).fetchone()
        return db._user_row_to_dict(row) if row else None
    finally:
        conn.close()


def _reset_mock_accounts():
    emails = [e for _, e, _, _, _ in MOCK_ADMINS]
    for ent in MOCK_ENTERPRISES:
        emails.append(ent["email"])
        for f in ent["farmers"]:
            emails.append(f["email"])
    for solo in MOCK_SOLO_FARMERS:
        emails.append(solo["email"])

    conn = db.get_db()
    try:
        for email in emails:
            if email == db.SEED_ADMIN_EMAIL:
                continue
            conn.execute("DELETE FROM users WHERE email = ?", (email.lower(),))
        conn.commit()
    finally:
        conn.close()


def seed(reset: bool = False) -> None:
    db.init_db()
    if reset:
        _reset_mock_accounts()

    summary = []

    for username, email, password, role, org in MOCK_ADMINS:
        user = _get_user_by_email(email)
        if not user:
            user, err = db.create_user(username, email, password, role=role, organization=org)
            if err:
                print(f"Skipping {email}: {err}")
                continue
        summary.append((role.upper(), org, email, password))

    for ent in MOCK_ENTERPRISES:
        owner = _get_user_by_email(ent["email"])
        if not owner:
            owner, err = db.create_user(
                ent["username"], ent["email"], ent["password"], role="owner", organization=ent["organization"]
            )
            if err:
                print(f"Skipping {ent['email']}: {err}")
                continue
            for farm in ent["farms"]:
                db.create_farm(owner["id"], farm)
            for item in ent["inventory"]:
                db.create_inventory_item(owner["id"], item)
        summary.append(("OWNER", ent["organization"], ent["email"], ent["password"]))

        for farmer in ent["farmers"]:
            f_user = _get_user_by_email(farmer["email"])
            if not f_user:
                f_user, err = db.create_user(
                    farmer["username"],
                    farmer["email"],
                    farmer["password"],
                    role="user",
                    managed_by=owner["id"],
                    organization=ent["organization"],
                )
                if err:
                    print(f"Skipping {farmer['email']}: {err}")
                    continue
                for field in farmer["fields"]:
                    db.create_field(f_user["id"], field)
            summary.append(("FARMER", f"Managed by {ent['organization']}", farmer["email"], farmer["password"]))

    for solo in MOCK_SOLO_FARMERS:
        s_user = _get_user_by_email(solo["email"])
        if not s_user:
            s_user, err = db.create_user(solo["username"], solo["email"], solo["password"], role="user")
            if err:
                print(f"Skipping {solo['email']}: {err}")
                continue
            for field in solo["fields"]:
                db.create_field(s_user["id"], field)
        summary.append(("FARMER (SOLO)", "Independent", solo["email"], solo["password"]))

    print("\nSeeded SasyaVedha Accounts:")
    print("-" * 82)
    for role, scope, email, pwd in summary:
        print(f"{role:<15} | {scope:<30} | {email:<26} | {pwd}")
    print("-" * 82)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed mock Admin, Enterprise Owner, and Farmer users.")
    parser.add_argument("--reset", action="store_true", help="Delete existing mock accounts and re-seed")
    args = parser.parse_args()
    seed(reset=args.reset)
