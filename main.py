from flask import Flask, request, jsonify, session, send_from_directory, redirect
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import os

app = Flask(__name__, static_url_path='', static_folder='.')
app.secret_key = "replace_this_with_a_real_secret_for_prod"

# Enable CORS for same-origin dev usage (we serve static files from Flask,
# so same origin is used; supports_credentials kept True for clarity)
CORS(app, supports_credentials=True)

# Simple in-memory user store (for demo). Replace with DB for production.
users = {}

@app.route('/')
def root():
    return redirect('/auth.html')

# Register
@app.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if not username or not password:
        return jsonify({"error": "username & password required"}), 400
    if username in users:
        return jsonify({"error": "User already exists"}), 400

    users[username] = generate_password_hash(password)
    return jsonify({"message": "User registered successfully"}), 200

# Login
@app.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    hashed = users.get(username)
    if not hashed or not check_password_hash(hashed, password):
        return jsonify({"error": "Invalid credentials"}), 401

    session["username"] = username
    return jsonify({"message": "Login successful"}), 200

# Logout
@app.route("/logout", methods=["POST"])
def logout():
    session.pop("username", None)
    return jsonify({"message": "Logged out"}), 200

# Check auth
@app.route("/check-auth", methods=["GET"])
def check_auth():
    if "username" in session:
        return jsonify({"authenticated": True, "username": session["username"]}), 200
    return jsonify({"authenticated": False}), 401

# Example API endpoints (placeholders)
@app.route("/upload", methods=["POST"])
def upload():
    if "username" not in session:
        return jsonify({"error": "Unauthorized"}), 401
    f = request.files.get("file")
    if not f:
        return jsonify({"error": "No file uploaded"}), 400
    os.makedirs("uploads", exist_ok=True)
    path = os.path.join("uploads", f.filename)
    f.save(path)
    return jsonify({"message": "Uploaded", "filename": f.filename}), 200

@app.route("/separate", methods=["POST"])
def separate():
    if "username" not in session:
        return jsonify({"error": "Unauthorized"}), 401
    # Placeholder demo: you'd run Spleeter/Demucs here and return stem URLs.
    stems = [
        {"name": "Vocals", "url": "/uploads/vocals.wav"},
        {"name": "Guitar", "url": "/uploads/guitar.wav"},
        {"name": "Drums", "url": "/uploads/drums.wav"},
    ]
    return jsonify({"stems": stems}), 200

@app.route("/apply_tone", methods=["POST"])
def apply_tone():
    if "username" not in session:
        return jsonify({"error": "Unauthorized"}), 401
    # Placeholder: return a processed file if present. For demo we return the first uploaded file.
    uploads = os.listdir("uploads") if os.path.isdir("uploads") else []
    if not uploads:
        return jsonify({"error": "No processed file available"}), 404
    # send the first file
    return send_from_directory("uploads", uploads[0], as_attachment=True)

# Serve static files (html, css, js)
@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

if __name__ == '__main__':
    # Debug server for local testing
    app.run(host='127.0.0.1', port=8000, debug=True)
