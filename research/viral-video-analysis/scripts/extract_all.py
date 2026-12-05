import json
import math
import os
import re
import subprocess
import sys
import time
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from faster_whisper import WhisperModel

ROOT = Path(r"D:\SkafAnimationStudio")
VIDEOS_DIR = ROOT / "references" / "videos"
OUT_ROOT = ROOT / "research" / "viral-video-analysis"
FRAMES_DIR = OUT_ROOT / "extracted_frames"
SHEETS_DIR = OUT_ROOT / "contact_sheets"
AUDIO_DIR = OUT_ROOT / "audio_analysis"


def fmt_ts(sec: float) -> str:
    m = int(sec // 60)
    s = sec - m * 60
    return f"{m:02d}:{s:05.2f}"


def fmt_mmss(sec: int) -> str:
    m = sec // 60
    s = sec % 60
    return f"{m:02d}:{s:02d}"


def run_cmd(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )



def get_ffprobe_info(video_path: Path) -> dict:
    res = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries",
        "format=duration,size,bit_rate:stream=index,codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels,bit_rate,pix_fmt",
        "-of", "json",
        str(video_path),
    ])
    return json.loads(res.stdout)


def analyze_audio_stats(video_path: Path) -> dict:
    # ebur128 + silencedetect
    res_ebur = run_cmd([
        "ffmpeg", "-nostats", "-i", str(video_path),
        "-af", "ebur128=framelog=quiet",
        "-f", "null", "-",
    ])
    ebur_text = res_ebur.stderr
    lufs = None
    lra = None
    tp = None
    m_i = re.search(r"I:\s+(-?\d+(?:\.\d+)?)\s+LUFS", ebur_text)
    if m_i:
        lufs = float(m_i.group(1))
    m_lra = re.search(r"LRA:\s+(\d+(?:\.\d+)?)\s+LU", ebur_text)
    if m_lra:
        lra = float(m_lra.group(1))
    m_tp = re.search(r"Peak:\s+(-?\d+(?:\.\d+)?)\s+dBFS", ebur_text)
    if m_tp:
        tp = float(m_tp.group(1))

    res_sil = run_cmd([
        "ffmpeg", "-nostats", "-i", str(video_path),
        "-af", "silencedetect=noise=-35dB:d=0.30",
        "-f", "null", "-",
    ])
    silences = []
    cur_start = None
    for line in res_sil.stderr.splitlines():
        ms = re.search(r"silence_start:\s+(\d+(?:\.\d+)?)", line)
        if ms:
            cur_start = float(ms.group(1))
        me = re.search(r"silence_end:\s+(\d+(?:\.\d+)?)\s+\|\s+silence_duration:\s+(\d+(?:\.\d+)?)", line)
        if me:
            silences.append({
                "start": cur_start if cur_start is not None else max(0.0, float(me.group(1)) - float(me.group(2))),
                "end": float(me.group(1)),
                "duration": float(me.group(2)),
            })
            cur_start = None
    return {
        "integrated_lufs": lufs,
        "lra_lu": lra,
        "true_peak_dbfs": tp,
        "silences_35db_030s": silences,
    }


def extract_audio_files(video_path: Path, vid_id: str) -> tuple[Path, Path, list[dict]]:
    wav_path = AUDIO_DIR / f"{vid_id}_audio.wav"
    mp3_path = AUDIO_DIR / f"{vid_id}_audio.mp3"
    run_cmd([
        "ffmpeg", "-y", "-v", "error", "-i", str(video_path),
        "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", str(wav_path),
    ])
    run_cmd([
        "ffmpeg", "-y", "-v", "error", "-i", str(video_path),
        "-vn", "-ac", "1", "-ar", "22050", "-b:a", "64k", str(mp3_path),
    ])

    # Per-second RMS dBFS envelope
    rms_env = []
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    total_sec = int(math.ceil(len(samples) / sr))
    for s in range(total_sec):
        chunk = samples[s * sr : (s + 1) * sr]
        if len(chunk) == 0:
            continue
        rms = float(np.sqrt(np.mean(chunk ** 2)))
        db = 20.0 * math.log10(max(rms, 1e-7))
        rms_env.append({"second": s, "rms_dbfs": round(db, 2)})
    return wav_path, mp3_path, rms_env


