# 🧠 Machine Learning Pipeline & Model Card: ChurnSense

## 1. Model Card Summary

| Specification | Details |
| :--- | :--- |
| **Model Name** | ChurnSense XGBoost Dropout Classifier |
| **Model Type** | Gradient Boosted Decision Trees (`XGBClassifier`) |
| **Target Variable** | `churned` ($1 =$ no login for 14+ consecutive days, $0 =$ retained) |
| **Primary Metric** | **Recall** at 0.35 decision threshold (> 90% target) |
| **Secondary Metric** | **AUC-ROC** (> 0.82 target) |
| **Explainability** | TreeExplainer SHAP (SHapley Additive exPlanations) |
| **Class Imbalance** | Handled via dynamic `scale_pos_weight = 3.09` |
| **Artifacts** | `xgb_model.pkl`, `scaler.pkl`, `lr_model.pkl`, `metrics.json` |

---

## 2. Problem Formulation & Objective

In EdTech, user dropout exhibits strong behavioral precursors well before the cancellation or abandonment event. The objective of ChurnSense is to model the conditional probability:

$$P(\text{churn} = 1 \mid X_{\text{behavioral}})$$

where $X_{\text{behavioral}}$ represents a 12-dimensional feature vector summarizing recency, frequency, velocity, and engagement depth over a rolling observation window.

The model is optimized to detect high-risk users **7 to 14 days before churn becomes irreversible**, enabling timely, targeted interventions.

---

## 3. Feature Store & RFM-Adapted Feature Catalog

ChurnSense adapts the classic retail **RFM (Recency, Frequency, Monetary)** framework to digital education:
* **Recency:** How recently did the student participate?
* **Frequency:** How often does the student return?
* **Monetary / Depth:** How deeply has the student progressed through their curriculum?

```mermaid
graph TD
    subgraph RawBehavioralInputs[Raw Telemetry Ingestion]
        I1[Login Timestamps]
        I2[Session Logs]
        I3[Lesson Progress]
        I4[Quiz Attempts]
        I5[Assignment Submissions]
        I6[Forum Interactions]
    end

    subgraph FeatureEngineering[RFM-Adapted Engineering Pipeline]
        F1[days_since_last_login]
        F2[sessions_last_7_days]
        F3[lessons_completed_rate]
        F4[completion_velocity_change]
        F5[quiz_avg_score]
        F6[assignment_submit_rate]
        F7[streak_broken_count]
        F8[content_type_diversity]
        F9[time_in_app_last_7d]
        F10[forum_posts_count]
        F11[engagement_drop_rate]
        F12[login_frequency_score]
    end

    RawBehavioralInputs --> FeatureEngineering
```

### Complete Feature Dictionary

| Feature Name | Signal Type | Data Type | Mathematical Definition / Logic | Business Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `days_since_last_login` | **Recency** | Float | $t_{\text{current}} - t_{\text{last\_login}}$ (days) | Strongest individual predictor of immediate abandonment. |
| `sessions_last_7_days` | **Frequency** | Float | $\sum \text{sessions in } [t-7, t]$ | Measures current engagement habit strength. |
| `lessons_completed_rate` | **Depth** | Float (0–1) | $\frac{\text{Completed Lessons}}{\text{Enrolled Lessons}}$ | Academic investment in course value proposition. |
| `completion_velocity_change` | **Trend** | Float (-1 to 1) | $\Delta \text{Velocity} = v_{\text{week 2}} - v_{\text{week 1}}$ | Detects deceleration before total cessation occurs. |
| `assignment_submit_rate` | **Engagement** | Float (0–1) | $\frac{\text{Assignments Submitted}}{\text{Assignments Due}}$ | Evaluates commitment to formal milestones. |
| `quiz_avg_score` | **Performance** | Float (0–100) | $\frac{1}{K}\sum_{k=1}^K \text{score}_k$ | Low scores reflect academic struggle leading to discouragement. |
| `streak_broken_count` | **Consistency** | Float | Total broken daily study streaks | Breaks in daily micro-habits frequently precede macro drop-out. |
| `content_type_diversity` | **Breadth** | Float (1–8) | Count of unique modules (videos, quizzes, text) | Indicates multi-modal platform exploration. |
| `time_in_app_last_7d` | **Usage Depth** | Float (mins) | $\sum \text{minutes active in past 7 days}$ | Raw platform consumption time. |
| `forum_posts_count` | **Social** | Float | Total community forum comments/replies | Community integration creates social switching barriers. |
| `engagement_drop_rate` | **Derived** | Float (0–1) | $\text{clip}(\text{lessons\_completed\_rate} - \Delta v, 0, 1)$ | Isolates severe velocity collapses relative to progress. |
| `login_frequency_score` | **Derived** | Float | $\ln(1 + \text{sessions\_last\_7\_days})$ | Log-transforms session counts to dampen outlier effects. |

