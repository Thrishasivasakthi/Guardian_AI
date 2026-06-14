using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.AI;

public class LlmProviderConfig
{
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int MaxTokens { get; set; } = 4096;
}

public class AiService : IAiService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AiService> _logger;
    private readonly Dictionary<string, LlmProviderConfig> _providers;
    private readonly string _primaryProvider;
    private readonly string[] _fallbackOrder;
    private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(2);
    private const int MaxRetries = 2;

    public AiService(HttpClient httpClient, IConfiguration configuration, ILogger<AiService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;

        _primaryProvider = configuration["LlmProvider"] ?? "groq";
        _providers = new Dictionary<string, LlmProviderConfig>(StringComparer.OrdinalIgnoreCase);

        var providersSection = configuration.GetSection("LlmProviders");
        foreach (var child in providersSection.GetChildren())
        {
            var name = child.Key;
            var config = new LlmProviderConfig
            {
                BaseUrl = child["BaseUrl"] ?? string.Empty,
                ApiKey = child["ApiKey"] ?? string.Empty,
                Model = child["Model"] ?? "gpt-4o",
                MaxTokens = int.TryParse(child["MaxTokens"], out var mt) ? mt : 4096
            };
            _providers[name] = config;
        }

        _fallbackOrder = new[]
        {
            "groq", "cerebras", "gemini", "ollama", "openai"
        };
    }

    public async Task<string> GenerateIncidentSummaryAsync(string sensorData, string location, DateTime timestamp)
    {
        var prompt = $@"Analyze the following sensor data from a driving incident and provide a concise summary:
Location: {location}
Time: {timestamp:yyyy-MM-dd HH:mm:ss UTC}
Sensor Data: {sensorData}

Provide a professional incident summary suitable for insurance and emergency purposes. Include:
1. What happened
2. Severity assessment
3. Key contributing factors
4. Immediate safety recommendations";

        return await CallWithFallbackAsync(prompt, "You are an accident analysis AI assistant. Provide factual, concise summaries.");
    }

    public async Task<string> GenerateEmergencyMessageAsync(string userName, string location, string severity)
    {
        var prompt = $@"Generate a concise emergency alert message for:
Driver: {userName}
Location: {location}
Severity: {severity}

The message should be:
1. Clear and urgent
2. Include the location
3. Request appropriate emergency response
4. Be professional and calm";

        return await CallWithFallbackAsync(prompt, "You are an emergency dispatch AI. Generate clear, concise emergency messages.");
    }

    public async Task<string> GenerateAccidentTimelineAsync(List<string> events)
    {
        var eventsText = string.Join("\n", events.Select((e, i) => $"{i + 1}. {e}"));
        var prompt = $@"Create a detailed chronological timeline from these accident events:
{eventsText}

Format the timeline professionally with:
1. Timestamp for each event
2. Description of what happened
3. Impact assessment
4. Chain of causation analysis";

        return await CallWithFallbackAsync(prompt, "You are an accident reconstruction expert. Create precise timelines.");
    }

    public async Task<string> GenerateInsuranceReportAsync(string crashData, string driverInfo, string vehicleInfo)
    {
        var prompt = $@"Generate a comprehensive insurance report based on:
Crash Data: {crashData}
Driver Information: {driverInfo}
Vehicle Information: {vehicleInfo}

Include:
1. Incident description
2. Damage assessment
3. Liability analysis
4. Recommended claim amount
5. Supporting evidence summary";

        return await CallWithFallbackAsync(prompt, "You are an insurance claims AI. Generate professional insurance reports.");
    }

    public async Task<string> AnalyzeDriverBehaviorAsync(List<string> sensorHistory)
    {
        var historyText = string.Join("\n", sensorHistory.TakeLast(50));
        var prompt = $@"Analyze the following driving behavior data and provide insights:
{historyText}

Analyze:
1. Speed patterns and compliance
2. Braking behavior (smooth vs harsh)
3. Acceleration patterns
4. Cornering behavior
5. Fatigue indicators
6. Distraction indicators
7. Overall safety rating
8. Specific recommendations for improvement";

        return await CallWithFallbackAsync(prompt, "You are a driving behavior analyst AI. Provide actionable safety insights.");
    }

    public async Task<string> GenerateRiskPredictionAsync(string currentData, string historicalPatterns)
    {
        var prompt = $@"Based on current driving data and historical patterns, predict risk factors:
Current Data: {currentData}
Historical Patterns: {historicalPatterns}

Provide:
1. Fatigue probability (0-100%)
2. Distraction probability (0-100%)
3. Crash probability (0-100%)
4. Key risk factors
5. Predicted time to unsafe conditions
6. Preventive recommendations";

        return await CallWithFallbackAsync(prompt, "You are a predictive safety AI. Provide accurate risk assessments.");
    }

    public async Task<string> TranscribeAudioAsync(byte[] audioData)
    {
        try
        {
            var providerName = _primaryProvider;
            if (!_providers.TryGetValue(providerName, out var provider))
            {
                _logger.LogWarning("Primary provider {Provider} not configured, using openai", providerName);
                providerName = "openai";
                _providers.TryGetValue(providerName, out provider!);
            }

            using var client = CreateHttpClient(provider);

            var content = new MultipartFormDataContent();
            var audioContent = new ByteArrayContent(audioData);
            audioContent.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("audio/wav");
            content.Add(audioContent, "file", "audio.wav");
            content.Add(new StringContent("whisper-1"), "model");

            var response = await client.PostAsync($"{provider.BaseUrl}/audio/transcriptions", content);
            response.EnsureSuccessStatusCode();

            var result = await response.Content.ReadAsStringAsync();
            var json = JsonSerializer.Deserialize<JsonElement>(result);
            return json.GetProperty("text").GetString() ?? string.Empty;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error transcribing audio");
            return "[Transcription unavailable - audio processing error]";
        }
    }

    public async Task<string> GenerateWitnessSummaryAsync(string transcription)
    {
        var prompt = $@"Create a concise witness summary from this transcription:
{transcription}

Provide:
1. Key facts observed
2. Sequence of events
3. Notable details
4. Potential evidence value
5. Credibility assessment";

        return await CallWithFallbackAsync(prompt, "You are a legal witness summary AI. Create factual, objective summaries.");
    }

    private async Task<string> CallWithFallbackAsync(string userMessage, string systemMessage)
    {
        var orderedProviders = new List<string> { _primaryProvider };
        foreach (var fallback in _fallbackOrder)
        {
            if (!string.Equals(fallback, _primaryProvider, StringComparison.OrdinalIgnoreCase))
                orderedProviders.Add(fallback);
        }

        foreach (var providerName in orderedProviders)
        {
            if (!_providers.TryGetValue(providerName, out var provider))
                continue;

            try
            {
                var result = await CallProviderWithRetryAsync(provider, providerName, userMessage, systemMessage);
                return result;
            }
            catch (HttpRequestException ex) when (ex.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
            {
                _logger.LogWarning("Rate limited by {Provider}, trying next provider", providerName);
                continue;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calling {Provider} API, trying next provider", providerName);
                continue;
            }
        }

        _logger.LogError("All LLM providers failed");
        return "AI service temporarily unavailable. All providers are rate limited or unreachable. Please try again later.";
    }

    private async Task<string> CallProviderWithRetryAsync(
        LlmProviderConfig provider, string providerName, string userMessage, string systemMessage)
    {
        for (int attempt = 0; attempt <= MaxRetries; attempt++)
        {
            try
            {
                using var client = CreateHttpClient(provider);

                var requestBody = new
                {
                    model = provider.Model,
                    messages = new[]
                    {
                        new { role = "system", content = systemMessage },
                        new { role = "user", content = userMessage }
                    },
                    max_tokens = provider.MaxTokens,
                    temperature = 0.3
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await client.PostAsync($"{provider.BaseUrl}/chat/completions", content);

                if (response.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
                {
                    _logger.LogWarning("Rate limited by {Provider} (attempt {Attempt})", providerName, attempt + 1);
                    throw new HttpRequestException("Rate limited", null, System.Net.HttpStatusCode.TooManyRequests);
                }

                response.EnsureSuccessStatusCode();

                var responseJson = await response.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<JsonElement>(responseJson);

                return result.GetProperty("choices")[0]
                             .GetProperty("message")
                             .GetProperty("content")
                             .GetString() ?? "Unable to generate response";
            }
            catch (HttpRequestException ex) when (ex.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
            {
                throw;
            }
            catch (Exception ex) when (attempt < MaxRetries)
            {
                _logger.LogWarning(ex, "Attempt {Attempt} failed for {Provider}, retrying", attempt + 1, providerName);
                await Task.Delay(RetryDelay * (attempt + 1));
            }
        }

        throw new Exception($"All retries exhausted for {providerName}");
    }

    private HttpClient CreateHttpClient(LlmProviderConfig provider)
    {
        var client = new HttpClient { BaseAddress = new Uri(provider.BaseUrl) };
        client.DefaultRequestHeaders.Add("Authorization", $"Bearer {provider.ApiKey}");
        client.Timeout = TimeSpan.FromSeconds(90);
        return client;
    }
}