def init_whisper() -> tuple[WhisperModel, str, str, str]:
    # Try CUDA first, then fall back to CPU int8
    cuda_note = ""
    try:
        m = WhisperModel("small", device="cuda", compute_type="float16")
        return m, "cuda", "float16", "CUDA float16 initialized"
    except Exception as e:
        cuda_note = f"CUDA init failed: {type(e).__name__}: {e}"
    m = WhisperModel("small", device="cpu", compute_type="int8")
    return m, "cpu", "int8", cuda_note


def transcribe_video(
    model: WhisperModel,
    device: str,
    compute_type: str,
    wav_path: Path,
    vid_id: str,
    duration: float,
    audio_stats: dict,
    rms_env: list[dict],
) -> tuple[WhisperModel, str, str, dict]:
    try:
        segs_iter, info = model.transcribe(str(wav_path), word_timestamps=True, vad_filter=False)
        segments_raw = list(segs_iter)
    except Exception as e:
        if device == "cuda":
            # Runtime CUDA failure (e.g. missing cublas64_12.dll during inference)
            print(f"[{vid_id}] CUDA runtime failed ({type(e).__name__}: {e}); falling back to CPU int8...")
            model = WhisperModel("small", device="cpu", compute_type="int8")
            device = "cpu"
            compute_type = "int8"
            segs_iter, info = model.transcribe(str(wav_path), word_timestamps=True, vad_filter=False)
            segments_raw = list(segs_iter)
        else:
            raise

    segments = []
    all_words = []
    for seg in segments_raw:
        words = []
        if seg.words:
            for w in seg.words:
                wd = {
                    "start": round(w.start, 3),
                    "end": round(w.end, 3),
                    "word": w.word,
                    "probability": round(w.probability, 3),
                }
                words.append(wd)
                all_words.append(wd)
        segments.append({
            "id": seg.id,
            "start": round(seg.start, 3),
            "end": round(seg.end, 3),
            "text": seg.text.strip(),
            "words": words,
        })

    # Detect pauses > 0.35s between segments or words
    pauses = []
    for i in range(1, len(all_words)):
        gap = all_words[i]["start"] - all_words[i - 1]["end"]
        if gap >= 0.35:
            pauses.append({
                "start": all_words[i - 1]["end"],
                "end": all_words[i]["start"],
                "duration": round(gap, 3),
                "after_word": all_words[i - 1]["word"].strip(),
                "before_word": all_words[i]["word"].strip(),
            })

    word_count = len(all_words)
    wpm = round(word_count / (duration / 60.0), 1) if duration > 0 else 0.0

    data = {
        "video_id": vid_id,
        "model": "small",
        "device": device,
        "compute_type": compute_type,
        "language": info.language,
        "language_probability": round(info.language_probability, 4),
        "duration_sec": round(duration, 3),
        "word_count": word_count,
        "wpm": wpm,
        "audio_stats": audio_stats,
        "pauses_ge_035s": pauses,
        "rms_envelope_per_sec": rms_env,
        "segments": segments,
    }

    json_path = AUDIO_DIR / f"{vid_id}_transcript.json"
    txt_path = AUDIO_DIR / f"{vid_id}_transcript.txt"
    json_path.write_text(json.dumps(data, indent=2), encoding="utf-8")

    lines = [
        f"# {vid_id} — Whisper Transcript (model=small, device={device}, compute_type={compute_type})",
        f"# Language: {info.language} (p={info.language_probability:.3f}) | Duration: {duration:.2f}s | Words: {word_count} | WPM: {wpm}",
        f"# Loudness: {audio_stats['integrated_lufs']} LUFS | LRA: {audio_stats['lra_lu']} LU | True Peak: {audio_stats['true_peak_dbfs']} dBFS",
        "",
        "## Segments",
    ]
    for seg in segments:
        lines.append(f"[{fmt_ts(seg['start'])} - {fmt_ts(seg['end'])}] {seg['text']}")
    lines.append("")
    lines.append("## Detected Pauses (>= 0.35s)")
    if pauses:
        for p in pauses:
            lines.append(f"- [{fmt_ts(p['start'])} - {fmt_ts(p['end'])}] ({p['duration']:.2f}s) between \"{p['after_word']}\" -> \"{p['before_word']}\"")
    else:
        lines.append("- None >= 0.35s")
    lines.append("")
    lines.append("## FFmpeg Silences (<= -35dB for >= 0.30s)")
    if audio_stats["silences_35db_030s"]:
        for s in audio_stats["silences_35db_030s"]:
            lines.append(f"- [{fmt_ts(s['start'])} - {fmt_ts(s['end'])}] ({s['duration']:.2f}s)")
    else:
        lines.append("- None")
    txt_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return model, device, compute_type, data


