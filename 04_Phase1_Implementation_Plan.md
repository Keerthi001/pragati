# Phase 1 Implementation Plan - Agent Dashboard (Read-Only)

## Indivillage Tech Stampede - Read-Only Dashboard

**Version:** 1.0  
**Duration:** 2 Weeks (10 Working Days)  
**Team:** 1 Developer (Agentic Coding Approach)  
**Start Date:** Day 1  
**End Date:** Day 10

---

## Executive Summary

This document provides a granular, day-by-day implementation plan for Phase 1 of the Agent Dashboard. Phase 1 delivers a **fully functional read-only dashboard** using the existing `Indivillage_Tech` database with 77 tables.

**Key Constraint:** NO write operations to the existing database. All features are read-only.

---

## Pre-Implementation Checklist

Before Day 1, ensure the following are available:

- [ ] Database read-only connection string to `Indivillage_Tech`
- [ ] Sample user accounts with data in 247HRM, users, userLevelAnalysis, ATT_data tables
- [ ] Node.js 20.x installed locally
- [ ] Git configured
- [ ] VS Code with ESLint, Prettier, TypeScript extensions


---

## Week 1: Foundation, Backend API & Authentication

### Day 1: Project Setup & Database Connection

#### Task 1.1: Initialize Monorepo Structure
**Duration:** 2 hours | **Priority:** Critical

**Description:**
Set up the project repository structure using pnpm workspaces with apps for web (React frontend) and API (Node.js backend).

**What to do:**
1. Create root directory structure with apps/web and apps/api folders
2. Initialize package.json with pnpm workspace configuration
3. Set up turbo.json for build orchestration
4. Configure ESLint and Prettier at root level
5. Add .gitignore file excluding node_modules, dist, build, .env files

**Acceptance Criteria:**
- [ ] Run `pnpm install` completes without errors
- [ ] Run `pnpm dev` starts both frontend and backend concurrently
- [ ] Git repository initialized with at least one commit
- [ ] Folder structure matches: apps/web, apps/api, packages/shared-types

**Verification:**
```bash
# Should show:
ls -la apps/
# Output: web/ api/

# Should start dev servers:
pnpm dev
# Output: Vite server on :5173, API server on :3001
```

---

#### Task 1.2: Setup React Frontend with Vite
**Duration:** 2 hours | **Priority:** Critical

**Description:**
Initialize the React frontend application using Vite with TypeScript, Ant Design, and essential dependencies.

**What to do:**
1. Create apps/web using Vite template (react-ts)
2. Install dependencies: react, react-dom, react-router-dom, @tanstack/react-query, axios, zustand, antd, @ant-design/icons, recharts, dayjs
3. Install dev dependencies: @types/react, @types/react-dom, typescript, vite, eslint
4. Configure vite.config.ts with proper aliases and port settings
5. Setup basic folder structure: src/components, src/pages, src/hooks, src/api, src/types, src/utils, src/contexts
6. Create basic main.tsx entry point

**Acceptance Criteria:**
- [ ] Vite dev server starts on port 5173 without errors
- [ ] Can access http://localhost:5173 and see default Vite + React page
- [ ] TypeScript compilation passes without errors
- [ ] Ant Design Button component renders correctly when imported

**Verification:**
- Open browser to http://localhost:5173
- Should see working React application
- No console errors in browser developer tools

---

#### Task 1.3: Setup Node.js API with Express
**Duration:** 2 hours | **Priority:** Critical

**Description:**
Initialize the Express.js backend API with TypeScript, Prisma, and essential middleware.

**What to do:**
1. Create apps/api with package.json
2. Install dependencies: express, cors, helmet, jsonwebtoken, bcryptjs, mssql, dotenv
3. Install dev dependencies: @types/express, @types/cors, @types/jsonwebtoken, @types/bcryptjs, typescript, ts-node-dev, nodemon
4. Setup tsconfig.json for Node.js strict mode
5. Create src folder structure: src/routes, src/services, src/middleware, src/types, src/utils, src/config
6. Create basic Express server entry point that listens on port 3001
7. Add health check endpoint GET /health that returns status: ok

**Acceptance Criteria:**
- [ ] API server starts on port 3001 without errors
- [ ] GET http://localhost:3001/health returns { "status": "ok" }
- [ ] TypeScript compilation passes
- [ ] Can add a test route and it responds correctly

**Verification:**
```bash
curl http://localhost:3001/health
# Should return: {"status":"ok"}
```

---

#### Task 1.4: Configure Prisma for Database Access
**Duration:** 2 hours | **Priority:** Critical

**Description:**
Setup Prisma ORM to connect to the existing SQL Server database in read-only mode.

