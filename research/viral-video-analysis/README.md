# Viral Video Reverse Engineering & Intelligence Research

**Workspace:** `D:\SkafAnimationStudio\research\viral-video-analysis\`  
**Source Videos:** `D:\SkafAnimationStudio\references\videos\` (6 vertical `720×1280`, `30 fps` animated shorts, untouched)

---

## Deliverables Index

### Inventory & Methodology
- [VIDEO_INVENTORY.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_INVENTORY.md) — Technical specs (`ffprobe`, `ebur128`, `faster-whisper` WPM, cut counts) and tooling setup notes.
- [extract_all.py](file:///D:/SkafAnimationStudio/research/viral-video-analysis/scripts/extract_all.py) — Reproducible FFmpeg + `faster-whisper` + PIL extraction script.

### Individual Video Analyses (Audio- & Frame-Verified)
1. [VIDEO_01_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_01_ANALYSIS.md) — *An Unstoppable Spear vs an Unbreakable Shield* (`45.10 s`)
2. [VIDEO_02_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_02_ANALYSIS.md) — *How Mine Salting Worked* (`61.15 s`)
3. [VIDEO_03_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_03_ANALYSIS.md) — *How One Cart Stopped an Entire Army* (`66.93 s`)
4. [VIDEO_04_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_04_ANALYSIS.md) — *The Ancient Jar That Warned an Empire* (`64.93 s`)
5. [VIDEO_05_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_05_ANALYSIS.md) — *Why Humans Can't Pick Random Numbers* (`47.19 s`)
6. [VIDEO_06_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VIDEO_06_ANALYSIS.md) — *Why Sailors Carried Storm Oil* (`64.65 s`)

### Cross-Video Synthesis & Studio Bibles
- [CROSS_VIDEO_ANALYSIS.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/CROSS_VIDEO_ANALYSIS.md) — 6-video comparison matrix, shared patterns, divergences, and top techniques.
- [VISUAL_BIBLE.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/VISUAL_BIBLE.md) — Actionable visual standards for 2D-characters-in-3D-worlds.
- [STORYTELLING_BIBLE.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/STORYTELLING_BIBLE.md) — Narrative framework + 4 reusable story structures with original examples.
- [TECHNICAL_PRODUCTION_BLUEPRINT.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/TECHNICAL_PRODUCTION_BLUEPRINT.md) — Code-verified gap analysis of `engine-core`, `engine-2d`, `engine-3d`, and `videos/bridge/`, RTX 3060 / 16GB RAM budgets, and prioritized roadmap.

### Raw Artifacts
- `extracted_frames/video_01..06/` — Hook frames (`0.0–3.0 s`), 1-fps timeline frames, and detected scene cuts (`cuts.json`).
- `contact_sheets/` — Labeled 1-fps timeline contact sheets and cut sheets for all 6 videos.
- `audio_analysis/` — `media_metadata.json`, 16 kHz WAVs, 64 kbps MP3s, word-timestamped `.json` transcripts, and verified `.txt` transcripts.
