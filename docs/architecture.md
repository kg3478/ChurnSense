# 📐 System Architecture: ChurnSense

## 1. Architectural Overview

**ChurnSense** is engineered around an **API-First, Decoupled Architecture** designed to bridge data science and product operations. The system continuously ingests behavioral telemetry from EdTech platforms, executes RFM-adapted feature engineering, predicts user dropout probabilities using a tuned XGBoost classifier, extracts root-cause attributions via SHAP (SHapley Additive exPlanations), and delivers actionable risk segmentation through a modern React dashboard.

![System Architecture](assets/system_architecture.png)

### Core Architectural Principles
* **Separation of Concerns:** Strict decoupling between telemetry ingestion, feature engineering, model inference, REST API serving, and client visualization.
* **Explainability as a First-Class Citizen:** Every prediction is coupled with its mathematical attribution (SHAP values) rather than serving raw probability scores.
* **Low-Latency Serving:** Batch predictions and precomputed SHAP explanations ensure microsecond API response times without GPU or heavy real-time tree traversal bottlenecks.
* **Actionability Over Prediction:** Data structures are explicitly formatted to map predictions directly into downstream intervention playbooks.

---

## 2. Multi-Tier System Blueprint

```mermaid
flowchart TB
    subgraph Layer1["1. Data Ingestion & Telemetry"]
        RawEvents["Raw Event Telemetry<br/>(Logins, Lessons, Quizzes, Streaks)"]
        Simulator["Synthetic Telemetry Generator<br/>(simulate_data.py)"]
        DB[(SQLite / PostgreSQL<br/>users.csv & churnsense.db)]
        RawEvents -.-> DB
        Simulator --> DB
    end

    subgraph Layer2["2. Feature Engineering & ML Pipeline"]
        FE["RFM Feature Pipeline<br/>(features.py)"]
        Scaler["StandardScaler<br/>(scaler.pkl)"]
        Model["Tuned XGBoost Classifier<br/>(xgb_model.pkl - Threshold 0.35)"]
        ShapEngine["SHAP TreeExplainer<br/>(shap_values.json)"]
        PredEngine["Batch Scoring Engine<br/>(predict.py)"]

        DB --> FE
        FE --> Scaler
        Scaler --> Model
        Model --> PredEngine
        Model --> ShapEngine
    end

    subgraph Layer3["3. Backend Microservice Layer"]
        FastAPI["FastAPI REST Server<br/>(main.py / routes.py)"]
        CacheStore[(Predictions & SHAP Cache<br/>predictions.csv & SQLite)]
        StatsEngine["Statistical Significance Engine<br/>(SciPy Two-Sample t-test)"]

        PredEngine --> CacheStore
        ShapEngine --> CacheStore
        CacheStore --> FastAPI
        StatsEngine --> FastAPI
    end

    subgraph Layer4["4. Client Presentation Layer"]
        UI["React 18 SPA (Vite)"]
        DashboardView["Executive Dashboard<br/>(KPIs & Weekly Trends)"]
        UserPanelView["User Risk Panel<br/>(SHAP Waterfall & Playbooks)"]
        ABTestView["A/B Experiment Simulator<br/>(Cohort Curves & Lift)"]
        ReportView["Health Reporting Suite<br/>(Cohort Retention Matrices)"]

        FastAPI -- "JSON / HTTPS" --> UI
        UI --> DashboardView
        UI --> UserPanelView
        UI --> ABTestView
        UI --> ReportView
    end
```

---

## 3. Layer-by-Layer Architectural Specification

### 3.1 Layer 1: Data Ingestion & Storage

The data layer manages user behavioral telemetry across both historical records and ongoing platform activities.

* **Components:**
  * `backend/data/simulate_data.py`: Deterministic data generator modeling 2,000 realistic EdTech students using parametric distributions (Gaussian, Poisson, Uniform) across 10 behavioral dimensions.
  * `backend/data/users.csv`: Flat-file persistence for reproducible pipeline training.
  * `backend/data/churnsense.db`: Local SQLite relational database storing normalized user records and session histories.
* **Schema Definition:**
  ```sql
  CREATE TABLE users (
      user_id TEXT PRIMARY KEY,
      signup_date TEXT,
      last_login_date TEXT,
      days_since_last_login REAL,
      sessions_last_7_days REAL,
      lessons_completed_rate REAL,
      completion_velocity_change REAL,
      forum_posts_count REAL,
      assignment_submit_rate REAL,
      quiz_avg_score REAL,
      streak_broken_count REAL,
      content_type_diversity REAL,
      time_in_app_last_7d REAL,
      churned INTEGER,
      churn_probability REAL,
      risk_score REAL,
      risk_tier TEXT,
      intervention TEXT
  );
  ```