**What to do:**
1. Install Prisma CLI and client: prisma, @prisma/client
2. Initialize Prisma: npx prisma init
3. Configure DATABASE_URL in .env pointing to Indivillage_Tech (read-only connection)
4. Update prisma/schema.prisma with sqlserver provider
5. Introspect existing database to generate Prisma models for tables: users, 247HRM, userLevelAnalysis, ATT_data, Project_Details, teams, center, projects, project_grouping
6. Generate Prisma client
7. Create a test query to verify connection: fetch one user from users table

**Acceptance Criteria:**
- [ ] Prisma introspection completes successfully and generates models
- [ ] Can execute a query like: prisma.users.findFirst() and get data back
- [ ] Database connection is read-only verified (attempting write should fail gracefully)
- [ ] All required table models are present in schema.prisma

**Verification:**
```bash
# Should generate models:
npx prisma db pull
# Output: Introspected X models

# Test script should return user data:
npx ts-node src/test-db.ts
# Output: { _id: "...", email: "..." }
```

---

### Day 2: Authentication System

#### Task 2.1: Create Authentication Types and Interfaces
**Duration:** 1 hour | **Priority:** High

**Description:**
Define TypeScript interfaces for authentication requests, responses, user data, and JWT payloads.

**What to do:**
1. Create src/types/auth.types.ts in API
2. Define interfaces: LoginRequest, LoginResponse, User, TokenPayload, AuthenticatedRequest
3. Create src/types/index.ts to export all types
4. Create matching types in frontend at apps/web/src/types/auth.types.ts
5. Define User interface matching the 247HRM + users table join structure

**Acceptance Criteria:**
- [ ] All TypeScript types compile without errors
- [ ] Types match the database schema exactly
- [ ] Frontend and backend types are consistent
- [ ] No 'any' types used in authentication flow

**Verification:**
- Run `tsc --noEmit` in both apps/web and apps/api
- Should complete with no type errors

---

#### Task 2.2: Implement Authentication Service
**Duration:** 3 hours | **Priority:** High

**Description:**
Create the authentication service that validates Tattva ID and password against 247HRM table using stateless JWT (no session storage).

**What to do:**
1. Create src/services/auth.service.ts
2. Implement login method that:
   - Accepts tattvaId and password
   - Queries 247HRM table to find user by Tattva Login id's
   - Joins with users table on email
   - Verifies password (plaintext comparison if stored as text, or bcrypt if hashed)
   - Generates JWT access token (8-hour expiry)
   - Generates JWT refresh token (7-day expiry)
   - Returns both tokens and user profile
3. Implement refreshToken method that validates refresh token and issues new access token
4. Implement logout method (stateless - just returns success)
5. Add proper error handling for: invalid credentials, inactive user, database errors
6. Create JWT utility functions for signing and verifying tokens

**Acceptance Criteria:**
- [ ] Can login with valid Tattva ID and password from 247HRM
- [ ] Returns 401 for invalid credentials
- [ ] JWT tokens contain: userId, email, tattvaId, iat, exp
- [ ] Refresh token flow works correctly
- [ ] All database queries use Prisma raw queries or client

**Verification:**
```bash
# Test login:
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"tattvaId":"TAT123456","password":"secret"}'
# Should return: { accessToken, refreshToken, user }
```

---

#### Task 2.3: Create Authentication Middleware
**Duration:** 2 hours | **Priority:** High

**Description:**
Implement Express middleware to validate JWT tokens on protected routes.

**What to do:**
1. Create src/middleware/authenticate.ts
2. Implement middleware that:
   - Extracts Authorization header (Bearer token)
   - Verifies JWT signature and expiration
   - Decodes token payload
   - Attaches user object to request
   - Calls next() on success
   - Returns 401 with error message on failure
3. Create src/middleware/errorHandler.ts for centralized error handling
4. Create custom AppError class for consistent error responses
5. Apply authentication middleware to all protected routes

**Acceptance Criteria:**
- [ ] Middleware extracts and validates JWT from Authorization header
- [ ] Valid token allows request to proceed with req.user populated
- [ ] Missing token returns 401 with "Authentication required"
- [ ] Invalid/expired token returns 401 with "Invalid token"
- [ ] Error handler returns consistent JSON error format

**Verification:**
```bash
# Without token:
curl http://localhost:3001/api/v1/me
# Should return: 401 { error: "Authentication required" }

# With valid token:
curl http://localhost:3001/api/v1/me \
  -H "Authorization: Bearer <valid-token>"
# Should return: user profile data
```

---

#### Task 2.4: Create Auth Routes and Login Endpoint
**Duration:** 2 hours | **Priority:** High

**Description:**
Create Express routes for authentication endpoints.