def make_contact_sheet(
    items: list[tuple[Path, str]],
    out_path: Path,
    title: str,
    cols: int = 5,
    tile_w: int = 270,
    tile_h: int = 480,
) -> None:
    if not items:
        return
    rows = math.ceil(len(items) / cols)
    header_h = 44
    pad = 8
    label_h = 28
    cell_w = tile_w + pad
    cell_h = tile_h + label_h + pad
    canvas_w = cols * cell_w + pad
    canvas_h = header_h + rows * cell_h + pad
    canvas = Image.new("RGB", (canvas_w, canvas_h), (18, 18, 22))
    draw = ImageDraw.Draw(canvas)
    try:
        font_title = ImageFont.truetype("arial.ttf", 22)
        font_lbl = ImageFont.truetype("arial.ttf", 18)
    except Exception:
        font_title = ImageFont.load_default()
        font_lbl = ImageFont.load_default()

    draw.text((pad, 10), title, fill=(240, 240, 245), font=font_title)

    for idx, (img_path, label) in enumerate(items):
        r = idx // cols
        c = idx % cols
        x = pad + c * cell_w
        y = header_h + pad + r * cell_h
        with Image.open(img_path) as im:
            im_rgb = im.convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(im_rgb, (x, y))
        draw.rectangle([x, y + tile_h, x + tile_w, y + tile_h + label_h], fill=(32, 32, 38))
        draw.text((x + 8, y + tile_h + 4), label, fill=(255, 220, 120), font=font_lbl)

    canvas.save(out_path, quality=88)


