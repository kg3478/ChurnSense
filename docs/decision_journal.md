# 📓 Strategic Decision Journal: ChurnSense

As an AI Product Manager, building a production machine learning application requires continuous trade-offs between technical elegance, operational complexity, business ROI, and stakeholder usability.

This document serves as the formal decision log for **ChurnSense**, capturing the context, alternative architectures evaluated, rationale, financial impact, and future migration triggers for six pivotal product and engineering decisions.

---

## 🧭 Executive Summary of Decisions

```
┌────┬────────────────────────────────────┬─────────────────────────────┬─────────────────────────────────┐
│ #  │ Decision Topic                     │ Chosen Strategy             │ Primary Driver                  │
├────┼────────────────────────────────────┼─────────────────────────────┼─────────────────────────────────┤
│ 1  │ ML Decision Threshold              │ Optimize Recall (@ 0.35)    │ Asymmetric CAC vs nudge cost    │
│ 2  │ Model Explainability               │ TreeExplainer SHAP Values   │ Stakeholder trust & actionability│
│ 3  │ Retention Interventions            │ Segmented Playbooks         │ Margin preservation & CAC ROI   │
│ 4  │ Software Architecture              │ Decoupled FastAPI + React   │ Enterprise API interoperability │
│ 5  │ Hosting & Cloud Deployment         │ Cloud (Vercel + Render)     │ Zero-friction stakeholder access│
│ 6  │ Persistence & Database Layer       │ Flat Files + SQLite         │ Zero-dependency reproducibility │
└────┴────────────────────────────────────┴─────────────────────────────┴─────────────────────────────────┘
```

---

## Decision 1: Optimizing the ML Threshold (Precision vs. Recall)

* **Date:** April 15, 2026
* **Context:** The XGBoost model outputs a continuous churn probability $P(\text{churn}) \in [0.0, 1.0]$. We had to determine the operational threshold $\tau$ at which a student is flagged as "High Risk."
* **Alternatives Evaluated:**
  * **Option A: Optimize for F1-Score (Threshold $\sim 0.50$):** Balances false alarms and missed churners equally. Minimizes statistical classification error.
  * **Option B: Optimize for Recall (Threshold $\sim 0.35$):** Aggressively identifies potential dropouts, accepting an increase in false alarms to minimize missed churners.
* **The Decision:** **Option B (Optimize for Recall at 0.35)**
* **The PM Rationale & Financial Trade-Off:**
  * In pure data science competitions, optimizing the F1-score is standard. In product management, **decision costs are rarely symmetric**.
  * **Cost of a False Negative (Missed Churner):** The user cancels their subscription. EdTech CAC averages ₹6,500, and lost LTV is ₹25,000+. Missing a churner results in irreversible CAC loss.
  * **Cost of a False Positive (False Alarm):** We send an automated motivational notification or a modest content recommendation to a student who would have stayed anyway. The marginal delivery cost is $< ₹160$.
  * By shifting the threshold down to `0.35`, the model achieves **91.78% Recall**, catching 67 out of 73 churners on our holdout set.
* **Migration Trigger:** Revisit threshold when high-cost manual outreach (such as mandatory 1-on-1 human tutoring) exceeds 40% of all dispatched interventions.

---

## Decision 2: Model Interpretability (Black Box vs. Explainable AI)

* **Date:** April 17, 2026
* **Context:** The growth and customer success teams needed to take specific actions on flagged accounts. XGBoost provides high predictive accuracy but operates as an ensemble of 300 decision trees.
* **Alternatives Evaluated:**
  * **Option A: Raw Risk Scores (Black Box):** Output only the probability (e.g. *"User U00142 has an 88% chance of dropping out"*).
  * **Option B: SHAP TreeExplainer (Explainable AI):** Compute local feature attributions decomposing the score into exact directional behavioral drivers.
* **The Decision:** **Option B (SHAP TreeExplainer Integration)**
* **The PM Rationale:**
  * A risk score without attribution is **unactionable**. If an advisor sees an 88% risk score, do they offer academic tutoring, a financial discount, or a technical support call?
  * SHAP identifies the root cause (e.g., *"Quiz scores dropped 40%"* vs. *"Days since login exceeded 18 days"*), directly dictating the appropriate intervention.
  * Explainability eliminates stakeholder distrust—the primary barrier to AI adoption in enterprise software.
* **Performance Consideration:** Computing Shapley values can be computationally expensive ($O(2^{|F|})$). By using `shap.TreeExplainer`, we leverage tree-path polynomial optimization ($O(TLD^2)$), precomputing SHAP values during the nightly batch run in $< 10$ seconds.

---

## Decision 3: Retention Intervention Strategy (Broadcast vs. Segmented)

