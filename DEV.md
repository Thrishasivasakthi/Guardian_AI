# How I Built GUARDIAN AI — A Complete Developer Diary

## A Fresher's Journey from Zero to Full-Stack AI Application

---

## Introduction

Hi, I'm a fresher developer — someone who just started their coding journey. A few months ago, I barely knew what an API was. Today, I've built GUARDIAN AI: a full-stack, AI-powered accident prevention and emergency response platform. This is the story of how I went from "Hello World" to integrating LLMs, building real-time systems, and creating production-grade architecture.

The idea came from a personal experience. Someone close to me was in a car accident. By the time anyone realized what happened, critical minutes had passed. The ambulance arrived late. If someone had been notified immediately, the outcome might have been different. That's when I thought: **what if your phone could detect the crash and call for help instantly? What if it could even predict risky driving before the accident happens?**

I wanted to build something that saves lives. Not another to-do app or social media clone — a real application that prevents accidents, detects crashes, coordinates emergency response, and handles insurance claims. The challenge was enormous: combining hardware sensors, artificial intelligence, real-time communication, and complex business logic into one coherent platform. But I was determined to try.

---

## Phase 1: Research & Planning

### "I started by thinking about what kills drivers on the road"

Before writing a single line of code, I spent days researching. I read WHO reports, NHTSA statistics, and academic papers on accident prevention. Here's what I found:

- **1.3 million people die annually** in road crashes
- **94% of accidents are caused by human error** (fatigue, distraction, speeding)
- **Average emergency response time is 15-20 minutes** in rural areas
- **60% of crash victims** don't receive help within the critical first hour

The insight that changed everything: **if we can predict risky behavior BEFORE accidents, we save lives**. Not detecting crashes after they happen — preventing them entirely.

### Technology Choices

I evaluated dozens of technologies:

| Technology | Why I Chose It |
|-----------|---------------|
| ASP.NET Core 8 | Enterprise-grade, fast, excellent documentation |
| React 18 | Most popular frontend, huge community, component-based |
| Groq + Llama 3.3 70B | FREE AI API, 700 tokens/sec, no credit card |
| SQL Server | Enterprise database, LocalDB needs no setup |
| SignalR | Real-time communication built into ASP.NET Core |
| QuestPDF | Free, open-source PDF generation |

---

## Phase 2: Architecture Design

### "I drew this on paper before writing any code"

I sketched the architecture on paper. The key principle: **separation of concerns**. Each piece does one thing well.

```
Controllers → Services → Repositories → Database
   (API)      (Logic)     (Data Access)   (Storage)
```

**Why this matters**: Each layer can be tested independently. I can swap the database without changing the UI. I can replace the AI service without breaking the API.

### Dependency Injection Explained

I struggled with DI at first. The analogy that helped: **imagine ordering at a restaurant**. You don't cook the food yourself (you don't create new instances). You tell the waiter what you want (you declare dependencies). The kitchen (DI container) prepares it and brings it to you.

```csharp
// Without DI (hard to test)
public class RiskService
{
    private readonly GroqAiService _ai = new GroqAiService(); // Tightly coupled!
}

// With DI (easy to test)
public class RiskService
{
    private readonly IAIService _ai;
    public RiskService(IAIService ai) // Injected!
    {
        _ai = ai;
    }
}
```

---

## Phase 3: Database Design

### "I started with the data — what information do I need to store?"

Before building the API, I designed the database schema:

**User** — Who is using the app
- Id, Email, PasswordHash, FirstName, LastName, Phone, Role

**SensorData** — Raw phone sensor readings
- Id, UserId, Timestamp, AccelerometerX/Y/Z, GyroscopeX/Y/Z, Speed, GPS

**RiskScore** — Calculated risk levels
- Id, UserId, Score (0-100), FatigueLevel, DistractionLevel, SpeedRisk

**CrashEvent** — Detected crashes
- Id, UserId, Severity, ImpactForce, Latitude, Longitude, SensorSnapshot

**EmergencyAlert** — SOS notifications
- Id, UserId, CrashEventId, Status, ContactsNotified, AiSummary

