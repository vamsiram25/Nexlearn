# 🎓 NexLearn — Learning Management System

A comprehensive Learning Management System (LMS) with video lessons, live classes, quizzes, certificates, and instructor earnings. Built with React, TypeScript, Node.js, Express, PostgreSQL, and Prisma.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

## ✨ Features

### For Students
- 📚 Browse and enroll in courses
- 🎬 Watch video lessons with progress tracking
- 📝 Take quizzes with auto-grading and explanations
- 🎥 Attend live classes with real-time chat
- 🏆 Earn PDF certificates on course completion
- 📊 Track learning progress across courses

### For Instructors
- 📖 Create and manage courses with modules and lessons
- 📹 Upload and manage video content
- 📋 Create quizzes with multiple question types
- 🎥 Schedule and host live classes
- 💰 Revenue dashboard with analytics (Chart.js)
- 👥 View student enrollment and progress

### For Admins
- 📊 Platform-wide analytics dashboard
- 👤 User management with role assignment
- 📈 Revenue and growth tracking
- 🔧 System configuration

## 🏗️ Architecture

```
┌─────────────────────────┐     ┌──────────────────────────┐
│   React Frontend (SPA)  │────▶│  Express REST API         │
│   - TypeScript           │     │  - JWT Authentication     │
│   - TailwindCSS          │     │  - RBAC Authorization     │
│   - React Query          │     │  - Input Validation       │
│   - Chart.js             │     │  - File Upload (Multer)   │
│   - Socket.IO Client     │     │  - WebSocket (Socket.IO)  │
└─────────────────────────┘     └────────┬─────────────────┘
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    │                     │                     │
              ┌─────▼─────┐       ┌──────▼─────┐      ┌───────▼──────┐
              │ PostgreSQL │       │   Redis     │      │  S3/CDN      │
              │ (Prisma)   │       │ (BullMQ)    │      │ (CloudFront) │
              └────────────┘       └────────────┘      └──────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Redis (optional, for BullMQ workers)
- Docker & Docker Compose (recommended)

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/yourusername/nexlearn.git
cd nexlearn

# Copy environment variables
cp .env.example .env

# Start all services
docker-compose up -d

# Run database migrations
docker-compose exec server npx prisma migrate dev

# Seed the database
docker-compose exec server npx tsx prisma/seed.ts
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **API Health**: http://localhost:5000/api/health

### Option 2: Manual Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/nexlearn.git
cd nexlearn

# Copy environment variables
cp .env.example .env
# Edit .env with your database credentials

# --- Server Setup ---
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npx tsx prisma/seed.ts
npm run dev

# --- Client Setup (new terminal) ---
cd client
npm install
npm run dev
```

## 🔑 Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@nexlearn.com | admin123 |
| Instructor | john.instructor@nexlearn.com | instructor123 |
| Instructor | sarah.instructor@nexlearn.com | instructor123 |
| Student | alice@student.com | student123 |
| Student | bob@student.com | student123 |

## 📡 API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and get JWT token |
| GET | `/api/auth/me` | Get current user profile |
| PUT | `/api/auth/profile` | Update profile |

### Courses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/courses` | List published courses |
| GET | `/api/courses/:id` | Get course details |
| POST | `/api/courses` | Create course (Instructor) |
| PUT | `/api/courses/:id` | Update course (Instructor) |
| DELETE | `/api/courses/:id` | Delete course (Instructor) |
| POST | `/api/courses/:id/modules` | Add module |
| POST | `/api/courses/modules/:id/lessons` | Add lesson |
| POST | `/api/courses/lessons/:id/upload` | Upload video |

### Enrollments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/enrollments/:courseId/enroll` | Enroll in course |
| GET | `/api/enrollments/my-enrollments` | Get my enrollments |
| POST | `/api/enrollments/progress/:lessonId` | Update progress |
| GET | `/api/enrollments/progress/:courseId` | Get course progress |

### Quizzes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/quizzes` | Create quiz (Instructor) |
| GET | `/api/quizzes/:id` | Get quiz |
| POST | `/api/quizzes/:id/attempt` | Submit quiz attempt |
| GET | `/api/quizzes/:id/attempts` | Get my attempts |

### Live Classes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/live-classes` | List live classes |
| POST | `/api/live-classes` | Schedule class (Instructor) |
| POST | `/api/live-classes/:id/join` | Join live class |
| PATCH | `/api/live-classes/:id/status` | Update status |

### Certificates & Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/certificates/:courseId/generate` | Generate certificate |
| GET | `/api/certificates/my-certificates` | Get my certificates |
| POST | `/api/payments/checkout` | Create payment |
| GET | `/api/payments/revenue` | Instructor revenue |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/dashboard` | Platform statistics |
| GET | `/api/admin/users` | List all users |
| PATCH | `/api/admin/users/:id/role` | Update user role |

## 🗄️ Database Schema

The application uses PostgreSQL with Prisma ORM. Key models:

- **User** — Students, Instructors, Admins
- **Course** — Course catalog with status management
- **Module** — Course sections/chapters
- **Lesson** — Individual lessons (video, text, resource)
- **Enrollment** — Student-course relationship with progress
- **Progress** — Per-lesson completion tracking
- **Quiz / Question / QuizAttempt / Answer** — Assessment system
- **LiveClass / ChatMessage** — Live class with real-time chat
- **Certificate** — Generated PDF certificates
- **Payment** — Stripe payment records

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| **Frontend** | React 18, TypeScript, Vite, TailwindCSS |
| **State** | Zustand, React Query |
| **Charts** | Chart.js + react-chartjs-2 |
| **Backend** | Node.js, Express, TypeScript |
| **Database** | PostgreSQL + Prisma ORM |
| **Queue** | BullMQ + Redis |
| **Real-time** | Socket.IO (WebSocket) |
| **Video** | FFmpeg (transcoding), CloudFront (CDN) |
| **PDF** | PDFKit |
| **Payments** | Stripe (test mode) |
| **Auth** | JWT + bcrypt |
| **Container** | Docker + Docker Compose |

## 📁 Project Structure

```
nexlearn/
├── docker-compose.yml          # Docker services
├── .env.example                # Environment variables template
├── README.md
├── server/                     # Backend API
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.ts             # Seed data
│   └── src/
│       ├── index.ts            # Express app entry
│       ├── config/             # App configuration
│       ├── middleware/         # Auth, validation, upload
│       ├── routes/            # API route definitions
│       ├── controllers/       # Request handlers
│       ├── services/          # Business logic (socket, etc.)
│       ├── workers/           # Background job processors
│       ├── utils/             # Utilities (Prisma, responses)
│       └── types/             # TypeScript definitions
└── client/                     # React frontend
    └── src/
        ├── App.tsx             # Router + protected routes
        ├── main.tsx            # Entry point
        ├── components/        # Shared components (Layout)
        ├── pages/             # Page components
        ├── services/          # API client (Axios)
        ├── stores/            # Zustand stores
        ├── types/             # TypeScript types
        └── utils/             # Utilities
```

## 🧪 Testing

```bash
# Run server in development
cd server && npm run dev

# Run client in development
cd client && npm run dev

# View database
cd server && npx prisma studio
```

## 🚢 Deployment

### Production Build

```bash
# Build server
cd server && npm run build

# Build client
cd client && npm run build
```

### Environment Variables

Ensure all variables in `.env.example` are set for production:
- Use strong `JWT_SECRET`
- Configure real Stripe keys
- Set up AWS S3/CloudFront for video storage
- Configure LiveKit for WebRTC

## 📝 License

MIT

## 👥 Authors

Built as part of the Full-Stack Development Internship at Nexvia.