**What to do:**
1. Create src/routes/auth.routes.ts
2. Define POST /login endpoint calling authService.login
3. Define POST /refresh endpoint calling authService.refreshToken
4. Define POST /logout endpoint (stateless - returns success)
5. Create src/routes/me.routes.ts for authenticated user routes
6. Define GET /me endpoint returning current user profile
7. Wire up routes in main server.ts with /api/v1 prefix

**Acceptance Criteria:**
- [ ] POST /api/v1/auth/login returns tokens and user
- [ ] POST /api/v1/auth/refresh returns new access token
- [ ] POST /api/v1/auth/logout returns success
- [ ] GET /api/v1/me returns authenticated user profile (requires auth)
- [ ] All routes return proper HTTP status codes

**Verification:**
- Test all 4 endpoints with curl or Postman
- Verify correct responses and status codes

---

### Day 3: Profile and Agent Services

#### Task 3.1: Create Agent Profile Service
**Duration:** 3 hours | **Priority:** High

**Description:**
Build service to fetch complete agent profile by joining users, 247HRM, teams, and center tables.

**What to do:**
1. Create src/services/agent.service.ts
2. Implement getProfile(userId) method that queries:
   - users table for _id, email, firstName, lastName
   - 247HRM table joined on email for employee details
   - teams table joined on users.team for team info
   - center table joined on email for center info
3. Return combined profile object with all fields
4. Implement getHierarchy(userId) to get reporting structure
5. Handle cases where optional joins return null
6. Add proper error handling for user not found

**Acceptance Criteria:**
- [ ] Returns complete profile with: full name, email, tattvaId, designation, team, center, shift, reporting manager
- [ ] Handles users with missing optional data gracefully
- [ ] Returns 404 if user not found
- [ ] Response time under 200ms for profile fetch

**Verification:**
```bash
curl http://localhost:3001/api/v1/me \
  -H "Authorization: Bearer <token>"
# Should return complete profile object
```

---

#### Task 3.2: Create Agent Profile Endpoint
**Duration:** 1 hour | **Priority:** High

**Description:**
Create API endpoint to expose agent profile to frontend.

**What to do:**
1. Add GET /me/profile route in me.routes.ts
2. Call agentService.getProfile with req.user.id
3. Return profile JSON response
4. Add error handling middleware integration

**Acceptance Criteria:**
- [ ] GET /api/v1/me/profile returns complete profile
- [ ] Requires authentication (returns 401 without token)
- [ ] Response includes all profile fields from Task 3.1

**Verification:**
- Test endpoint with valid token
- Verify response structure matches expected profile

---

#### Task 3.3: Implement Project Assignments Service
**Duration:** 3 hours | **Priority:** Medium

**Description:**
Create service to fetch active project assignments for an agent from Project_Details and project_grouping tables.

**What to do:**
1. Create src/services/project.service.ts
2. Implement getAgentProjects(userId) that:
   - Gets user email from users table
   - Queries Project_Details by tatva_login_email
   - Filters for active projects (current date between valid_from and valid_to)
   - Joins with project_grouping to get process names
   - Joins with Projects_IV for client names
3. Return array of project objects with: name, client, process, validFrom, validTo, status
4. Implement getAllProjects() for dropdown lists

**Acceptance Criteria:**
- [ ] Returns only active projects for the agent
- [ ] Each project includes: name, client, process, dates, status
- [ ] Empty array if no active projects
- [ ] Handles missing joins gracefully (null values)

**Verification:**
```bash
curl http://localhost:3001/api/v1/me/projects \
  -H "Authorization: Bearer <token>"
# Should return array of active projects
```

---

#### Task 3.4: Create Projects Endpoint
**Duration:** 1 hour | **Priority:** Medium

**Description:**
Create API endpoint for agent projects.

**What to do:**
1. Add GET /me/projects route in me.routes.ts
2. Call projectService.getAgentProjects with user ID
3. Return projects array

**Acceptance Criteria:**
- [ ] GET /api/v1/me/projects returns agent's active projects
- [ ] Requires authentication
- [ ] Returns empty array if no projects found

**Verification:**
- Test endpoint returns correct project data

---


### Day 4: Performance Services

#### Task 4.1: Create Performance Summary Service
**Duration:** 3 hours | **Priority:** High

**Description:**
Build service to aggregate today's performance metrics from userLevelAnalysis and Indivillage_projects tables.

**What to do:**
1. Create src/services/performance.service.ts
2. Implement getTodaySummary(userId) that aggregates:
   - Sum of count_of_tasks_completed from userLevelAnalysis for today
   - Sum of Number_of_hours_Worked for today
   - Sum of count_of_qctasks_completed for today
   - Average Error % from Indivillage_projects for today
   - Sum of Billable Hours from ATT_data for today
   - Sum of Non-Billable Hours for today