**InsuranceReport** — Claim documents
- Id, UserId, CrashEventId, ReportData, PdfUrl, ClaimStatus

**WitnessRecording** — Audio evidence
- Id, UserId, AudioUrl, Transcription, Summary

### Relationships

```
User ─────┬──── SensorData
          ├──── RiskScore
          ├──── CrashEvent ──── EmergencyAlert
          ├──── InsuranceReport
          ├──── EmergencyContact
          └──── WitnessRecording
```

---

## Phase 4: Building the Backend

### Controllers: "Waiters taking orders from the frontend"

Controllers receive HTTP requests and return responses. They're thin — just validation and calling services.

```csharp
[ApiController]
[Route("api/[controller]")]
public class CrashController : ControllerBase
{
    private readonly ICrashService _crashService;

    public CrashController(ICrashService crashService)
    {
        _crashService = crashService;
    }

    [HttpPost("report")]
    public async Task<IActionResult> ReportCrash([FromBody] CrashReportRequest request)
    {
        var userId = GetUserId();
        var result = await _crashService.ReportCrashAsync(userId, request);
        return Ok(ApiResponse<CrashEventResponse>.SuccessResponse(result));
    }
}
```

### Services: "Where the actual logic lives"

Services contain business logic. They're the "brains" of the application.

### Repository Pattern: "Like a library"

Repositories handle data access. The controller doesn't know if data comes from SQL Server, PostgreSQL, or an in-memory list.

```csharp
public class Repository<T> : IRepository<T> where T : class
{
    private readonly ApplicationDbContext _context;
    private readonly DbSet<T> _dbSet;

    public async Task<T?> GetByIdAsync(Guid id) => await _dbSet.FindAsync(id);
    public async Task AddAsync(T entity) { _dbSet.Add(entity); await _context.SaveChangesAsync(); }
    public async Task<IEnumerable<T>> FindAsync(Expression<Func<T, bool>> predicate)
        => await _dbSet.Where(predicate).ToListAsync();
}
```

### JWT Authentication: "Like a movie ticket"

JWT tokens prove who you are. The login endpoint generates a token. Every subsequent request includes it.

```
1. User logs in with email/password
2. Server validates credentials
3. Server generates JWT token (expires in 60 min)
4. Client stores token
5. Client sends token in Authorization header
6. Server validates token on each request
```

### SignalR: "Like a walkie-talkie"

SignalR enables real-time server-to-client communication. When an emergency occurs, the server pushes updates to all connected clients instantly.

```csharp
public class AlertHub : Hub
{
    public async Task SendCrashAlert(CrashEvent crash)
    {
        await Clients.All.SendAsync("ReceiveCrashAlert", crash);
    }
}
```

---

## Phase 5: AI Integration

### "This was the most exciting part — making the app THINK"

I started with OpenAI's API, but it costs money. Then I discovered **Groq** — a free, high-performance LLM API using Llama 3.3 70B.

**Groq Setup**:
- Base URL: `https://api.groq.com/openai/v1` (OpenAI-compatible!)
- Model: `llama-3.3-70b-versatile`
- Speed: 700+ tokens/second
- Cost: $0

### How AI Works in GUARDIAN

The `AiService.cs` makes HTTP requests to the LLM:

```csharp
public async Task<string> GenerateInsuranceReportAsync(string crashData, string driverInfo, string vehicleInfo)
{
    var prompt = $@"Generate a comprehensive insurance report based on:
Crash Data: {crashData}
Driver Information: {driverInfo}

Include: incident description, damage assessment, liability analysis, recommended claim amount.";

    return await CallOpenAiAsync(prompt, "You are an insurance claims AI.");
}

private async Task<string> CallOpenAiAsync(string userMessage, string systemMessage)
{
    var requestBody = new
    {
        model = _configuration["LlmProviders:groq:Model"] ?? "llama-3.3-70b-versatile",
        messages = new[] {
            new { role = "system", content = systemMessage },
            new { role = "user", content = userMessage }
        },
        max_tokens = 4096,
        temperature = 0.3
    };

    var response = await _httpClient.PostAsync("/chat/completions", content);
    // Parse and return the AI's response
}
```

