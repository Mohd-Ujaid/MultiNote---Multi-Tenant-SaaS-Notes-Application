# MultiNote - System Architecture

## 1. Overview

MultiNote is designed as a modern web application with a clear separation between frontend and backend components. The system follows a multi-tenant architecture with strict data isolation between tenants.

## 2. Multi-Tenancy Approach

We will implement a **shared schema with tenant ID column** approach for the following reasons:
- Simplifies database management (single database to maintain)
- Easier to implement with Prisma ORM
- Efficient resource utilization
- Simpler deployment on Vercel

Every database table that contains tenant-specific data will include a `tenantId` column, and all queries will filter by this column to ensure data isolation.

## 3. System Components

### 3.1 Frontend (React.js with Vite)
- **Authentication Module**: Handles login and JWT token management using Context API
- **Notes Module**: UI for CRUD operations on notes with responsive design
- **Admin Module**: UI for tenant management and subscription upgrades
- **State Management**: Context API for application state
- **Components**:
  - Login: User authentication with form validation
  - Notes: Notes management with create, edit, delete functionality
  - NotFound: 404 error page
  - ProtectedRoute: Route guard for authenticated routes
- **Services**:
  - API Service: Axios-based service for backend communication
  - Auth Service: JWT token management and user authentication
  - Notes Service: CRUD operations for notes
  - Tenant Service: Subscription management

### 3.2 Backend (Express.js)
- **Authentication Service**: Handles user authentication and JWT generation
- **Notes Service**: Manages CRUD operations for notes
- **Tenant Service**: Handles tenant-specific operations including subscription management
- **Middleware Layer**: 
  - JWT verification
  - Tenant identification
  - Role-based access control
  - Error handling

### 3.3 Database (PostgreSQL)
- Relational database with Prisma ORM for data access

## 4. Database Schema

```
// Tenant
model Tenant {
  id          String      @id @default(uuid())
  name        String
  slug        String      @unique
  plan        String      @default("FREE") // FREE or PRO
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  users       User[]
  notes       Note[]
}

// User
model User {
  id          String      @id @default(uuid())
  email       String      @unique
  password    String
  role        String      // ADMIN or MEMBER
  tenantId    String
  tenant      Tenant      @relation(fields: [tenantId], references: [id])
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  notes       Note[]

  @@index([tenantId])
}

// Note
model Note {
  id          String      @id @default(uuid())
  title       String
  content     String
  tenantId    String
  tenant      Tenant      @relation(fields: [tenantId], references: [id])
  userId      String
  user        User        @relation(fields: [userId], references: [id])
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@index([tenantId])
  @@index([userId])
}
```

## 5. Authentication Flow

1. User submits login credentials (email/password)
2. Backend validates credentials and identifies the tenant
3. If valid, backend generates a JWT containing:
   - User ID
   - User role (ADMIN/MEMBER)
   - Tenant ID
4. Frontend stores JWT in localStorage
5. JWT is sent with each subsequent API request
6. Backend middleware validates JWT and extracts user/tenant information

## 6. API Security

- All API endpoints (except /health and /auth/login) require a valid JWT
- Tenant isolation is enforced by middleware that checks the tenant ID in the JWT
- Role-based access control is enforced for admin-only endpoints
- CORS is configured to allow requests from specific origins:
  - In development: http://localhost:3000
  - In production: https://multinote-frontend.vercel.app, https://multinote.vercel.app
- CORS is configured with credentials support and specific allowed methods and headers

## 7. Subscription Enforcement

- When creating or fetching notes, the backend checks the tenant's subscription plan
- For FREE plan tenants, the backend enforces the 3-note limit
- When the limit is reached, the frontend displays an "Upgrade to Pro" message
- Only ADMIN users can upgrade the subscription

## 8. Deployment Architecture

- Both frontend and backend will be deployed on Vercel
- PostgreSQL database will be hosted on a cloud provider (e.g., Heroku Postgres)
- Environment variables will be used for configuration
