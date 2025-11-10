# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Development Commands

### Setup
```bash
npm install
```

### Running the Application
```bash
npm run dev    # Start with nodemon (auto-reload on file changes)
npm start      # Start in production mode
```

### Environment Configuration
Create `.env` file with:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smartleaveplus
JWT_SECRET=change_this_in_production
```

### Access Points
- Login page: http://localhost:5000/views/login.html
- Static files served from `/public` directory
- Uploaded documents stored in `public/uploads/`

## Architecture Overview

### Technology Stack
- **Backend**: Node.js + Express.js (CommonJS modules)
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (Bearer tokens or cookies)
- **File Uploads**: Multer (multipart form-data)
- **Real-time**: Socket.io for notifications
- **Validation**: express-validator
- **Frontend**: Static HTML5, Bootstrap 5, Chart.js, Toastify.js

### Application Structure

**SmartLeave+** is a hierarchical leave management system with a three-tier approval workflow:
1. Student applies → 2. Class Teacher approves/rejects → 3. HOD approves/rejects

#### Core Models (models/)
- **User**: Stores users with roles (`student`, `teacher`, `hod`, `admin`)
  - Students have `classTeacherId` and `hodId` references
  - Password hashing via bcryptjs pre-save hook
  - `comparePassword` method for authentication
- **Leave**: Leave applications with status workflow
  - Status progression: `Pending_CT` → `Pending_HOD` → `Approved` or `Rejected`
  - Stores references to student, classTeacher, and HOD
  - Optional `documentPath` for uploaded files
- **Notification**: In-app notifications for users
  - Linked to userId, tracks read/unread status

#### Authentication & Authorization (middleware/)
- **auth.js**: `protect` middleware verifies JWT from Authorization header or cookies
  - Attaches `req.user = { id, role }` to request
  - Checks user is active
- **roles.js**: `authorizeRoles(...roles)` restricts endpoints by role
  - Returns 403 if user's role not in allowed list

#### Controllers (controllers/)
- **authController.js**: User registration (admin-only) and login
  - Registration requires admin authentication
  - Login returns JWT token
- **leaveController.js**: Core leave workflow logic
  - `applyLeave`: Student creates leave, notifies class teacher
  - `approveLeave`: Teacher forwards to HOD (Pending_CT → Pending_HOD), HOD approves (Pending_HOD → Approved)
  - `rejectLeave`: Teacher/HOD can reject based on current status
  - Uses `notify()` helper to create Notification record and emit Socket.io event
- **notificationController.js**: Fetch user notifications
- **adminController.js**: Admin-specific operations

#### Routes (routes/)
Each route file maps HTTP endpoints to controllers with middleware chains:
- **authRoutes.js**: `/api/auth/register` (admin), `/api/auth/login` (public)
- **leaveRoutes.js**: `/api/leave/apply` (student), `/api/leave/approve/:id`, `/api/leave/reject/:id` (teacher/hod)
  - Uses multer for file uploads on apply endpoint
  - express-validator validates request bodies
- **notificationRoutes.js**: `/api/notifications` (authenticated users)
- **adminRoutes.js**: Admin-specific endpoints

#### Real-time Notifications
- Socket.io server initialized in `server.js` and attached to Express app via `app.set('io', io)`
- Controllers access via `req.app.get('io')` to emit events
- Current implementation broadcasts globally; production should use user-specific rooms

#### Frontend (views/ and public/)
- Static HTML pages for each role dashboard
- Frontend communicates with API via fetch/axios
- Socket.io client connects for real-time notifications

### Key Workflows

**Leave Application Flow:**
1. Student submits leave (POST `/api/leave/apply`) with optional document
2. Leave created with status `Pending_CT`, class teacher notified
3. Class teacher approves (PATCH `/api/leave/approve/:id`) → status becomes `Pending_HOD`, HOD notified
4. HOD approves → status becomes `Approved`, student notified
5. At any stage, teacher/HOD can reject → status becomes `Rejected`

**Authentication Flow:**
1. User logs in (POST `/api/auth/login`) with email/password
2. Server returns JWT token
3. Frontend stores token and includes in subsequent requests as `Authorization: Bearer <token>` or in cookies
4. Protected routes use `protect` middleware to verify token and attach `req.user`

### Important Conventions

- **Error Handling**: Controllers use try-catch blocks, return 500 for server errors
- **Validation**: express-validator validates inputs before controller execution
- **File Paths**: Uploaded files stored with unique timestamp-based filenames
- **Status Transitions**: Leave status follows strict workflow, controllers validate current status before transitions
- **Notifications**: Always create Notification record AND emit Socket.io event together
- **User References**: Students must have classTeacherId and hodId populated for leave routing

### Database Connection
- MongoDB connection handled in `config/db.js`
- Uses environment variable `MONGO_URI` or defaults to local instance
- Connection established before server starts listening

### Testing & Debugging Notes
- No test framework currently configured in package.json
- Use nodemon for development with auto-reload
- Console logs for debugging (check server output for Socket.io connections, errors)
- Verify MongoDB is running locally or connection string is valid before starting server
