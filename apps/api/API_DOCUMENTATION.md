# Indivillage Performance Platform API Documentation

## Base URL
```
http://localhost:3001/api/v1
```

## Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Endpoints Overview

### Authentication Endpoints
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/auth/login` | No | Login with email and password |
| POST | `/auth/refresh` | No | Refresh access token |
| POST | `/auth/logout` | No | Logout user |
| GET | `/auth/me` | Yes | Get current user info |

### Profile Endpoints
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/me` | Yes | Get basic user info |
| GET | `/me/profile` | Yes | Get complete profile |
| GET | `/me/hierarchy` | Yes | Get team hierarchy |
| GET | `/me/projects` | Yes | Get project assignments |

### Performance Endpoints
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/performance/today` | Yes | Today's performance summary |
| GET | `/performance/trends` | Yes | Historical trends |
| GET | `/performance/projects` | Yes | Project breakdown |

### Attendance Endpoints
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/attendance/history` | Yes | Attendance history |
| GET | `/attendance/weekly` | Yes | Current week timesheet |
| GET | `/attendance/analytics` | Yes | Attendance analytics |
| GET | `/attendance/monthly/:year/:month` | Yes | Monthly summary |

### Health Check
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/health` | No | API health status |

---

## Authentication Endpoints

### POST /auth/login
Authenticate user and receive JWT tokens.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "agent"
    }
  },
  "message": "Login successful"
}
```

**Error Responses:**
- `400` - Missing credentials
- `401` - Invalid credentials
- `404` - User not found
- `500` - Server error

### POST /auth/refresh
Refresh access token using refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "agent"
    }
  },
  "message": "Token refreshed successfully"
}
```

### POST /auth/logout
Logout user (stateless - client removes token).

**Response (200):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

### GET /auth/me
Get current authenticated user profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "agent"
    }
  }
}
```

---

## Profile Endpoints

### GET /me
Get basic authenticated user information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "agent"
    }
  }
}
```

### GET /me/profile
Get complete agent profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "profile": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe",
      "firstName": "John",
      "lastName": "Doe",
      "tattvaId": "TAT123456",
      "designation": "Senior Agent",
      "team": {
        "id": "team_id",
        "name": "Alpha Team"
      },
      "center": {
        "id": "center_id",
        "name": "Bangalore",
        "location": "Koramangala"
      },
      "status": "active"
    }
  }
}
```

### GET /me/hierarchy
Get agent hierarchy and reporting structure.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "hierarchy": {
      "agent": {
        "id": "user_id",
        "name": "John Doe",
        "email": "user@example.com"
      },
      "teamMembers": [
        {
          "id": "member_id",
          "name": "Jane Smith",
          "email": "jane@example.com"
        }
      ]
    }
  }
}
```

### GET /me/projects
Get agent's active project assignments.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "projects": [],
    "count": 0
  }
}
```

---

## Performance Endpoints

### GET /performance/today
Get today's performance summary with comparison to yesterday.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "summary": {
      "tasksCompleted": 45,
      "hoursWorked": 8.5,
      "qcTasksCompleted": 40,
      "errorRate": 2.5,
      "billableHours": 8.0,
      "nonBillableHours": 0.5,
      "productivePercentage": 94.1
    },
    "trends": {
      "tasksDiff": 5,
      "tasksPercentage": 12.5,
      "hoursDiff": 0.5,
      "hoursPercentage": 6.25,
      "errorRateDiff": -0.5
    },
    "comparisonDate": "2025-01-14T00:00:00.000Z"
  }
}
```

### GET /performance/trends
Get performance trends over time.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| days | number | 30 | Number of days to fetch (1-365) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "trends": [
      {
        "date": "2025-01-01",
        "tasksCompleted": 40,
        "hoursWorked": 8.0,
        "qcTasksCompleted": 38,
        "errorRate": 2.0,
        "billableHours": 7.5,
        "nonBillableHours": 0.5
      }
    ],
    "days": 30,
    "count": 30
  }
}
```

