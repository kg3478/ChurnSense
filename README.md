# ChurnSense 🎯 | AI Product Manager Portfolio

**Early Warning System & Retention Engine for EdTech User Dropout Prediction**

> **An end-to-end portfolio project demonstrating AI Product Management and Full-Stack Machine Learning Engineering capabilities.**  
> Built by an AI PM who understands that an ML model is only as valuable as the business action it empowers.

🌐 **Live Demo:** [https://churn-sense.vercel.app](https://churn-sense.vercel.app) *(Populated with a synthetic cohort of 2,000 EdTech learners)*  
📦 **GitHub Repository:** [https://github.com/kg3478/ChurnSense](https://github.com/kg3478/ChurnSense)

---

## 🖼️ System Architecture

![System Architecture](docs/assets/system_architecture.png)

---

## 🧠 The PM Perspective: Why I Built This

EdTech platforms routinely lose **60% to 80%** of enrolled learners within the first 30 days of signup. Customer Acquisition Costs (CAC) average **₹3,200 to ₹9,600** ($40–$120) per student. Losing a user in Month 1 destroys acquisition capital before any Customer Lifetime Value (LTV) can be amortized.

Traditional retention tactics are fundamentally **reactive**: sending a generic *"we miss you"* 10% discount email 3 to 7 days *after* a learner has already stopped logging in. By then, the user has mentally checked out, resulting in click-through rates below 5% and permanent churn.

### The ChurnSense Approach
1. **Detect 7–14 Days Early:** Ingests behavioral telemetry (login recency, completion velocity, quiz scores, streak breaks) to identify disengagement patterns well before complete abandonment.
2. **Optimize for Recall over Precision:** In EdTech, a False Negative (missing a churning user) burns **₹6,500** in lost CAC and LTV. A False Positive (sending an automated nudge to a stable user) costs **< ₹160**. We intentionally tuned our XGBoost threshold to **`0.35`**, achieving **>91.7% Recall**.
3. **Explain Root Causes via SHAP:** Black-box predictions fail to drive action. We integrated `shap.TreeExplainer` so every risk score comes with the top 3 behavioral reasons *why* the user is flagged (e.g., *"Quiz scores dropped 40%"* vs. *"Login gap exceeded 14 days"*), allowing targeted playbooks.
4. **Prove ROI via A/B Simulation:** Built-in experimentation layer translating ML metrics into tangible business outcomes: **+22.0% Retention Lift** with a **Cost per Retained User of ₹3.80**.

---

## 📊 Key Results & Impact Metrics

| Metric | Target SLA | Achieved Result | Business Significance |
| :--- | :---: | :---: | :--- |
| **Model Recall (@ 0.35 Threshold)** | $> 85\%$ | **91.78%** | Caught 67 out of 73 churners in holdout test |
| **Model AUC-ROC** | $> 0.82$ | **0.9532** | Exceptional separation between churners and retained users |
| **30-Day Retention Lift** | $> 20\%$ | **+22.0%** | Statistically significant ($p = 0.0001$ via two-sample t-test) |
| **Intervention CTR** | $> 30\%$ | **33.0%** | 3x to 5x higher engagement than broadcast emails |
| **Cost per Retained User** | $< ₹400$ | **₹3.80** | Retention cost is a tiny fraction of ₹6,500 CAC |

---

## 🔄 End-to-End Retention Workflow

![User Flow Lifecycle](docs/assets/user_flow_lifecycle.png)

---

## 📚 Complete Project Documentation (`docs/`)

All architecture blueprints, data dictionaries, user flows, and strategic decision journals are thoroughly documented in the [`docs/`](docs/) directory:

| Document | Link | Summary |
| :--- | :--- | :--- |
| **Documentation Hub** | [docs/README.md](docs/README.md) | Central navigation and summary for all system docs |
| **System Architecture** | [docs/architecture.md](docs/architecture.md) | Multi-tier architecture, sequence diagrams, and 10M-user scaling roadmap |
| **User Flows & Journeys** | [docs/user_flow.md](docs/user_flow.md) | Persona workflows (PM, Growth Lead), UI screen specs, and state machine |
| **ML Pipeline & Model Card** | [docs/ml_pipeline.md](docs/ml_pipeline.md) | RFM features, XGBoost tuning, 0.35 threshold math, and SHAP explainability |
| **Product Requirements (PRD)** | [docs/prd.md](docs/prd.md) | Core hypotheses, user stories, acceptance criteria, and GDPR compliance |
| **Strategic Decision Journal** | [docs/decision_journal.md](docs/decision_journal.md) | 6 key architectural trade-offs: threshold, XAI, SQLite pragmatism, etc. |
| **A/B Testing & ROI Framework**| [docs/ab_testing_framework.md](docs/ab_testing_framework.md) | Randomized trial setup, two-sample t-tests, and unit economics proof |
| **REST API Reference** | [docs/api_reference.md](docs/api_reference.md) | Full endpoint contracts, JSON schemas, query params, and curl examples |

---

## 💻 Tech Stack

* **Machine Learning:** Python 3.11+, Scikit-Learn, XGBoost 2.0, SHAP, Pandas, NumPy
* **Backend Microservice:** FastAPI, Uvicorn, SQLite3, SciPy (Statistical Tests)
* **Frontend SPA:** React 18, Vite, Recharts, Custom Glassmorphism CSS Design System
* **Cloud Deployment:** Vercel (Frontend SPA) + Render (FastAPI Microservice)

---

## 🚀 Quick Start (Run Locally)

You can spin up the full stack (data simulation, model training, FastAPI server, and React UI) with a single command:

**Prerequisites:** Python 3.10+, Node.js 18+. *(macOS users: install OpenMP for XGBoost via `brew install libomp`)*

```bash
# 1. Clone the repository
git clone https://github.com/kg3478/ChurnSense.git
cd ChurnSense

# 2. Make the startup script executable and launch
chmod +x start.sh
./start.sh
```

**What `start.sh` executes automatically:**
1. Creates a Python virtual environment (`.venv`) and installs backend dependencies.
2. Generates the synthetic dataset of 2,000 EdTech users (`backend/data/simulate_data.py`).
3. Trains the baseline Logistic Regression and tuned XGBoost classifier (`backend/ml/train.py`).
4. Generates batch predictions and precomputes SHAP values (`backend/ml/predict.py`).
5. Boots the FastAPI backend on `http://localhost:8000`.
6. Installs npm dependencies and launches the Vite React frontend on `http://localhost:5173`.

---

## 📂 Repository Structure

```
ChurnSense/
├── backend/
│   ├── api/
│   │   └── routes.py           # FastAPI endpoints (/dashboard, /users, /ab-test, /report)
│   ├── data/
│   │   ├── simulate_data.py    # Synthetic EdTech telemetry generator (2,000 users)
│   │   ├── users.csv           # Raw user behavioral dataset
│   │   ├── predictions.csv     # Scored risk probabilities & tiers
│   │   ├── shap_values.json    # Precomputed top-3 SHAP attributions per user
│   │   └── churnsense.db       # SQLite relational database
│   ├── ml/
│   │   ├── features.py         # RFM-adapted feature engineering pipeline
│   │   ├── train.py            # Model training (Logistic Regression + XGBoost)
│   │   ├── predict.py          # Batch inference & TreeExplainer SHAP computation
│   │   └── artefacts/          # Serialized models, scalers, and metrics.json
│   ├── main.py                 # FastAPI application entry point & CORS configuration
│   └── requirements.txt        # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── api/client.js       # Axios client with fallback configuration
│   │   ├── components/         # Reusable UI components (Sidebar, RiskBadge)
│   │   ├── pages/              # Dashboard, Users, ABTest, Report pages
│   │   ├── App.jsx             # React Router routing
│   │   └── index.css           # Custom dark glassmorphic styling
│   ├── package.json            # Frontend npm dependencies
│   └── vite.config.js          # Vite bundler configuration
├── docs/                       # Complete project documentation suite
│   ├── assets/                 # Architecture and workflow illustrations
│   ├── architecture.md         # Full system architecture specification
│   ├── user_flow.md            # User flow and persona journeys
│   ├── ml_pipeline.md          # Machine learning pipeline and model card
│   ├── prd.md                  # Product requirements document
│   ├── decision_journal.md     # Strategic product decision log
│   ├── ab_testing_framework.md # Statistical experimentation and ROI framework
│   ├── api_reference.md        # Complete REST API documentation
│   └── README.md               # Documentation hub index
├── start.sh                    # One-command automated startup script
└── README.md                   # Repository overview & portfolio case study
```

---

*Open to AI Product Management and Machine Learning Engineering opportunities. Let's build AI products that deliver measurable business impact.*
