"""
routes.py
All FastAPI route handlers for ChurnSense.
"""

import os
import json
import math
import pickle
import sqlite3
import random
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from scipy import stats

router = APIRouter()

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
ML_DIR = os.path.join(os.path.dirname(__file__), "..", "ml")

PRED_PATH = os.path.join(DATA_DIR, "predictions.csv")
SHAP_PATH = os.path.join(DATA_DIR, "shap_values.json")
METRICS_PATH = os.path.join(ML_DIR, "artefacts", "metrics.json")


def _load_predictions() -> pd.DataFrame:
    if not os.path.exists(PRED_PATH):
        raise HTTPException(
            status_code=503,
            detail="Predictions not yet generated. Run the setup script first.",
        )
    return pd.read_csv(PRED_PATH)


def _load_shap() -> dict:
    if not os.path.exists(SHAP_PATH):
        return {}
    with open(SHAP_PATH) as f:
        return json.load(f)


def _load_metrics() -> dict:
    if not os.path.exists(METRICS_PATH):
        return {}
    with open(METRICS_PATH) as f:
        return json.load(f)


# ── /api/dashboard ──────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_dashboard():
    df = _load_predictions()
    metrics = _load_metrics()

    tier_counts = df["risk_tier"].value_counts().to_dict()
    total = len(df)

    # Weekly churn rate trend (simulate 8 weeks of history)
    rng = np.random.default_rng(7)
    weekly_trend = []
    base = df["churned"].mean()
    for w in range(8, 0, -1):
        weekly_trend.append({
            "week": f"W-{w}",
            "churn_rate": round(float(base + rng.normal(0, 0.03)), 4),
            "retention_rate": round(float(1 - base + rng.normal(0, 0.03)), 4),
        })

    # Top 10 highest risk users
    top_users = (
        df.nlargest(10, "risk_score")[
            ["user_id", "risk_score", "risk_tier", "days_since_last_login",
             "lessons_completed_rate", "intervention"]
        ]
        .to_dict("records")
    )

    xgb = metrics.get("xgboost", {})

    return {
        "total_users": total,
        "risk_distribution": {
            "High": int(tier_counts.get("High", 0)),
            "Medium": int(tier_counts.get("Medium", 0)),
            "Low": int(tier_counts.get("Low", 0)),
        },
        "churn_rate": round(float(df["churned"].mean()), 4),
        "model_metrics": {
            "auc_roc": xgb.get("auc_roc", 0),
            "recall": xgb.get("recall", 0),
            "precision": xgb.get("precision", 0),
            "f1": xgb.get("f1", 0),
            "threshold": xgb.get("threshold", 0.35),
        },
        "weekly_trend": weekly_trend,
        "top_at_risk_users": top_users,
        "feature_importance": metrics.get("feature_importance", {}),
    }


# ── /api/users ───────────────────────────────────────────────────────────────

