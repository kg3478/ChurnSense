# 📚 ChurnSense Documentation Hub

Welcome to the central documentation repository for **ChurnSense** — an end-to-end Machine Learning Early Warning System and Intervention Engine for EdTech user retention.

This documentation suite covers everything from high-level product strategy and behavioral economics to low-level XGBoost hyperparameter tuning, SHAP explainability mathematics, REST API contracts, and system architecture.

---

## 🗺️ Documentation Directory

| Document | Description | Key Topics |
| :--- | :--- | :--- |
| [📐 System Architecture](architecture.md) | Full architectural blueprint and component interactions | 4-tier architecture, data ingestion, ML scoring pipeline, FastAPI microservices, React SPA, enterprise scalability |
| [🔄 User Flow & Journeys](user_flow.md) | Persona journeys, user flows, and state machine transitions | PM & Growth Lead workflows, UI drill-downs, churn lifecycle state transitions, intervention dispatch loops |
| [🧠 ML Pipeline & Model Card](ml_pipeline.md) | Machine learning specs, feature engineering, and model evaluation | RFM feature store, XGBoost vs Logistic Regression, recall-optimized threshold (0.35), SHAP TreeExplainer, drift monitoring |
| [📋 Product Requirements (PRD)](prd.md) | Core product requirements, hypotheses, personas, and scope | Problem statement, user personas, user stories with acceptance criteria, KPI framework, GDPR/PDPA compliance |
| [📓 Decision Journal](decision_journal.md) | Architectural trade-offs and product rationale | 6 major architectural and product forks: threshold tuning, XAI vs black box, API-first vs monolith, SQLite pragmatism |
| [🔬 A/B Testing & ROI Framework](ab_testing_framework.md) | Statistical experimentation model and unit economics | Holdout splits, two-sample t-tests, 14-day cohort decay modeling, CAC recovery, Cost per Retained User analysis |
| [🔌 REST API Reference](api_reference.md) | Comprehensive API contracts and schema specifications | Endpoint definitions (`/dashboard`, `/users`, `/ab-test`, `/report`), request/response JSON schemas, curl examples |

---

## 🌟 Executive Summary

EdTech platforms lose **60% to 80%** of newly enrolled users within 30 days of signup. With Customer Acquisition Costs (CAC) ranging from **₹3,200 to ₹9,600** ($40–$120), losing a student in their first month burns acquisition spend before any Customer Lifetime Value (LTV) can be amortized.

Traditional churn prevention is **reactive**: an automated email is triggered days after a user has completely stopped engaging. By that time, reactivation rates rarely exceed 3–5%.

**ChurnSense** transforms this reactive cycle into a **proactive intervention engine**:
1. **Detects Early Behavioral Drop-off:** Analyzes 10+ behavioral signals (session velocity, assignment completion, quiz performance, streak fractures) 7–14 days before a user churns.
2. **Optimizes for Recall (>91%):** Tunes classification thresholds down to `0.35` based on business cost asymmetry (missing a churning user costs ₹6,500; sending a preventative nudge costs ₹160).
3. **Explains Root Causes via SHAP:** Provides the top 3 driving behavioral factors for every flagged user to eliminate black-box distrust.
4. **Recommends Personalized Interventions:** Matches risk severity and primary drop-off triggers with targeted retention playbooks (e.g., content path restructuring vs. 1-on-1 tutoring).
5. **Validates Business ROI:** Built-in A/B simulation engine proving a **>20% relative retention lift** with a Cost per Retained User under ₹400.

---

## 🖼️ Architectural & Workflow Overviews

### System Architecture Overview
![System Architecture](assets/system_architecture.png)

### User Flow & Retention Lifecycle
![User Flow Lifecycle](assets/user_flow_lifecycle.png)

---

## ⚡ Tech Stack Quick Reference

```
┌───────────────────────────────────────────────────────────┐
│                       CHURNSENSE                          │
├─────────────────┬─────────────────────────────────────────┤
│ Frontend        │ React 18 · Vite · Recharts · Vanilla CSS│
├─────────────────┼─────────────────────────────────────────┤
│ Backend API     │ Python 3.11+ · FastAPI · Uvicorn        │
├─────────────────┼─────────────────────────────────────────┤
│ Machine Learning│ XGBoost 2.0 · Scikit-Learn · SHAP       │
├─────────────────┼─────────────────────────────────────────┤
│ Data & Stats    │ Pandas · NumPy · SciPy · SQLite3        │
├─────────────────┼─────────────────────────────────────────┤
│ Deployment      │ Vercel (Frontend) · Render (Backend)    │
└─────────────────┴─────────────────────────────────────────┘
```

---

## 🚀 Getting Started

To explore the codebase and run ChurnSense locally:

```bash
# 1. Clone the repository
git clone https://github.com/kg3478/ChurnSense.git
cd ChurnSense

# 2. Run the one-command startup script
chmod +x start.sh
./start.sh
```

- **Frontend UI:** [http://localhost:5173](http://localhost:5173)
- **FastAPI Interactive Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Live Cloud Deployment:** [https://churn-sense.vercel.app](https://churn-sense.vercel.app)
