# Skaf Animation Studio

Multi-channel animation studio built on Remotion, React Three Fiber, Three.js, and Python audio/QA tooling.

## Directory Structure

```text
SkafAnimationStudio/
├── upstream/                  # Original cloned repository (untouched)
├── apps/
│   └── renderer/              # Working Remotion application (src, public, scripts, configs)
├── examples/
│   └── bridge-short/          # Original Bridge Short reference script, voice, and audio mix
├── channels/
│   ├── bob-explains/          # Bob Explains channel projects & assets
│   ├── peter-verse/           # Peter Verse channel projects & assets
│   └── _template/             # Starter template for new channels
├── packages/                  # Future shared engine modules
│   ├── engine-core/
│   ├── engine-2d/
│   ├── engine-3d/
│   ├── engine-audio/
│   └── engine-qa/
├── assets/
│   └── shared/                # Shared assets across channels
├── tools/                     # Project-wide Python QA and helper scripts
├── renders/                   # Final rendered videos, stills, and QA reports
├── .temp/                     # Temporary render and Remotion bundle cache (D: drive)
└── .venv/                     # Python virtual environment
```

## Quick Start

### Remotion Renderer (`apps/renderer`)

```powershell
cd D:\SkafAnimationStudio\apps\renderer
npm run typecheck
npm run studio
npm run stills -- ../../renders/bridge/still_ 60,350 0.5
npm run render:test -- ../../renders/bridge/test_3s.mp4 0 89 0.5
```

### Python Tools & Audio

```powershell
# Run shot metadata & QA from repo root
D:\SkafAnimationStudio\.venv\Scripts\python.exe tools/bridge_shots.py
D:\SkafAnimationStudio\.venv\Scripts\python.exe tools/short_qa.py renders/bridge/final_3s.mp4 renders/bridge/qa renders/bridge/shots.json

# Run Bridge Short audio mix
Push-Location D:\SkafAnimationStudio\examples\bridge-short\audio
D:\SkafAnimationStudio\.venv\Scripts\python.exe mix.py
Pop-Location
```