3. Compare with yesterday's data to calculate trends
4. Return formatted summary object with all metrics
5. Handle null values (return 0)

**Acceptance Criteria:**
- [ ] Returns today's tasks, hours, error rate, billable/non-billable hours
- [ ] Includes comparison to yesterday (task diff, percentage)
- [ ] All numeric values are properly typed (not null)
- [ ] Query completes in under 200ms

**Verification:**
```bash
curl http://localhost:3001/api/v1/performance/today \
  -H "Authorization: Bearer <token>"
# Should return: { summary: { tasksCompleted, hoursWorked, errorRate, billableHours, nonBillableHours }, trends: {...} }
```

---

#### Task 4.2: Create Performance Trends Service
**Duration:** 2 hours | **Priority:** Medium

**Description:**
Build service to fetch historical performance trends over a date range.

**What to do:**
1. Implement getTrends(userId, days) that:
   - Queries userLevelAnalysis for the last N days
   - Groups by date
   - Sums tasks, hours, qc count per day
   - Calculates daily error rates from Indivillage_projects
2. Return array of daily data points
3. Support date range filtering (7, 30, 90 days)

**Acceptance Criteria:**
- [ ] Returns array with one entry per day
- [ ] Each entry has: date, tasks, hours, qcCount, errorRate
- [ ] Data is sorted by date ascending
- [ ] Correctly aggregates data from joined tables

**Verification:**
```bash
curl "http://localhost:3001/api/v1/performance/trends?days=30" \
  -H "Authorization: Bearer <token>"
# Should return 30 days of performance data
```

---

#### Task 4.3: Create Project Breakdown Service
**Duration:** 2 hours | **Priority:** Medium

**Description:**
Build service to break down performance by project/table.

**What to do:**
1. Implement getProjectBreakdown(userId) that:
   - Groups userLevelAnalysis data by project table name
   - Sums tasks, hours per project
   - Calculates average error rate per project
   - Returns last 30 days by default
2. Return array of project performance summaries

**Acceptance Criteria:**
- [ ] Returns performance grouped by project name
- [ ] Each project shows: name, tasks, hours, error rate
- [ ] Only includes projects with activity in period
- [ ] Ordered by task count descending

**Verification:**
- Test endpoint returns project breakdown

---

#### Task 4.4: Create Performance Endpoints
**Duration:** 2 hours | **Priority:** High

**Description:**
Create API routes for performance data.

**What to do:**
1. Create src/routes/performance.routes.ts
2. Define GET /performance/today endpoint
3. Define GET /performance/trends endpoint with days query param
4. Define GET /performance/projects endpoint
5. Add authentication middleware to all routes
6. Wire up routes in server.ts

**Acceptance Criteria:**
- [ ] All three endpoints return correct data
- [ ] Endpoints require authentication
- [ ] Query parameters validated and sanitized
- [ ] Response format is consistent

**Verification:**
- Test all three endpoints with curl
- Verify data matches expected values from database

---

### Day 5: Attendance Services & API Testing

#### Task 5.1: Create Attendance History Service
**Duration:** 3 hours | **Priority:** High

**Description:**
Build service to fetch attendance history from ATT_data table.

**What to do:**
1. Create src/services/attendance.service.ts
2. Implement getAttendanceHistory(userId, startDate, endDate) that:
   - Gets user's Tattva Login ID from 247HRM
   - Queries ATT_data table for date range
   - Returns daily records with: date, tasks, billable hours, non-billable hours, total hours, error rate
3. Implement getWeeklyTimesheet(userId) for current week
4. Handle date formatting and timezone issues
5. Return data sorted by date descending

**Acceptance Criteria:**
- [ ] Returns attendance records for specified date range
- [ ] Each record includes: date, tasks completed, hours breakdown, error rate
- [ ] Handles users with no attendance data (empty array)
- [ ] Date range validation (max 90 days per request)

**Verification:**
```bash
curl "http://localhost:3001/api/v1/attendance/history?start=2025-01-01&end=2025-01-31" \
  -H "Authorization: Bearer <token>"
# Should return attendance records
```

---

#### Task 5.2: Create Attendance Analytics Service
**Duration:** 2 hours | **Priority:** Medium

**Description:**
Add analytics calculations to attendance service.

**What to do:**
1. Implement getAttendanceAnalytics(userId) that calculates:
   - Average hours per day (last 30 days)
   - Total days worked vs working days
   - Billable vs non-billable ratio
   - Consistency score (days meeting 8-hour target)
2. Return analytics summary object

**Acceptance Criteria:**
- [ ] Returns calculated analytics: avgHours, daysWorked, billableRatio, consistencyScore
- [ ] Calculations based on last 30 days of data
- [ ] Handles edge cases (no data, single day, etc.)

