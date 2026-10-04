# 🔌 REST API Reference: ChurnSense

## 1. Overview & Base URLs

The ChurnSense API is built on **FastAPI** to provide low-latency, strongly typed access to user retention intelligence, risk scores, SHAP explanations, and A/B test simulation metrics.

* **Local Base URL:** `http://localhost:8000`
* **API Route Prefix:** `/api`
* **Interactive Swagger UI:** `http://localhost:8000/docs`
* **ReDoc Documentation:** `http://localhost:8000/redoc`

All endpoints return JSON responses with standard HTTP status codes.

---

## 2. Authentication & Headers

Currently, the prototype API is configured with permissive Cross-Origin Resource Sharing (`CORSMiddleware`) for seamless client consumption:

| Header | Type | Description |
| :--- | :--- | :--- |
| `Content-Type` | `application/json` | Default format for all API payloads |
| `Accept` | `application/json` | Expected response encoding |

*(In production enterprise deployments, requests require a Bearer token: `Authorization: Bearer <JWT>`)*

---

## 3. Endpoints Specification

### 3.1 System Probes

#### `GET /`
Returns the status and service information.

* **Response (200 OK):**
  ```json
  {
    "service": "ChurnSense API",
    "version": "1.0.0",
    "docs": "/docs",
    "status": "running"
  }
  ```

#### `GET /health`
Liveness and readiness probe for container orchestrators (e.g. Render, Kubernetes).

* **Response (200 OK):**
  ```json
  {
    "status": "ok"
  }
  ```

---

### 3.2 Dashboard & Overview

#### `GET /api/dashboard`
Aggregates high-level portfolio metrics, risk distributions, 8-week churn trends, top at-risk users, and model performance metrics.

* **Query Parameters:** None
* **Response (200 OK):**
  ```json
  {
    "total_users": 2000,
    "risk_distribution": {
      "High": 472,
      "Medium": 536,
      "Low": 992
    },
    "churn_rate": 0.244,
    "model_metrics": {
      "auc_roc": 0.9532,
      "recall": 0.9178,
      "precision": 0.6505,
      "f1": 0.7614,
      "threshold": 0.35
    },
    "weekly_trend": [
      { "week": "W-8", "churn_rate": 0.2521, "retention_rate": 0.7482 },
      { "week": "W-7", "churn_rate": 0.2412, "retention_rate": 0.7591 }
    ],
    "top_at_risk_users": [
      {
        "user_id": "U00142",
        "risk_score": 98.4,
        "risk_tier": "High",
        "days_since_last_login": 28.0,
        "lessons_completed_rate": 0.08,
        "intervention": "Personal 'we miss you' outreach"
      }
    ],
    "feature_importance": {
      "days_since_last_login": 1.9471,
      "sessions_last_7_days": 1.1642,
      "lessons_completed_rate": 0.4375
    }
  }
  ```

---

### 3.3 User Risk & Telemetry

#### `GET /api/users`
Returns a paginated list of scored users with behavioral summaries and top-3 SHAP attributions. Supports filtering and sorting.

* **Query Parameters:**
  | Parameter | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `page` | `int` | `1` | Page number ($\ge 1$) |
  | `page_size` | `int` | `20` | Users per page ($1 \le N \le 100$) |
  | `risk_tier` | `string` | `null` | Filter by tier: `High`, `Medium`, `Low` |
  | `search` | `string` | `null` | Substring match against `user_id` (case-insensitive) |
  | `sort_by` | `string` | `"risk_score"` | Column name to sort on |
  | `sort_order` | `string` | `"desc"` | Sort direction: `"asc"` or `"desc"` |

* **Response (200 OK):**
  ```json
  {
    "users": [
      {
        "user_id": "U00042",
        "risk_score": 89.25,
        "risk_tier": "High",
        "churn_probability": 0.8925,
        "days_since_last_login": 22,
        "sessions_last_7_days": 1,
        "lessons_completed_rate": 0.125,
        "quiz_avg_score": 42.5,
        "intervention": "Personal 'we miss you' outreach",
        "churned": true,
        "shap_top3": [
          { "feature": "days_since_last_login", "shap_value": 1.842, "direction": "↑ risk" },
          { "feature": "lessons_completed_rate", "shap_value": 0.521, "direction": "↑ risk" },
          { "feature": "sessions_last_7_days", "shap_value": 0.412, "direction": "↑ risk" }
        ]
      }
    ],
    "total": 472,
    "page": 1,
    "page_size": 20,
    "total_pages": 24
  }
  ```

---

#### `GET /api/users/{user_id}`
Returns complete behavioral telemetry, calculated risk metrics, and SHAP explainability vector for a specific learner.

* **Path Parameters:**
  | Parameter | Type | Description |
  | :--- | :--- | :--- |
  | `user_id` | `string` | The unique user identifier (e.g., `U00042`) |