def extract_frames_and_sheets(video_path: Path, vid_id: str, duration: float) -> dict:
    vdir = FRAMES_DIR / vid_id
    vdir.mkdir(parents=True, exist_ok=True)

    # 1. Hook frames (0.0 .. 3.0s at 0.5s intervals)
    hook_times = [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0]
    for ht in hook_times:
        if ht < duration:
            out_f = vdir / f"hook_{ht:04.1f}s.jpg"
            run_cmd([
                "ffmpeg", "-y", "-v", "error",
                "-ss", f"{ht:.2f}", "-i", str(video_path),
                "-frames:v", "1", "-q:v", "2", str(out_f),
            ])

    # 2. Regular 1-fps frames
    run_cmd([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(video_path),
        "-vf", "fps=1",
        "-start_number", "0",
        "-q:v", "2",
        str(vdir / "sec_%03d.jpg"),
    ])

    # 3. Scene cuts gt(scene,0.25)
    cuts_dir = vdir / "cuts"
    cuts_dir.mkdir(exist_ok=True)
    res_cuts = run_cmd([
        "ffmpeg", "-y", "-i", str(video_path),
        "-vf", "select='gt(scene,0.25)',showinfo",
        "-vsync", "vfr",
        "-start_number", "1",
        "-q:v", "2",
        str(cuts_dir / "cut_%03d.jpg"),
    ])
    cut_times = []
    for line in res_cuts.stderr.splitlines():
        if "pts_time:" in line:
            m = re.search(r"pts_time:(\d+(?:\.\d+)?)", line)
            if m:
                cut_times.append(round(float(m.group(1)), 3))

    cuts_meta = {
        "threshold": 0.25,
        "cut_count": len(cut_times),
        "cut_timestamps_sec": cut_times,
        "avg_shot_length_sec": round(duration / max(1, len(cut_times) + 1), 2),
    }
    (vdir / "cuts.json").write_text(json.dumps(cuts_meta, indent=2), encoding="utf-8")

    # 4. Build 1-fps contact sheets (25 frames per sheet -> 5x5)
    sec_files = sorted(vdir.glob("sec_*.jpg"))
    sheet_paths = []
    for chunk_idx in range(0, len(sec_files), 25):
        chunk = sec_files[chunk_idx : chunk_idx + 25]
        items = []
        for p in chunk:
            sec_num = int(p.stem.split("_")[1])
            items.append((p, f"{fmt_mmss(sec_num)} ({sec_num}s)"))
        sheet_num = (chunk_idx // 25) + 1
        sp = SHEETS_DIR / f"{vid_id}_sheet_{sheet_num:02d}.jpg"
        make_contact_sheet(
            items, sp,
            f"{vid_id} — 1fps Timeline (Sheet {sheet_num}, {video_path.name})",
            cols=5,
        )
        sheet_paths.append(str(sp))

    # 5. Build cuts contact sheet
    cut_files = sorted(cuts_dir.glob("cut_*.jpg"))
    cut_items = []
    for idx, p in enumerate(cut_files):
        ts = cut_times[idx] if idx < len(cut_times) else 0.0
        cut_items.append((p, f"Cut {idx+1} @ {fmt_ts(ts)}"))
    if cut_items:
        csp = SHEETS_DIR / f"{vid_id}_cuts_sheet.jpg"
        make_contact_sheet(
            cut_items[:30], csp,
            f"{vid_id} — Detected Scene Cuts (threshold=0.25, count={len(cut_times)})",
            cols=5,
        )
        sheet_paths.append(str(csp))

    return {
        "sec_frames_count": len(sec_files),
        "cuts_meta": cuts_meta,
        "contact_sheets": sheet_paths,
    }


def main():
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    SHEETS_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    videos = sorted(VIDEOS_DIR.glob("*.mp4"), key=lambda p: p.name.lower())
    if len(videos) != 6:
        print(f"ERROR: Expected 6 videos, found {len(videos)}", file=sys.stderr)
        sys.exit(1)

    model, device, compute_type, init_note = init_whisper()
    print(f"Whisper initialized: device={device}, compute_type={compute_type} ({init_note})")

    inventory = {
        "whisper_init": {"device": device, "compute_type": compute_type, "note": init_note},
        "videos": [],
    }

    for idx, vp in enumerate(videos, start=1):
        vid_id = f"video_{idx:02d}"
        t0 = time.time()
        print(f"Processing {vid_id}: {vp.name} ...")
        probe = get_ffprobe_info(vp)
        duration = float(probe["format"]["duration"])
        audio_stats = analyze_audio_stats(vp)
        wav_path, mp3_path, rms_env = extract_audio_files(vp, vid_id)
        model, device, compute_type, tr_data = transcribe_video(
            model, device, compute_type, wav_path, vid_id, duration, audio_stats, rms_env
        )
        vis_meta = extract_frames_and_sheets(vp, vid_id, duration)
        elapsed = round(time.time() - t0, 2)
        print(f"  Done {vid_id} in {elapsed}s | words={tr_data['word_count']} wpm={tr_data['wpm']} cuts={vis_meta['cuts_meta']['cut_count']} device={device}")

        inventory["videos"].append({
            "video_id": vid_id,
            "filename": vp.name,
            "file_size_bytes": int(probe["format"]["size"]),
            "duration_sec": round(duration, 3),
            "ffprobe": probe,
            "audio_stats": audio_stats,
            "transcript_summary": {
                "device_used": device,
                "compute_type": compute_type,
                "language": tr_data["language"],
                "word_count": tr_data["word_count"],
                "wpm": tr_data["wpm"],
                "pause_count": len(tr_data["pauses_ge_035s"]),
            },
            "visual_summary": vis_meta,
        })

    (AUDIO_DIR / "media_metadata.json").write_text(json.dumps(inventory, indent=2), encoding="utf-8")
    print("ALL 6 VIDEOS PROCESSED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
