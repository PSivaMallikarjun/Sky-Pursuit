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

Serve the repository root with `python3 -m http.server 8000` and open http://localhost:8000/. The game uses local ES modules and bundled Three.js. No backend or build step is required.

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
