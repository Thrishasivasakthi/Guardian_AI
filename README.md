# GUARDIAN AI

## AI-Powered Accident Prevention & Emergency Response Platform

![.NET 8](https://img.shields.io/badge/.NET-8.0-purple)
![React 18](https://img.shields.io/badge/React-18-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![AI-powered](https://img.shields.io/badge/AI-Groq%20LLM-orange)
![License](https://img.shields.io/badge/License-MIT-green)

---

## What It Does

Road accidents are a global crisis. **1.3 million people die every year** in road traffic crashes — that's one death every 24 seconds. The World Health Organization reports that **94% of accidents are caused by human error**: fatigue, distraction, speeding, and reckless driving. These aren't random events; they're predictable and preventable.

**GUARDIAN AI** is an AI-powered platform that prevents accidents before they happen. Using your phone's built-in sensors — accelerometer, gyroscope, GPS, and microphone — combined with advanced machine learning, GUARDIAN analyzes your driving behavior in real-time. It calculates a **Driver Risk Score** from 0 to 100, predicts fatigue and distraction, and warns you *before* you make a dangerous maneuver. Think of it as a co-pilot that never sleeps, never gets distracted, and always has your back.

When prevention fails, GUARDIAN detects crashes instantly using sensor fusion algorithms that analyze g-forces across multiple axes. Within seconds, it automatically notifies emergency contacts, shares your live GPS location, and generates human-readable emergency summaries for first responders. If you're unresponsive, the AI Emergency Assistant takes over, coordinating help while you can't. Every second counts in an emergency — GUARDIAN eliminates the delay between accident and response.

Beyond emergencies, GUARDIAN revolutionizes insurance claims. Using **Groq's Llama 3.3 70B** (completely free, no credit card required), it analyzes sensor logs, audio recordings, and location history to generate professional insurance-ready reports with timestamps, evidence chains, and AI-generated summaries. No more arguing with insurance companies. No more lost evidence. Just clear, AI-verified documentation that protects your interests. GUARDIAN doesn't just save lives — it saves time, money, and stress.

---

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌──────────────────┐
│  React Web App  │    │ React Native    │    │   ASP.NET Core   │
│   (Vite + MUI)  │    │  Mobile App     │    │   Web API        │
└────────┬────────┘    └────────┬────────┘    └────────┬─────────┘
         │                      │                      │
         └──────────────────────┼──────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    │    SignalR Hub        │
                    │   (Real-time)         │
                    └───────────┬───────────┘
                                │
              ┌─────────────────┼─────────────────┐
              │                 │                   │
     ┌────────┴──┐    ┌────────┴──┐     ┌────────┴──┐
     │ SQL Server│    │  Groq LLM │     │  In-Memory │
     │  Database │    │ (Free AI) │     │   Cache    │
     └───────────┘    └───────────┘     └───────────┘
```

---

## Core Features

### 1. Real-Time Risk Prediction

GUARDIAN continuously monitors your driving behavior using six critical factors:

- **Speed Analysis** (25% weight): Tracks current speed against road-type limits
- **Hard Braking Detection** (15%): Identifies sudden deceleration (>0.4g force)
- **Rapid Acceleration** (15%): Detects aggressive acceleration patterns
- **Cornering Force** (15%): Measures lateral g-forces during turns
- **Fatigue Indicators** (20%): Analyzes time of day, driving duration, micro-sleep patterns
- **Distraction Detection** (10%): Monitors screen interaction while driving

Each factor scored 0-100. Composite **Driver Risk Score** updates every second. Risk thresholds: Low (<25), Medium (25-50), High (50-75), Critical (>75).

### 2. AI Crash Detection

Sensor fusion with 4-tier severity classification:

| Severity | G-Force | Description |
|----------|---------|-------------|
| Minor | 2.5g | Hard bump, parking lot incident |
| Moderate | 4g | Collision, airbag deployment threshold |
| Severe | 6g | Serious accident, structural damage |
| Critical | 9g | Life-threatening, immediate response |

Detection: Accelerometer (70%) + Gyroscope (30%) fusion. Post-impact inactivity detection escalates severity.

### 3. AI Emergency Assistant

- Auto-notifies emergency contacts when driver is unresponsive
- Shares live GPS location via SignalR real-time
- Generates human-readable emergency summaries via LLM
- Escalation protocol: if no response in 60 seconds, escalates to emergency services

### 4. Insurance Claim Assistant

- Generates professional PDF reports using QuestPDF
- Includes sensor data, GPS logs, AI analysis, timestamps
- Claim status tracking: Draft → Submitted → Under Review → Approved

### 5. AI Witness Mode

- Captures emergency audio recordings
- Transcribes via speech-to-text
- Summarizes conversations via LLM
- Identifies key information: names, phone numbers, insurance details

### 6. Emergency Dashboard

- Live map tracking with Leaflet + OpenStreetMap
- Incident history and analytics
- Risk trend charts (Recharts)
- Driver safety scores with breakdown

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 18, TypeScript, Material UI, Vite | Modern, type-safe, beautiful UI |
| Mobile | React Native, React Navigation | Cross-platform iOS + Android |
| Backend | ASP.NET Core 8, C# | High performance, enterprise-grade |
| Database | SQL Server (LocalDB) | Reliable, comes with Visual Studio |
| Real-time | SignalR | Microsoft's real-time communication |
| AI/LLM | Groq + Llama 3.3 70B | FREE, 700+ tokens/sec, no credit card |
| Auth | JWT + BCrypt | Industry standard security |
| PDF | QuestPDF | Free, open-source PDF generation |
| Maps | Leaflet + OpenStreetMap | Free, no API key needed |
| Charts | Recharts | Beautiful React charts |

---

## Quick Start

### Prerequisites

- **.NET 8 SDK** — [dotnet.microsoft.com/download](https://dotnet.microsoft.com/download/dotnet/8.0)
- **Node.js 20+** — [nodejs.org](https://nodejs.org/)
- **Git** — [git-scm.com](https://git-scm.com/)
- **SQL Server LocalDB** — Comes with Visual Studio, or install separately

### Step 1: Clone

```bash
git clone https://github.com/your-username/GuardianAI.git
cd GuardianAI
```

### Step 2: Get FREE Groq API Key

1. Go to [console.groq.com](https://console.groq.com/)
2. Sign up (no credit card required!)
3. Create API key
4. Copy the key

### Step 3: Configure API Key

Open `backend/GuardianAI.Api/appsettings.json` and replace the Groq API key:

```json
"ApiKey": "gsk_your_actual_key_here"
```

### Step 4: Run

```bash
# Terminal 1 - Backend
dotnet run --project backend/GuardianAI.Api

# Terminal 2 - Frontend (optional)
cd web && npm install && npm run dev
```

### Step 5: Open Browser

- **Swagger UI**: http://localhost:5000/swagger
- **Web Dashboard**: http://localhost:5173

### Step 6: Login

- **Email**: demo@guardianai.com
- **Password**: Demo123!

30 days of realistic driving data pre-loaded.

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (returns JWT) |
| POST | `/api/auth/refresh` | Refresh token |
| GET | `/api/auth/profile` | Get user profile |

### Risk
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/risk/sensor-data` | Submit sensor readings |
| GET | `/api/risk/score` | Get current risk score |
| GET | `/api/risk/history` | Risk history (24h) |
| GET | `/api/risk/prediction` | AI risk prediction |

### Crash
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/crash/report` | Report crash event |
| GET | `/api/crash/events` | List crash events |
| GET | `/api/crash/{id}` | Crash details |
| POST | `/api/crash/{id}/confirm` | Confirm/false positive |

### Emergency
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/emergency/trigger` | Trigger SOS |
| GET | `/api/emergency/contacts` | List contacts |
| POST | `/api/emergency/contacts` | Add contact |
| POST | `/api/emergency/cancel` | Cancel emergency |

### Insurance
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/insurance/generate-report` | Generate AI report |
| GET | `/api/insurance/reports` | List reports |
| GET | `/api/insurance/{id}/pdf` | Download PDF |
| POST | `/api/insurance/{id}/claim` | Submit claim |

### Witness
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/witness/start` | Start recording |
| POST | `/api/witness/stop` | Stop recording |
| GET | `/api/witness/transcriptions` | List transcriptions |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Dashboard statistics |
| GET | `/api/dashboard/incidents` | Incident history |
| GET | `/api/dashboard/driver-score` | Driver safety score |
| GET | `/api/dashboard/analytics` | Risk analytics |

### Simulator
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/simulator/start` | Start sensor simulation |
| POST | `/api/simulator/stop` | Stop simulation |
| GET | `/api/simulator/status` | Simulator status |

---

## AI Integration

### Groq LLM (Free, Primary)

- **Base URL**: `https://api.groq.com/openai/v1`
- **Model**: `llama-3.3-70b-versatile`
- **Speed**: 700+ tokens/second
- **Cost**: $0 (14,400 requests/day free)
- **No credit card required**

### Fallback Chain

If Groq is rate-limited (429), automatically falls back:
1. **Groq** (Primary)
2. **Cerebras** (1M tokens/day free)
3. **Google Gemini** (1,500 req/day free)
4. **OpenAI** (Paid)
5. **Ollama** (Local, unlimited)

### AI Prompts Used

**Insurance Report Generation**: Analyzes crash sensor data, generates damage assessment, liability analysis, and claim estimate.

**Emergency Message**: Creates urgent, clear messages for emergency contacts with location and severity.

**Incident Timeline**: Reconstructs chronological event sequence from sensor data.

**Driver Behavior Analysis**: Identifies patterns in speed, braking, and acceleration.

---

## Project Structure

```
GuardianAI/
├── backend/
│   ├── GuardianAI.Api/              # API layer
│   │   ├── Controllers/             # 7 API controllers
│   │   ├── Hubs/SignalR.cs          # Real-time hub
│   │   ├── Middleware/              # Exception handling
│   │   ├── Program.cs               # App startup + DI
│   │   └── appsettings.json         # Config (API keys here)
│   │
│   ├── GuardianAI.Data/             # Data layer
│   │   ├── Context/                 # EF Core DbContext
│   │   ├── Entities/                # 10 entity models
│   │   └── Repositories/            # Repository pattern
│   │
│   ├── GuardianAI.Models/           # DTOs (20+ files)
│   │   ├── Auth/                    # Login, Register, JWT
│   │   ├── Risk/                    # Sensor data, risk scores
│   │   ├── Crash/                   # Crash events, severity
│   │   ├── Emergency/               # Alerts, contacts
│   │   ├── Insurance/               # Reports, claims
│   │   ├── Witness/                 # Recordings, transcriptions
│   │   └── Dashboard/               # Stats, analytics
│   │
│   ├── GuardianAI.Services/         # Business logic
│   │   ├── AI/AiService.cs          # Groq LLM integration
│   │   ├── Auth/AuthService.cs      # JWT authentication
│   │   ├── Risk/RiskService.cs      # Risk prediction engine
│   │   ├── Crash/CrashService.cs    # Crash detection
│   │   ├── Emergency/               # Emergency coordination
│   │   ├── Insurance/               # Report generation
│   │   ├── Witness/                 # Audio transcription
│   │   ├── Dashboard/               # Analytics aggregation
│   │   ├── PDF/ReportPdfGenerator.cs # QuestPDF reports
│   │   └── Seed/DemoDataSeeder.cs   # 30-day demo data
│   │
│   └── GuardianAI.Tests/            # Unit tests (xUnit)
│
├── web/                             # React frontend
│   └── src/
│       ├── pages/                   # 11 page views
│       ├── components/              # 8 reusable components
│       ├── services/                # API + SignalR
│       ├── hooks/                   # Sensor, risk, emergency
│       └── context/                 # Auth, alerts
│
├── mobile/                          # React Native app
│   └── src/
│       ├── screens/                 # 10 screen views
│       ├── components/              # Native components
│       ├── services/                # Crash detector, risk engine
│       └── hooks/                   # Sensors, GPS
│
├── docker-compose.yml               # Docker orchestration
├── .env.example                     # Environment template
├── setup.bat / setup.sh             # One-click setup
└── README.md                        # This file
```

---

## What Makes This Stand Out

| Feature | Why It Matters |
|---------|---------------|
| **FREE AI** | Groq Llama 3.3 70B at $0 cost — no credit card |
| **Real Algorithms** | Sensor fusion, weighted risk scoring, g-force thresholds |
| **Full Stack** | Web + Mobile + API + Database — complete system |
| **Production Architecture** | DI, repository pattern, clean separation of concerns |
| **Real PDF Generation** | QuestPDF — professional insurance documents |
| **Emergency Coordination** | Actual contact notification, GPS sharing, escalation |
| **Demo Ready** | 30 days of seeded data with coherent narrative |

---

## License

MIT — Free to use, modify, and distribute.