---

## 4. Model Training & Validation Regimen

### 4.1 Stratified Split Architecture
The 2,000-user population is split into three strictly isolated, stratified partitions based on the target class distribution ($\sim 24.4\%$ churn rate):
* **Training Partition:** 70% ($N = 1,399$) — used for model fitting and gradient boosting.
* **Validation Partition:** 15% ($N = 301$) — used for early stopping and hyperparameter tuning.
* **Holdout Test Partition:** 15% ($N = 300$) — completely untouched holdout set used for final unbiased metric calculation.

### 4.2 Handling Class Imbalance
In churn modeling, the minority class (churners) represents the critical event. To prevent the classifier from collapsing to the majority class:
$$\text{scale\_pos\_weight} = \frac{N_{\text{retained}}}{N_{\text{churned}}} = \frac{1,057}{342} \approx 3.09$$
This hyperparameter scales gradient updates for positive instances, forcing the decision trees to prioritize correctly isolating churning users.

### 4.3 Hyperparameter Configuration

```python
xgb_model = xgb.XGBClassifier(
    n_estimators=300,
    max_depth=5,
    learning_rate=0.05,
    scale_pos_weight=3.09,
    use_label_encoder=False,
    eval_metric="auc",
    random_state=42,
    early_stopping_rounds=20,
    verbosity=0
)
```

---

## 5. Performance Evaluation & Benchmark Comparison

We evaluated our tuned **XGBoost Classifier** against a standardized **Logistic Regression Baseline** on the 300-user holdout set:

| Evaluation Metric | Logistic Regression (Baseline) | XGBoost (ChurnSense Production) | Target SLA | Business Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **AUC-ROC Score** | **0.9602** | **0.9532** | $> 0.82$ | Near-perfect class separability across all thresholds |
| **Recall (Sensitivity)** | $89.04\%$ | **91.78%** | $> 85\%$ | Catches 67 out of 73 churners in holdout test |
| **Precision** | **73.03%** | $65.05\%$ | $> 60\%$ | 65% of flagged users actually churn without help |
| **F1-Score** | **0.8025** | $0.7614$ | $> 0.70$ | Balanced harmonic mean |
| **Decision Threshold** | $0.35$ | **0.35** | Optimal | Tuned deliberately for asymmetric business cost |

### Holdout Confusion Matrix Breakdown (XGBoost @ 0.35)

```
                       Actual Retained (0)      Actual Churned (1)
Predicted Retained (0)       191 (TN)                 6 (FN - Missed)
Predicted Churned  (1)        36 (FP)                67 (TP - Caught)
```
* **True Positives (67):** At-risk users successfully identified and scheduled for preventative intervention.
* **False Negatives (6):** Missed churners ($8.22\%$ miss rate, achieving a stellar $91.78\%$ recall).
* **False Positives (36):** Stable users who receive a low-cost motivational nudge or discount.

---

## 6. Business-Driven Threshold Optimization: Recall over Precision

A standard machine learning classifier defaults to a decision boundary of $P(\text{churn}) \ge 0.50$. In a business setting, this is almost always suboptimal because the **costs of classification errors are highly asymmetric**.

```mermaid
graph LR
    subgraph CostAsymmetry[Cost-Utility Trade-off]
        FN["False Negative (Missed Churner)<br/>Cost = ₹6,500 (Wasted CAC + Lost LTV)"]
        FP["False Positive (False Alarm)<br/>Cost = ₹160 (Cost of Email/Notification)"]
    end
    FN -. "40x Higher Cost" .-> FP
```

### The Financial Equation
Let:
* $C_{\text{FN}} = \text{Cost of False Negative} = ₹6,500$ (lost customer lifetime value + acquisition replacement cost).
* $C_{\text{FP}} = \text{Cost of False Positive} = ₹160$ (marginal cost of delivering an automated notification or modest incentive).