* **Response (200 OK):**
  ```json
  {
    "user_id": "U00042",
    "risk_score": 89.25,
    "risk_tier": "High",
    "churn_probability": 0.8925,
    "signup_date": "2024-03-15",
    "last_login_date": "2024-04-02",
    "days_since_last_login": 22,
    "sessions_last_7_days": 1,
    "lessons_completed_rate": 0.125,
    "completion_velocity_change": -0.35,
    "forum_posts_count": 0,
    "assignment_submit_rate": 0.20,
    "quiz_avg_score": 42.5,
    "streak_broken_count": 8,
    "content_type_diversity": 2,
    "time_in_app_last_7d": 25.5,
    "intervention": "Personal 'we miss you' outreach",
    "churned": true,
    "shap_top3": [
      { "feature": "days_since_last_login", "shap_value": 1.842, "direction": "↑ risk" },
      { "feature": "lessons_completed_rate", "shap_value": 0.521, "direction": "↑ risk" },
      { "feature": "sessions_last_7_days", "shap_value": 0.412, "direction": "↑ risk" }
    ]
  }
  ```

* **Error Response (404 Not Found):**
  ```json
  {
    "detail": "User not found"
  }
  ```

---

### 3.4 Experimentation & Reporting

#### `GET /api/ab-test`
Simulates a randomized controlled trial (A/B test) across high-risk users, measuring intervention efficacy, statistical significance via two-sample t-tests, and channel-by-channel lift.

* **Query Parameters:** None
* **Response (200 OK):**
  ```json
  {
    "control_users": 236,
    "treatment_users": 236,
    "control_retention_rate": 0.2441,
    "treatment_retention_rate": 0.2978,
    "retention_lift": 0.2200,
    "p_value": 0.0001,
    "statistically_significant": true,
    "intervention_ctr": 0.33,
    "cost_per_retained_user": 3.80,
    "interventions": [
      {
        "type": "Personal 'we miss you' outreach",
        "control_retention": 0.214,
        "treatment_retention": 0.348,
        "ctr": 0.38,
        "lift": 0.270,
        "users": 78
      },
      {
        "type": "Discount offer + content path",
        "control_retention": 0.244,
        "treatment_retention": 0.298,
        "ctr": 0.32,
        "lift": 0.220,
        "users": 78
      },
      {
        "type": "1-on-1 tutoring session offer",
        "control_retention": 0.234,
        "treatment_retention": 0.278,
        "ctr": 0.27,
        "lift": 0.190,
        "users": 80
      }
    ],
    "retention_curve": [
      { "day": 1, "control": 0.2368, "treatment": 0.2933 },
      { "day": 7, "control": 0.1972, "treatment": 0.2681 },
      { "day": 14, "control": 0.1594, "treatment": 0.2415 }
    ]
  }
  ```

---

#### `GET /api/report`
Generates an executive weekly retention health report containing 8-week cohort retention curves, week-over-week trends, and channel ROI tables.

* **Query Parameters:** None
* **Response (200 OK):**
  ```json
  {
    "report_date": "2026-10-04",
    "total_users": 2000,
    "overall_churn_rate": 0.244,
    "high_risk_count": 472,
    "medium_risk_count": 536,
    "low_risk_count": 992,
    "model_auc": 0.9532,
    "model_recall": 0.9178,
    "cohort_retention_curves": [
      { "week": "Week 1", "High": 0.88, "Medium": 0.93, "Low": 0.97 },
      { "week": "Week 4", "High": 0.52, "Medium": 0.72, "Low": 0.88 },
      { "week": "Week 8", "High": 0.14, "Medium": 0.44, "Low": 0.76 }
    ],
    "weekly_churn_trend": [
      { "week": "Week 1", "churn_rate": 0.264 },
      { "week": "Week 8", "churn_rate": 0.224 }
    ],
    "intervention_effectiveness": [
      { "intervention": "Personal outreach", "ctr": 0.38, "retention_lift": 0.27, "cost": 2.50 },
      { "intervention": "Discount offer", "ctr": 0.32, "retention_lift": 0.22, "cost": 4.80 },
      { "intervention": "Push notification", "ctr": 0.21, "retention_lift": 0.12, "cost": 0.10 }
    ],
    "feature_importance": {
      "days_since_last_login": 1.9471,
      "sessions_last_7_days": 1.1642
    }
  }
  ```

---

## 4. Example Client Implementations

### cURL
```bash
# Fetch paginated high-risk users
curl -X GET "http://localhost:8000/api/users?risk_tier=High&page=1&page_size=5" \
     -H "Accept: application/json"

# Fetch single user diagnostic profile
curl -X GET "http://localhost:8000/api/users/U00042" \
     -H "Accept: application/json"
```

### JavaScript / Axios (Used in React SPA)
```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  timeout: 10000,
});

export const fetchAtRiskUsers = async (page = 1, tier = 'High') => {
  const response = await api.get('/users', {
    params: { page, page_size: 15, risk_tier: tier, sort_by: 'risk_score', sort_order: 'desc' },
  });
  return response.data;
};
```
