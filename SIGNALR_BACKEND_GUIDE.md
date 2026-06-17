# Quickcrate — SignalR Tracking Hub: Backend Implementation Guide

This document contains everything needed to implement the SignalR hub in your existing .NET backend.
The mobile app is already wired up and expects **exactly** the contracts described here.

---

## Why You Are Getting the 404 Error

```
Error: Failed to complete negotiation with the server:
Status code '404' Either this is not a SignalR endpoint
or there is a proxy blocking the connection.
```

The mobile app tries to connect to `http://127.0.0.1:5231/hubs/tracking`.
Your .NET backend does not yet have that route mapped. Once you add the hub and register it at `/hubs/tracking`, the error disappears.

---

## 1. NuGet Package Required

In your .NET project, add **one** package:

```bash
dotnet add package Microsoft.AspNetCore.SignalR.Core
```

> SignalR is included in the ASP.NET Core shared framework from .NET 6+.
> If you are already on .NET 6/7/8 you may not need to install anything extra — just register it.

---

## 2. DTOs (Data Transfer Objects)

Create `Hubs/TrackingDtos.cs` in your backend:

```csharp
namespace YourApp.Hubs;

/// <summary>
/// Sent from the driver's phone to the REST endpoint,
/// then broadcast to merchant viewers via SignalR.
/// </summary>
public class DriverLocationUpdate
{
    public string  LoadId    { get; set; } = string.Empty;
    public string  DriverId  { get; set; } = string.Empty;
    public double  Latitude  { get; set; }
    public double  Longitude { get; set; }
    public double  Heading   { get; set; }
    public double  SpeedKmh  { get; set; }
    public string  Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
}

/// <summary>
/// Broadcast whenever a load's status changes (InTransit, Delivered, etc.)
/// </summary>
public class LoadStatusUpdate
{
    public string LoadId    { get; set; } = string.Empty;
    public string Status    { get; set; } = string.Empty;
    public string Message   { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
}

/// <summary>
/// Payload POSTed by the driver app to /driver/loads/{loadId}/location
/// </summary>
public class DriverLocationPayload
{
    public double Latitude  { get; set; }
    public double Longitude { get; set; }
    public double Heading   { get; set; }
    public double SpeedKmh  { get; set; }
}
```

---

## 3. The TrackingHub Class

Create `Hubs/TrackingHub.cs`:

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace YourApp.Hubs;

[Authorize]   // requires a valid JWT — matches the mobile client's accessTokenFactory
public class TrackingHub : Hub
{
    private readonly ILogger<TrackingHub> _logger;

    public TrackingHub(ILogger<TrackingHub> logger)
    {
        _logger = logger;
    }

    // ── Called by the MERCHANT app when it opens the TrackLoad screen ──────

    /// <summary>
    /// Adds this connection to the SignalR group for the given load.
    /// The mobile client calls: connection.invoke("JoinLoadRoom", loadId)
    /// </summary>
    public async Task JoinLoadRoom(string loadId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(loadId));
        _logger.LogInformation(
            "Connection {cid} joined load room {loadId}",
            Context.ConnectionId, loadId);
    }

    // ── Called by the MERCHANT app when it leaves the TrackLoad screen ─────

    /// <summary>
    /// Removes this connection from the load group.
    /// The mobile client calls: connection.invoke("LeaveLoadRoom", loadId)
    /// </summary>
    public async Task LeaveLoadRoom(string loadId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(loadId));
        _logger.LogInformation(
            "Connection {cid} left load room {loadId}",
            Context.ConnectionId, loadId);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    private static string GroupName(string loadId) => $"load-{loadId}";
}
```

---

## 4. The REST Endpoint That Triggers Location Broadcasts

The **driver app** posts GPS coordinates every ~4 seconds to:

```
POST /driver/loads/{loadId}/location
Authorization: Bearer <driver_jwt>
Content-Type: application/json

