# 🔄 User Flows & Experience Journeys: ChurnSense

## 1. Overview & Product Journey

**ChurnSense** serves two critical enterprise user personas in EdTech companies: **Product Managers (PMs)** and **Growth / CRM Leads**. Traditional churn management tools force these stakeholders to navigate complex SQL databases or stare at retrospective cohort charts showing users who left weeks ago.

ChurnSense converts retention into an intuitive, forward-looking operational workflow:

![User Flow Lifecycle](assets/user_flow_lifecycle.png)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CHURNSENSE CORE USER JOURNEY PHASES                             │
├─────────────────┬─────────────────┬──────────────────┬─────────────────┬───────────────┤
│   1. DETECT     │   2. DIAGNOSE   │   3. PRESCRIBE   │   4. ACTUATE    │  5. EVALUATE  │
├─────────────────┼─────────────────┼──────────────────┼─────────────────┼───────────────┤
│ Telemetry signs │ Model scores    │ SHAP waterfall   │ Segmented       │ A/B holdout   │
│ of friction     │ risk tier &     │ pinpoints root   │ intervention    │ confirms      │
│ captured daily  │ probability     │ behavioral causes│ dispatched      │ retention lift│
└─────────────────┴─────────────────┴──────────────────┴─────────────────┴───────────────┘
```

---

## 2. Key User Personas & Pain Points

```mermaid
classDiagram
    class Neha_ProductManager {
        +Role: Senior Product Manager
        +Goal: Eliminate platform drop-offs & prioritize roadmap
        +Pain: "I don't know why users are dropping off after Week 2"
        +ChurnSenseValue: SHAP global importance & cohort retention curves
    }
    class Rahul_GrowthLead {
        +Role: Growth & Lifecycle Marketing Lead
        +Goal: Maximize 30-day retention & protect marketing CAC
        +Pain: "Blasting 20% discounts to everyone wastes budget and kills margin"
        +ChurnSenseValue: Daily filtered at-risk lists & targeted playbooks
    }
    class Vikram_SupportLead {
        +Role: Customer Success / Tutoring Coordinator
        +Goal: Provide high-touch support to struggling learners
        +Pain: "We only hear about struggling students when they cancel subscriptions"
        +ChurnSenseValue: User-level drill-down with academic friction indicators
    }
```

---

## 3. End-to-End User Flow Diagrams

### Flow 1: Daily Retention Intelligence Monitoring (Macro View)

```mermaid
flowchart TD
    Start([User Logs Into ChurnSense]) --> Dash[/Dashboard Overview/]
    Dash --> CheckKPIs{Inspect Macro KPIs}
    
    CheckKPIs -->|Total Active Users| M1[Review Platform Population]
    CheckKPIs -->|Risk Tiers| M2[Assess High:Medium:Low Split]
    CheckKPIs -->|Model Metrics| M3[Verify AUC > 0.82 & Recall > 85%]
    CheckKPIs -->|Weekly Trend| M4[Analyze 8-Week Churn Rate Trajectory]

    M1 & M2 & M3 & M4 --> ActionDecision{Are High-Risk Users Surging?}
    ActionDecision -->|Yes| NavigateUsers[Navigate to User Risk Panel]
    ActionDecision -->|No / Weekly Sync| NavigateReport[Navigate to Weekly Health Report]
```

### Flow 2: User Diagnostic & Targeted Intervention (Micro View)

```mermaid
flowchart TD
    EnterPanel[Open /users Panel] --> FilterCohort[Filter by Risk Tier: 'High']
    FilterCohort --> SearchUser[Search or Sort by Risk Score Descending]
    SearchUser --> SelectUser[Click Specific User Row e.g., U00042]
    
    SelectUser --> OpenDrawer[Slide Out Detailed Diagnostic Drawer]
    OpenDrawer --> InspectSHAP[Review Top-3 SHAP Root Causes]
    
    InspectSHAP --> EvaluateCauses{Analyze Dominant Factor}
    EvaluateCauses -->|High Days Since Login| Playbook1[Personal 'We Miss You' Outreach]
    EvaluateCauses -->|Low Lesson Completion| Playbook2[Easier Content Path + Discount]
    EvaluateCauses -->|Low Quiz / Submission| Playbook3[1-on-1 Tutoring Session Offer]

    Playbook1 & Playbook2 & Playbook3 --> TriggerIntervention[Dispatch Intervention Action]
    TriggerIntervention --> UpdateStatus[Sync to CRM & Mark as Intervened]
```

### Flow 3: A/B Testing & Economic Validation Workflow

```mermaid
flowchart TD
    NavAB[Open /ab-test Screen] --> SimData[Fetch Randomized Holdout Split]
    SimData --> ViewKPIs[Compare Control vs Treatment Groups]
    
    ViewKPIs --> StatCheck{Evaluate Significance}
    StatCheck -->|P-Value < 0.05| ValidLift[Confirmed Statistically Significant Lift +22%]
    StatCheck -->|P-Value >= 0.05| Inconclusive[Sample Inconclusive; Extend Duration]

    ValidLift --> ReviewEconomics[Analyze Cost per Retained User vs CAC]
    ReviewEconomics --> ChannelBreakdown[Review Interventions CTR & ROI by Channel]
    ChannelBreakdown --> ScalePlaybook[Greenlight Retention Strategy for Full Rollout]
