# Product Requirements Document (PRD): ChurnSense

**Product:** ChurnSense — Early Warning System for EdTech Churn
**Document Status:** Final
**Target Audience:** Engineering, Data Science, Growth Teams

---

## 1. Executive Summary

### 1.1 Problem Statement
EdTech platforms typically lose 60–80% of enrolled users within 30 days of signup. Customer Acquisition Cost (CAC) for EdTech averages ₹3,200–₹9,600 per user. Losing a user in the first month means burning CAC with zero LTV recovery. Current retention strategies are reactive (e.g., sending an automated email 3 days *after* a user stops logging in), resulting in abysmal click-through rates and high permanent churn.

### 1.2 The Solution
ChurnSense is an ML-powered predictive engine that shifts the intervention window from post-churn to pre-churn. By analyzing behavioral telemetry, it flags users 7-14 days before they drop out, explains *why* they are at risk, and recommends a targeted product intervention.

### 1.3 Hypothesis
If we identify high-risk users before they churn (optimizing for >85% recall) and deliver a personalized, timely intervention based on their specific behavioral drop-off, we can improve 30-day retention by >20% relative to a non-intervened control group.

---

## 2. User Personas

| Persona | Role | Pain Point | Desired Outcome |
| :--- | :--- | :--- | :--- |
| **Neha** | Product Manager | Doesn't know why users are leaving or which features to fix. | Understands churn drivers (via SHAP) to prioritize the roadmap. |
| **Rahul** | Growth/CRM Lead | Wasting budget sending generic discount emails to everyone. | A daily list of segmented at-risk users mapped to specific retention playbooks. |

---

## 3. Success Metrics (KPIs)

### Business Metrics
*   **30-Day Retention Lift:** >20% relative lift in the treatment group vs. control.
*   **Intervention CTR:** >30% engagement rate with recommended interventions.
*   **Cost per Retained User:** < ₹400 (ensuring retention cost is vastly lower than CAC).

### Machine Learning Metrics
*   **Recall (Sensitivity):** > 85%. Missing a churning user is expensive; we must catch as many as possible.
*   **AUC-ROC:** > 0.82. The model must effectively separate classes across thresholds.
*   **Explainability:** 100% of high-risk flags must be accompanied by top-3 SHAP driving features.

---

## 4. Scope and Non-Goals

**In Scope:**
*   Nightly batch processing of user behavioral data.
*   Risk segmentation (High, Medium, Low).
*   Interactive dashboard for PMs/Growth to view risk tiers and user explanations.
*   A/B test simulation dashboard for ROI reporting.

**Non-Goals:**
*   Real-time, sub-second latency streaming predictions (unnecessary for a 14-day warning window).
*   Building the actual email delivery/push notification system (we integrate with existing CRMs).
*   Replacing the human Customer Success team (we are augmenting them).

---

## 5. Core Features

### F1: Behavioral Feature Engineering (RFM Adapted)
The system must ingest raw telemetry and convert it into predictive features based on Recency, Frequency, and Engagement Depth (e.g., `days_since_last_login`, `completion_velocity_change`, `engagement_drop_rate`).

### F2: Predictive Segmentation Engine
An ML classifier (XGBoost) that scores every active user daily, segmenting them into:
*   **High Risk (Score >75):** Immediate, high-touch intervention required.
*   **Medium Risk (Score 50-75):** Automated nudge required.
*   **Low Risk (Score <50):** Monitor only.

### F3: Explainable AI (XAI) Panel
For every user flagged, the UI must display the top 3 features contributing to their risk score (using SHAP values) and the direction of the contribution (e.g., "Quiz scores dropped by 40%").

### F4: Intervention Recommendation System
A rules-based mapping engine that takes the user's risk tier and primary SHAP drivers to recommend an action (e.g., if risk is High and `lessons_completed_rate` is low, recommend "Easier content path + discount").

### F5: A/B Testing & Weekly Health Dashboards
A reporting suite to prove business value, showing cohort retention curves, week-over-week churn trends, and statistical significance of intervention efficacy.

---

## 6. Risks and Mitigations

*   **Model Drift:** User behavior changes over time. **Mitigation:** Implement automated weekly AUC monitoring and trigger retraining if AUC drops >5%.
*   **Black Box Rejection:** PMs ignoring the model because they don't understand it. **Mitigation:** SHAP values are a hard requirement for launch.
*   **Data Quality:** Missing behavioral logs. **Mitigation:** Robust imputation strategies in the feature engineering pipeline (median fills for continuous variables).