### 3.2 Layer 2: Feature Engineering & ML Engine

Transforms raw engagement timestamps and session counters into standardized behavioral features adapted from RFM (Recency, Frequency, Monetary/Depth) methodology.

```mermaid
graph LR
    subgraph Ingestion
        A[Raw Telemetry] --> B[Imputation: Median Fill]
    end
    subgraph Transformation
        B --> C[RFM Transformation]
        C --> D["Derived Signals:
        • engagement_drop_rate
        • login_frequency_score"]
    end
    subgraph ModelExecution
        D --> E[XGBoost Gradient Boosting]
        E --> F[Threshold Tuning @ 0.35]
        E --> G[SHAP TreeExplainer Extraction]
    end
    subgraph Artifacts
        F --> H[(predictions.csv)]
        G --> I[(shap_values.json)]
    end
```

* **Feature Pipeline (`backend/ml/features.py`):**
  * Imputes missing behavioral values using robust continuous medians.
  * Computes composite metrics such as `engagement_drop_rate` ($\text{lessons\_completed\_rate} - \Delta\text{velocity}$) and log-scaled frequency scores ($\ln(1 + \text{sessions}_{7d})$).
* **Model Training (`backend/ml/train.py`):**
  * Stratified 70/15/15 train-validation-holdout split.
  * Balances class representation using `scale_pos_weight = (y==0).sum() / (y==1).sum()`.
  * Trains both a baseline `LogisticRegression` and a production `XGBClassifier` with early stopping.
  * Computes holdout metrics: AUC-ROC, Recall, Precision, and F1.
* **Explainability (`backend/ml/predict.py`):**
  * Runs `shap.TreeExplainer` on tree leaf structures to compute feature contribution scores $\phi_i$ for every user.
  * Extracts the top 3 positive/negative risk contributors per user.

### 3.3 Layer 3: Backend Application & REST API

Exposes high-performance RESTful endpoints over HTTP via FastAPI.

* **Entry Point (`backend/main.py`):**
  * Initializes the ASGI application.
  * Configures Cross-Origin Resource Sharing (CORS) middleware to facilitate seamless local and cloud client connections.
  * Mounts health probes and routes.
* **Route Controller (`backend/api/routes.py`):**
  * `GET /api/dashboard`: Aggregates active user counts, risk tier distributions, 8-week churn trends, top 10 at-risk users, and model performance metrics.
  * `GET /api/users`: High-performance paginated listing with dynamic query filtering (by risk tier, search query string) and custom multi-column sorting.
  * `GET /api/users/{user_id}`: Comprehensive user telemetry profile with exact SHAP root causes and recommended intervention.
  * `GET /api/ab-test`: Runs a simulated randomized controlled trial (RCT) over high-risk users, calculating statistical significance via independent two-sample t-tests (`scipy.stats.ttest_ind`).
  * `GET /api/report`: Generates executive-level weekly retention health reports, 8-week cohort retention decay curves, and intervention ROI tables.

### 3.4 Layer 4: Client Presentation Layer (SPA)

A reactive single-page application built with React 18, Vite, and Recharts, utilizing an ultra-clean dark-mode glassmorphism visual aesthetic.

```
frontend/src/
├── api/
│   └── client.js              # Axios HTTP client with configurable base URL
├── components/
│   ├── RiskBadge.jsx          # Color-coded tier indicators (High/Med/Low)
│   └── Sidebar.jsx            # Master navigation with active route highlights
├── pages/
│   ├── Dashboard.jsx          # KPI metrics, risk pie chart, weekly trend lines
│   ├── Users.jsx              # Paginated user list, live search, SHAP panel modal
│   ├── ABTest.jsx             # RCT simulator, 14-day retention curves, lift cards
│   └── Report.jsx             # Cohort decay curves, WoW churn, export actions
├── App.jsx                    # React Router configuration
├── index.css                  # Custom design tokens, CSS variables, glassmorphism
└── main.jsx                   # DOM root mount
```

---

## 4. End-to-End Execution Workflows

### 4.1 Nightly Batch Prediction Pipeline

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Orchestrator / Cron
    participant DB as SQLite Database
    participant FE as Feature Pipeline
    participant XGB as XGBoost Model
    participant SHAP as TreeExplainer
    participant Cache as Output CSV / JSON

    Cron->>DB: Query active users (2,000 records)
    DB-->>FE: Raw behavioral records
    FE->>FE: Median imputation & derived features
    FE->>XGB: Extracted feature matrix X
    XGB->>XGB: Predict probabilities P(churn)
    XGB->>XGB: Apply decision threshold (0.35)
    XGB->>SHAP: Tree leaf paths
    SHAP->>SHAP: Compute attribution values per feature
    XGB->>Cache: Save predictions.csv (scores & tiers)
    SHAP->>Cache: Save shap_values.json (top-3 drivers)
    Cache-->>Cron: Batch job complete
