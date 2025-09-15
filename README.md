# MultiNote - Multi-Tenant SaaS Notes Application

MultiNote is a SaaS application that allows multiple organizations (tenants) to manage notes securely. Each tenant has its own isolated environment with user management and subscription plans.

## Features

- **Multi-Tenancy**: Complete data isolation between tenants
- **Authentication**: JWT-based login with role-based access control
- **Subscription Plans**: Free (3 notes limit) and Pro (unlimited notes)
- **Notes Management**: Create, read, update, and delete notes
- **Role-Based Access**: Admin and Member roles with different permissions
- **Responsive UI**: Clean and modern interface built with TailwindCSS
- **Error Handling**: Comprehensive error handling and loading states
- **CORS Support**: Configured for cross-origin requests in development and production

## Tech Stack

- **Frontend**: React.js with Vite, TailwindCSS
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT
- **Deployment**: Vercel

## Multi-Tenancy Approach

MultiNote uses a **shared schema with tenant ID column** approach for multi-tenancy. This means:

- All tenants share the same database schema
- Each table has a `tenantId` column to isolate data
- All queries filter by tenant ID to ensure data isolation

This approach was chosen for its simplicity, efficiency, and compatibility with Prisma ORM and Vercel deployment.

## Project Structure

```
multinote/
├── backend/           # Express.js backend
│   ├── prisma/        # Prisma schema and migrations
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
└── frontend/          # React.js frontend
    ├── public/
    ├── src/
    │   ├── components/
    │   ├── contexts/
    │   ├── pages/
    │   ├── services/
    │   └── utils/
    └── package.json
```

## Test Accounts

The following test accounts are available (all with password: `password`):

- `admin@acme.test` (Admin, tenant: Acme)
- `user@acme.test` (Member, tenant: Acme)
- `admin@globex.test` (Admin, tenant: Globex)
- `user@globex.test` (Member, tenant: Globex)

## API Endpoints

- **Authentication**:
  - `POST /auth/login` - Login with email and password

- **Tenant Management**:
  - `POST /tenants/:slug/upgrade` - Upgrade tenant to Pro plan (Admin only)

- **Notes Management**:
  - `POST /notes` - Create a note
  - `GET /notes` - List all notes for the current tenant
  - `GET /notes/:id` - Retrieve a specific note
  - `PUT /notes/:id` - Update a note
  - `DELETE /notes/:id` - Delete a note

- **System**:
  - `GET /health` - Health check endpoint

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn

### Installation

1. Clone the repository
2. Install backend dependencies:
   ```
   cd backend
   npm install
   ```
3. Install frontend dependencies:
   ```
   cd frontend
   npm install
   ```
4. Set up environment variables (see `.env.example` files)
5. Run database migrations:
   ```
   cd backend
   npx prisma migrate dev
   ```
6. Start the backend:
   ```
   cd backend
   npm run dev
   ```
7. Start the frontend:
   ```
   cd frontend
   npm run dev
   ```

## License

MIT
