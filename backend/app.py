from flask import Flask, request, jsonify, session
from flask_cors import CORS
import pandas as pd
import numpy as np
import joblib
import os
import json
import hashlib

app = Flask(__name__)
app.secret_key = "fraud_detection_secret_key"
CORS(app, supports_credentials=True)

# Load models
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
scaler = joblib.load(os.path.join(BASE_DIR, "models", "scaler.pkl"))
model = joblib.load(os.path.join(BASE_DIR, "models", "random_forest_model.pkl"))

FEATURES = ["A_1","A_2","A_3","A_4","A_5","A_6","A_7","A_8","A_9","A_10","A_11","A_12","A_13","A_14"]

USERS_FILE = os.path.join(BASE_DIR, "users.json")

def load_users():
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE) as f:
            return json.load(f)
    # default users
    defaults = {
        "admin": {"password": _hash("password123"), "email": "admin@fraudguard.com"},
        "analyst": {"password": _hash("fraud2024"), "email": "analyst@fraudguard.com"},
    }
    save_users(defaults)
    return defaults

def save_users(users):
    with open(USERS_FILE, "w") as f:
        json.dump(users, f)

def _hash(pw):
    return hashlib.sha256(pw.encode()).hexdigest()

# Load dataset once at startup
CSV_PATH = os.path.join(BASE_DIR, "..", "Credit_Card_Fraud_Detection.csv")
df_global = pd.read_csv(CSV_PATH)

def run_predictions(df):
    X = df[FEATURES].copy()
    X_scaled = scaler.transform(X)
    preds = model.predict(X_scaled)
    probs = model.predict_proba(X_scaled)[:, 1]
    df = df.copy()
    df["Prediction"] = ["Fraud" if p == 1 else "Genuine" for p in preds]
    df["Risk_Score"] = np.round(probs * 100, 2)
    return df

df_predicted = run_predictions(df_global)

@app.route("/api/register", methods=["POST"])
def register():
    data = request.json
    username = data.get("username", "").strip()
    password = data.get("password", "")
    email = data.get("email", "").strip()
    if not username or not password or not email:
        return jsonify({"success": False, "message": "All fields are required."}), 400
    users = load_users()
    if username in users:
        return jsonify({"success": False, "message": "Username already exists."}), 409
    users[username] = {"password": _hash(password), "email": email}
    save_users(users)
    return jsonify({"success": True, "message": "Account created successfully."})

@app.route("/api/login", methods=["POST"])
def login():
    data = request.json
    username = data.get("username", "")
    password = data.get("password", "")
    users = load_users()
    user = users.get(username)
    if user and user["password"] == _hash(password):
        session["user"] = username
        return jsonify({"success": True, "username": username})
    return jsonify({"success": False, "message": "Invalid credentials"}), 401

@app.route("/api/logout", methods=["POST"])
def logout():
    session.pop("user", None)
    return jsonify({"success": True})

@app.route("/api/kpis", methods=["GET"])
def kpis():
    df = df_predicted
    total = len(df)
    fraud_count = int((df["Prediction"] == "Fraud").sum())
    genuine_count = total - fraud_count
    fraud_pct = round(fraud_count / total * 100, 2)
    total_amount = round(float(df["A_14"].sum()), 2)
    avg_amount = round(float(df["A_14"].mean()), 2)
    high_risk = int((df["Risk_Score"] >= 70).sum())
    return jsonify({
        "total_transactions": total,
        "fraud_transactions": fraud_count,
        "genuine_transactions": genuine_count,
        "fraud_percentage": fraud_pct,
        "total_amount": total_amount,
        "avg_amount": avg_amount,
        "high_risk_transactions": high_risk
    })

@app.route("/api/fraud-vs-genuine", methods=["GET"])
def fraud_vs_genuine():
    df = df_predicted
    counts = df["Prediction"].value_counts().to_dict()
    return jsonify(counts)

@app.route("/api/risk-distribution", methods=["GET"])
def risk_distribution():
    df = df_predicted
    bins = [0, 20, 40, 60, 80, 100]
    labels = ["0-20", "20-40", "40-60", "60-80", "80-100"]
    df["risk_bin"] = pd.cut(df["Risk_Score"], bins=bins, labels=labels, include_lowest=True)
    dist = df["risk_bin"].value_counts().sort_index().to_dict()
    return jsonify(dist)

@app.route("/api/feature-distribution", methods=["GET"])
def feature_distribution():
    df = df_predicted
    fraud_df = df[df["Prediction"] == "Fraud"]
    genuine_df = df[df["Prediction"] == "Genuine"]
    result = {}
    for f in ["A_2", "A_3", "A_7", "A_13", "A_14"]:
        result[f] = {
            "fraud_mean": round(float(fraud_df[f].mean()), 3),
            "genuine_mean": round(float(genuine_df[f].mean()), 3)
        }
    return jsonify(result)

@app.route("/api/transactions", methods=["GET"])
def transactions():
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    filter_type = request.args.get("filter", "all")
    df = df_predicted.copy()
    if filter_type == "fraud":
        df = df[df["Prediction"] == "Fraud"]
    elif filter_type == "genuine":
        df = df[df["Prediction"] == "Genuine"]
    total = len(df)
    start = (page - 1) * per_page
    end = start + per_page
    page_df = df.iloc[start:end]
    cols = ["Customer_ID"] + FEATURES + ["Prediction", "Risk_Score"]
    records = page_df[cols].to_dict(orient="records")
    return jsonify({"total": total, "page": page, "per_page": per_page, "data": records})

@app.route("/api/predict", methods=["POST"])
def predict_single():
    data = request.json
    try:
        row = pd.DataFrame([{f: float(data[f]) for f in FEATURES}])
        scaled = scaler.transform(row)
        pred = model.predict(scaled)[0]
        prob = model.predict_proba(scaled)[0][1]
        return jsonify({
            "prediction": "Fraud" if pred == 1 else "Genuine",
            "risk_score": round(float(prob) * 100, 2),
            "context": data.get("context", {})
        })
    except KeyError as e:
        return jsonify({"error": f"Missing feature: {e}"}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    app.run(debug=True, port=5000)