* **Date:** April 19, 2026
* **Context:** Once at-risk learners are identified, the system must decide which retention tactic to deploy.
* **Alternatives Evaluated:**
  * **Option A: Universal Broadcast:** Send a standard 20% discount coupon to all high-risk users.
  * **Option B: Segmented Behavioral Playbooks:** Map specific intervention channels and incentives based on risk tier and primary SHAP drivers.
* **The Decision:** **Option B (Segmented Playbooks)**
* **The PM Rationale:**
  * **Universal discounts destroy gross margins** and train price-insensitive students to intentionally disengage to receive cheaper renewals.
  * By segmenting interventions:
    * *Habit Decay (High Days Since Login):* Handled via zero-cost push notifications and personal outreach (Cost: $\sim ₹0 - ₹160$).
    * *Curriculum Pacing (Low Completion Rate):* Handled via automated course restructure recommendations (Cost: $\sim ₹0$).
    * *Academic Difficulty (Low Quiz Scores):* Handled via 1-on-1 tutoring sessions (Cost: $\sim ₹1,200$).
  * This disciplined segmentation keeps our **Cost per Retained User at ₹3.80**, vastly below our ₹400 KPI ceiling.

---

## Decision 4: Technical Architecture (Streamlit Monolith vs. Decoupled API-First)

* **Date:** April 20, 2026
* **Context:** Selecting the software engineering stack to serve and visualize the model.
* **Alternatives Evaluated:**
  * **Option A: Streamlit Monolith:** Build both the ML execution and user interface inside a single Python script.
  * **Option B: API-First Decoupled Architecture (FastAPI + React 18):** Separate the machine learning backend microservice from a modern reactive web application.
* **The Decision:** **Option B (API-First: FastAPI + React SPA)**
* **The PM Rationale:**
  * While Streamlit enables rapid prototyping, it creates severe architectural debt: session state re-runs, monolithic coupling, and inability to integrate with third-party systems.
  * By building a decoupled REST API with FastAPI:
    1. The retention intelligence engine can be directly consumed by third-party CRMs (HubSpot, Braze, Salesforce) via standard HTTP webhooks.
    2. The React frontend provides ultra-smooth client-side routing, modular Recharts visualizations, and a responsive glassmorphic interface that mirrors enterprise production software.
* **Migration Trigger:** Ready for immediate containerization and deployment to Kubernetes / AWS ECS.

---

## Decision 5: Deployment Strategy (Local Script vs. Cloud Hosted)

* **Date:** April 22, 2026
* **Context:** Determining how reviewers, engineering leaders, and stakeholders access the product.
* **Alternatives Evaluated:**
  * **Option A: Local Terminal Execution Only:** Distribute a `start.sh` script requiring local Python virtualenvs, OpenMP libraries, and Node.js.
  * **Option B: Dual-Track Deployment (Live Cloud URL + Local Script):** Deploy the decoupled frontend to Vercel and the backend to Render, while preserving a self-contained local startup script.
* **The Decision:** **Option B (Dual-Track Cloud Deployment)**
* **The PM Rationale:**
  * **Friction kills evaluation.** Non-technical stakeholders, executive recruiters, and hiring managers will not clone a git repository, install `libomp` via Homebrew, or debug local port collisions.
  * Providing a live demo at [https://churn-sense.vercel.app](https://churn-sense.vercel.app) guarantees instant, zero-friction exploration.
  * Retaining `start.sh` guarantees 100% offline reproducibility for technical peers inspecting the local codebase.

---

## Decision 6: Persistence Layer (Heavy Cloud Database vs. Lightweight SQLite)

* **Date:** April 22, 2026
* **Context:** Selecting the persistence layer for storing behavioral records, model predictions, and SHAP vectors.
* **Alternatives Evaluated:**
  * **Option A: Cloud Database (PostgreSQL / Supabase):** Provision an external relational database with managed connections and cloud credentials.
  * **Option B: Lightweight SQLite & Flat Files:** Persist records in normalized local SQLite (`churnsense.db`) and precomputed files (`predictions.csv`, `shap_values.json`).
* **The Decision:** **Option B (Lightweight SQLite & Flat Files)**
* **The PM Rationale:**
  * A core PM discipline is avoiding **premature over-engineering**.
  * ChurnSense is evaluated against a fixed cohort of 2,000 learners to demonstrate ML classification, explainability, and A/B simulation.
  * Requiring third-party cloud database credentials introduces network latency, external points of failure, and security overhead without adding product value.
  * SQLite guarantees that anyone cloning the repository has a 100% functional, self-contained system with zero setup blockers.
* **Migration Trigger:** Transition to managed PostgreSQL + Redis when live event streaming (Kafka) and multi-tenant user accounts are integrated.
