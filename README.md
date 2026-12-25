<div align="center">

# ⚡ CodeXO

### Practise. Compete. Get certified.

A full-stack online judge and assessment platform with a Docker-sandboxed code runner, timed and proctored contests, courses, verifiable certificates and an AI coding assistant.

![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Sandbox-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)

[Features](#-features) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [API](#-api-overview) • [Structure](#-project-structure)

</div>

---

<!-- Add screenshots to docs/screenshots/, then remove these comment markers.
## 📸 Screenshots
| Landing | Problem workspace |
|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Workspace](docs/screenshots/workspace.png) |
| **Dashboard** | **Admin analytics** |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Admin](docs/screenshots/admin.png) |
-->

## ✨ Features

### 👩‍💻 For developers
- **Four languages:** Java, C++17, Python and JavaScript.
- **Problem workspace:** starter code, sample runs, hints, editorials and personal notes.
- **Verdicts:** Accepted, Wrong Answer, Time Limit, Memory Limit, Runtime Error and Compilation Error, with time and memory figures.
- **Playground:** run your own code against your own input.
- **Progress:** 52-week activity heatmap, streaks, language and difficulty breakdowns, weekly goals and a global leaderboard.
- **Courses:** multiple-choice assessments with a 70% pass mark.
- **Certificates:** awarded for passing courses and for 250, 500 and 1000 solved problems, each with a public verification link.
- **Profile and support:** profile details, social links, language translation settings and support tickets.

### 🏆 Contests and assessments
- Public or private contests, using library problems or custom ones.
- Email invitations with a unique access code for each candidate.
- Lobby that opens 15 minutes early, plus a per-participant timer.
- Browser-based proctoring: full-screen and tab-switch warnings, with auto-submission after five strikes.
- Verified organisation hosts can create their own assessments.

### 🛠️ For administrators
- Manage users, roles, problems, test cases, courses and contests.
- Review host applications and support tickets.
- Issue certificates manually.
- Platform analytics with CSV export.

### 🤖 AI assistant
A Google Gemini chatbot that helps with algorithms and debugging, with model fallback and basic platform context.

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, React Router 6, Axios, Lucide, React Markdown |
| Backend | Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA |
| Auth | JWT, BCrypt, Google Sign-In, email OTP password reset |
| Database | PostgreSQL |
| Execution | Docker sandbox with JDK 21, g++, Python 3 and Node.js |
| Integrations | Google Gemini, Gmail SMTP |

## 🏗 Architecture

```mermaid
flowchart LR
    U([Browser]) --> FE[React SPA]
    FE -->|REST + JWT| API[Spring Boot API]
    API --> DB[(PostgreSQL)]
    API -->|docker exec| SB[[Execution sandbox]]
    API --> AI[Google Gemini]
    API --> MAIL[SMTP]
```

The backend follows a layered design: **controller → service → repository**, with DTOs, a global exception handler and a JWT security filter.

### How a submission is judged

```mermaid
sequenceDiagram
    participant U as User
    participant A as API
    participant S as Sandbox
    participant D as Database
    U->>A: Submit code
    A->>D: Load test cases and limits
    A->>S: Compile (Java, C++)
    loop Each test case
        A->>S: Run with time and memory limits
        S-->>A: Output and metrics
        A->>A: Compare normalised output
    end
    A->>D: Save verdict
    A-->>U: Result
```

### Sandbox controls

| Control | Setting |
|---|---|
| Network | Disabled |
| Filesystem | Read-only root, with limited writable mounts |
| Privileges | Non-root user, all capabilities dropped, `no-new-privileges` |
| Resources | 1 CPU, 1 GB memory, 64 processes |
| Concurrency | Up to 8 executions at once |
| Output | First 64 KB returned |

### Data model

```mermaid
erDiagram
    USER ||--o{ SUBMISSION : makes
    PROBLEM ||--o{ TEST_CASE : has
    PROBLEM ||--o{ SUBMISSION : receives
    USER ||--o{ CERTIFICATE : earns
    USER ||--o{ SUPPORT_TICKET : raises
    USER ||--o{ CONTEST : hosts
    CONTEST ||--o{ CONTEST_PROBLEM : contains
    COURSE ||--o{ COURSE_QUESTION : has
    COURSE ||--o{ COURSE_ATTEMPT : records
    USER ||--o{ COURSE_ATTEMPT : takes
```

## 📂 Project structure

```text
CodeXO/
├── ReactFrontend/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx              # Routes and access guards
│       ├── components/          # Button, Input, Toast, Spinner, ChatBot, ErrorBoundary
│       ├── context/             # Authentication state
│       ├── hooks/               # Reusable React hooks
│       ├── pages/
│       │   ├── Landing/  Login/  Register/
│       │   ├── Dashboard/       # Developer hub
│       │   ├── AdminDashboard/  # Management and analytics
│       │   ├── ProblemWorkspace/
│       │   ├── ContestLobby/    ContestWorkspace/
│       │   └── CourseQuestions/
│       ├── services/            # Axios API client
│       └── utils/               # Constants, formatters, CSV export
├── SpringBackend/
│   ├── Dockerfile               # Sandbox image
│   ├── pom.xml
│   └── src/main/
│       ├── resources/           # application.properties
│       └── java/com/codexo/
│           ├── config/          # Security and web configuration
│           ├── controller/      # REST endpoints
│           ├── service/         # Business logic and code execution
│           ├── repository/      # Spring Data JPA
│           ├── entity/  dto/  enums/
│           ├── security/        # JWT filter and access checks
│           ├── exception/       # Global error handling
│           └── util/            # File storage and output comparison
└── docker-compose.yml           # Sandbox container
```

## 🚀 Getting started

### Prerequisites
JDK 21, Maven 3.9+, Node.js 20+, PostgreSQL and Docker with Compose. The instructions assume Linux or a similar shell.

### 1. Clone and create the database
```bash
git clone https://github.com/tanaychess/CodeXO.git
cd CodeXO
createdb -h localhost -U postgres codexo
```

### 2. Start the sandbox
```bash
mkdir -p codexo_submissions
docker compose up -d --build
```
The sandbox runs as UID 1000. Run the backend as the same UID so both can use the shared folder.

### 3. Configure the backend
Create `SpringBackend/.env`:
```env
DB_PASSWORD=your_postgres_password
JWT_SECRET=replace_with_a_random_string_of_at_least_32_characters
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GEMINI_API_KEY=your_gemini_api_key
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_gmail_app_password
```

### 4. Run the backend
```bash
cd SpringBackend
mvn spring-boot:run
```
The API starts on `http://localhost:8080`.

### 5. Run the frontend
In a new terminal, from the project root, create `ReactFrontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```
```bash
cd ReactFrontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 6. Create the first admin
Register in the app, then run this against the `codexo` database and sign in again:
```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
```

## 🔌 API overview

| Base path | Purpose |
|---|---|
| `/api/auth` | Register, sign in, Google sign-in, password reset, logout |
| `/api/public` | Landing page statistics, problems and leaderboard |
| `/api/problems` | Problem library |
| `/api/submissions` | Run and submit solutions, history |
| `/api/execute` | Code playground |
| `/api/contests` | Contests, lobby and warnings |
| `/api/courses` | Courses and quizzes |
| `/api/certificates` | Claim and verify certificates |
| `/api/leaderboard` | Global rankings |
| `/api/support` | Support tickets |
| `/api/admin` | Administration |
| `/api/chat` | AI assistant |

## 👤 Author

**Tanay** · [@tanaychess](https://github.com/tanaychess)

<div align="center">

If you find CodeXO useful, please consider giving it a ⭐

</div>
