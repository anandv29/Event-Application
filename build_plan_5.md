# Phase 5: Analytics Dashboard & Data Visualization

**Goal:** Provide Event Managers and Admins with actionable insights through a visually appealing, real-time dashboard.

## Backend Implementation

1.  **Data Aggregation Services (`apps/analytics/services.py`):**
    *   `get_category_distribution()`: Calculate event counts per category using Django's `annotate()`.
    *   `get_occupancy_rates()`: Calculate fill percentages for active events.
    *   `get_revenue_by_month()`: Aggregate hypothetical ticket sales over time.

2.  **API Endpoints (`apps/analytics/views.py`):**
    *   `ManagerDashboardView`: A unified endpoint that calls the services above and returns a comprehensive JSON payload. Protected by `IsAdminOrManager` permissions.
    *   Wire up URL: `/api/v1/analytics/dashboard/`.

## Frontend Implementation

1.  **Chart Library:**
    *   Install a charting library: `npm install react-chartjs-2 chart.js` (or Recharts/Google Charts based on preference).

2.  **Data Hooks (`features/dashboard/hooks/useDashboardData.js`):**
    *   Custom hook using TanStack Query to fetch data from `/api/v1/analytics/dashboard/`.

3.  **UI Components (`features/dashboard/components/`):**
    *   Create specific chart components: `CategoryPieChart.jsx`, `OccupancyBarChart.jsx`.

4.  **Dashboard Page (`pages/ManagerDashboardPage.jsx`):**
    *   Assemble the charts into a responsive, glassmorphism-themed dashboard view.
    *   Add this page to the navigation bar for Managers and Admins.

## Verification Gate

- [ ] Does `/api/v1/analytics/dashboard/` return correct aggregated JSON?
- [ ] Is the endpoint protected? Does a non-manager get a 403 Forbidden?
- [ ] Does the React dashboard render the charts successfully?
- [ ] Do charts update when new registrations/events are added?
