# Campus Connect - FCRIT Academic Portal

A full-stack academic platform for FCRIT students to manage notes, collaborate in study groups, track skills, chat with an AI assistant, and more.

## Tech Stack

- **Frontend:** Next.js (React), Chart.js, Socket.IO Client
- **Backend:** Express.js, MongoDB (Mongoose), Socket.IO
- **AI:** Ollama (local LLM - gemma3:4b by default)
- **Auth:** JWT-based authentication

## Prerequisites

Make sure you have these installed:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | v18+ | [nodejs.org](https://nodejs.org/) |
| MongoDB | v6+ | [mongodb.com](https://www.mongodb.com/try/download/community) or use MongoDB Atlas |
| Ollama | latest | [ollama.com](https://ollama.com/) |
| Git | any | [git-scm.com](https://git-scm.com/) |

## Quick Start

### 1. Clone the repo

```bash
git clone <repo-url>
cd FSDL
```

### 2. Set up environment variables

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/campus_connect
JWT_SECRET=your_random_secret_key_here
CLIENT_URL=http://localhost:3000
```

> **Note:** If using MongoDB Atlas (cloud), replace `MONGO_URI` with your Atlas connection string.

To generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Create `frontend/.env.local` (optional, defaults work for local dev):

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a new terminal)
cd frontend
npm install
```

### 4. Set up Ollama (AI Assistant)

The AI chat feature uses Ollama to run a local LLM. Without it, AI features won't work but everything else will.

```bash
# Install Ollama from https://ollama.com/download

# Start the Ollama server
ollama serve

# Pull the required model (in a new terminal)
ollama pull gemma3:4b
```

This downloads the `gemma3:4b` model (~3GB). You can use a different model by setting the env variable:

```env
# In backend/.env
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=gemma3:4b
```

Other model options:
- `gemma3:1b` - Lighter, faster, less accurate (~1GB)
- `llama3.2:3b` - Good alternative (~2GB)
- `mistral:7b` - More capable, needs more RAM (~4GB)

### 5. Start the app

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev

# Terminal 3 - Ollama (if not already running)
ollama serve
```

The app will be available at:
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api
- **Ollama:** http://localhost:11434

### 6. First-time setup

1. Register an account at http://localhost:3000/register
2. Select **Computer Engineering** as department and your semester
3. Go to **Skills** page and click **"Load Skill Paths"** to seed the CE syllabus-aligned skill paths
4. The Notes page subjects will auto-populate based on your semester

## Docker Setup (Alternative)

```bash
# Create a .env file in root with MONGO_URI and JWT_SECRET
docker-compose up --build
```

This starts the app + MongoDB. You still need Ollama running separately on the host machine.

## Project Structure

```
FSDL/
├── backend/
│   ├── controllers/     # Route handlers
│   ├── middleware/       # Auth, validation, pagination
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── services/        # Ollama, PDF extraction
│   ├── uploads/         # Uploaded files (gitignored)
│   └── server.js        # Entry point
├── frontend/
│   ├── components/      # Reusable UI components
│   ├── lib/             # API client, auth context, theme
│   ├── pages/           # Next.js pages
│   └── styles/          # CSS modules
├── syllabus/            # Department syllabus PDFs
└── docker-compose.yml
```

## Features

| Feature | Description |
|---------|-------------|
| **Notes** | Upload, search, filter notes by syllabus subjects. PDF text extraction. |
| **Collaboration** | Create/join study groups via invite codes. Group chat. Share notes. |
| **Skills** | CE syllabus-aligned skill paths with milestones, XP tracking, AI quizzes. |
| **AI Assistant** | Chat with an AI grounded in your syllabus. Summarize notes. Generate quizzes. |
| **Tasks** | Personal task management with priorities and deadlines. |
| **Study Timer** | Pomodoro-style timer with session logging and stats. |
| **Events** | Campus event management with RSVP. |
| **Library** | Curated learning resources by subject. |
| **Profile** | User profile with department, semester, dark mode. |

## API Endpoints

All endpoints are prefixed with `/api`. Auth routes (`/api/auth/*`) are public, all others require a JWT token in the `Authorization: Bearer <token>` header.

<details>
<summary>Click to expand endpoint list</summary>

- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user
- `GET /api/notes` - List notes
- `POST /api/notes` - Upload note (multipart)
- `GET /api/notes/subjects` - Syllabus subjects
- `GET /api/collaboration/groups` - List groups
- `POST /api/collaboration/groups` - Create group
- `POST /api/collaboration/groups/join` - Join via invite code
- `DELETE /api/collaboration/groups/:id` - Delete group
- `POST /api/collaboration/groups/:id/leave` - Leave group
- `POST /api/collaboration/groups/:id/messages` - Send message
- `POST /api/collaboration/groups/:id/notes` - Share note
- `GET /api/skills/paths` - List skill paths
- `POST /api/skills/seed` - Seed skill paths
- `POST /api/skills/enroll/:pathId` - Enroll in path
- `POST /api/ai/chat` - AI chat
- `POST /api/ai/summarize` - Summarize text
- `POST /api/ai/quiz` - Generate quiz

</details>

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `ECONNREFUSED` on backend | Make sure MongoDB is running and `MONGO_URI` is correct |
| AI chat not working | Run `ollama serve` and `ollama pull gemma3:4b` |
| Upload fails | Check `backend/uploads/` folder exists with write permissions |
| Skill paths empty | Click "Load Skill Paths" on the Skills page |
| Old skill paths showing | Click "Reseed (Syllabus Update)" to refresh with latest data |
| Subjects showing generic | Log in with Computer Engineering department to see CE subjects |
