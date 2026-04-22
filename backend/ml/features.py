"""
features.py
RFM-adapted feature engineering for ChurnSense.
Returns the feature matrix ready for model training / inference.
"""

import pandas as pd
import numpy as np

FEATURE_COLS = [
    "days_since_last_login",
    "sessions_last_7_days",
    "lessons_completed_rate",
    "completion_velocity_change",
    "forum_posts_count",
    "assignment_submit_rate",
    "quiz_avg_score",
    "streak_broken_count",
    "content_type_diversity",
    "time_in_app_last_7d",
]

TARGET_COL = "churned"


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Return a copy of df with all engineered features filled and normalised."""
    df = df.copy()

    # --- fill any missing values with median ---
    for col in FEATURE_COLS:
        if col in df.columns:
            df[col] = df[col].fillna(df[col].median())

    # --- derived features (added on top of raw) ---
    df["engagement_drop_rate"] = (
        df["lessons_completed_rate"] - df["completion_velocity_change"]
    ).clip(0, 1)

    df["login_frequency_score"] = np.where(
        df["sessions_last_7_days"] == 0,
        0,
        np.log1p(df["sessions_last_7_days"]),
    )

    return df


def get_feature_matrix(df: pd.DataFrame):
    """Return X (features) and y (target) arrays."""
    df = build_features(df)
    extended_features = FEATURE_COLS + ["engagement_drop_rate", "login_frequency_score"]
    X = df[extended_features].values
    y = df[TARGET_COL].values if TARGET_COL in df.columns else None
    return X, y, extended_features
