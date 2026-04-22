"""
predict.py
Loads trained XGBoost model and runs predictions + SHAP on the full dataset.
Saves predictions to data/predictions.csv and data/shap_values.json.
"""

import os
import sys
import json
import pickle

import numpy as np
import pandas as pd
import shap

# Allow import from parent backend directory when run directly
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from ml.features import get_feature_matrix

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "users.csv")
PRED_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "predictions.csv")
SHAP_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "shap_values.json")
ARTEFACTS_DIR = os.path.join(os.path.dirname(__file__), "artefacts")

THRESHOLD = 0.35


def load_model():
    with open(os.path.join(ARTEFACTS_DIR, "xgb_model.pkl"), "rb") as f:
        model = pickle.load(f)
    return model


def risk_tier(score: float) -> str:
    if score >= 75:
        return "High"
    elif score >= 50:
        return "Medium"
    return "Low"


def top_shap_features(shap_row: np.ndarray, feature_names: list, n: int = 3):
    """Return top-n features by absolute SHAP value with their contribution direction."""
    indices = np.argsort(np.abs(shap_row))[::-1][:n]
    return [
        {
            "feature": feature_names[i],
            "shap_value": round(float(shap_row[i]), 4),
            "direction": "↑ risk" if shap_row[i] > 0 else "↓ risk",
        }
        for i in indices
    ]


def run_predictions():
    print("[predict] Loading model …")
    model = load_model()
    df = pd.read_csv(DATA_PATH)

    X, _, feature_names = get_feature_matrix(df)

    print("[predict] Scoring all users …")
    probs = model.predict_proba(X)[:, 1]
    risk_scores = np.round(probs * 100, 2)

    print("[predict] Computing SHAP explanations …")
    explainer = shap.TreeExplainer(model)
    shap_vals = explainer.shap_values(X)  # shape (n, features)

    df["churn_probability"] = np.round(probs, 4)
    df["risk_score"] = risk_scores
    df["risk_tier"] = [risk_tier(s) for s in risk_scores]

    # Save predictions CSV
    df.to_csv(PRED_PATH, index=False)
    print(f"[predict] Saved predictions → {PRED_PATH}")

    # Save per-user SHAP top-3
    shap_data = {}
    for i, uid in enumerate(df["user_id"]):
        shap_data[uid] = top_shap_features(shap_vals[i], feature_names)

    with open(SHAP_PATH, "w") as f:
        json.dump(shap_data, f)
    print(f"[predict] Saved SHAP values → {SHAP_PATH}")

    return df, shap_data


if __name__ == "__main__":
    run_predictions()