**Verification:**
- Test endpoint returns analytics
- Verify calculations are correct

---

#### Task 5.3: Create Attendance Endpoints
**Duration:** 1 hour | **Priority:** High

**Description:**
Create API routes for attendance data.

**What to do:**
1. Create src/routes/attendance.routes.ts
2. Define GET /attendance/history with date range query
3. Define GET /attendance/weekly for current week
4. Define GET /attendance/analytics for summary
5. Wire up routes with authentication

**Acceptance Criteria:**
- [ ] All endpoints return correct attendance data
- [ ] Date parameters properly parsed and validated
- [ ] Endpoints require authentication

**Verification:**
- Test all endpoints

---

#### Task 5.4: Backend Testing & Documentation
**Duration:** 3 hours | **Priority:** High

**Description:**
Test all API endpoints and create API documentation.

**What to do:**
1. Test all endpoints manually with curl/Postman
2. Verify authentication works correctly
3. Test error scenarios (invalid token, missing params)
4. Create Postman collection with all endpoints
5. Document request/response formats
6. Verify all services return consistent error formats
7. Run integration tests if time permits

**Acceptance Criteria:**
- [ ] All 10+ endpoints tested and working
- [ ] Authentication flow verified end-to-end
- [ ] Postman collection created
- [ ] API documentation covers all endpoints
- [ ] All error cases return proper status codes

**Verification:**
- Run through all endpoints in Postman
- Verify login, token refresh, protected routes

---


## Week 2: Frontend Development & Integration

### Day 6: Frontend Authentication & Layout

#### Task 6.1: Setup API Client and Environment
**Duration:** 2 hours | **Priority:** Critical

**Description:**
Create Axios instance with interceptors for API calls and configure environment variables.

**What to do:**
1. Create apps/web/src/lib/api.ts
2. Setup Axios instance with base URL from environment variable
3. Add request interceptor to attach Authorization header from localStorage
4. Add response interceptor to handle 401 errors (logout user)
5. Create .env file with VITE_API_URL=http://localhost:3001/api/v1
6. Create .env.example for documentation
7. Test API client with health check endpoint

**Acceptance Criteria:**
- [ ] Axios instance created with proper base URL
- [ ] Request interceptor adds Authorization header when token exists
- [ ] Response interceptor handles 401 by clearing storage
- [ ] Environment variables loaded correctly

**Verification:**
- Make test API call from frontend
- Verify headers sent correctly

---

#### Task 6.2: Create Authentication Context
**Duration:** 3 hours | **Priority:** Critical

**Description:**
Build React Context for authentication state management with login, logout, and token handling.

**What to do:**
1. Create apps/web/src/contexts/AuthContext.tsx
2. Implement AuthProvider with state for: user, isAuthenticated, isLoading
3. Implement login function that calls API and stores tokens
4. Implement logout function that clears tokens and state
5. Implement token refresh logic (silent refresh before expiry)
6. Create useAuth hook for easy access to auth context
7. Persist auth state to localStorage

**Acceptance Criteria:**
- [ ] Context provides: user, isAuthenticated, login, logout, isLoading
- [ ] Login stores tokens and user data
- [ ] Logout clears all auth data
- [ ] useAuth hook works in components
- [ ] Auth state persists across page refreshes

**Verification:**
- Test login/logout flow
- Verify state persists after refresh

---

#### Task 6.3: Create Login Page
**Duration:** 3 hours | **Priority:** Critical

**Description:**
Build the login page UI with form validation.

**What to do:**
1. Create apps/web/src/pages/Login/index.tsx
2. Create login form with: Tattva ID input, Password input, Show password toggle, Login button
3. Add form validation: required fields, min length
4. Show loading state during login
5. Display error messages from API
6. Style with Ant Design components
7. Redirect to dashboard on successful login
8. Prevent access to login page when already authenticated

**Acceptance Criteria:**
- [ ] Login form has two inputs and submit button
- [ ] Validation prevents empty submissions
- [ ] Loading spinner shown during API call
- [ ] Error message displayed on failed login
- [ ] Successful login redirects to /dashboard
- [ ] Authenticated users redirected away from login

**Verification:**
- Test login with valid credentials
- Test login with invalid credentials
- Verify redirect behavior

---

#### Task 6.4: Create Protected Route Component
**Duration:** 1 hour | **Priority:** High

**Description:**
Build component to protect routes that require authentication.

**What to do:**
1. Create apps/web/src/components/ProtectedRoute.tsx
2. Check authentication state from AuthContext
3. Redirect to /login if not authenticated
4. Show loading state while checking auth
5. Render children if authenticated
6. Apply to dashboard routes