### Fallback Chain

If Groq is rate-limited (429 status), the system automatically falls back:
1. **Groq** (Primary) — Free, fast
2. **Cerebras** (Fallback 1) — Free, 1M tokens/day
3. **Google Gemini** (Fallback 2) — Free, best quality
4. **OpenAI** (Fallback 3) — Paid
5. **Ollama** (Fallback 4) — Local, unlimited

---

## Phase 6: Risk Prediction Algorithm

### "I had to teach the app to predict danger"

The algorithm analyzes six factors, each weighted by importance:

| Factor | Weight | What It Measures | How |
|--------|--------|------------------|-----|
| Speed | 25% | Current speed vs. limit | `speed / speedLimit * 100` |
| Braking | 15% | Hard braking events | Count of deceleration > 0.4g |
| Acceleration | 15% | Rapid acceleration | Count of acceleration > 0.3g |
| Cornering | 15% | Lateral g-forces | Gyroscope Z-axis reading |
| Fatigue | 20% | Time, duration | Hours driving since start |
| Distraction | 10% | Screen interaction | Screen active while moving |

**Scoring formula**:
```
Overall = (Speed × 0.25) + (Braking × 0.15) + (Acceleration × 0.15)
        + (Cornering × 0.15) + (Fatigue × 0.20) + (Distraction × 0.10)
```

**Example**:
```
Speed: 80 (speeding at 120km/h in 80 zone)
Braking: 60 (3 hard braking events)
Acceleration: 40 (moderate)
Cornering: 30 (normal)
Fatigue: 70 (driving for 3 hours at night)
Distraction: 20 (phone not used)

Overall = (80×0.25) + (60×0.15) + (40×0.15) + (30×0.15) + (70×0.20) + (20×0.10)
       = 20 + 9 + 6 + 4.5 + 14 + 2
       = 55.5 → HIGH RISK
```

---

## Phase 7: Crash Detection Algorithm

### "The scariest part — detecting real crashes"

The algorithm uses **sensor fusion** — combining accelerometer and gyroscope data.

**Four Severity Levels**:
| Level | G-Force | Equivalent |
|-------|---------|-----------|
| Minor | 2.5g | Hard bump |
| Moderate | 4g | Collision |
| Severe | 6g | Serious accident |
| Critical | 9g | Life-threatening |

**Detection Logic** (from `crashDetector.ts`):
```typescript
const IMPACT_THRESHOLD_LOW = 2.5 * 9.81;    // 24.5 m/s²
const IMPACT_THRESHOLD_MEDIUM = 4.0 * 9.81;  // 39.2 m/s²
const IMPACT_THRESHOLD_HIGH = 6.0 * 9.81;    // 58.8 m/s²
const IMPACT_THRESHOLD_CRITICAL = 9.0 * 9.81; // 88.3 m/s²

// Sensor fusion: 70% accelerometer + 30% gyroscope
const combinedForce = 0.7 * accelForce + 0.3 * gyroForce;
```

**False Positive Reduction**:
- Phone drops: ~1.5g (below 2.5g threshold) — ignored
- Car door slam: ~2.0g — ignored
- Hard braking: ~1.8g — ignored
- Real crash: 2.5g-9g+ — detected

---

## Phase 8: Frontend (React)

### "Making it look good so people actually want to use it"

I chose a dark theme for the safety aesthetic:
- **Dark blues**: Background (professional, trustworthy)
- **Reds**: Alerts and emergencies (urgency)
- **Greens**: Safe status (calm, reassuring)

**Key Components Built**:

| Component | What It Does |
|-----------|-------------|
| `RiskGauge.tsx` | Animated circular gauge showing risk score 0-100 |
| `Map.tsx` | Leaflet map with live location tracking |
| `SensorPanel.tsx` | Live accelerometer/gyroscope/speed display |
| `AlertBanner.tsx` | Emergency alert notification bar |
| `IncidentCard.tsx` | Crash event summary card |
| `DriverScoreCard.tsx` | Safety score breakdown with charts |
| `ChatBot.tsx` | AI assistant chat interface |
| `Layout.tsx` | Sidebar navigation + header |

