"""
simulate_data.py
Generates 2,000 synthetic EdTech user behavioral records and
saves them to data/users.csv and data/churnsense.db (SQLite).
"""

import os
import sqlite3
import numpy as np
import pandas as pd

SEED = 42
N_USERS = 2000
DATA_DIR = os.path.dirname(__file__)
CSV_PATH = os.path.join(DATA_DIR, "users.csv")
DB_PATH = os.path.join(DATA_DIR, "churnsense.db")


def simulate_users(n: int = N_USERS, seed: int = SEED) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    user_ids = [f"U{str(i).zfill(5)}" for i in range(1, n + 1)]

    # ----- raw behavioural signals -----
    days_since_last_login = rng.integers(0, 30, size=n).astype(float)
    sessions_last_7_days = rng.integers(0, 20, size=n).astype(float)
    lessons_completed_rate = np.clip(rng.normal(0.55, 0.25, size=n), 0, 1)
    completion_velocity_change = np.clip(rng.normal(-0.05, 0.2, size=n), -1, 1)
    forum_posts_count = rng.integers(0, 50, size=n).astype(float)
    assignment_submit_rate = np.clip(rng.normal(0.6, 0.25, size=n), 0, 1)
    quiz_avg_score = np.clip(rng.normal(65, 20, size=n), 0, 100)
    streak_broken_count = rng.integers(0, 15, size=n).astype(float)
    content_type_diversity = rng.integers(1, 8, size=n).astype(float)
    time_in_app_last_7d = np.clip(rng.normal(120, 80, size=n), 0, 600)

    # ----- derive churn label (realistic business rules) -----
    churn_score = (
        0.30 * (days_since_last_login / 30)
        + 0.20 * (1 - sessions_last_7_days / 20)
        + 0.15 * (1 - lessons_completed_rate)
        + 0.10 * np.clip(-completion_velocity_change, 0, 1)
        + 0.10 * (1 - assignment_submit_rate)
        + 0.08 * (streak_broken_count / 15)
        + 0.07 * (1 - time_in_app_last_7d / 600)
    )
    noise = rng.normal(0, 0.05, size=n)
    churn_prob = np.clip(churn_score + noise, 0, 1)
    churned = (churn_prob > 0.55).astype(int)

    # ----- risk tier (model output will refine this later) -----
    risk_score = np.round(churn_prob * 100, 2)
    risk_tier = pd.cut(
        risk_score,
        bins=[-1, 50, 75, 101],
        labels=["Low", "Medium", "High"],
    )

    # ----- signup date & last login date -----
    signup_days_ago = rng.integers(30, 180, size=n)
    signup_dates = pd.Series(
        pd.Timestamp("2024-01-01") + pd.to_timedelta(rng.integers(0, 300, size=n), unit="D")
    )
    last_login_dates = pd.Series(
        signup_dates + pd.to_timedelta(
            (signup_days_ago - days_since_last_login).astype(int), unit="D"
        )
    )

    # ----- intervention recommendation (rule-based for labelled data) -----
    def recommend(row):
        if row["risk_tier"] == "High":
            if row["lessons_completed_rate"] < 0.3:
                return "Easier content path + discount offer"
            elif row["days_since_last_login"] > 7:
                return "Personal 'we miss you' outreach"
            else:
                return "1-on-1 tutoring session offer"
        elif row["risk_tier"] == "Medium":
            return "Curated content + push notification"
        else:
            return "Gamification badge + streak reminder"

    df = pd.DataFrame(
        {
            "user_id": user_ids,
            "signup_date": signup_dates.dt.strftime("%Y-%m-%d"),
            "last_login_date": last_login_dates.dt.strftime("%Y-%m-%d"),
            "days_since_last_login": days_since_last_login,
            "sessions_last_7_days": sessions_last_7_days,
            "lessons_completed_rate": np.round(lessons_completed_rate, 4),
            "completion_velocity_change": np.round(completion_velocity_change, 4),
            "forum_posts_count": forum_posts_count,
            "assignment_submit_rate": np.round(assignment_submit_rate, 4),
            "quiz_avg_score": np.round(quiz_avg_score, 2),
            "streak_broken_count": streak_broken_count,
            "content_type_diversity": content_type_diversity,
            "time_in_app_last_7d": np.round(time_in_app_last_7d, 1),
            "churned": churned,
            "churn_probability": np.round(churn_prob, 4),
            "risk_score": risk_score,
            "risk_tier": risk_tier.astype(str),
        }
    )

    df["intervention"] = df.apply(recommend, axis=1)
    return df


def save_to_sqlite(df: pd.DataFrame, db_path: str = DB_PATH):
    conn = sqlite3.connect(db_path)
    df.to_sql("users", conn, if_exists="replace", index=False)
    conn.close()
    print(f"[simulate_data] Saved {len(df)} rows to {db_path}")


if __name__ == "__main__":
    print("[simulate_data] Generating synthetic EdTech dataset …")
    df = simulate_users()
    df.to_csv(CSV_PATH, index=False)
    print(f"[simulate_data] Saved {len(df)} rows to {CSV_PATH}")
    print(f"  Churn rate: {df['churned'].mean():.1%}")
    print(f"  High risk : {(df['risk_tier']=='High').mean():.1%}")
    print(f"  Medium    : {(df['risk_tier']=='Medium').mean():.1%}")
    print(f"  Low       : {(df['risk_tier']=='Low').mean():.1%}")
    save_to_sqlite(df)