{
  "latitude": -1.2921,
  "longitude": 36.8219,
  "heading": 145.0,
  "speedKmh": 62.5
}
```

Add this to your existing driver controller (e.g. `Controllers/DriverController.cs`):

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using YourApp.Hubs;

namespace YourApp.Controllers;

[ApiController]
[Route("driver")]
[Authorize(Roles = "Driver")]
public partial class DriverController : ControllerBase
{
    private readonly IHubContext<TrackingHub> _trackingHub;

    // Add IHubContext to your existing constructor:
    // public DriverController(..., IHubContext<TrackingHub> trackingHub)
    // {
    //     ...
    //     _trackingHub = trackingHub;
    // }

    /// <summary>
    /// Receives a GPS ping from the driver and fans it out to all
    /// merchant viewers watching that load via SignalR.
    /// Mobile client: driverService.updateLoadLocation(loadId, payload)
    /// </summary>
    [HttpPost("loads/{loadId}/location")]
    public async Task<IActionResult> UpdateLoadLocation(
        string loadId,
        [FromBody] DriverLocationPayload payload)
    {
        // Get the driver's ID from the JWT claims
        var driverId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                    ?? User.FindFirst("sub")?.Value
                    ?? "unknown";

        var update = new DriverLocationUpdate
        {
            LoadId    = loadId,
            DriverId  = driverId,
            Latitude  = payload.Latitude,
            Longitude = payload.Longitude,
            Heading   = payload.Heading,
            SpeedKmh  = payload.SpeedKmh,
            Timestamp = DateTime.UtcNow.ToString("o"),
        };

        // Broadcast to everyone watching this load  ← "LocationUpdated" MUST
        // match the EV_LOCATION constant in trackingHub.ts
        await _trackingHub.Clients
            .Group($"load-{loadId}")
            .SendAsync("LocationUpdated", update);

        return Ok();
    }
}
```

---

## 5. Broadcast Status Changes

Whenever a load's status changes anywhere in your service layer, broadcast to the group:

```csharp
// Inject IHubContext<TrackingHub> wherever you change load status

await _trackingHub.Clients
    .Group($"load-{loadId}")
    .SendAsync("LoadStatusUpdated", new LoadStatusUpdate
    {
        LoadId    = loadId,
        Status    = "InTransit",   // use your actual status enum/string
        Message   = "Driver has started the trip.",
        Timestamp = DateTime.UtcNow.ToString("o"),
    });
```

Event names **must be exact** (case-sensitive):
| Backend `.SendAsync(name, ...)` | Mobile `connection.on(name, cb)` |
|---|---|
| `"LocationUpdated"` | `EV_LOCATION = 'LocationUpdated'` |
| `"LoadStatusUpdated"` | `EV_STATUS = 'LoadStatusUpdated'` |

---

## 6. Register Everything in Program.cs

```csharp
using YourApp.Hubs;

var builder = WebApplication.CreateBuilder(args);

// ── Add SignalR ─────────────────────────────────────────────
builder.Services.AddSignalR();

// ── Your existing JWT auth setup (must come before MapHub) ──
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // IMPORTANT: SignalR sends the token as a query string param
        // when using WebSockets. Add this so your hub can authenticate.
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) &&
                    path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };

        // ... rest of your ValidateParameters ...
    });

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// ── Map the hub at exactly this path ───────────────────────
// This is what the mobile app connects to:
// http://127.0.0.1:5231/hubs/tracking
app.MapHub<TrackingHub>("/hubs/tracking");

app.Run();
```

---

## 7. CORS (Required for the Emulator Connection)

Add CORS to allow the emulator to connect. The emulator uses `127.0.0.1` which is forwarded via `adb reverse tcp:5231 tcp:5231`:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactNative", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5231",
                "http://127.0.0.1:5231",
                "null"            // React Native WebSocket origin
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();   // required for SignalR
    });
});

// In the pipeline, BEFORE UseAuthentication:
app.UseCors("ReactNative");
```

---

## 8. Verification Checklist

Before testing, confirm all of these:

- [ ] `app.MapHub<TrackingHub>("/hubs/tracking")` is present in `Program.cs`
- [ ] `app.UseCors(...)` is called **before** `app.UseAuthentication()`
- [ ] The hub is decorated with `[Authorize]`
- [ ] `OnMessageReceived` JWT event is configured to read `access_token` from query string
- [ ] The driver controller has `POST /driver/loads/{loadId}/location` returning `200 OK`
- [ ] The backend is running on port `5231`
- [ ] `adb reverse tcp:5231 tcp:5231` is run after the emulator boots

---

## 9. Quick Test (Without the Mobile App)

Use the SignalR JavaScript client in a browser console to verify the hub is up:

```javascript
const signalR = await import('https://cdn.jsdelivr.net/npm/@microsoft/signalr@8/dist/browser/signalr.min.js');

const conn = new signalR.HubConnectionBuilder()
  .withUrl("http://localhost:5231/hubs/tracking", {
    accessTokenFactory: () => "YOUR_JWT_TOKEN_HERE"
  })
  .build();

conn.on("LocationUpdated", data => console.log("Location:", data));
conn.on("LoadStatusUpdated", data => console.log("Status:", data));

await conn.start();
console.log("Connected! State:", conn.state);

await conn.invoke("JoinLoadRoom", "your-load-id-here");
console.log("Joined room");
```

If you see `Connected! State: Connected` — the backend is correctly set up and the 404 error in the mobile app will be gone.
