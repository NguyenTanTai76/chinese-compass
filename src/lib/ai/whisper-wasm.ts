export interface WhisperWasmOptions {
  model?: "tiny" | "base" | "small" | "medium";
  language?: string;
  onProgress?: (progress: number) => void;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export interface WhisperResult {
  text: string;
  segments: Array<{
    start: number;
    end: number;
    text: string;
    confidence: number;
  }>;
  language: string;
  duration: number;
}

let whisperInstance: any = null;
let isLoading = false;
let loadPromise: Promise<void> | null = null;

async function tryLoadWhisperModule(): Promise<any> {
  if (typeof window === "undefined") return null;
  
  const modulesToTry = [
    "@ricky0123/whisper-web",
    "whisper-web",
    "@xenova/whisper-web",
    "transformers.js",
  ];

  for (const moduleName of modulesToTry) {
    try {
      const module = await import(moduleName);
      if (module.createWhisper) return module;
      if (module.Whisper) return module;
      if (module.default?.createWhisper) return module.default;
      if (module.default?.Whisper) return module.default;
    } catch {
      continue;
    }
  }
  return null;
}

export async function loadWhisperWasm(options: WhisperWasmOptions = {}): Promise<void> {
  if (whisperInstance) return;
  if (isLoading && loadPromise) return loadPromise;

  isLoading = true;
  loadPromise = (async () => {
    try {
      const whisperModule = await tryLoadWhisperModule();
      if (!whisperModule) {
        throw new Error("No Whisper WASM module available. Install @ricky0123/whisper-web or whisper-web");
      }
      
      whisperInstance = await whisperModule.createWhisper({
        model: options.model || "tiny",
        language: options.language || "zh",
        onProgress: options.onProgress,
      });

      options.onLoad?.();
    } catch (error) {
      isLoading = false;
      loadPromise = null;
      options.onError?.(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  })();

  return loadPromise;
}

export async function transcribeAudio(
  audioBuffer: ArrayBuffer | Float32Array,
  options: WhisperWasmOptions = {}
): Promise<WhisperResult> {
  await loadWhisperWasm(options);
  
  if (!whisperInstance) {
    throw new Error("Whisper not loaded");
  }

  try {
    const result = await whisperInstance.transcribe(audioBuffer);
    return {
      text: result.text,
      segments: result.segments || [],
      language: result.language || "zh",
      duration: result.duration || 0,
    };
  } catch (error) {
    throw new Error(`Transcription failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function isWhisperLoaded(): boolean {
  return whisperInstance !== null;
}

export function unloadWhisper(): void {
  if (whisperInstance) {
    whisperInstance.terminate?.();
    whisperInstance = null;
  }
  isLoading = false;
  loadPromise = null;
}

export async function transcribeWithFallback(
  audioBuffer: ArrayBuffer | Float32Array,
  options: WhisperWasmOptions = {}
): Promise<WhisperResult> {
  try {
    return await transcribeAudio(audioBuffer, options);
  } catch (wasmError) {
    console.warn("[Whisper WASM] Failed, trying Web Speech API:", wasmError);
    
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      return await webSpeechRecognition(audioBuffer, options.language || "zh-CN");
    }
    
    throw new Error("Both Whisper WASM and Web Speech API failed");
  }
}

function webSpeechRecognition(audioBuffer: ArrayBuffer | Float32Array, language: string): Promise<WhisperResult> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Web Speech API not available"));
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) {
      reject(new Error("Web Speech API not supported"));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0]?.[0]?.transcript || "";
      const confidence = event.results[0]?.[0]?.confidence || 0;
      resolve({
        text: transcript,
        segments: [{ start: 0, end: 0, text: transcript, confidence }],
        language,
        duration: 0,
      });
    };

    recognition.onerror = (event: any) => {
      reject(new Error(`Web Speech error: ${event.error}`));
    };

    recognition.onend = () => {
      if (!recognition.started) {
        reject(new Error("Web Speech recognition ended without result"));
      }
    };

    try {
      const audioContext = new AudioContext();
      const audioData = audioBuffer instanceof Float32Array ? audioBuffer : new Float32Array(audioBuffer);
      const source = audioContext.createBufferSource();
      const buffer = audioContext.createBuffer(1, audioData.length, audioContext.sampleRate);
      buffer.getChannelData(0).set(audioData);
      source.buffer = buffer;
      
      const destination = audioContext.createMediaStreamDestination();
      source.connect(destination);
      source.start(0);

      recognition.started = false;
      const mediaStream = destination.stream;
      const mediaRecorder = new MediaRecorder(mediaStream);
      const chunks: Blob[] = [];
      
      mediaRecorder.ondataavailable = (e: BlobEvent) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = (reader.result as string).split(",")[1];
          recognition.started = true;
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorder.start();
      setTimeout(() => mediaRecorder.stop(), 100);
    } catch {
      recognition.start();
    }
  });
}