**Pages Built**:

| Page | Features |
|------|----------|
| Dashboard | Risk gauge, map, quick stats, incident feed |
| Risk Monitor | Real-time sensors, risk history chart, factors |
| Crash History | Event list, detail view, AI summaries |
| Emergency | SOS button, contacts, active alert status |
| Insurance | Report generation, PDF download, claim status |
| Witness | Audio recording, transcription, AI summary |
| Analytics | Risk trends, incident stats, driver behavior |
| Profile | User info, password change |
| Settings | Thresholds, notifications, privacy |

---

## Phase 9: Mobile App (React Native)

### "The app that travels with the driver"

The mobile app is where the magic happens — sensor access, background monitoring, emergency buttons.

**Key Services Built**:

| Service | What It Does |
|---------|-------------|
| `sensorService.ts` | Access accelerometer, gyroscope, GPS |
| `crashDetector.ts` | On-device crash detection algorithm |
| `riskEngine.ts` | On-device risk scoring (6 factors) |
| `backgroundService.ts` | Continuous monitoring when app is backgrounded |
| `signalr.ts` | Real-time connection to API |

**Background Monitoring**:
```typescript
// Runs every 1 second when app is in background
BackgroundTimer.runBackgroundTimer(() => {
    const sensorData = getLatestSensorReading();
    const riskScore = riskEngine.calculateRiskScore(sensorData);
    const crashResult = crashDetector.processSensorData(sensorData);

    if (crashResult?.detected) {
        triggerEmergency(crashResult);
    }

    if (riskScore.overall > 75) {
        sendRiskWarning(riskScore);
    }
}, 1000);
```

---

## Phase 10: Demo Data & Testing

### "Making it work without real accidents"

I created 30 days of realistic sensor data with a story arc:

**Week 1 (Days 1-7)**: Normal driving
- Risk scores: 10-25
- Speed: 40-80 km/h
- No incidents

**Week 2 (Days 8-14)**: Increasing stress
- Risk scores: 30-50
- Speed: 60-100 km/h
- A few hard braking events

**Week 3 (Days 15-21)**: Risky behavior emerges
- Risk scores: 50-75
- Speed: 80-120 km/h
- Multiple harsh events

**Week 4 (Days 22-28)**: Crash event
- Day 25: Moderate crash (4.2g frontal impact at 65 km/h)
- Day 28: Minor crash (1.8g side impact at 25 km/h)
- Emergency alert triggered and resolved
- Insurance report generated with AI analysis

**Demo User**: Alex Johnson in San Francisco (37.7749°N, 122.4194°W)

---

## Lessons Learned

### Start with the database, not the UI

I made the mistake of building the frontend first. Then I realized I didn't know what data to display. Design the schema first — everything else follows.

### AI is only as good as your prompts

Vague prompts produce vague results. Specific prompts with structured data produce actionable insights. I spent hours refining prompts until the AI output was exactly what insurance companies need.

### Free LLM APIs are production-ready

Groq's free tier handles more traffic than most startups need. The AI features aren't "demo quality" — they're production-ready. 14,400 requests/day is plenty.

### Real-time features make demos impressive

When judges saw the live map updating with emergency alerts in real-time, their eyes lit up. SignalR was the best technology choice.

### Always have a fallback

If the AI API is down, show a graceful error message. Don't let one service failure crash the entire application. The fallback chain saved me multiple times.

---

## What I'd Do Differently

| Improvement | Why |
|------------|-----|
| Twilio for Real SMS | Current system simulates notifications; real SMS would be production-ready |
| Firebase Push Notifications | Real push when app is closed |
| TensorFlow Lite | On-device crash detection for offline capability |
| More Sensors | Barometer, proximity, ambient light, microphone |
| Unit Test Coverage | More tests for edge cases |
| CI/CD Pipeline | Automated testing and deployment |

