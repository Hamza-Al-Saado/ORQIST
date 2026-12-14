# ORQIST
### Turning Intent into Coordinated Action

**ORQIST** is an AI-powered initiative and task management platform designed to help teams transform ideas and strategic goals into structured, actionable, and trackable work.

It combines intelligent task assistance, initiative management, dependency tracking, and real-time collaboration to improve planning, coordination, and execution.

Developed as a **2026 Graduation Project**.

---

## Overview

Managing initiatives and complex projects involves more than creating tasks. Teams need to understand dependencies, identify critical activities, monitor progress, and anticipate potential risks.

ORQIST addresses these challenges through a centralized management platform enhanced with AI capabilities.

The platform allows users to organize initiatives, break them down into tasks, assign responsibilities, track execution, and receive intelligent insights that support better decision-making.

## Key Features

### 1. Initiative & Task Management
- Create and manage initiatives.
- Break initiatives into actionable tasks.
- Assign responsibilities to team members.
- Track task statuses and progress.
- Manage dependencies between tasks.

### 2. AI-Powered Assistance
- AI-assisted initiative and task generation.
- Analyze task criticality.
- Identify potential project risks.
- Provide intelligent insights to support project planning.
- Integrate with locally hosted Large Language Models through Ollama.

### 3. Real-Time Communication
- Real-time notifications using SignalR.
- Keep users informed about relevant updates and activities.

### 4. Authentication & Authorization
- JWT-based authentication.
- Role-based authorization.
- Protected API endpoints.

### 5. Dashboards & Monitoring
- Monitor initiative progress.
- Track task statuses.
- Gain visibility into ongoing activities and project execution.

---

## Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| Angular 22 | Frontend framework |
| TypeScript | Application logic |
| Angular Signals | Reactive state management |
| Angular Signal Forms | Form management |
| RxJS | Reactive programming |
| SCSS | Styling |

### Backend
| Technology | Purpose |
|---|---|
| C# | Backend development |
| .NET 9 | Application platform |
| ASP.NET Core Web API | RESTful API |
| Entity Framework Core | ORM |
| SQL Server | Database |
| MediatR | Request handling |
| FluentValidation | Input validation |
| SignalR | Real-time communication |
| JWT | Authentication |

### AI Integration
| Technology | Purpose |
|---|---|
| Ollama | Local LLM execution |
| Qwen 2.5 7B Instruct | AI language model |

---

## Architecture

The backend follows **Clean Architecture**, separating business logic, application concerns, infrastructure, and API responsibilities.

```text
ORQIST/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── TaskFlow.API/
│   ├── TaskFlow.Application/
│   ├── TaskFlow.Domain/
│   ├── TaskFlow.Infrastructure/
│   ├── TaskFlow.Tests/
│   └── TaskFlow.sln
│
├── docs/
│
├── .gitignore
└── README.md
```

### Backend Layers

- **API:** Exposes endpoints and handles HTTP communication.
- **Application:** Contains application logic and use cases.
- **Domain:** Encapsulates core business entities and rules.
- **Infrastructure:** Implements external dependencies, persistence, and integrations.
- **Tests:** Contains automated tests.

The frontend and backend are maintained in a single repository (Monorepo).

---

## AI Integration

ORQIST integrates with locally hosted language models through Ollama.

The project uses **Qwen 2.5 7B Instruct** to provide AI-assisted capabilities for initiative and task management.

This integration aims to make project planning more intelligent by helping users generate structured work items and gain insights into task criticality and potential risks.

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- .NET 9 SDK
- Node.js and npm
- Angular CLI compatible with Angular 22
- SQL Server
- Ollama

### 1. Clone the Repository

```bash
git clone https://github.com/Hamza-Al-Saado/ORQIST.git
cd ORQIST
```

### 2. Run the Backend

Restore the .NET dependencies:

```bash
dotnet restore backend/TaskFlow.sln
```

Configure the required application settings, including:

- SQL Server connection string.
- JWT secret key.
- SMTP configuration (if email functionality is enabled).
- Ollama endpoint and model configuration.

For local development, use .NET User Secrets for sensitive configuration values.

Run the API:

```bash
dotnet run --project backend/TaskFlow.API/TaskFlow.API.csproj
```

### 3. Run the AI Model

Install Ollama and pull the required model:

```bash
ollama pull qwen2.5:7b-instruct
```

Make sure Ollama is running and the backend is configured to connect to its endpoint.

### 4. Run the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
```

Start the Angular development server:

```bash
npx ng serve
```

Open the local development URL displayed in your terminal.

---

## Security

Sensitive configuration values should never be committed to source control.

Use environment variables or .NET User Secrets for:

- JWT signing keys.
- Database credentials.
- SMTP credentials.
- External service credentials.

---

## Project Status

ORQIST is an academic graduation project developed in 2026.

The repository contains the frontend and backend implementations in a unified codebase.

---

## Author

**Hamza Al-Saado**

Software Engineer

GitHub: [@Hamza-Al-Saado](https://github.com/Hamza-Al-Saado)

---

## License

No license has been specified yet. All rights are reserved by the project authors unless a license is added to this repository.
