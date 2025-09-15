# MultiNote - Multi-Tenant SaaS Notes Application

## Product Requirements Document (PRD)

### 1. Product Overview
MultiNote is a SaaS application that allows multiple organizations (tenants) to manage notes securely. Each tenant has its own isolated environment with user management and subscription plans.

### 2. Target Audience
- Small to medium-sized businesses requiring a secure notes management system
- Organizations needing role-based access control for their notes
- Companies looking for a scalable notes solution with subscription tiers

### 3. User Roles
- **Admin**: Can invite users, manage tenant settings, and upgrade subscriptions
- **Member**: Can create, view, edit, and delete notes within their tenant

### 4. Features and Requirements

#### 4.1 Multi-Tenancy
- Support for multiple tenants (initially Acme and Globex)
- Complete data isolation between tenants
- Tenant identification via subdomain or slug

#### 4.2 Authentication and Authorization
- JWT-based authentication
- Role-based access control (Admin vs Member)
- Predefined test accounts:
  - admin@acme.test (Admin, tenant: Acme)
  - user@acme.test (Member, tenant: Acme)
  - admin@globex.test (Admin, tenant: Globex)
  - user@globex.test (Member, tenant: Globex)
  - All with password: password

#### 4.3 Subscription Plans
- **Free Plan**: Limited to 3 notes per tenant
- **Pro Plan**: Unlimited notes
- Upgrade functionality accessible only to Admin users

#### 4.4 Notes Management
- Create, read, update, and delete (CRUD) operations for notes
- Notes are isolated by tenant
- Notes have title, content, and timestamps

#### 4.5 API Endpoints
- Authentication: 
  - POST /auth/login
- Tenant Management:
  - POST /tenants/:slug/upgrade
- Notes Management:
  - POST /notes
  - GET /notes
  - GET /notes/:id
  - PUT /notes/:id
  - DELETE /notes/:id
- System:
  - GET /health

#### 4.6 Frontend Requirements
- Responsive design using TailwindCSS
- Login page with form validation and error handling
- Notes management interface with create, edit, and delete functionality
- Subscription upgrade interface for Admin users
- "Upgrade to Pro" notification when Free plan limit is reached
- Loading states for asynchronous operations
- Error handling and user feedback
- Protected routes for authenticated users
- 404 page for non-existent routes

### 5. Technical Requirements
- Backend: Node.js, Express.js
- Frontend: React.js with Vite, TailwindCSS
- Database: PostgreSQL with Prisma ORM
- Authentication: JWT
- Deployment: Vercel for both frontend and backend
- CORS enabled for API access with specific origin configuration

### 6. Non-Functional Requirements
- Security: Strict tenant isolation
- Performance: Fast response times
- Scalability: Support for multiple tenants
- Reliability: Proper error handling

### 7. Success Metrics
- Successful validation by automated test scripts
- Proper enforcement of tenant isolation
- Correct implementation of role-based access control
- Proper functioning of subscription limits
