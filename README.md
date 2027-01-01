# Sky Pursuit

[**Play Sky Pursuit**](https://sky-pursuit.wildcape16.chatgpt.site/) · [Open with FPS counter](https://sky-pursuit.wildcape16.chatgpt.site/?stats=1)

[Report a bug](https://github.com/PSivaMallikarjun/Sky-Pursuit/issues/new?title=Bug%20-%20) · [Suggest a feature](https://github.com/PSivaMallikarjun/Sky-Pursuit/issues/new?title=Idea%20-%20) · [Contribute code](#contribute)

![Sky Pursuit cover art](sky-hero.webp)

Fly a twin-engine fighter through a canyon, a coastal city, open ocean, storm clouds and a pine forest. Choose **All Levels** for the full route or **Single Level** to practice one environment.

| Mode | Objective |
| --- | --- |
| Dogfight | Steer into range until the target ring turns green. Hold Fire and bank away when warned. Clear three rivals in Canyon and City, then two waves of three in each remaining sector. Hull resets between sectors. |
| Daily Time Trial | Fly through eight gates per sector. Misses add time. Best times are stored locally. |
| Free Flight | Explore at your own speed. All Levels cycles continuously. |

Drag to steer on touch screens. On desktop use WASD or arrows, Q/E to yaw, Shift/Ctrl for throttle, Space to boost, F to fire, C for camera and Escape to pause.

## Functional architecture

```mermaid
flowchart TD
  A[Choose route] --> B[All five levels]
  A --> C[Single environment]
  B --> D[Choose flight mode]
  C --> D
  D --> E[Dogfight]
  D --> F[Daily trial]
  D --> G[Free flight]
  E --> H{Squadron defeated?}
  H -->|Hull lost| R[Results and replay]
  H -->|Yes| I{Another sector selected?}
  F --> J[Record time and penalties]
  J -->|Server build on final results| P[Optionally post sector time]
  J --> I
  I -->|Yes| K[Launch next sector in same mode]
  I -->|No| R
  G --> L[Loop selected route]
```

## Technical architecture

```mermaid
flowchart LR
  UI[index.html and touch controls] --> Loop[boot.js frame loop]
  Loop <--> AI[squad.js targeting and damage]
  Loop <--> Race[course.js gate scoring]
  Loop -->|Optional Post Time| API[Go HTTP server]
  API -->|Eight gate samples| Rust[Rust scorer]
  Rust -->|Validated time| API
  API --> Disk[(Daily top ten on disk)]
  Loop --> Storage[(Browser best times)]
  Loop --> Audio[Web Audio stereo effects and compressor]
  Loop --> Scene[scene.js camera and lighting]
  Loop -->|WebGL unavailable| Canvas[compat.js Canvas 2D]
  Scene --> Jet[aircraft.js geometry and materials]
  Scene --> Terrain[world.js terrain and city]
  Scene --> Effects[fx.js clouds water and particles]
  Jet --> GPU[Three.js WebGL]
  Terrain --> GPU
  Effects --> GPU
```

## Dogfight sequence

```mermaid
sequenceDiagram
  actor Player
  participant UI as Flight menu
  participant Game as Flight loop
  participant AI as Squadron
  participant View as Renderer
  Player->>UI: Choose route, Dogfight and Start Flight
  UI->>Game: Initialize sector
  Game->>AI: Spawn wingmen and rivals
  loop Each active frame
    Player->>Game: Steer, boost or fire
    Game->>AI: Update positions and weapon cooldown
    AI-->>Game: Lock, incoming shots, hull and wave
    Game->>View: Draw aircraft, terrain, effects and HUD
  end
  alt Hull depleted
    Game->>UI: Show loss and replay
  else More sectors selected
    Game->>AI: Start next sector
  else Last wave cleared
    Game->>UI: Show victory
  end
```

## Sound

Starting a flight activates synthesized stereo audio. Engine pitch and rushing air track speed and banking. Boost, lock, cannon bursts, enemy shots, impacts, explosions and trial gates trigger separate effects. Use Sound to mute the full mix.

## Rendering

The WebGL path combines procedural paint, bump and roughness maps with a reflective canopy and detailed exhausts. A moving directional light casts shadow maps over ridged terrain and instanced conifers. The ocean uses 30 wave components and a distorted screen capture for reflections. Objects outside the camera view cannot appear in this reflection. Cloud volumes and boost condensation use ray marching. Explosions combine a fading point light, sparks and smoke sprites. The Canvas fallback has simplified graphics.

## Run locally

Serve the repository root with `python3 -m http.server 8000` and open http://localhost:8000/. The game uses local ES modules and bundled Three.js. This static mode works offline after loading and keeps scores in the browser. Run the optional server below for shared daily times.

## Verification

Run from the repository root with Node.js.

```sh
node tests/audio.cjs
node tests/combat.cjs
node --experimental-vm-modules tests/controls.cjs
node --experimental-vm-modules tests/scene-runtime.cjs
```

The tests simulate combat, UI events and scene creation. They do not compile GPU shaders or measure device performance.

### Device test plan

Physical Android testing is pending. Open the FPS link in Chrome, confirm the renderer label, and record phone model, Android version, browser version and screen resolution. Fly each region for 60 seconds. Record typical and lowest observed FPS, check boost condensation and shadows, and verify fire while steering. Repeat after ten minutes to check thermal slowdown. Test pause, rotation and recovery after switching apps.

Three.js is distributed under the included THREE-LICENSE.

## Contribute

Everyone is welcome to playtest, share ideas or submit changes. You can play without a GitHub account. Sign in to GitHub to participate in issues and pull requests.

- **Playtest** — [Open the FPS build](https://sky-pursuit.wildcape16.chatgpt.site/?stats=1), fly a sector and [share your results](https://github.com/PSivaMallikarjun/Sky-Pursuit/issues/new?title=Playtest%20-%20). Include your device, browser, renderer, sector and frame rate. For sound feedback, mention headphones or speakers and which effects were hard to hear.
- **Report a bug** — [Check existing issues](https://github.com/PSivaMallikarjun/Sky-Pursuit/issues) first. Include steps to reproduce, expected behavior and what happened. Remove personal information from screenshots.
- **Submit a change** — [Fork Sky Pursuit](https://github.com/PSivaMallikarjun/Sky-Pursuit/fork), create a branch and follow [Run locally](#run-locally). Run the [tests](#verification), then [open a pull request](https://github.com/PSivaMallikarjun/Sky-Pursuit/compare) against main. Describe what changed and how you tested it.

## Shared daily trials

The [public game](https://sky-pursuit.wildcape16.chatgpt.site/) runs in static mode. The container serves the same game with **Post Time** enabled after a daily trial. In All Levels, only the final sector can be posted. Posting sends eight timestamps and aircraft coordinates, sector, UTC day and precision setting. There are no pilot accounts.

```sh
docker build -t sky-pursuit .
docker run --rm -p 8080:8080 -v sky-times:/app/data sky-pursuit
```

Open http://localhost:8080/. The server listens on PORT (default 8080). Use a single instance with a writable persistent volume at /app/data. Run `node backend/check.mjs` against a disposable test instance from the repository root. This writes sample scores. Set BASE_URL to change the test target.

```mermaid
sequenceDiagram
  actor Pilot
  participant Game
  participant Go as Go HTTP API
  participant Rust as Rust scoring process
  participant File as Daily JSON file
  Pilot->>Game: Post Time
  Game->>Go: POST /api/trials
  Go->>Rust: Day, sector, precision and gate samples
  Rust->>Rust: Rebuild gates and check movement
  alt Invalid flight
    Rust-->>Go: Reject
    Go-->>Game: 422
  else Valid flight
    Rust-->>Go: Hits and penalized milliseconds
    Go->>File: Save changed top ten by atomic rename
    Go-->>Game: Time, hits and ten fastest distinct times
  end
```

GET /health reports HTTP liveness. The server partitions results by UTC day, sector and precision, replacing the previous day on the first new score. It retains only distinct times. The Rust checks catch impossible gate transitions and recompute penalties, but cannot prove that a person flew the run. For a competitive launch, add authentication, replay verification and per-client rate limiting. Use TLS at the public ingress.


### Leaderboard request limits

The API accepts up to 120 submissions per peer IP per UTC-aligned minute.
Excess requests receive HTTP 429 and a Retry-After header. The limiter keeps
at most 4,096 peer entries per window and rejects new peers when full.
It uses the connection address and ignores forwarded headers. Behind a reverse
proxy, clients share the proxy's limit unless the deployment adds a trusted
edge rate limiter. Limits are per process and reset on restart.

Run backend unit tests with Go 1.24 and Rust 1.85 or newer.

```sh
cd backend
go test -race ./...
rustc --test scorer.rs -o /tmp/sky-scorer-test
/tmp/sky-scorer-test
```