### GET /performance/projects
Get performance breakdown by project.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| days | number | 30 | Number of days to analyze (1-365) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "projectId": "project_1",
        "projectName": "Data Entry Alpha",
        "tasksCompleted": 120,
        "hoursWorked": 45.5,
        "errorRate": 1.5,
        "qcTasksCompleted": 115
      }
    ],
    "days": 30,
    "count": 1
  }
}
```

---

## Attendance Endpoints

### GET /attendance/history
Get attendance history for a date range.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| start | string | Yes | Start date (YYYY-MM-DD) |
| end | string | Yes | End date (YYYY-MM-DD) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "records": [
      {
        "date": "2025-01-15",
        "status": "present",
        "loginTime": "2025-01-15T09:00:00.000Z",
        "logoutTime": "2025-01-15T18:00:00.000Z",
        "workHours": 8.0,
        "breakHours": 0.5,
        "billableHours": 8.0,
        "nonBillableHours": 0,
        "tasksCompleted": 45
      }
    ],
    "count": 1,
    "startDate": "2025-01-01",
    "endDate": "2025-01-31"
  }
}
```

**Error Responses:**
- `400` - Invalid date format or range exceeds 90 days
- `401` - Authentication required

### GET /attendance/weekly
Get current week's timesheet.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "weekStart": "2025-01-13",
    "weekEnd": "2025-01-19",
    "days": [
      {
        "date": "2025-01-13",
        "status": "present",
        "workHours": 8.0,
        "billableHours": 8.0,
        "nonBillableHours": 0
      }
    ],
    "summary": {
      "totalDays": 5,
      "presentDays": 5,
      "absentDays": 0,
      "leaveDays": 0,
      "totalWorkHours": 40.0,
      "totalBillableHours": 38.0,
      "totalNonBillableHours": 2.0,
      "averageHoursPerDay": 8.0
    }
  }
}
```

### GET /attendance/analytics
Get attendance analytics summary.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| days | number | 30 | Analysis period in days (1-365) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "period": {
      "startDate": "2024-12-16",
      "endDate": "2025-01-15",
      "totalDays": 30,
      "workingDays": 22
    },
    "attendance": {
      "daysWorked": 20,
      "daysAbsent": 1,
      "daysOnLeave": 1,
      "attendanceRate": 90.91
    },
    "hours": {
      "averageHoursPerDay": 7.8,
      "totalHoursWorked": 156.0,
      "totalBillableHours": 148.0,
      "totalNonBillableHours": 8.0,
      "billableRatio": 94.87
    },
    "consistency": {
      "targetHoursMet": 18,
      "consistencyScore": 81.82,
      "averageLoginTime": "09:05",
      "averageLogoutTime": "17:50"
    },
    "trends": {
      "comparedToPreviousPeriod": {
        "hoursDiff": 5.5,
        "attendanceRateDiff": 2.5
      }
    }
  }
}
```

### GET /attendance/monthly/:year/:month
Get monthly attendance summary.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| year | number | Year (e.g., 2025) |
| month | number | Month (1-12) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "year": 2025,
    "month": 1,
    "totalDays": 20,
    "presentDays": 18,
    "totalHours": 142.5,
    "averageHours": 7.92
  }
}
```

---

## Health Check

### GET /health
Check API health status.

**Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2025-01-15T10:30:00.000Z"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "errors": {
    "field": "Field-specific error"
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| AUTH_REQUIRED | 401 | Authentication token missing |
| INVALID_TOKEN | 401 | Token is invalid |
| TOKEN_EXPIRED | 401 | Token has expired |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| VALIDATION_ERROR | 400 | Input validation failed |
| MISSING_PARAMS | 400 | Required parameters missing |
| INVALID_PARAMS | 400 | Invalid parameter values |
| INTERNAL_ERROR | 500 | Server error |

---

## Testing with cURL

### Login
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

### Get Profile
```bash
curl http://localhost:3001/api/v1/me/profile \
  -H "Authorization: Bearer <token>"
```

### Get Today's Performance
```bash
curl http://localhost:3001/api/v1/performance/today \
  -H "Authorization: Bearer <token>"
```

### Get Attendance History
```bash
curl "http://localhost:3001/api/v1/attendance/history?start=2025-01-01&end=2025-01-31" \
  -H "Authorization: Bearer <token>"
```

### Get Weekly Timesheet
```bash
curl http://localhost:3001/api/v1/attendance/weekly \
  -H "Authorization: Bearer <token>"
```
