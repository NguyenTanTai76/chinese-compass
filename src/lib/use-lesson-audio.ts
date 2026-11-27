"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStudyClip } from "@/lib/content/study-audio";

type Line = { key: string; text: string };
type Playback = { index: number; phase: "loading" | "speaking"; source: "clip" | "device" };

export function useLessonAudio() {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [error, setError] = useState("");
  const cancel = useRef<(() => void) | null>(null);
  const stop = useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    setPlayback(null);
  }, []);

  useEffect(() => () => cancel.current?.(), []);

  function play(lines: Line[], rate: number, { start = 0, repeat = false, lineOnly = false } = {}) {
    stop();
    setError("");
    const run = { stopped: false, cleanup: () => {} };
    cancel.current = () => { run.stopped = true; run.cleanup(); };

    function next(index: number) {
      if (run.stopped) return;
      if (repeat) startLine(start);
      else if (!lineOnly && index + 1 < lines.length) startLine(index + 1);
      else {
        setPlayback(null);
        cancel.current = null;
      }
    }

    function device(index: number) {
      if (run.stopped) return;
      const synth = window.speechSynthesis;
      if (!synth) {
        setError("Thiết bị chưa hỗ trợ phát âm tiếng Trung.");
        stop();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(lines[index].text);
      utterance.lang = "zh-CN";
      utterance.rate = rate;
      const voices = synth.getVoices().filter(voice => /^zh(?:-|$)/i.test(voice.lang));
      const voice = voices.find(voice => voice.lang === "zh-CN") ?? voices[0];
      if (voice) utterance.voice = voice;
      setPlayback({ index, phase: "loading", source: "device" });
      function failed() {
        if (run.stopped) return;
        setError("Không phát được âm thanh. Hãy thử lại hoặc kiểm tra giọng tiếng Trung trên thiết bị.");
        stop();
      }
      const watchdog = window.setTimeout(failed, 8000);
      run.cleanup = () => {
        clearTimeout(watchdog);
        utterance.onstart = utterance.onend = utterance.onerror = null;
        synth.cancel();
      };
      utterance.onstart = () => {
        clearTimeout(watchdog);
        if (!run.stopped) setPlayback({ index, phase: "speaking", source: "device" });
      };
      utterance.onend = () => { clearTimeout(watchdog); next(index); };
      utterance.onerror = failed;
      synth.speak(utterance);
    }

    function startLine(index: number) {
      const line = lines[index];
      if (!line || run.stopped) return;
      const clip = getStudyClip(line.key, line.text);
      if (!clip) {
        device(index);
        return;
      }
      const audio = new Audio(clip.url);
      audio.playbackRate = rate;
      setPlayback({ index, phase: "loading", source: "clip" });
      const release = () => {
        clearTimeout(watchdog);
        audio.onplaying = audio.onwaiting = audio.onended = audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      };
      function fallback() {
        if (run.stopped || run.cleanup !== release) return;
        release();
        device(index);
      }
      const watchdog = window.setTimeout(fallback, 8000);
      run.cleanup = release;
      audio.onplaying = () => {
        clearTimeout(watchdog);
        if (!run.stopped) setPlayback({ index, phase: "speaking", source: "clip" });
      };
      audio.onwaiting = () => {
        if (!run.stopped) setPlayback({ index, phase: "loading", source: "clip" });
      };
      audio.onended = () => { release(); next(index); };
      audio.onerror = fallback;
      void audio.play().catch(fallback);
    }

    if (lines.length) startLine(start);
  }

  return { play, stop, playback, error };
}