**Acceptance Criteria:**
- [ ] Unauthenticated users redirected to login
- [ ] Authenticated users see protected content
- [ ] Loading state shown during auth check
- [ ] Works with React Router

**Verification:**
- Access /dashboard without login (should redirect)
- Access /dashboard after login (should show)

---

### Day 7: Dashboard Layout & Navigation

#### Task 7.1: Create Dashboard Layout Component
**Duration:** 3 hours | **Priority:** High

**Description:**
Build the main dashboard layout with sidebar navigation and header.

**What to do:**
1. Create apps/web/src/components/layouts/DashboardLayout.tsx
2. Create responsive sidebar with navigation items:
   - Dashboard (home)
   - Projects
   - Attendance
   - Performance
   - Reports
3. Create header with: Logo, Page title, Notification bell, User avatar with dropdown
4. Implement collapsible sidebar for mobile
5. Add footer with copyright
6. Use Ant Design Layout, Menu, Avatar, Badge components
7. Style with proper spacing and colors

**Acceptance Criteria:**
- [ ] Sidebar shows 5 navigation items with icons
- [ ] Active menu item highlighted
- [ ] Header shows user avatar from profile
- [ ] Sidebar collapses on mobile
- [ ] Layout responsive on all screen sizes
- [ ] Logout option in user dropdown

**Verification:**
- View layout on desktop, tablet, mobile
- Test navigation menu clicks
- Verify user dropdown works

---

#### Task 7.2: Setup React Router with Routes
**Duration:** 2 hours | **Priority:** High

**Description:**
Configure React Router with all application routes.

**What to do:**
1. Create apps/web/src/App.tsx with Router
2. Define routes:
   - /login -> LoginPage
   - /dashboard -> DashboardLayout with DashboardPage
   - /projects -> DashboardLayout with ProjectsPage
   - /attendance -> DashboardLayout with AttendancePage
   - /performance -> DashboardLayout with PerformancePage
   - /reports -> DashboardLayout with ReportsPage
   - / -> redirect to /dashboard
3. Wrap protected routes with ProtectedRoute component
4. Create placeholder page components for each route
5. Test route navigation

**Acceptance Criteria:**
- [ ] All 6 routes defined and accessible
- [ ] Protected routes require authentication
- [ ] Navigation between routes works
- [ ] 404 handling for unknown routes

**Verification:**
- Navigate to each route
- Verify protection on protected routes

---

#### Task 7.3: Create Profile Card Widget
**Duration:** 3 hours | **Priority:** Medium

**Description:**
Build widget to display agent profile information on dashboard.

**What to do:**
1. Create apps/web/src/components/dashboard/ProfileCard.tsx
2. Fetch profile data from GET /api/v1/me endpoint
3. Display: Name, Designation, Team, Center, Shift, Reporting Manager
4. Use Ant Design Card, Avatar, Descriptions components
5. Show loading skeleton while fetching
6. Handle error state
7. Add edit button (disabled for Phase 1 - read-only)

**Acceptance Criteria:**
- [ ] Card displays all profile fields
- [ ] Data fetched from API on mount
- [ ] Loading state shown while fetching
- [ ] Error message on API failure
- [ ] Styled with Ant Design Card

**Verification:**
- View profile card on dashboard
- Verify data matches API response

---

#### Task 7.4: Setup React Query
**Duration:** 1 hour | **Priority:** High

**Description:**
Configure React Query for server state management.

**What to do:**
1. Install @tanstack/react-query
2. Create QueryClient with default config
3. Wrap app with QueryClientProvider
4. Set default stale time to 5 minutes
5. Configure refetch on window focus: false

**Acceptance Criteria:**
- [ ] QueryClient configured and working
- [ ] React Query Devtools available in dev mode
- [ ] Default options set appropriately

**Verification:**
- Use useQuery in a component
- Verify data fetching works

---

### Day 8: Dashboard Widgets & Charts

#### Task 8.1: Create Today's Summary Widget
**Duration:** 4 hours | **Priority:** High

**Description:**
Build widget displaying today's performance metrics with cards.

**What to do:**
1. Create apps/web/src/components/dashboard/TodaySummary.tsx
2. Fetch data from GET /api/v1/performance/today
3. Create metric cards for: Tasks Completed, Hours Worked, Error Rate, Billable Hours, Non-Billable Hours, QC Count
4. Each card shows: value, target (if applicable), trend vs yesterday, progress bar
5. Use React Query for data fetching
6. Show loading skeleton while fetching
7. Color code based on performance (green for good, red for poor)
8. Responsive grid layout (2 cols mobile, 3 cols desktop)

