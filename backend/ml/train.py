"""
train.py
Trains Logistic Regression (baseline) + XGBoost (final model).
Saves model artefacts to backend/ml/artefacts/.
Targets: AUC-ROC > 0.82, Recall > 0.85 at threshold 0.35.
"""

import os
import pickle
import json

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    roc_auc_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)
from sklearn.preprocessing import StandardScaler
import xgboost as xgb
import shap

from features import get_feature_matrix

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "users.csv")
ARTEFACTS_DIR = os.path.join(os.path.dirname(__file__), "artefacts")
os.makedirs(ARTEFACTS_DIR, exist_ok=True)

THRESHOLD = 0.35


def evaluate(y_true, y_prob, threshold=THRESHOLD):
    y_pred = (y_prob >= threshold).astype(int)
    return {
        "auc_roc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
        "threshold": threshold,
    }


def train():
    print("[train] Loading data …")
    df = pd.read_csv(DATA_PATH)
    X, y, feature_names = get_feature_matrix(df)

    # 70 / 15 / 15 split
    X_temp, X_holdout, y_temp, y_holdout = train_test_split(
        X, y, test_size=0.15, random_state=42, stratify=y
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp, test_size=0.1765, random_state=42, stratify=y_temp
    )
    print(f"  Train: {len(X_train)} | Val: {len(X_val)} | Holdout: {len(X_holdout)}")

    # ---- Baseline: Logistic Regression ----
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_val_scaled = scaler.transform(X_val)
    X_holdout_scaled = scaler.transform(X_holdout)

    lr = LogisticRegression(max_iter=1000, random_state=42)
    lr.fit(X_train_scaled, y_train)
    lr_metrics = evaluate(y_holdout, lr.predict_proba(X_holdout_scaled)[:, 1])
    print(f"[Logistic Regression] AUC-ROC: {lr_metrics['auc_roc']} | Recall: {lr_metrics['recall']}")

    # ---- XGBoost ----
    scale_pos_weight = float((y_train == 0).sum() / max((y_train == 1).sum(), 1))
    xgb_model = xgb.XGBClassifier(
        n_estimators=300,
        max_depth=5,
        learning_rate=0.05,
        scale_pos_weight=scale_pos_weight,
        use_label_encoder=False,
        eval_metric="auc",
        random_state=42,
        early_stopping_rounds=20,
        verbosity=0,
    )
    xgb_model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )
    xgb_probs = xgb_model.predict_proba(X_holdout)[:, 1]
    xgb_metrics = evaluate(y_holdout, xgb_probs)
    print(f"[XGBoost]            AUC-ROC: {xgb_metrics['auc_roc']} | Recall: {xgb_metrics['recall']}")

    # ---- SHAP values (sample 200 for speed) ----
    print("[train] Computing SHAP values …")
    explainer = shap.TreeExplainer(xgb_model)
    X_sample = X_holdout[:200]
    shap_values = explainer.shap_values(X_sample)
    mean_abs_shap = np.abs(shap_values).mean(axis=0)
    feature_importance = dict(zip(feature_names, mean_abs_shap.tolist()))
    sorted_importance = dict(
        sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
    )

    # ---- Persist artefacts ----
    with open(os.path.join(ARTEFACTS_DIR, "xgb_model.pkl"), "wb") as f:
        pickle.dump(xgb_model, f)
    with open(os.path.join(ARTEFACTS_DIR, "scaler.pkl"), "wb") as f:
        pickle.dump(scaler, f)
    with open(os.path.join(ARTEFACTS_DIR, "lr_model.pkl"), "wb") as f:
        pickle.dump(lr, f)

    metrics_payload = {
        "xgboost": xgb_metrics,
        "logistic_regression": lr_metrics,
        "feature_importance": sorted_importance,
        "feature_names": feature_names,
        "threshold": THRESHOLD,
        "train_size": len(X_train),
        "val_size": len(X_val),
        "holdout_size": len(X_holdout),
        "churn_rate": round(float(y.mean()), 4),
    }
    with open(os.path.join(ARTEFACTS_DIR, "metrics.json"), "w") as f:
        json.dump(metrics_payload, f, indent=2)

    print(f"\n✅  Training complete!")
    print(f"   AUC-ROC  : {xgb_metrics['auc_roc']} (target > 0.82)")
    print(f"   Recall   : {xgb_metrics['recall']} (target > 0.85)")
    print(f"   Precision: {xgb_metrics['precision']}")
    print(f"   Artefacts: {ARTEFACTS_DIR}")
    return xgb_model, scaler, metrics_payload


if __name__ == "__main__":
    train()
