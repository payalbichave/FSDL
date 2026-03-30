# Campus Connect 🎓

A full-stack academic management platform for students — built with **Next.js**, **Node.js + Express**, and **MongoDB**.

---

## Tech Stack

| Layer          | Technology                        |
|---------------|-----------------------------------|
| Frontend      | Next.js 14 (React), CSS Modules   |
| Backend       | Node.js, Express                  |
| Database      | MongoDB + Mongoose                |
| Auth          | JWT + bcrypt                      |
| File Uploads  | Multer                            |
| Charts        | Chart.js                          |
| Notifications | react-hot-toast                   |

---

## Project Structure

```
campus-connect/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/     # Route logic (auth, notes, tasks, dashboard, collaboration)
│   ├── middleware/       # JWT verifyToken
│   ├── models/          # Mongoose schemas (User, Note, Task, Group)
│   ├── routes/          # Express routers
│   ├── uploads/         # Uploaded files (gitignored)
│   ├── .env             # Environment variables
│   ├── package.json
│   └── server.js        # App entry point
│
└── frontend/
    ├── components/
    │   ├── layout/      # Sidebar, AppLayout
    │   └── ui/          # StatCard
    ├── lib/             # Axios API helper, AuthContext
    ├── pages/           # Next.js pages (login, register, dashboard, notes, tasks, collaboration, profile)
    ├── styles/          # CSS Modules + globals
    ├── .env.local
    ├── next.config.js
    └── package.json
```

---

## Getting Started

### 1. Clone & install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment

**backend/.env**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/campus_connect
JWT_SECRET=your_secret_key_here
CLIENT_URL=http://localhost:3000
```

**frontend/.env.local**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend
npm run dev       # uses nodemon

# Terminal 2 — Frontend
cd frontend
npm run dev       # http://localhost:3000
```

---

## API Reference

### Auth
| Method | Endpoint              | Description      |
|--------|-----------------------|------------------|
| POST   | /api/auth/register    | Register user    |
| POST   | /api/auth/login       | Login user       |
| GET    | /api/auth/me          | Get current user |

### Notes
| Method | Endpoint        | Description         |
|--------|-----------------|---------------------|
| GET    | /api/notes      | Get all user notes  |
| POST   | /api/notes      | Upload new note     |
| PUT    | /api/notes/:id  | Update note         |
| DELETE | /api/notes/:id  | Delete note         |

### Tasks
| Method | Endpoint        | Description      |
|--------|-----------------|------------------|
| GET    | /api/tasks      | Get all tasks    |
| POST   | /api/tasks      | Create task      |
| PUT    | /api/tasks/:id  | Update task      |
| DELETE | /api/tasks/:id  | Delete task      |

### Dashboard
| Method | Endpoint        | Description        |
|--------|-----------------|--------------------|
| GET    | /api/dashboard  | Get dashboard data |

### Collaboration
| Method | Endpoint                            | Description       |
|--------|-------------------------------------|-------------------|
| GET    | /api/collaboration/groups           | Get user groups   |
| POST   | /api/collaboration/groups           | Create group      |
| POST   | /api/collaboration/groups/:id/members  | Add member     |
| POST   | /api/collaboration/groups/:id/messages | Send message   |
| POST   | /api/collaboration/groups/:id/notes    | Share note     |

---

## Features

- 🔐 JWT Authentication with bcrypt password hashing
- 📄 Notes upload (PDF / Image / Text) with Multer
- ✅ Task manager with priority levels and deadlines
- 📊 Dashboard with Chart.js analytics (SSR-ready)
- 👥 Group collaboration with real-time-ready messaging
- 👤 User profile management
- 🎨 Dark navy theme with responsive layout
- ♿ Accessible inputs, labels, and keyboard navigation