**Acceptance Criteria:**
- [ ] 6 metric cards displayed
- [ ] Each card shows current value and target
- [ ] Trend indicator compares to yesterday
- [ ] Progress bar shows % of target achieved
- [ ] Loading skeleton shown while fetching
- [ ] Color coding indicates performance status
- [ ] Auto-refresh every 60 seconds

**Verification:**
- View widget on dashboard
- Verify numbers match API
- Test responsive layout

---

#### Task 8.2: Create Performance Chart Component
**Duration:** 4 hours | **Priority:** High

**Description:**
Build interactive chart showing performance trends over time.

**What to do:**
1. Install recharts library
2. Create apps/web/src/components/dashboard/PerformanceChart.tsx
3. Fetch data from GET /api/v1/performance/trends
4. Create LineChart showing: Tasks (line), Hours (area), Error Rate (secondary axis)
5. Add time range selector: 7 days, 30 days, 90 days
6. Add chart type toggle: Line, Bar, Combined
7. Show loading state while fetching
8. Make chart responsive
9. Add tooltips on hover showing exact values

**Acceptance Criteria:**
- [ ] Chart displays tasks and hours over time
- [ ] Time range selector changes data displayed
- [ ] Chart type toggle switches between line/bar
- [ ] Tooltips show date and values on hover
- [ ] Loading state shown while fetching
- [ ] Responsive sizing works

**Verification:**
- View chart with different time ranges
- Hover to see tooltips
- Test responsive behavior

---


### Day 9: Attendance & Projects Pages

#### Task 9.1: Create Attendance History Page
**Duration:** 4 hours | **Priority:** High

**Description:**
Build attendance page showing historical timesheet data.

**What to do:**
1. Create apps/web/src/pages/Attendance/index.tsx
2. Create attendance table with columns: Date, Day, Tasks Completed, Billable Hours, Non-Billable Hours, Total Hours, Error %
3. Add date range picker for filtering (default: current month)
4. Show weekly summary at bottom
5. Add export to CSV button
6. Use Ant Design Table with sorting
7. Color-code rows based on hours (red for <6, green for >8)
8. Fetch data from GET /api/v1/attendance/history
9. Handle empty state (no data for period)

**Acceptance Criteria:**
- [ ] Table displays attendance records with all columns
- [ ] Date range picker filters the data
- [ ] Weekly summary shows totals
- [ ] Export button downloads CSV
- [ ] Sorting works on all columns
- [ ] Empty state shows message when no data
- [ ] Loading state during fetch

**Verification:**
- View attendance page
- Change date range
- Verify export works

---

#### Task 9.2: Create Attendance Summary Card
**Duration:** 2 hours | **Priority:** Medium

**Description:**
Add summary cards to attendance page showing analytics.

**What to do:**
1. Fetch analytics from GET /api/v1/attendance/analytics
2. Create cards showing: Average Hours/Day, Days Worked, Billable Ratio, Consistency Score
3. Display cards above the table
4. Use Ant Design Statistic component
5. Show trend indicators

**Acceptance Criteria:**
- [ ] 4 analytics cards displayed
- [ ] Cards update when date range changes
- [ ] Statistics formatted properly

**Verification:**
- Verify analytics match API data

---

#### Task 9.3: Create Projects Page
**Duration:** 3 hours | **Priority:** Medium

**Description:**
Build projects page showing agent's active project assignments.

**What to do:**
1. Create apps/web/src/pages/Projects/index.tsx
2. Fetch projects from GET /api/v1/me/projects
3. Display projects as cards with: Project Name, Client, Process, Valid From, Valid To, Status
4. Show project icon/badge
5. Group by active vs inactive projects
6. Add filter by client or project name
7. Show empty state if no projects
8. Make cards clickable (future: link to project details)

**Acceptance Criteria:**
- [ ] Active projects displayed in card format
- [ ] Each card shows all project details
- [ ] Filter search works
- [ ] Grouping separates active from past projects
- [ ] Empty state shown when no projects

**Verification:**
- View projects page
- Test filter functionality

---

### Day 10: Performance Page, Reports & Polish

#### Task 10.1: Create Performance Detail Page
**Duration:** 3 hours | **Priority:** Medium

**Description:**
Build detailed performance page with charts and breakdowns.

**What to do:**
1. Create apps/web/src/pages/Performance/index.tsx
2. Add full-width performance chart (same as dashboard but larger)
3. Add project breakdown table below chart
4. Fetch project breakdown from GET /api/v1/performance/projects
5. Table columns: Project Name, Tasks, Hours, Efficiency (tasks/hour), Error Rate
6. Add sorting and filtering to table
7. Add export to PDF/CSV buttons
8. Date range selector affecting both chart and table