```

### 4.2 Interactive User Diagnostic & Intervention Workflow

```mermaid
sequenceDiagram
    autonumber
    actor PM as Product / Growth Manager
    participant UI as React SPA
    participant API as FastAPI Server
    participant Cache as Data Cache

    PM->>UI: Clicks "User Risk Panel"
    UI->>API: GET /api/users?risk_tier=High&page=1
    API->>Cache: Query filtered & sorted slice
    Cache-->>API: 15 user records + SHAP attributes
    API-->>UI: Return JSON payload
    UI-->>PM: Render user table with Risk Badges

    PM->>UI: Selects User "U00142" (Risk Score 88.4)
    UI->>UI: Display Side Panel Drawer
    UI-->>PM: Show Top 3 SHAP Drivers:<br/>1. Days Since Login (+1.95)<br/>2. Lesson Completion Drop (+0.44)<br/>3. Broken Streak (+0.33)
    UI-->>PM: Displays Recommended Playbook:<br/>"Personal 'we miss you' outreach"
    PM->>UI: Click "Trigger Intervention"
```

---

## 5. Security, Reliability & Compliance Architecture

### Data Anonymization & Privacy (GDPR / PDPA)
* **Pseudonymized Identifiers:** User accounts are processed purely via hashed or generated alphanumeric identifiers (`U00001` - `U02000`). No Personally Identifiable Information (PII) such as full names, email addresses, or phone numbers are ingested by the feature engineering pipeline.
* **Safe Explainability:** SHAP values only evaluate normalized behavioral metrics (e.g. `quiz_avg_score`, `time_in_app`), ensuring explanations never inadvertently reveal sensitive personal attributes.
* **Consent & Opt-Out Readiness:** Downstream intervention queues respect user communication preferences before dispatching automated notifications or SMS triggers.

### Fault Tolerance & Graceful Degradation
* **Fallback Defaults:** If SHAP calculations encounter numerical instability or timeouts, the API falls back to global feature importance rankings without breaking the UI.
* **Health Check & Startup Probes:** The backend provides `GET /health` and `GET /` endpoints to verify microservice readiness before routing production traffic.
* **Non-Blocking File I/O:** Prediction datasets and metric caches are read using optimized vectorized Pandas loaders with structured HTTP 503 fallback messaging if files are regenerating.

---

## 6. Enterprise Scalability Roadmap (Scaling to 10M+ Users)

The current lightweight implementation (FastAPI + SQLite + flat files) was intentionally chosen for zero-dependency portability and instant local evaluation. For an enterprise deployment servicing 10,000,000+ active learners, the architecture evolves into the following distributed topology:

```mermaid
flowchart LR
    Kafka[Apache Kafka<br/>Event Streaming] --> Spark[Apache Spark<br/>Batch Feature Store]
    Spark --> Feast[Feast Feature Store]
    Feast --> Ray[Ray / XGBoost Cluster<br/>Distributed Inference]
    Ray --> S3[(AWS S3 / GCS<br/>Model Lakehouse)]
    Ray --> Redis[(Redis Cache<br/>User Risk Scores)]
    Postgres[(PostgreSQL<br/>Relational Records)] --> FastAPICluster[FastAPI Load Balanced<br/>ECS / Kubernetes]
    Redis --> FastAPICluster
    FastAPICluster --> CDN[Cloudflare CDN]
    CDN --> ReactApp[React Micro-Frontend]
```

1. **Telemetry Streaming:** Replace batch CSV uploads with **Apache Kafka** streaming platform events (clicks, video watch durations, quiz submissions) in real time.
2. **Distributed Feature Processing:** Replace Pandas with **Apache Spark** or **dbt on Snowflake/BigQuery** for distributed daily feature aggregation.
3. **Feature Store:** Integrate **Feast** or **Hopsworks** to eliminate training-serving skew across offline training and online scoring.
4. **Distributed Inference:** Execute batch scoring jobs over a **Ray** cluster to score 10M users in under 15 minutes.
5. **Caching & Low Latency:** Store pre-scored user risk tiers and SHAP vectors in a **Redis Cluster** with sub-5ms lookup latency.
6. **Model Governance & Monitoring:** Deploy **MLflow** for experiment tracking and **Evidently AI / WhyLabs** for automated data drift and concept drift alerts.
