# Viral Video Reference Inventory

**Research Workspace:** `D:\SkafAnimationStudio\research\viral-video-analysis\`  
**Source Folder:** `D:\SkafAnimationStudio\references\videos\` (untouched originals)  
**Inspection Date:** 2026-11-25

---

## 1. Environment & Tooling Summary

| Tool / Component | Version / Configuration | Notes |
| :--- | :--- | :--- |
| **FFmpeg / FFprobe** | `2026-01-29-git-c898ddb8fe-full_build-www.gyan.dev` | Accessible on `PATH` (`C:\ffmpeg\bin\ffmpeg.exe`) |
| **Python** | `3.11.9` (`D:\SkafAnimationStudio\.venv\Scripts\python.exe`) | Isolated root `.venv`; system Python untouched |
| **faster-whisper** | `1.2.1` (`ctranslate2 4.9.1`, `av 18.1.1`) | Installed into `.venv` |
| **Whisper Model** | `Systran/faster-whisper-small` (`word_timestamps=True`) | Auto-detected `language=en` on all 6 videos |
| **CUDA Acceleration Test** | RTX 3060 12GB (driver `617.42`) | `WhisperModel("small", device="cuda", compute_type="float16")` initialized in `2.03 s`, but failed at inference with `RuntimeError: Library cublas64_12.dll is not found or cannot be loaded`; automatically fell back to `device="cpu", compute_type="int8"` |

---

## 2. Reference Video Technical Table

All six videos share identical delivery specifications: **720×1280** (`9:16` vertical), **30.00 fps**, **H.264 (`yuv420p`)**, and **AAC 44.1 kHz stereo (~128 kbps)**.

| ID | Filename | Duration | Size | Resolution / AR | FPS | Video Bitrate | Audio | Loudness (LUFS / LRA) | Scene Cuts (`>0.25`) | Avg Shot Len | Words / WPM |
| :--- | :--- | ---: | ---: | :---: | ---: | ---: | :---: | :---: | ---: | ---: | :---: |
| **video_01** | `An Unstoppable Spear vs an Unbreakable Shield.mp4` | 45.10 s | 6.73 MB | 720×1280 (`9:16`) | 30 | 1,123 kbps | AAC 44.1 kHz 2ch (128 kbps) | -15.1 LUFS / 2.3 LU | 1 | 22.55 s* | 165 / 219.5 |
| **video_02** | `How Mine Salting Worked.mp4` | 61.15 s | 10.53 MB | 720×1280 (`9:16`) | 30 | 1,313 kbps | AAC 44.1 kHz 2ch (128 kbps) | -14.3 LUFS / 1.1 LU | 16 | 3.60 s | 231 / 226.7 |
| **video_03** | `How One Cart Stopped an Entire Army.mp4` | 66.93 s | 17.92 MB | 720×1280 (`9:16`) | 30 | 2,117 kbps | AAC 44.1 kHz 2ch (128 kbps) | -14.1 LUFS / 2.9 LU | 0 | 66.93 s* | 235 / 210.7 |
| **video_04** | `The Ancient Jar That Warned an Empire.mp4` | 64.93 s | 9.86 MB | 720×1280 (`9:16`) | 30 | 1,143 kbps | AAC 44.1 kHz 2ch (128 kbps) | -14.1 LUFS / 2.1 LU | 1 | 32.47 s* | 235 / 217.1 |
| **video_05** | `Why Humans Can't Pick Random Numbers.mp4` | 47.19 s | 6.81 MB | 720×1280 (`9:16`) | 30 | 1,080 kbps | AAC 44.1 kHz 2ch (128 kbps) | -13.3 LUFS / 0.8 LU | 1 | 23.60 s* | 166 / 211.0 |
| **video_06** | `Why Sailors Carried Storm Oil.mp4` | 64.65 s | 11.29 MB | 720×1280 (`9:16`) | 30 | 1,335 kbps | AAC 44.1 kHz 2ch (128 kbps) | -14.1 LUFS / 1.0 LU | 0 | 64.65 s* | 246 / 228.3 |

> **Note on `gt(scene,0.25)` cut counts:** Several videos (`video_01`, `video_03`, `video_04`, `video_05`, `video_06`) rely heavily on continuous camera pans/zooms, morphs, or soft cross-dissolves rather than hard cuts, so a `0.25` pixel-delta threshold detects only `0–1` hard transitions while actual visual shot/beat changes occur much more frequently (documented per-video in `VIDEO_01_ANALYSIS.md` through `VIDEO_06_ANALYSIS.md`).

---

## 3. Generated Research Artifacts Index

- **Extraction Script:** [extract_all.py](file:///D:/SkafAnimationStudio/research/viral-video-analysis/scripts/extract_all.py)
- **Raw Metadata JSON:** [media_metadata.json](file:///D:/SkafAnimationStudio/research/viral-video-analysis/audio_analysis/media_metadata.json)
- **Audio & Transcripts:** `audio_analysis/video_01_audio.{wav,mp3}`, `audio_analysis/video_01_transcript.{txt,json}` ... through `video_06`
- **Contact Sheets:** `contact_sheets/video_01_sheet_01.jpg` ... through `video_06`
- **Extracted Frames:** `extracted_frames/video_01/` ... through `video_06`
