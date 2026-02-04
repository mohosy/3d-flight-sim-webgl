# 3D Flight Sim WebGL

![Language](https://img.shields.io/badge/language-JavaScript-f7df1e)
![Rendering](https://img.shields.io/badge/rendering-WebGL-38bdf8)
![License](https://img.shields.io/badge/license-MIT-blue)

A lightweight 3D flight simulator in the browser. It uses a custom flight model, procedural terrain mesh, and chase camera to let you fly across a stylized world with zero build tools.

![Demo](docs/demo.svg)

## Why This Is Cool
- **3D flight model**: pitch, roll, yaw, throttle, and velocity integration.
- **Procedural terrain**: height field generated from analytic noise.
- **Chase camera**: dynamic camera rig synchronized to aircraft attitude.
- **Minimal stack**: plain HTML/CSS/JS with a single WebGL runtime import.

## Controls
- `W/S` pitch
- `A/D` roll
- `Q/E` yaw
- `Shift/Ctrl` throttle up/down
- `Space` autolevel

## Architecture
```mermaid
flowchart LR
  A[Input] --> B[Flight Model]
  B --> C[Aircraft Transform]
  C --> D[Chase Camera]
  C --> E[Renderer]
  F[Procedural Terrain] --> E
```

### Core Modules
- `src/main.js` contains rendering, flight dynamics, and HUD updates.
- `styles.css` provides UI and HUD styling.
- `docs/demo.svg` is the README screenshot.

## How It Works
1. Generate a terrain mesh with sinusoidal noise.
2. Integrate pitch/roll/yaw into the plane transform.
3. Move the plane forward by speed and throttle.
4. Position the camera behind the aircraft each frame.

## Run Locally
Because ES modules are used, serve via a local server:

```bash
python3 -m http.server 8000
```

Then open:
```
http://localhost:8000
```

## Project Structure
```
assets/
docs/
  demo.svg
src/
  main.js
index.html
styles.css
```

## Author
Mo Shirmohammadi
- GitHub: [github.com/mohosy](https://github.com/mohosy)
