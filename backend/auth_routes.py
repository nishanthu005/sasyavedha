"""Session-based authentication routes."""
import re
from functools import wraps
from flask import Blueprint, g, jsonify, request
import database as db

auth_bp = Blueprint('auth', __name__)
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        header = request.headers.get('Authorization', '')
        token = header[7:] if header.startswith('Bearer ') else header
        user = db.get_session_user(token) if token else None
        if not user:
            return jsonify(success=False, message='Authentication required'), 401
        g.user = user
        return view(*args, **kwargs)
    return wrapped


def roles_required(*roles):
    """Require an authenticated user with one of the supplied roles."""
    def decorator(view):
        @wraps(view)
        @login_required
        def wrapped(*args, **kwargs):
            if g.user["role"] not in roles:
                return jsonify(success=False, message="You do not have permission to perform this action"), 403
            return view(*args, **kwargs)
        return wrapped
    return decorator


@auth_bp.post('/signup')
def signup():
    data = request.get_json(silent=True) or {}
    username, email, password = data.get('username', '').strip(), data.get('email', '').strip().lower(), data.get('password', '')
    account_type = str(data.get('account_type', 'farmer')).strip().lower()
    organization = str(data.get('organization', '')).strip() or None
    if not username or not email or not password:
        return jsonify(success=False, message='Username, email and password are required'), 400
    if len(username) < 3 or len(password) < 6 or not EMAIL_RE.match(email):
        return jsonify(success=False, message='Use a valid email, a 3-character username, and a 6-character password'), 400
    role = 'owner' if account_type == 'enterprise' else 'user'
    user, error = db.create_user(username, email, password, role=role, organization=organization)
    if error:
        return jsonify(success=False, message=error), 409
    return jsonify(success=True, user=user, session_token=db.create_session(user['id'])), 201


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True) or {}
    identifier = (data.get('email') or data.get('username') or '').strip().lower()
    user, error = db.verify_user_credentials(identifier, data.get('password', ''))
    if error:
        return jsonify(success=False, message=error), 401
    return jsonify(success=True, user=user, session_token=db.create_session(user['id']))


@auth_bp.post('/logout')
def logout():
    token = request.headers.get('Authorization', '').removeprefix('Bearer ')
    if token:
        db.delete_session(token)
    return jsonify(success=True, message='Logged out successfully')


@auth_bp.get('/verify')
def verify():
    token = request.headers.get('Authorization', '').removeprefix('Bearer ')
    user = db.get_session_user(token) if token else None
    if not user:
        return jsonify(success=False, message='Invalid session'), 401
    return jsonify(success=True, user=user)


@auth_bp.get('/users')
@roles_required('owner', 'admin')
def users():
    if g.user['role'] == 'admin':
        return jsonify(success=True, users=db.list_users())
    return jsonify(success=True, users=db.list_users(managed_by=g.user['id']))


@auth_bp.post('/users')
@roles_required('owner', 'admin')
def add_member():
    data = request.get_json(silent=True) or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = str(data.get('role', 'user')).strip().lower()
    if not username or not email or not password:
        return jsonify(success=False, message='Username, email and password are required'), 400
    if len(username) < 3 or len(password) < 6 or not EMAIL_RE.match(email):
        return jsonify(success=False, message='Use a valid email, a 3-character username, and a 6-character password'), 400
    if g.user['role'] == 'owner' and role in ('owner', 'admin'):
        return jsonify(success=False, message='Enterprise owners can only add farmer or staff accounts'), 403
    managed_by = g.user['id'] if g.user['role'] == 'owner' else data.get('managed_by')
    org = g.user.get('organization') or data.get('organization')
    user, error = db.create_user(username, email, password, role=role, managed_by=managed_by, organization=org)
    if error:
        return jsonify(success=False, message=error), 409
    return jsonify(success=True, user=user), 201


@auth_bp.get('/users/<user_id>/fields')
@roles_required('owner', 'admin')
def member_fields(user_id):
    target = db.get_user_by_id(user_id)
    if not target:
        return jsonify(success=False, message='User not found'), 404
    if g.user['role'] == 'owner' and target.get('managed_by') != g.user['id']:
        return jsonify(success=False, message='You can only view farmers managed by your enterprise'), 403
    return jsonify(
        success=True,
        user=target,
        fields=db.list_fields(user_id),
        recent_activity=db.list_recent_advisories(user_id, limit=6),
    )


@auth_bp.put('/users/<user_id>')
@roles_required('owner', 'admin')
def update_user(user_id):
    data = request.get_json(silent=True) or {}
    target = db.get_user_by_id(user_id)
    if not target:
        return jsonify(success=False, message='User not found'), 404

    role = str(data['role']).lower() if 'role' in data else None
    is_active = data.get('is_active')
    if is_active is not None and not isinstance(is_active, bool):
        return jsonify(success=False, message='is_active must be true or false'), 400

    if g.user['role'] == 'owner':
        if target.get('managed_by') != g.user['id'] or target['role'] in ('owner', 'admin') or role in ('owner', 'admin'):
            return jsonify(success=False, message='You can only manage farmer/staff accounts assigned to your enterprise'), 403

    updated, error = db.update_user_access(user_id, role, is_active)
    if error:
        return jsonify(success=False, message=error), 400
    return jsonify(success=True, user=updated)