**Acceptance Criteria:**
- [ ] Large performance chart at top
- [ ] Project breakdown table below
- [ ] Date range affects both chart and table
- [ ] Export buttons work
- [ ] Sorting works on all columns

**Verification:**
- View performance page
- Change date ranges
- Test exports

---

#### Task 10.2: Create Reports Page
**Duration:** 3 hours | **Priority:** Medium

**Description:**
Build reports page for generating and downloading reports.

**What to do:**
1. Create apps/web/src/pages/Reports/index.tsx
2. Create report cards for: Daily Summary, Weekly Report, Monthly Report, Project Contribution
3. Each card has: Title, Description, Generate Button
4. Add date picker for report period
5. Generate button creates PDF/CSV download
6. Use browser's print to PDF for simple reports
7. For CSV, format data and trigger download
8. Show loading state during generation

**Acceptance Criteria:**
- [ ] 4 report types available
- [ ] Date picker sets report period
- [ ] Generate button creates downloadable file
- [ ] CSV format correct for data tables
- [ ] PDF prints properly formatted

**Verification:**
- Generate each report type
- Verify downloads work

---

#### Task 10.3: Responsive Design Polish
**Duration:** 2 hours | **Priority:** High

**Description:**
Ensure all pages are fully responsive on mobile, tablet, and desktop.

**What to do:**
1. Test all pages at: Mobile (375px), Tablet (768px), Desktop (1440px)
2. Fix any layout issues on smaller screens
3. Ensure sidebar collapses properly on mobile
4. Make tables horizontally scrollable on mobile
5. Adjust chart heights for mobile
6. Test touch interactions
7. Verify font sizes are readable on all screens

**Acceptance Criteria:**
- [ ] All pages usable on mobile (375px width)
- [ ] Sidebar collapses to hamburger menu on mobile
- [ ] Tables scroll horizontally on small screens
- [ ] Charts resize properly
- [ ] No horizontal scroll on desktop

**Verification:**
- Test on Chrome DevTools with all device sizes
- Test on actual mobile device if available

---

#### Task 10.4: Final Integration & Testing
**Duration:** 4 hours | **Priority:** Critical

**Description:**
End-to-end testing, bug fixes, and deployment preparation.

**What to do:**
1. Complete end-to-end flow test: Login -> Dashboard -> All Pages -> Logout
2. Verify all API calls return correct data
3. Check console for errors or warnings (fix all)
4. Verify token refresh works (wait 8 hours or manually test)
5. Test error states: 404, 500, network errors
6. Verify loading states on all pages
7. Check all buttons and links work
8. Create production build and verify it works
9. Update README with setup instructions

**Acceptance Criteria:**
- [ ] Complete user flow works end-to-end
- [ ] No console errors in browser
- [ ] All API calls successful
- [ ] Error states handled gracefully
- [ ] Production build compiles without errors
- [ ] README has setup instructions

**Verification:**
- Full manual test of application
- Build production bundle: npm run build
- Verify build output has no errors

---


## Phase 1 Completion Checklist

### Backend API (Days 1-5)

- [ ] **Day 1:** Project setup, database connection working
- [ ] **Day 2:** Authentication system (login, middleware, routes)
- [ ] **Day 3:** Profile and project services
- [ ] **Day 4:** Performance services (today, trends, breakdown)
- [ ] **Day 5:** Attendance services, API testing complete

### Frontend (Days 6-10)

- [ ] **Day 6:** Login page, auth context, protected routes
- [ ] **Day 7:** Dashboard layout, navigation, profile widget
- [ ] **Day 8:** Today's summary widget, performance chart
- [ ] **Day 9:** Attendance page, projects page
- [ ] **Day 10:** Performance page, reports, responsive design, testing

### Final Deliverables

- [ ] Backend API with 15+ endpoints working
- [ ] Frontend with 6 pages complete
- [ ] Authentication flow working
- [ ] All widgets and charts displaying data
- [ ] Responsive on all screen sizes
- [ ] No console errors
- [ ] Production build successful
- [ ] README documentation complete

---

## Quick Reference

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/login | Authenticate user |
| POST | /api/v1/auth/refresh | Refresh access token |
| GET | /api/v1/me | Get current user profile |
| GET | /api/v1/me/projects | Get agent's projects |
| GET | /api/v1/performance/today | Today's summary |
| GET | /api/v1/performance/trends | Historical trends |
| GET | /api/v1/attendance/history | Attendance records |
| GET | /api/v1/attendance/analytics | Attendance stats |

### Frontend Routes

| Route | Page |
|-------|------|
| /login | Login |
| /dashboard | Dashboard |
| /projects | Projects |
| /attendance | Attendance |
| /performance | Performance |
| /reports | Reports |

---

**Document Version:** 1.0  
**Last Updated:** January 2026

