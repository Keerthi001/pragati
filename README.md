# Indivillage Performance Platform

Agent Dashboard (Read-Only) - A comprehensive performance tracking system for Indivillage agents.

## Project Structure

This is a monorepo using pnpm workspaces and Turbo for build orchestration.

```
.
├── apps/
│   ├── web/              # React frontend (Vite + TypeScript + Ant Design)
│   └── api/              # Node.js backend (Express + TypeScript + Prisma)
├── packages/
│   └── shared-types/     # Shared TypeScript types between frontend and backend
├── package.json          # Root package.json with workspace configuration
├── pnpm-workspace.yaml   # pnpm workspace definition
└── turbo.json            # Turbo build configuration
```

## Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- SQL Server (for database connection)

## Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Set up environment variables:**
   ```bash
   cd apps/api
   cp .env.example .env
   # Edit .env with your database credentials
   ```

3. **Configure database connection in apps/api/.env:**
   ```env
   PORT=3001
   DATABASE_URL="sqlserver://user:password@localhost:1433/Indivillage_Tech"
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_REFRESH_SECRET=your-refresh-secret-key
   JWT_EXPIRES_IN=8h
   CORS_ORIGIN=http://localhost:5173
   NODE_ENV=development
   ```

4. **Set up Prisma database models:**
   ```bash
   cd apps/api
   pnpm db:pull      # Pull existing database schema
   pnpm db:generate  # Generate Prisma client
   ```

5. **Run development servers:**
   ```bash
   pnpm dev
   ```

   This will start:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## Login Credentials

Since this is a read-only dashboard connected to your existing database, use credentials from your `users` table:

**Default Test Credentials (if database has test data):**
- Email: Use any email from your `users` table
- Password: Depends on your authentication setup (check `247HRM` table)

**Note:** The authentication validates against your existing `users` and `247HRM` tables.

## Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start all development servers |
| `pnpm build` | Build all applications |
| `pnpm lint` | Run ESLint across all packages |
| `pnpm type-check` | Run TypeScript type checking |
| `pnpm clean` | Clean build outputs |

## Applications

### Web (Frontend)
- **Port:** 5173
- **Stack:** React 18, TypeScript, Vite, Ant Design, React Query, Recharts
- **Location:** `apps/web/`
- **Features:**
  - Responsive dashboard layout
  - Authentication with JWT
  - Performance charts and widgets
  - Attendance history table
  - Project assignments view
  - Reports generation

### API (Backend)
- **Port:** 3001
- **Stack:** Node.js, Express, TypeScript, Prisma, SQL Server
- **Location:** `apps/api/`
- **Features:**
  - JWT authentication
  - RESTful API endpoints
  - Database integration with Prisma
  - Error handling middleware

## Features

### Phase 1 (Read-Only Dashboard) - COMPLETE

#### Authentication
- [x] Login with email/password
- [x] JWT token authentication
- [x] Token refresh
- [x] Protected routes

#### Dashboard
- [x] Today's performance summary (6 metrics)
- [x] Performance trends chart (Line/Bar/Combined)
- [x] Profile card with user info
- [x] Responsive layout

#### Attendance
- [x] Attendance history table
- [x] Date range filtering
- [x] Export to CSV
- [x] Weekly timesheet view
- [x] Attendance analytics

#### Projects
- [x] Project assignments list
- [x] Active/past project grouping
- [x] Search and filter

#### Performance
- [x] Performance trends chart
- [x] Project breakdown table
- [x] Efficiency calculations
- [x] Export to CSV/PDF

#### Reports
- [x] Daily summary report
- [x] Weekly performance report
- [x] Monthly analytics report
- [x] Project contribution report

## API Endpoints

### Authentication
| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/auth/login` | POST | No | User login |
| `/api/v1/auth/refresh` | POST | No | Refresh access token |
| `/api/v1/auth/logout` | POST | No | Logout user |
| `/api/v1/auth/me` | GET | Yes | Get current user |

### Profile
| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/me` | GET | Yes | Get basic user info |
| `/api/v1/me/profile` | GET | Yes | Get complete profile |
| `/api/v1/me/hierarchy` | GET | Yes | Get team hierarchy |
| `/api/v1/me/projects` | GET | Yes | Get project assignments |

### Performance
| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/performance/today` | GET | Yes | Today's performance summary |
| `/api/v1/performance/trends` | GET | Yes | Historical trends |
| `/api/v1/performance/projects` | GET | Yes | Project breakdown |

### Attendance
| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/attendance/history` | GET | Yes | Attendance history |
| `/api/v1/attendance/weekly` | GET | Yes | Current week timesheet |
| `/api/v1/attendance/analytics` | GET | Yes | Attendance analytics |
| `/api/v1/attendance/monthly/:year/:month` | GET | Yes | Monthly summary |

### Health
| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/health` | GET | No | API health status |

## Environment Variables

### API (.env)
```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database Configuration
DATABASE_URL="sqlserver://user:password@localhost:1433/Indivillage_Tech"

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRES_IN=8h

# CORS
CORS_ORIGIN=http://localhost:5173
```

### Web (.env)
```env
VITE_API_URL=http://localhost:3001/api/v1
VITE_APP_TITLE=Indivillage Performance Platform
```

## Database Tables

The application connects to these existing tables:
- `users` - User information
- `247HRM` - Employee details
- `userLevelAnalysis` - Performance analysis
- `ATT_data` - Attendance records
- `Project_Details` - Project information
- `teams` - Team information
- `center` - Center/location information
- `projects` - Project list
- `project_grouping` - Project categorization

## Testing

### Using cURL

```bash
# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'

# Get profile (replace <token> with actual JWT token)
curl http://localhost:3001/api/v1/me/profile \
  -H "Authorization: Bearer <token>"

# Get today's performance
curl http://localhost:3001/api/v1/performance/today \
  -H "Authorization: Bearer <token>"

# Get attendance history
curl "http://localhost:3001/api/v1/attendance/history?start=2025-01-01&end=2025-01-31" \
  -H "Authorization: Bearer <token>"
```

### Using Postman

Import the collection from `apps/api/postman_collection.json`

## Troubleshooting

### Database Connection Issues
1. Verify SQL Server is running
2. Check connection string in `apps/api/.env`
3. Ensure database user has read permissions
4. Run `pnpm --filter @indivillage/api test-db` to test connection

### TypeScript Errors
```bash
pnpm type-check  # Check all packages
pnpm --filter @indivillage/web type-check  # Check web only
pnpm --filter @indivillage/api type-check   # Check API only
```

### Clear Cache
```bash
pnpm clean
rm -rf node_modules
pnpm install
```

## Deployment

### Production Build
```bash
pnpm build
```

### Production Environment Variables
Set these in production:
```env
NODE_ENV=production
JWT_SECRET=<strong-random-secret>
DATABASE_URL=<production-database-url>
CORS_ORIGIN=<frontend-production-url>
```

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting: `pnpm lint && pnpm type-check`
4. Submit a pull request

## License

Proprietary - Indivillage Tech Stampede