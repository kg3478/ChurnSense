# ChurnSense 🎯 | AI Product Manager Portfolio

**Early Warning System for EdTech User Dropout Prediction**

> **A portfolio project demonstrating end-to-end AI Product Management and Full-Stack Engineering capabilities.** 
> Built by an AI PM who understands that a model is only as valuable as the business action it drives.

🌐 **Live Demo:** [https://churn-sense.vercel.app](https://churn-sense.vercel.app) *(Populated with a synthetic dataset of 2,000 EdTech users)*

---

## 🧠 The PM Perspective: Why I Built This

EdTech platforms lose 60–80% of users within 30 days of signup. The standard response—sending a generic "we miss you" discount email *after* the user has already churned—is reactive, low-ROI, and wastes massive Customer Acquisition Cost (CAC). 

**The Problem:** Churn prediction traditionally happens post-event. By then, it's too late.
**The Hypothesis:** If we can identify high-risk users 7–14 days *before* they churn with >85% recall and deliver a personalized intervention, we can improve 30-day retention by >20% and salvage lost CAC.

### Key Product Decisions:
1. **Optimizing for Recall over Precision:** In EdTech, a false negative (missing a churning user) costs ₹4,000-₹8,000 in wasted CAC. A false positive (sending a discount to a stable user) costs <₹160. I intentionally tuned the XGBoost threshold down to `0.35` to achieve **>91% Recall**. 
2. **Explainability for Actionability (SHAP):** PMs and Customer Success teams don't trust black boxes. I integrated SHAP values so every risk score comes with the top 3 behavioral reasons *why* the user is flagging, enabling targeted interventions (e.g., "tutoring offer" instead of "generic discount").
3. **Proving ROI through Simulation:** I built an A/B testing simulation layer to translate ML metrics (AUC-ROC) into Business Metrics (Retention Lift, Cost per Retained User), proving the system's financial viability to stakeholders.

---

## 💻 The Developer Perspective: How I Built This

I architected and coded this project from scratch, employing a clean separation of concerns between a machine learning backend and a responsive frontend.

### Tech Stack
*   **Machine Learning:** Python, Scikit-Learn, XGBoost, SHAP, Pandas, NumPy
*   **Backend API:** FastAPI, Uvicorn, SQLite
*   **Frontend UI:** React, Vite, Recharts, Custom CSS (Dark-mode Glassmorphism)

### System Architecture
1. **Data Pipeline (`backend/data/`):** Engineered a synthetic data generator producing 2,000 realistic user records with 10 behavioral signals, deriving RFM (Recency, Frequency, Monetary) adapted features.
2. **ML Engine (`backend/ml/`):** Trained a baseline Logistic Regression model followed by a tuned XGBoost Classifier. Handled class imbalances via `scale_pos_weight` and generated per-user SHAP explanations.
3. **REST API (`backend/api/`):** Built a FastAPI server to expose predictions, aggregations for the dashboard, paginated user lists, and real-time A/B simulation results.
4. **Client (`frontend/`):** Developed a responsive, state-managed React SPA. Used Recharts to build complex cohort retention curves, churn rate trends, and SHAP feature importance bar charts.

---

## 🚀 Quick Start (Run it locally)

You can spin up the entire full-stack application (data generation, model training, backend API, and frontend UI) with a single command.

**Prerequisites:** Python 3.x, Node.js/npm. *(Mac users: ensure `libomp` is installed via Homebrew for XGBoost: `brew install libomp`)*

```bash
# Clone the repository
git clone https://github.com/yourusername/ChurnSense.git
cd ChurnSense

# Make the startup script executable and run it
chmod +x start.sh
./start.sh
```

**What the script does:**
1. Sets up a Python virtual environment and installs backend dependencies.
2. Generates the synthetic EdTech dataset.
3. Trains the XGBoost model and computes SHAP values.
4. Boots the FastAPI server on `http://localhost:8000`.
5. Installs npm packages and boots the Vite React app on `http://localhost:5173`.

---

## 📂 Project Documentation

To dive deeper into my product and engineering thinking, please review the following documents included in this repository:

1. **[Product Requirements Document (PRD)](PRD.md):** The comprehensive spec detailing user personas, hypotheses, features, and non-goals.
2. **[Decision Journal](Decision_Journal.md):** A log of critical forks-in-the-road during development, analyzing options and detailing the rationale behind my final choices.

---
*Open to AI Product Management and Full-Stack Engineering roles. Let's build products that solve real business problems.*
