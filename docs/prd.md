# 📋 Product Requirements Document (PRD): ChurnSense

**Product Name:** ChurnSense — Early Warning System & Retention Engine for EdTech  
**Status:** Approved / Production-Ready  
**Version:** 2.0  
**Target Audience:** Product Management, Data Science, Growth Engineering, Customer Success  

---

## 1. Executive Summary & Strategic Context

### 1.1 Problem Statement
EdTech platforms systematically hemorrhage **60% to 80%** of enrolled learners within the first 30 days of signup. In EdTech, the Customer Acquisition Cost (CAC) is exceptionally steep—averaging **₹3,200 to ₹9,600** ($40–$120) across competitive certification and skill programs. 

When a user drops out in Month 1:
* The acquisition investment is completely wasted.
* Zero Customer Lifetime Value (LTV) is amortized.
* Traditional retention playbooks are **reactive** (e.g., automated email broadcasts sent 3 to 7 days *after* a user has permanently disengaged), yielding abysmal click-through rates ($< 5\%$) and negligible reactivation.

### 1.2 The Solution
**ChurnSense** shifts the retention paradigm from reactive recovery to **proactive intervention**. By monitoring behavioral telemetry patterns across daily engagement, session frequency, lesson progression, and academic performance, ChurnSense:
1. Flags high-risk learners **7 to 14 days before dropout occurs**.
2. Explains the exact behavioral friction points using **SHAP explainability**.
3. Dynamically prescribes targeted product and marketing interventions tailored to the specific root cause.

### 1.3 Core Hypothesis
> *"If we can predict at-risk users 7–14 days prior to abandonment with >85% recall and deliver a personalized, timely intervention matched to their behavioral friction, we will achieve a >20% relative retention lift in the intervened cohort compared to an untreated control group, maintaining a cost per retained user under ₹400."*

---

## 2. Target User Personas & Jobs-To-Be-Done (JTBD)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Neha — Senior Product Manager                                                          │
├─────────────────┬──────────────────────────────────────────────────────────────────────┤
│ Core Goal       │ Understand friction across the learner journey to optimize roadmap. │
│ Main Frustration│ High drop-off between Week 2 and Week 3 with zero qualitative why.    │
│ JTBD            │ "When looking at drop-off spikes, I want to see root behavioral       │
│                 │ drivers so that I can prioritize curriculum fixes over guesswork."   │
└─────────────────┴──────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Rahul — Growth & Lifecycle Marketing Lead                                              │
├─────────────────┬──────────────────────────────────────────────────────────────────────┤
│ Core Goal       │ Maximize 30-day retention while preserving marketing budget.         │
│ Main Frustration│ Generic 20% discount emails train users to abandon and erode margins. │
│ JTBD            │ "When managing retention campaigns, I want segment-level at-risk    │
│                 │ lists so that I can deploy targeted, cost-effective playbooks."      │
└─────────────────┴──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Key Performance Indicators (KPI Framework)

```mermaid
graph TD
    subgraph NorthStar[North Star Metric]
        NS["Net 30-Day Retention Lift (>20% vs Control)"]
    end

    subgraph BusinessKPIs[Business Economics]
        B1["Intervention CTR > 30%"]
        B2["Cost per Retained User < ₹400 (< $5)"]
        B3["Salvaged LTV to CAC Ratio > 3.0x"]
    end

    subgraph MLKPIs[ML Model Performance]
        M1["Holdout Recall > 85% (@ 0.35 Threshold)"]
        M2["Holdout AUC-ROC > 0.82"]
        M3["100% SHAP Explainability Coverage"]
        M4["Model Drift < 5% Weekly AUC Drop"]
    end

    NorthStar --> BusinessKPIs
    NorthStar --> MLKPIs
```

### Metrics Definition Matrix

| Category | Metric | Target SLA | Actual Achieved | Measurement Mechanism |
| :--- | :--- | :---: | :---: | :--- |
| **Business** | 30-Day Retention Lift | $> 20\%$ | **$+22.0\%$** | Randomized holdout A/B simulation |
| **Business** | Intervention CTR | $> 30\%$ | **$33.0\%$** | Outbound notification engagement telemetry |
| **Business** | Cost per Retained User | $< ₹400$ ($< \$5$) | **$₹3.80$** | Total campaign cost / incremental retained users |
| **Model** | Recall (Sensitivity) | $> 85\%$ | **$91.78\%$** | Holdout confusion matrix evaluation |
| **Model** | AUC-ROC Score | $> 0.82$ | **$0.9532$** | Area under ROC curve on holdout set |
| **Model** | Precision | $> 60\%$ | **$65.05\%$** | Controlled false alarm rate |
| **Operational**| Batch Inference Latency | $< 120\text{s}$ | **$< 15\text{s}$** | Nightly pipeline execution time for 2,000 users |

---

## 4. Functional Feature Specifications

### F1: Behavioral Telemetry Ingestion
* Ingests 10+ core telemetry events from learning management systems (LMS):
  * Session timestamps, duration, and frequency.
  * Lesson module starts, completions, and progress percentage.
  * Quiz submissions, attempt counts, and scores.
  * Homework/assignment submissions and punctuality.
  * Community forum questions, replies, and upvotes.
  * Streak counter tracking daily habit formation.

### F2: RFM-Adapted Feature Transformation Pipeline
* Converts raw event logs into normalized features across Recency, Frequency, and Engagement Depth.
* Derives momentum and change indicators:
  * `completion_velocity_change` ($\Delta \text{velocity} = v_{\text{recent}} - v_{\text{historic}}$).
  * `engagement_drop_rate` ($\text{clip}(\text{completion\_rate} - \Delta v, 0, 1)$).
  * `login_frequency_score` ($\ln(1 + \text{sessions}_{7d})$).
