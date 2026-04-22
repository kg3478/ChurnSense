# Decision Journal: ChurnSense

As an AI Product Manager, building an ML product involves constant trade-offs between technical complexity, business value, and user experience. This journal documents the critical decisions made during the development of ChurnSense.

---

## Decision 1: Optimizing the ML Threshold (Precision vs. Recall)

**Date:** April 15, 2026
**Context:** The XGBoost model outputs a probability of churn between 0.0 and 1.0. We needed to decide the threshold at which a user is classified as "High Risk."

**The Choices:**
*   **Option A: Optimize for F1-Score (Threshold ~0.50).** Balances precision and recall equally. Flags users only when the model is highly confident.
*   **Option B: Optimize for Recall (Threshold ~0.35).** Flags users more aggressively. Catches almost all potential churners but increases false positives.

**The Decision: Option B (Optimize for Recall)**

**The Rationale (PM Point of View):** 
This was a business decision, not a pure data science decision. 
*   **The cost of a False Negative (missing a churner):** We lose the user entirely. EdTech CAC is ~₹6,500, and LTV is ~₹25,000. Missing a churner costs us hundreds of dollars in lost value and wasted acquisition spend.
*   **The cost of a False Positive (flagging a stable user):** We send a push notification or a 10% discount email to someone who wasn't going to leave. The marginal cost of this intervention is < ₹160.
Because the cost of a false negative is orders of magnitude higher than a false positive, we deliberately lowered the threshold to 0.35, achieving **91.8% Recall**. We accept the slight drop in precision because our interventions are low-friction and low-cost.

---

## Decision 2: Model Interpretability

**Date:** April 17, 2026
**Context:** The growth team needed to know what actions to take when a user was flagged. The raw XGBoost model is a "black box"—it provides a risk score but doesn't explain *why*.

**The Choices:**
*   **Option A: Raw Risk Scores (Black Box).** Just output the probability (e.g., "User 123 is 85% likely to churn"). 
*   **Option B: SHAP Values (Explainable AI).** Implement SHapley Additive exPlanations to extract feature importance for every individual prediction.

**The Decision: Option B (SHAP Values)**

**The Rationale (PM Point of View):**
If the product only outputs a risk score, the growth team has no context for the intervention. Do they offer a discount? A tutoring session? A technical support call? 
By integrating SHAP, we provide the "Why" (e.g., "Risk is 85% because *lessons_completed_rate* dropped by 40%"). This transforms the product from a passive dashboard into an actionable recommendation engine. Furthermore, explaining the model's reasoning builds trust with non-technical stakeholders, which is the #1 hurdle to AI adoption in enterprise.

---

## Decision 3: Intervention Strategy

**Date:** April 19, 2026
**Context:** Once a user is flagged as at-risk, we need to decide how to attempt to retain them.

**The Choices:**
*   **Option A: Universal Broadcast.** Send the same "we miss you" 20% discount offer to every user flagged as High Risk.
*   **Option B: Segmented Interventions.** Map specific interventions to risk tiers and behavioral drivers.

**The Decision: Option B (Segmented Interventions)**

**The Rationale (PM Point of View):**
Option A trains users to abandon the platform simply to receive discounts, destroying margins. Option B allows us to match the cost of the intervention to the value/risk of the user. 
*   *Low Risk:* Gamification nudges (Cost: ₹0)
*   *Medium Risk:* Curated content recommendations (Cost: ₹0)
*   *High Risk (Academic Struggle):* Tutoring offer (Cost: ₹1,200)
*   *High Risk (Price Sensitivity):* Discount offer (Cost: ₹400 margin loss)
This decision directly supports our KPI of keeping the "Cost per Retained User" under ₹400.

---

## Decision 4: Technical Architecture (Monolith vs. API-First)

**Date:** April 20, 2026
**Context:** I needed to build the actual software application to demonstrate the model.

**The Choices:**
*   **Option A: Streamlit Monolith.** Build the ML execution and UI in a single Python Streamlit app.
*   **Option B: API-First (FastAPI + React).** Decouple the backend prediction engine from a modern JavaScript frontend.

**The Decision: Option B (API-First)**

**The Rationale (PM Point of View):**
While Streamlit (Option A) is faster to prototype, it does not reflect how real enterprise AI products are built. By forcing an API-first design (Option B), the ChurnSense backend can theoretically be consumed by existing CRMs (like Salesforce or HubSpot), marketing automation tools, or custom internal dashboards. Building the React frontend on top of our own API proves that the ML engine is highly scalable, portable, and ready for production integration.

---

## Decision 5: Cloud Deployment for an Internal B2B Tool

**Date:** April 22, 2026
**Context:** ChurnSense is designed as an internal, business-facing tool for Product and Growth Managers. The question arose whether to deploy it to the cloud (Vercel/Render) or keep it as a local repository script.

**The Choices:**
*   **Option A: Local Execution Only.** Provide a `start.sh` script for stakeholders/hiring managers to run the app locally.
*   **Option B: Cloud Deployment (Vercel/Render).** Deploy the decoupled architecture to live cloud URLs.

**The Decision: Option B (Cloud Deployment)**

**The Rationale (PM Point of View):**
As an AI PM, empathy for the end-user (in this case, hiring managers and non-technical stakeholders) is paramount. Friction kills adoption. Asking an Engineering Director or VP of Product to clone a repo, install `libomp`, and set up virtual environments creates a massive barrier to reviewing the product. Deploying to Vercel and Render provides a zero-friction demo experience via a simple URL. Furthermore, it demonstrates full-stack cloud competency—proving that I understand how to ship a model beyond a Jupyter Notebook, handle CORS, and manage production CI/CD pipelines.

---

## Decision 6: Database Architecture (Over-Engineering vs. Prototype Pragmatism)

**Date:** April 22, 2026
**Context:** Choosing the persistence layer for the application's data.

**The Choices:**
*   **Option A: Heavy Cloud Database (PostgreSQL/Supabase).** Set up a robust, scalable relational database in the cloud.
*   **Option B: Lightweight Flat Files & SQLite.** Use static `.csv`, `.json`, and a local `churnsense.db` SQLite file to serve the UI.

**The Decision: Option B (Lightweight Flat Files & SQLite)**

**The Rationale (PM Point of View):**
A core PM skill is knowing when a tool is overkill. This portfolio project uses a **static, simulated dataset** of 2,000 users specifically to demonstrate ML prediction logic, SHAP explainability, and A/B simulation. There is no live telemetry streaming in, and no new user accounts being created. 
Implementing Supabase or PostgreSQL for a static dataset introduces unnecessary network latency, point-of-failure dependencies, and maintenance overhead for zero added business value. Furthermore, relying on flat files and SQLite guarantees 100% portability—if a reviewer runs the project locally, it works instantly without needing API keys or cloud credentials. While a true production deployment would absolutely use PostgreSQL and Airflow, choosing SQLite for this prototype demonstrates the PM maturity to avoid over-engineering.
