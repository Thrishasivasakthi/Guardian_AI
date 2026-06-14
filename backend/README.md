# GuardianAI Backend

AI-Powered Accident Prevention and Emergency Response Platform

## Architecture

```
GuardianAI/
├── GuardianAI.Api/          # Web API controllers, SignalR hubs, middleware
├── GuardianAI.Data/         # EF Core entities, DbContext, repositories
├── GuardianAI.Models/       # DTOs, request/response models
├── GuardianAI.Services/     # Business logic services
├── GuardianAI.Tests/        # Unit tests
├── docker-compose.yml       # Container orchestration
└── Dockerfile               # Multi-stage build
```

## Features

- **Risk Analysis Engine** - Real-time sensor data processing with ML-style scoring
- **Crash Detection** - Impact analysis, severity classification, false positive detection
- **Emergency Response** - Automated contact notification, location sharing, AI summaries
- **Insurance Reports** - Automated report generation, PDF export, claim workflow
- **Witness Recording** - Audio capture, transcription, AI-powered summarization
- **Dashboard Analytics** - Driver scoring, incident history, live tracking
- **AI Integration** - OpenAI/Azure OpenAI for natural language processing
- **Real-time Alerts** - SignalR hubs for instant notifications

## Quick Start

### Using Docker (Recommended)

```bash
docker-compose up -d
```

API available at: `http://localhost:5000/swagger`

### Manual Setup

1. Install .NET 8 SDK
2. Install PostgreSQL and Redis
3. Update connection strings in `appsettings.json`
4. Run migrations:

```bash
dotnet ef migrations add InitialCreate --project GuardianAI.Data --startup-project GuardianAI.Api
dotnet ef database update --project GuardianAI.Data --startup-project GuardianAI.Api
```

5. Run the API:

```bash
dotnet run --project GuardianAI.Api
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/profile` - Get user profile

### Risk Analysis
- `POST /api/risk/sensor-data` - Submit sensor data
- `GET /api/risk/score` - Get current risk score
- `GET /api/risk/history` - Get risk history
- `GET /api/risk/prediction` - Get risk prediction

### Crash Events
- `POST /api/crash/report` - Report crash
- `GET /api/crash/events` - Get crash events
- `GET /api/crash/details/{id}` - Get crash details
- `PUT /api/crash/confirm/{id}` - Confirm/decline crash

### Emergency
- `POST /api/emergency/trigger` - Trigger emergency
- `GET /api/emergency/contacts` - Get contacts
- `POST /api/emergency/contacts` - Add contact
- `PUT /api/emergency/contacts/{id}` - Update contact
- `DELETE /api/emergency/contacts/{id}` - Delete contact
- `PUT /api/emergency/cancel/{id}` - Cancel emergency
- `GET /api/emergency/history` - Get history

### Insurance
- `POST /api/insurance/generate-report` - Generate report
- `GET /api/insurance/reports` - Get reports
- `GET /api/insurance/report/{id}` - Get report
- `GET /api/insurance/report/{id}/pdf` - Download PDF
- `POST /api/insurance/submit-claim` - Submit claim

### Witness
- `POST /api/witness/start-recording` - Start recording
- `POST /api/witness/stop-recording/{id}` - Stop recording
- `GET /api/witness/transcriptions` - Get transcriptions
- `GET /api/witness/summary/{id}` - Get summary
- `GET /api/witness/summaries` - Get all summaries

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard stats
- `GET /api/dashboard/incidents` - Get incident history
- `GET /api/dashboard/driver-score` - Get driver score
- `GET /api/dashboard/live-locations` - Get live locations
- `GET /api/dashboard/analytics` - Get analytics

### SignalR Hub
- `/hubs/alert` - Real-time alerts

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ConnectionStrings__DefaultConnection` | PostgreSQL connection | `Host=localhost;Port=5432;Database=guardian_ai;Username=postgres;Password=postgres` |
| `ConnectionStrings__Redis` | Redis connection | `localhost:6379` |
| `Jwt__Key` | JWT signing key | Must be set |
| `OpenAI__ApiKey` | OpenAI API key | Must be set |

## Risk Engine Algorithm

The risk engine calculates scores based on:

- **Speed Risk (25%)** - Deviation from speed limits
- **Braking Risk (15%)** - Harsh braking detection
- **Acceleration Risk (15%)** - Aggressive acceleration
- **Cornering Risk (15%)** - Sharp turns
- **Fatigue Risk (20%)** - Driving duration and patterns
- **Distraction Risk (10%)** - Screen activity detection

Risk Levels: Low (0-25), Medium (25-50), High (50-75), Critical (75-100)

## Testing

```bash
dotnet test
```

## License

MIT