* Imputes missing telemetry values using robust feature medians.

### F3: Predictive Churn Classifier
* Implements an XGBoost classifier with early stopping and dynamic class weighting (`scale_pos_weight = 3.09`).
* Applies a business-calibrated decision threshold at **0.35** (instead of 0.50) to optimize for recall over precision.
* Outputs both a continuous probability $P(\text{churn}) \in [0.0, 1.0]$ and an integer Risk Score $\in [0, 100]$.

### F4: Risk Tier Segmentation
* Classifies learners into three operational action tiers:
  * **High Risk ($\ge 75$):** Immediate, high-touch proactive outreach required within 24 hours.
  * **Medium Risk ($50 - 74$):** Automated motivational nudge or content recommendation required.
  * **Low Risk ($< 50$):** Healthy learners; standard gamification and routine monitoring.

### F5: Explainable AI (XAI) Diagnostic Panel
* Evaluates `shap.TreeExplainer` on individual tree leaves to produce exact Shapley values.
* For every flagged user, displays the top 3 contributing factors along with their directional impact ($\uparrow \text{risk}$ vs $\downarrow \text{risk}$).
* Ensures non-technical stakeholders understand the root driver behind every alert.

### F6: Rule-Based Intervention Playbook Engine
* Maps risk tier and primary SHAP drivers to specific, cost-calibrated retention playbooks:

```mermaid
flowchart TD
    FlaggedUser[Flagged High-Risk User] --> CheckPrimarySHAP{Primary SHAP Friction Driver}
    
    CheckPrimarySHAP -->|Academic Struggle<br/>Low Quiz / Assignment| Playbook1["Playbook A: Tutoring Assistance<br/>• Offer 1-on-1 mentor session<br/>• Cost: ₹1,200 | High Impact"]
    CheckPrimarySHAP -->|Pacing Friction<br/>Low Lesson Completion| Playbook2["Playbook B: Pacing Optimization<br/>• Recommend micro-lessons & course restructure<br/>• Cost: ₹400 margin incentive"]
    CheckPrimarySHAP -->|Habit Dissolution<br/>High Days Since Login| Playbook3["Playbook C: Behavioral Re-engagement<br/>• Personal outreach + SMS milestone reminder<br/>• Cost: ₹0–₹160"]
```

### F7: A/B Experimentation Simulator & Executive Reports
* Provides built-in randomized controlled trial (RCT) simulation on holdout populations.
* Calculates independent two-sample t-tests with p-value reporting to confirm statistical significance.
* Automatically generates 8-week cohort retention survival curves and week-over-week churn trajectories.

---

## 5. User Stories & Acceptance Criteria

### US-1: High-Risk User Identification
* **As a** Growth Manager,
* **I want** to filter the user directory by "High Risk" tier,
* **So that** I can prioritize outreach to learners most likely to abandon the platform.
* **Acceptance Criteria:**
  * Given a scored dataset of 2,000 users,
  * When I click the "High" risk filter chip on `/users`,
  * Then the table displays only users with risk scores $\ge 75$, sorted by risk score descending, with pagination controls.

### US-2: Root-Cause Explainability
* **As a** Product Manager,
* **I want** to inspect the top 3 behavioral causes contributing to an individual's churn score,
* **So that** I do not misdiagnose curriculum difficulty as price sensitivity.
* **Acceptance Criteria:**
  * Given an at-risk user row in the table,
  * When I click the row,
  * Then a diagnostic drawer opens displaying the exact top 3 SHAP features with directional indicators (`↑ risk` / `↓ risk`) and proportional impact bars.

### US-3: A/B Retention Proof
* **As an** Executive Stakeholder,
* **I want** to see an empirical comparison between intervened and control cohorts,
* **So that** I can verify that retention gains justify intervention expenditures.
* **Acceptance Criteria:**
  * Given holdout high-risk learners split into control and treatment groups,
  * When I navigate to `/ab-test`,
  * Then the UI displays relative retention lift, two-sample t-test p-value, a 14-day cohort decay curve, and Cost per Retained User.

---

## 6. Non-Goals & Scope Boundaries

* **Sub-Second Streaming Inference:** Real-time event streaming scoring is out of scope. In EdTech, behavioral churn unfolds over weeks; a nightly batch scoring run satisfies all operational SLAs.
* **Direct Email/SMS Gateway Implementation:** ChurnSense is an intelligence and prescription engine; it does not build SMTP mail transfer agents or SMS telco gateways. It integrates via REST APIs with existing tools (Braze, Customer.io, HubSpot).
* **Replacing Human Customer Success:** ChurnSense augments tutors and academic advisors with diagnostics—it does not replace human mentorship.

---

## 7. Data Privacy, Governance & Compliance

* **GDPR & PDPA Alignment:** All telemetry is pseudonymized using randomized system IDs (`U00001` - `U02000`). No PII (names, emails, phone numbers, IP addresses) is ingested into the feature store or model training artifacts.
* **Safe Explainability:** SHAP feature attributions exclusively assess operational engagement metrics, preventing inadvertent bias or exposure of sensitive demographic attributes.
* **Auditability:** Model versioning artifacts (`metrics.json`, `scaler.pkl`, `xgb_model.pkl`) are serialized with timestamped metadata, enabling complete retrospective audits of algorithmic decisions.