```

---

## 4. Screen-by-Screen User Experience Walkthrough

### 4.1 Executive Dashboard (`/`)
* **Primary Objective:** Provide immediate, high-level visibility into platform health, churn probability distributions, and ML model reliability.
* **Key Components:**
  1. **KPI Stat Grid:** 6 high-contrast telemetry cards displaying Total Users (2,000), High Risk count, Medium Risk count, Low Risk count, Model AUC-ROC (0.9532), and Recall (91.78%).
  2. **Risk Distribution Donut Chart:** Visualizes user proportions across risk tiers (High: crimson `#f87171`, Medium: amber `#fbbf24`, Low: emerald `#34d399`).
  3. **8-Week Churn & Retention Trend:** Interactive Recharts line chart illustrating weekly retention vs churn rates over time.
  4. **Global Feature Importance Bar Chart:** Displays top SHAP drivers across the population (Days Since Login, 7-Day Sessions, Lesson Completion).
  5. **Top At-Risk Users Table:** Quick preview of the top 10 users with highest churn probability, their primary stats, and assigned intervention.

### 4.2 User Risk Panel (`/users`)
* **Primary Objective:** Operational workspace for Growth Managers and Customer Success teams to inspect, filter, and act on individual at-risk learners.
* **Key Components:**
  1. **Filter & Search Bar:** Real-time search by `user_id` and quick-toggle chips (`All`, `High`, `Medium`, `Low`).
  2. **Paginated Data Table:** Displays 15 users per page with Risk Badge, Score (0–100), Days Since Login, 7-Day Sessions, Lesson Completion Rate, Quiz Score, and Recommended Intervention.
  3. **Slide-Out Diagnostic Drawer:** Clicking any user row opens a comprehensive slide-out containing:
     * Full user behavioral profile (streak breaks, time in app, forum posts).
     * **Interactive SHAP Root-Cause Waterfall:** Highlights top 3 features driving the score upward or downward with colored impact bars.
     * **Direct Action Trigger:** One-click execution button to fire the specific recommended playbook.

### 4.3 A/B Test Simulation (`/ab-test`)
* **Primary Objective:** Translate complex statistical metrics into executive business proof of return on investment (ROI).
* **Key Components:**
  1. **Control vs Treatment Comparison:** High-risk cohort randomly split 50/50. Compares baseline retention (~24.4%) against treated retention (~29.8% - 50%+).
  2. **Business Proof KPIs:** Net Retention Lift (+22%), Intervention CTR (33%), Cost per Retained User (₹3.80 vs ₹6,500 CAC), and SciPy two-sample t-test P-Value (0.000).
  3. **14-Day Retention Survival Curves:** Day-by-day cohort survival trajectories comparing intervened vs non-intervened high-risk users.
  4. **Intervention Channel Efficiency Matrix:** Compares relative CTR and lift across Personal Outreach, Content Paths, and 1-on-1 Tutoring.

### 4.4 Weekly Health Report (`/report`)
* **Primary Objective:** Automated weekly intelligence document for executive stakeholders and cross-functional syncs.
* **Key Components:**
  1. **8-Week Cohort Retention Curves:** Retention degradation over 8 weeks broken down by High, Medium, and Low risk cohorts.
  2. **Week-over-Week Churn Trajectory:** Tracks platform-wide progress in lowering structural dropout rates.
  3. **Intervention Channel Cost-Benefit Table:** Detail table listing CTR, lift, and unit costs.
  4. **Export Capabilities:** Header actions to trigger simulated PDF report export and executive email distribution.

---

## 5. User Churn Lifecycle State Machine

The underlying user progression through ChurnSense is governed by the following state machine:

```mermaid
stateDiagram-v2
    [*] --> HealthyActive: User signs up & engages regularly
    
    HealthyActive --> EarlyFriction: Engagement drops (streak breaks, quiz drop)
    HealthyActive --> HealthyActive: Consistent daily logins & completions
    
    EarlyFriction --> HighRiskFlagged: Risk score passes 0.35 threshold (Tier = High)
    EarlyFriction --> HealthyActive: Natural re-engagement
    
    HighRiskFlagged --> UnderIntervention: Intervention playbook triggered
    
    UnderIntervention --> Retained: User responds to nudge within 14 days
    UnderIntervention --> Churned: No login for 14+ consecutive days
    
    Retained --> HealthyActive: Sustained re-engagement
    Churned --> [*]: User lost (CAC unrecovered)
```

### State Transitions & SLAs

| Current State | Trigger Event | Destination State | System SLA / Action |
| :--- | :--- | :--- | :--- |
| **Healthy Active** | Days since login < 3, high session velocity | `Healthy Active` | Monitored in nightly batch; tagged "Low Risk" |
| **Early Friction** | Session drops, completion velocity declines | `Early Friction` | Tagged "Medium Risk"; automated push notification queued |
| **High Risk Flagged** | Model risk score $\ge 75$ (P(churn) $\ge 0.35$) | `High Risk Flagged` | Tagged "High Risk"; flagged for high-touch intervention within 24h |
| **Under Intervention** | Intervention dispatched (Email/Push/Call) | `Under Intervention` | Tracking 14-day holdout retention window |
| **Retained** | User logs in and completes $\ge 1$ lesson | `Healthy Active` | Logged as retention success in A/B test telemetry |
| **Churned** | No login for 14+ consecutive days | `Churned` | Terminated; routed to post-mortem survey queue |