---

## Advice for Other Beginners

### Start Small

Don't try to build everything at once. I started with just the risk prediction algorithm. Then added crash detection. Then emergency response. Then insurance reports. One feature at a time.

### Use Free APIs

Groq, Cerebras, Google Gemini — all have free tiers. You can build impressive AI applications without spending money. Don't let budget stop you.

### Show Your Work

Demos beat code every time. Judges don't read your source code — they watch your demo. Make it polished, make it work, make it impressive.

### Learn from Failure

My first three attempts at the risk algorithm were wrong. My first crash detection had too many false positives. Each failure taught me something. Don't give up.

### Document Everything

This diary exists because I documented as I went. Future you will thank present you for writing things down.

---

## Final Stats

| Metric | Value |
|--------|-------|
| Total Files | 169+ |
| Lines of Code | 15,000+ |
| AI Features | 7 |
| API Endpoints | 25+ |
| Database Tables | 10 |
| Components (Web) | 8 |
| Pages (Web) | 11 |
| Screens (Mobile) | 10 |
| Cost to Run | $0 (all free APIs) |

---

## How Each File Contributes

### Backend Files

| File | Purpose | Lines |
|------|---------|-------|
| `Program.cs` | App startup, DI, middleware, DB init | 170 |
| `AiService.cs` | Groq LLM integration, all AI prompts | 200+ |
| `RiskService.cs` | 6-factor risk scoring algorithm | 390 |
| `CrashService.cs` | Crash detection, severity classification | 193 |
| `EmergencyService.cs` | Contact notification, SOS handling | 205 |
| `InsuranceService.cs` | Report generation, PDF creation | 191 |
| `WitnessService.cs` | Audio transcription, summarization | ~150 |
| `DashboardService.cs` | Statistics aggregation, analytics | ~200 |
| `ReportPdfGenerator.cs` | QuestPDF professional reports | ~200 |
| `DemoDataSeeder.cs` | 30 days of realistic demo data | ~400 |
| `ApplicationDbContext.cs` | EF Core model configuration | 164 |
| `10 Entity files` | Database table definitions | ~300 total |
| `20+ DTO files` | API request/response models | ~500 total |
| `7 Controller files` | API endpoint handlers | ~400 total |

### Frontend Files

| File | Purpose |
|------|---------|
| `App.tsx` | Router setup with all routes |
| `Dashboard.tsx` | Main dashboard with stats, map, charts |
| `RiskMonitor.tsx` | Real-time risk display with charts |
| `CrashHistory.tsx` | Crash event list and details |
| `Emergency.tsx` | SOS trigger, contacts, history |
| `Insurance.tsx` | Report generation and management |
| `Witness.tsx` | Audio recording and transcription |
| `Analytics.tsx` | Risk trends and statistics |
| `RiskGauge.tsx` | Animated circular risk meter |
| `Map.tsx` | Leaflet map with markers |
| `api.ts` | Axios client with JWT handling |
| `signalr.ts` | Real-time connection manager |

### Mobile Files

| File | Purpose |
|------|---------|
| `crashDetector.ts` | On-device crash detection (325 lines) |
| `riskEngine.ts` | On-device risk scoring (237 lines) |
| `sensorService.ts` | Hardware sensor access |
| `backgroundService.ts` | Background task management |
| `DashboardScreen.tsx` | Main driving screen |
| `EmergencyScreen.tsx` | SOS and contact management |
| `RiskMonitorScreen.tsx` | Live sensor display |
| `WitnessScreen.tsx` | Audio recording interface |

---

## Conclusion

Building GUARDIAN AI taught me that age and experience don't matter — curiosity and determination do. I started as a fresher who barely knew what an API was. Now I've built a full-stack, AI-powered application that could genuinely save lives.

The technology exists. Groq gives us free AI. React Native gives us cross-platform mobile. ASP.NET Core gives us enterprise backend. The only thing missing is someone to put it all together.

**That someone can be you.**

---

*Built with determination by a fresher who refused to believe that experience limits what you can build.*