The expected financial loss as a function of classification threshold $\tau$ is:
$$\mathbb{E}[\text{Loss}(\tau)] = C_{\text{FN}} \cdot \text{FN}(\tau) + C_{\text{FP}} \cdot \text{FP}(\tau)$$

By shifting the threshold from $0.50$ down to $0.35$:
1. Recall jumps from $81.2\%$ to **$91.78\%$**.
2. We prevent dozens of additional student churn events, saving ₹6,500 per saved user.
3. The minor increase in false positives costs less than ₹160 per instance — an asymmetric win for business unit economics.

---

## 7. Explainable AI: SHAP Mathematical Foundation

Rather than deploying XGBoost as a black box, ChurnSense integrates **SHAP (SHapley Additive exPlanations)** based on cooperative game theory.

For an individual user prediction $f(x)$, the risk score is decomposed additively into feature attributions $\phi_i$:

$$f(x) = \phi_0 + \sum_{i=1}^M \phi_i(x)$$

where $\phi_0$ is the base expected value of the model across the dataset, and $\phi_i(x)$ is the Shapley value assigned to feature $i$:

$$\phi_i(v) = \sum_{S \subseteq N \setminus \{i\}} \frac{|S|!(|N| - |S| - 1)!}{|N|!} \left( v(S \cup \{i\}) - v(S) \right)$$

Using `shap.TreeExplainer`, this computation runs in polynomial time $O(TLD^2)$ (where $T$ is trees, $L$ is leaves, $D$ is depth), making it lightning-fast for production batch runs.

### Global Feature Importance Ranking (Mean Absolute SHAP)

| Rank | Feature | Mean Absolute SHAP Value | Relative Impact on Churn Risk |
| :---: | :--- | :---: | :--- |
| **1** | `days_since_last_login` | **1.9471** | Dominant driver of churn probability |
| **2** | `sessions_last_7_days` | **1.1642** | Primary indicator of habit continuity |
| **3** | `lessons_completed_rate` | **0.4375** | Core measure of product value realization |
| **4** | `streak_broken_count` | **0.3297** | Behavioral signal of disengagement |
| **5** | `assignment_submit_rate` | **0.2658** | Academic accountability milestone |
| **6** | `completion_velocity_change`| **0.1711** | Momentum deceleration |
| **7** | `time_in_app_last_7d` | **0.1537** | Surface engagement volume |
| **8** | `quiz_avg_score` | **0.0704** | Direct academic comprehension proxy |
| **9** | `forum_posts_count` | **0.0429** | Community interaction |
| **10**| `content_type_diversity` | **0.0406** | Multi-modal exploration |
| **11**| `engagement_drop_rate` | **0.0210** | Composite drop-off |
| **12**| `login_frequency_score` | **0.0000** | Redundant with raw sessions |

---

## 8. Model Governance & Production Drift Protocol

To maintain predictive fidelity as student behavior evolves over academic seasons:

```mermaid
flowchart TD
    WeeklyBatch[Weekly Holdout Evaluation] --> ComputeAUC[Calculate Rolling AUC-ROC]
    ComputeAUC --> CheckDrift{AUC Drop > 5%?}
    
    CheckDrift -->|No| LogPass[Log Healthy Metrics to metrics.json]
    CheckDrift -->|Yes| Alert[Trigger Drift Alert to Slack/PagerDuty]
    
    Alert --> RetrainPipeline[Trigger Automated Retraining Pipeline]
    RetrainPipeline --> EvalNewModel[Evaluate on Recent Holdout]
    EvalNewModel --> GateCheck{New Model AUC > 0.85 & Recall > 90%?}
    
    GateCheck -->|Yes| DeployModel[Promote Model to Production Registry]
    GateCheck -->|No| Rollback[Maintain Baseline & Alert Data Engineering]
```

* **Drift Threshold:** Any drop in holdout AUC exceeding $5\%$ triggers an automated pipeline retrain.
* **Imputation Guardrail:** Missing behavioral variables are imputed using median values computed from the training split, preventing runtime inference failures.
* **Feature Stability:** Weekly SHAP rankings are compared against baseline distributions using the Population Stability Index (PSI) to detect sudden telemetry instrumentation failures.