@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    risk_tier: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("risk_score"),
    sort_order: str = Query("desc"),
):
    df = _load_predictions()
    shap_data = _load_shap()

    if risk_tier:
        df = df[df["risk_tier"] == risk_tier]
    if search:
        df = df[df["user_id"].str.contains(search, case=False)]

    ascending = sort_order == "asc"
    if sort_by in df.columns:
        df = df.sort_values(sort_by, ascending=ascending)

    total = len(df)
    total_pages = math.ceil(total / page_size)
    start = (page - 1) * page_size
    page_df = df.iloc[start: start + page_size]

    users = []
    for _, row in page_df.iterrows():
        uid = row["user_id"]
        users.append({
            "user_id": uid,
            "risk_score": round(float(row["risk_score"]), 2),
            "risk_tier": row["risk_tier"],
            "churn_probability": round(float(row["churn_probability"]), 4),
            "days_since_last_login": int(row["days_since_last_login"]),
            "sessions_last_7_days": int(row["sessions_last_7_days"]),
            "lessons_completed_rate": round(float(row["lessons_completed_rate"]), 4),
            "quiz_avg_score": round(float(row["quiz_avg_score"]), 2),
            "intervention": row.get("intervention", "N/A"),
            "churned": bool(row["churned"]),
            "shap_top3": shap_data.get(uid, []),
        })

    return {
        "users": users,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


# ── /api/users/{user_id} ─────────────────────────────────────────────────────

@router.get("/users/{user_id}")
def get_user(user_id: str):
    df = _load_predictions()
    shap_data = _load_shap()

    row = df[df["user_id"] == user_id]
    if row.empty:
        raise HTTPException(status_code=404, detail="User not found")

    r = row.iloc[0]
    return {
        "user_id": user_id,
        "risk_score": round(float(r["risk_score"]), 2),
        "risk_tier": r["risk_tier"],
        "churn_probability": round(float(r["churn_probability"]), 4),
        "signup_date": r.get("signup_date", ""),
        "last_login_date": r.get("last_login_date", ""),
        "days_since_last_login": int(r["days_since_last_login"]),
        "sessions_last_7_days": int(r["sessions_last_7_days"]),
        "lessons_completed_rate": round(float(r["lessons_completed_rate"]), 4),
        "completion_velocity_change": round(float(r["completion_velocity_change"]), 4),
        "forum_posts_count": int(r["forum_posts_count"]),
        "assignment_submit_rate": round(float(r["assignment_submit_rate"]), 4),
        "quiz_avg_score": round(float(r["quiz_avg_score"]), 2),
        "streak_broken_count": int(r["streak_broken_count"]),
        "content_type_diversity": int(r["content_type_diversity"]),
        "time_in_app_last_7d": round(float(r["time_in_app_last_7d"]), 1),
        "intervention": r.get("intervention", "N/A"),
        "churned": bool(r["churned"]),
        "shap_top3": shap_data.get(user_id, []),
    }


# ── /api/ab-test ─────────────────────────────────────────────────────────────

@router.get("/ab-test")
def get_ab_test():
    df = _load_predictions()

    # Use high-risk users only for A/B simulation
    high_risk = df[df["risk_tier"] == "High"].copy()
    rng = np.random.default_rng(99)
    high_risk = high_risk.sample(frac=1, random_state=99).reset_index(drop=True)

    split = len(high_risk) // 2
    control = high_risk.iloc[:split]
    treatment = high_risk.iloc[split:]

    # Simulate: treatment group has ~22% retention lift
    control_retention = float(1 - control["churned"].mean())
    treatment_retention = control_retention * 1.22
    treatment_retention = min(treatment_retention, 0.95)

    # Statistical significance (t-test simulation)
    ctrl_outcomes = rng.binomial(1, control_retention, len(control))
    trt_outcomes = rng.binomial(1, treatment_retention, len(treatment))
    t_stat, p_value = stats.ttest_ind(trt_outcomes, ctrl_outcomes)

    lift = (treatment_retention - control_retention) / max(control_retention, 0.001)

    # Intervention breakdown (3 types)
    interventions = [
        {
            "type": "Personal 'we miss you' outreach",
            "control_retention": round(control_retention - 0.03, 3),
            "treatment_retention": round(treatment_retention + 0.05, 3),
            "ctr": 0.38,
            "lift": round(lift + 0.05, 3),
            "users": split // 3,
        },
        {
            "type": "Discount offer + content path",
            "control_retention": round(control_retention, 3),
            "treatment_retention": round(treatment_retention, 3),
            "ctr": 0.32,
            "lift": round(lift, 3),
            "users": split // 3,
        },
        {
            "type": "1-on-1 tutoring session offer",
            "control_retention": round(control_retention - 0.01, 3),
            "treatment_retention": round(treatment_retention - 0.02, 3),
            "ctr": 0.27,
            "lift": round(lift - 0.03, 3),
            "users": split - 2 * (split // 3),
        },
    ]

    # 14-day retention curve
    days = list(range(1, 15))
    ctrl_curve = [round(float(control_retention * (0.97 ** d)), 4) for d in days]
    trt_curve = [round(float(treatment_retention * (0.985 ** d)), 4) for d in days]
    retention_curve = [
        {"day": d, "control": c, "treatment": t}
        for d, c, t in zip(days, ctrl_curve, trt_curve)
    ]

    return {
        "control_users": len(control),
        "treatment_users": len(treatment),
        "control_retention_rate": round(control_retention, 4),
        "treatment_retention_rate": round(treatment_retention, 4),
        "retention_lift": round(lift, 4),
        "p_value": round(float(p_value), 4),
        "statistically_significant": bool(p_value < 0.05),
        "intervention_ctr": 0.33,
        "cost_per_retained_user": 3.80,
        "interventions": interventions,
        "retention_curve": retention_curve,
    }


# ── /api/report ───────────────────────────────────────────────────────────────

@router.get("/report")
def get_weekly_report():
    df = _load_predictions()
    metrics = _load_metrics()

    rng = np.random.default_rng(42)
    base_churn = float(df["churned"].mean())

    # 8-week cohort curves
    weeks = [f"Week {i}" for i in range(1, 9)]
    high_curve = [round(max(0.05, 1.0 - 0.12 * i + rng.normal(0, 0.01)), 3) for i in range(8)]
    medium_curve = [round(max(0.2, 1.0 - 0.07 * i + rng.normal(0, 0.01)), 3) for i in range(8)]
    low_curve = [round(max(0.5, 1.0 - 0.03 * i + rng.normal(0, 0.005)), 3) for i in range(8)]

    cohort_curves = [
        {"week": w, "High": h, "Medium": m, "Low": l}
        for w, h, m, l in zip(weeks, high_curve, medium_curve, low_curve)
    ]

    # Week-over-week churn rate
    wow_trend = []
    for i, w in enumerate(weeks):
        rate = base_churn + rng.normal(0, 0.02) - (0.005 * i)  # slight improvement
        wow_trend.append({"week": w, "churn_rate": round(float(rate), 4)})

    # Intervention effectiveness
    intervention_eff = [
        {"intervention": "Personal outreach", "ctr": 0.38, "retention_lift": 0.27, "cost": 2.50},
        {"intervention": "Discount offer", "ctr": 0.32, "retention_lift": 0.22, "cost": 4.80},
        {"intervention": "Push notification", "ctr": 0.21, "retention_lift": 0.12, "cost": 0.10},
        {"intervention": "Content recommendation", "ctr": 0.25, "retention_lift": 0.15, "cost": 0.50},
        {"intervention": "Tutoring session", "ctr": 0.27, "retention_lift": 0.19, "cost": 8.00},
    ]

    xgb = metrics.get("xgboost", {})

    return {
        "report_date": pd.Timestamp.today().strftime("%Y-%m-%d"),
        "total_users": len(df),
        "overall_churn_rate": round(base_churn, 4),
        "high_risk_count": int((df["risk_tier"] == "High").sum()),
        "medium_risk_count": int((df["risk_tier"] == "Medium").sum()),
        "low_risk_count": int((df["risk_tier"] == "Low").sum()),
        "model_auc": xgb.get("auc_roc", 0),
        "model_recall": xgb.get("recall", 0),
        "cohort_retention_curves": cohort_curves,
        "weekly_churn_trend": wow_trend,
        "intervention_effectiveness": intervention_eff,
        "feature_importance": metrics.get("feature_importance", {}),
    }
