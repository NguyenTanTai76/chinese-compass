"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { 
  detectPitch, 
  type PitchPoint, 
  type SpeechMetrics, 
  type PronunciationResult, 
  type ToneContour,
  scorePronunciation 
} from "./tone-scoring";

// Re-export types for convenience
export type { PitchPoint, SpeechMetrics, PronunciationResult, ToneContour };

export type VADState = "idle" | "listening" | "processing" | "speaking";

export interface UseSpeechMetricsOptions {
  targetPinyin?: string;
  onResult?: (result: PronunciationResult) => void;
  onMetrics?: (metrics: SpeechMetrics) => void;
  vadThreshold?: number; // 0-1
  silenceDuration?: number; // ms to consider end of speech
  minSpeechDuration?: number; // ms minimum speech
}

export interface UseSpeechMetricsReturn {
  state: VADState;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  cancelRecording: () => void;
  audioLevel: number; // 0-1 for visualization
  pitchData: PitchPoint[];
  metrics: SpeechMetrics | null;
  result: PronunciationResult | null;
  error: string | null;
  isSupported: boolean;
}

export function useSpeechMetrics(options: UseSpeechMetricsOptions = {}): UseSpeechMetricsReturn {
  const {
    targetPinyin,
    onResult,
    onMetrics,
    vadThreshold = 0.01,
    silenceDuration = 800,
    minSpeechDuration = 500,
  } = options;

  const [state, setState] = useState<VADState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [pitchData, setPitchData] = useState<PitchPoint[]>([]);
  const [metrics, setMetrics] = useState<SpeechMetrics | null>(null);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingRequest = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const animationRef = useRef<number | undefined>(undefined);
  const silenceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const speechStartRef = useRef<number>(0);
  const hasSpeechRef = useRef(false);
  const onsetDetectedRef = useRef(false);
  const onsetTimeRef = useRef<number>(0);

  const isSupported = typeof navigator !== "undefined" && 
    navigator.mediaDevices && 
    typeof navigator.mediaDevices.getUserMedia === "function" &&
    window.MediaRecorder &&
    typeof window !== "undefined" && "AudioContext" in window;

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    // Calculate RMS
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sum / dataArray.length);
    const level = Math.min(1, rms / 128); // Normalize
    
    setAudioLevel(level);
    
    // VAD logic
    if (state === "listening") {
      const now = Date.now();
      if (level > vadThreshold) {
        if (!hasSpeechRef.current) {
          hasSpeechRef.current = true;
          speechStartRef.current = now;
        }
        if (!onsetDetectedRef.current && level > vadThreshold * 2) {
          onsetDetectedRef.current = true;
          onsetTimeRef.current = (now - speechStartRef.current) / 1000; // seconds from start
        }
        // Reset silence timer
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          if (hasSpeechRef.current && state === "listening") {
            stopRecording();
          }
        }, silenceDuration);
      }
    }
    
    animationRef.current = requestAnimationFrame(updateAudioLevel);
  }, [state, vadThreshold, silenceDuration]);

  const processAudio = useCallback(async (audioBlob: Blob) => {
    setState("processing");
    
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      
      // Decode audio
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      }
      const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
      
      // Get mono channel data
      const channelData = audioBuffer.getChannelData(0);
      
      // Detect pitch
      const pitches = detectPitch(channelData, audioBuffer.sampleRate);
      setPitchData(pitches);
      
      // Calculate metrics
      const speechDuration = audioBuffer.duration;
      const onsetLatency = onsetDetectedRef.current ? Math.round(onsetTimeRef.current * 1000) : 0;
      
      // Count pauses
      let pauseCount = 0;
      let longPauseCount = 0;
      for (let i = 1; i < pitches.length; i++) {
        const gap = pitches[i].time - pitches[i-1].time;
        if (gap > 0.15) pauseCount++;
        if (gap > 3) longPauseCount++;
      }
      
      const calculatedMetrics: SpeechMetrics = {
        onsetLatency,
        speechDuration,
        charCount: targetPinyin?.replace(/[\s\d]/g, '').length || 0,
        charsPerMinute: speechDuration > 0 ? Math.round((targetPinyin?.replace(/[\s\d]/g, '').length || 0) / speechDuration * 60) : 0,
        pauseCount,
        longPauseCount,
        fillerCount: 0,
        viSegments: 0,
        toneAccuracy: 0,
      };
      
      setMetrics(calculatedMetrics);
      onMetrics?.(calculatedMetrics);
      
      // Score pronunciation if target provided
      if (targetPinyin) {
        const pronunciationResult = scorePronunciation(
          channelData,
          audioBuffer.sampleRate,
          targetPinyin,
          onsetTimeRef.current
        );
        
        setResult(pronunciationResult);
        setMetrics(prev => prev ? { ...prev, toneAccuracy: pronunciationResult.overallScore } : calculatedMetrics);
        onResult?.(pronunciationResult);
      }
      
    } catch (err) {
      console.error("Audio processing error:", err);
      setError("Xử lý âm thanh thất bại");
    } finally {
      setState("idle");
    }
  }, [targetPinyin, onMetrics, onResult]);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError("Trình duyệt không hỗ trợ ghi âm");
      return;
    }
    
    const request = ++recordingRequest.current;
    try {
      setError(null);
      setState("listening");
      hasSpeechRef.current = false;
      onsetDetectedRef.current = false;
      onsetTimeRef.current = 0;
      chunksRef.current = [];
      setPitchData([]);
      setMetrics(null);
      setResult(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        } 
      });

      if (request !== recordingRequest.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      
      streamRef.current = stream;
      
      // Setup AudioContext for real-time analysis
      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      analyserRef.current.smoothingTimeConstant = 0.3;
      
      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      sourceRef.current.connect(analyserRef.current);
      
      // Start level visualization
      animationRef.current = requestAnimationFrame(updateAudioLevel);
      
      // Setup MediaRecorder
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      recorder.onstop = async () => {
        if (mediaRecorderRef.current === recorder) mediaRecorderRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (blob.size > 0 && hasSpeechRef.current) {
          await processAudio(blob);
        } else {
          setState("idle");
        }
        // Cleanup
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        stream.getTracks().forEach(t => t.stop());
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
          await audioContextRef.current.close();
        }
      };
      
      recorder.start(100); // Collect every 100ms
      
    } catch (err) {
      if (request !== recordingRequest.current) return;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        void audioContextRef.current.close().catch(() => {});
      }
      console.error("Recording start error:", err);
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Quyền micro bị từ chối. Hãy cho phép trong cài đặt trình duyệt.");
      } else if (err instanceof DOMException && err.name === "NotFoundError") {
        setError("Không tìm thấy micro. Hãy kết nối micro và thử lại.");
      } else {
        setError("Không thể bắt đầu ghi âm");
      }
      setState("idle");
    }
  }, [isSupported, updateAudioLevel, processAudio]);

  const stopRecording = useCallback(() => {
    if (state !== "listening") return;
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    else if (!mediaRecorderRef.current) {
      recordingRequest.current++;
      setState("idle");
    }
  }, [state]);

  const cancelRecording = useCallback(() => {
    recordingRequest.current++;
    const recorder = mediaRecorderRef.current;
    if (recorder) {
      recorder.onstop = recorder.ondataavailable = null;
      if (recorder.state !== "inactive") recorder.stop();
      mediaRecorderRef.current = null;
    }
    chunksRef.current = [];
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
    }
    setState("idle");
    hasSpeechRef.current = false;
    onsetDetectedRef.current = false;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelRecording();
    };
  }, [cancelRecording]);

  return {
    state,
    startRecording,
    stopRecording,
    cancelRecording,
    audioLevel,
    pitchData,
    metrics,
    result,
    error,
    isSupported,
  };
}

// Hook for tone contour visualization
export function useToneVisualization(pitchData: PitchPoint[], targetPinyin?: string) {
  const [contours, setContours] = useState<{ syllable: string; expected: number[]; actual: number[] }[]>([]);
  
  useEffect(() => {
    if (!targetPinyin || pitchData.length === 0) {
      setContours([]);
      return;
    }
    
    // This would be computed from the pitch data
    // Simplified for now - actual implementation in scorePronunciation
  }, [pitchData, targetPinyin]);
  
  return contours;
}
