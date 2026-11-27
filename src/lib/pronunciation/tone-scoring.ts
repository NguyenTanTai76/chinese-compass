// Tone contour scoring & pronunciation utilities - client-side, free
// Uses Web Audio API for pitch extraction (autocorrelation/YIN)

export type PitchPoint = { time: number; freq: number; confidence: number };

export type ToneContour = {
  syllable: string;
  pinyin: string;
  tone: number;
  expectedContour: number[]; // normalized 0-1 over syllable duration
  actualContour: PitchPoint[];
  score: number; // 0-100
  feedback: string;
};

export type PronunciationResult = {
  overallScore: number;
  syllables: ToneContour[];
  metrics: SpeechMetrics;
};

export type SpeechMetrics = {
  onsetLatency: number; // ms from prompt to voice onset
  speechDuration: number; // seconds
  charCount: number;
  charsPerMinute: number;
  pauseCount: number;
  longPauseCount: number; // >3s
  fillerCount: number;
  viSegments: number; // Vietnamese segments detected
  toneAccuracy: number; // average across syllables
};

// Standard tone contours (normalized 0-1 over syllable)
// Based on standard Mandarin tone shapes
const STANDARD_TONES: Record<number, number[]> = {
  1: [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95], // high level
  2: [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95], // rising
  3: [0.5, 0.45, 0.4, 0.35, 0.3, 0.3, 0.35, 0.4, 0.5, 0.6], // dipping
  4: [0.9, 0.85, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.15], // falling
  5: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], // neutral
};

// Tone sandhi rules
export function applyToneSandhi(pinyinArray: { syllable: string; tone: number }[]): { syllable: string; tone: number }[] {
  const result = [...pinyinArray];
  
  for (let i = 0; i < result.length - 1; i++) {
    const current = result[i];
    const next = result[i + 1];
    
    // 不 (bu4) -> bu2 before tone 4
    if (current.syllable === 'bu' && current.tone === 4 && next.tone === 4) {
      result[i] = { ...current, tone: 2 };
    }
    // 一 (yi1) -> yi2 before tone 4, yi4 before tone 1/2/3
    if (current.syllable === 'yi' && current.tone === 1) {
      if (next.tone === 4) result[i] = { ...current, tone: 2 };
      else if (next.tone !== 5) result[i] = { ...current, tone: 4 };
    }
    // 3+3 -> 2+3
    if (current.tone === 3 && next.tone === 3) {
      result[i] = { ...current, tone: 2 };
    }
  }
  
  return result;
}

// Parse pinyin string into syllables with tones
export function parsePinyin(pinyin: string): { syllable: string; tone: number }[] {
  // Handle tone numbers (1-5) or tone marks
  const withNumbers = pinyin
    .replace(/ā|á|ǎ|à|a/g, (m) => m === 'ā' ? 'a1' : m === 'á' ? 'a2' : m === 'ǎ' ? 'a3' : 'a4')
    .replace(/ō|ó|ǒ|ò|o/g, (m) => m === 'ō' ? 'o1' : m === 'ó' ? 'o2' : m === 'ǒ' ? 'o3' : 'o4')
    .replace(/ē|é|ě|è|e/g, (m) => m === 'ē' ? 'e1' : m === 'é' ? 'e2' : m === 'ě' ? 'e3' : 'e4')
    .replace(/ī|í|ǐ|ì|i/g, (m) => m === 'ī' ? 'i1' : m === 'í' ? 'i2' : m === 'ǐ' ? 'i3' : 'i4')
    .replace(/ū|ú|ǔ|ù|u/g, (m) => m === 'ū' ? 'u1' : m === 'ú' ? 'u2' : m === 'ǔ' ? 'u3' : 'u4')
    .replace(/ǖ|ǘ|ǚ|ǜ|ü|v/g, (m) => m === 'ǖ' ? 'v1' : m === 'ǘ' ? 'v2' : m === 'ǚ' ? 'v3' : 'v4')
    .replace(/ń|ň|ǹ/g, (m) => m === 'ń' ? 'n2' : m === 'ň' ? 'n3' : 'n4');
  
  // Split by space or punctuation
  const parts = withNumbers.split(/[\s,，.。;；!！?？]+/).filter(Boolean);
  
  return parts.map(part => {
    const match = part.match(/^([a-zA-Züv]+)([1-5])?$/);
    if (match) {
      return { syllable: match[1], tone: parseInt(match[2] || '5') };
    }
    // Fallback: assume neutral tone
    return { syllable: part.replace(/[0-9]/g, ''), tone: 5 };
  });
}

// Autocorrelation-based pitch detection (simplified YIN)
export function detectPitch(audioBuffer: Float32Array, sampleRate: number): PitchPoint[] {
  const frameSize = 2048;
  const hopSize = 512;
  const minFreq = 50;
  const maxFreq = 500;
  const minPeriod = Math.floor(sampleRate / maxFreq);
  const maxPeriod = Math.floor(sampleRate / minFreq);
  
  const pitches: PitchPoint[] = [];
  
  for (let i = 0; i + frameSize < audioBuffer.length; i += hopSize) {
    const frame = audioBuffer.subarray(i, i + frameSize);
    
    // Apply window
    const windowed = new Float32Array(frameSize);
    for (let j = 0; j < frameSize; j++) {
      windowed[j] = frame[j] * 0.5 * (1 - Math.cos(2 * Math.PI * j / (frameSize - 1)));
    }
    
    // Autocorrelation
    let bestPeriod = 0;
    let bestCorr = -1;
    
    for (let period = minPeriod; period <= maxPeriod; period++) {
      let corr = 0;
      let norm = 0;
      for (let j = 0; j < frameSize - period; j++) {
        corr += windowed[j] * windowed[j + period];
        norm += windowed[j] * windowed[j];
      }
      if (norm > 0) {
        corr = corr / norm;
        if (corr > bestCorr) {
          bestCorr = corr;
          bestPeriod = period;
        }
      }
    }
    
    const time = i / sampleRate;
    if (bestPeriod > 0 && bestCorr > 0.3) {
      const freq = sampleRate / bestPeriod;
      pitches.push({ time, freq, confidence: bestCorr });
    } else {
      pitches.push({ time, freq: 0, confidence: 0 });
    }
  }
  
  return pitches;
}

// Normalize pitch contour to 0-1 range for comparison
export function normalizeContour(pitches: PitchPoint[], syllableStart: number, syllableEnd: number): number[] {
  const syllablePitches = pitches.filter(p => p.time >= syllableStart && p.time <= syllableEnd && p.freq > 0);
  if (syllablePitches.length === 0) return new Array(10).fill(0.5);
  
  // Convert to semitones relative to median
  const freqs = syllablePitches.map(p => p.freq);
  const medianFreq = freqs.sort((a, b) => a - b)[Math.floor(freqs.length / 2)];
  const semitones = freqs.map(f => 12 * Math.log2(f / medianFreq));
  
  // Normalize to 0-1
  const min = Math.min(...semitones);
  const max = Math.max(...semitones);
  const range = max - min || 1;
  const normalized = semitones.map(s => (s - min) / range);
  
  // Resample to 10 points
  const result = new Array(10);
  for (let i = 0; i < 10; i++) {
    const idx = Math.floor(i * normalized.length / 10);
    result[i] = normalized[Math.min(idx, normalized.length - 1)];
  }
  
  return result;
}

// Score actual contour against expected tone contour
export function scoreToneContour(actual: number[], expected: number[]): { score: number; feedback: string } {
  if (actual.length !== expected.length) return { score: 0, feedback: 'Không đủ dữ liệu' };
  
  let totalDiff = 0;
  for (let i = 0; i < actual.length; i++) {
    totalDiff += Math.abs(actual[i] - expected[i]);
  }
  const avgDiff = totalDiff / actual.length;
  const score = Math.max(0, Math.round((1 - avgDiff) * 100));
  
  let feedback = '';
  if (score >= 85) feedback = 'Thanh điệu rất tốt!';
  else if (score >= 70) feedback = 'Thanh điệu khá, cần chú ý độ dốc';
  else if (score >= 50) feedback = 'Thanh điệu chưa đúng, hãy nghe mẫu và thử lại';
  else feedback = 'Thanh điệu sai, hãy tập trung vào hình dáng thanh';
  
  return { score, feedback };
}

// Main tone scoring function
export function scorePronunciation(
  audioBuffer: Float32Array,
  sampleRate: number,
  targetPinyin: string,
  onsetTime: number = 0
): PronunciationResult {
  const syllables = parsePinyin(targetPinyin);
  const withSandhi = applyToneSandhi(syllables);
  
  // Detect pitch
  const pitches = detectPitch(audioBuffer, sampleRate);
  
  // Estimate syllable boundaries (simplified: equal duration)
  const totalDuration = audioBuffer.length / sampleRate - onsetTime;
  const syllableDuration = totalDuration / withSandhi.length;
  
  const results: ToneContour[] = [];
  let totalScore = 0;
  
  withSandhi.forEach((syllable, index) => {
    const start = onsetTime + index * syllableDuration;
    const end = onsetTime + (index + 1) * syllableDuration;
    
    const normalizedContour = normalizeContour(pitches, start, end);
    const expectedContour = STANDARD_TONES[syllable.tone] || STANDARD_TONES[5];
    
    const { score, feedback } = scoreToneContour(normalizedContour, expectedContour);
    totalScore += score;
    
    results.push({
      syllable: syllable.syllable,
      pinyin: `${syllable.syllable}${syllable.tone !== 5 ? syllable.tone : ''}`,
      tone: syllable.tone,
      expectedContour,
      actualContour: pitches.filter(p => p.time >= start && p.time <= end),
      score,
      feedback,
    });
  });
  
  const overallScore = Math.round(totalScore / results.length);
  
  // Calculate speech metrics
  const speechDuration = totalDuration;
  const charCount = targetPinyin.replace(/[\s\d]/g, '').length;
  const charsPerMinute = speechDuration > 0 ? Math.round((charCount / speechDuration) * 60) : 0;
  
  // Detect pauses (segments with no pitch)
  const pitchFrames = pitches.filter(p => p.confidence > 0.3);
  let pauseCount = 0;
  let longPauseCount = 0;
  for (let i = 1; i < pitchFrames.length; i++) {
    const gap = pitchFrames[i].time - pitchFrames[i-1].time;
    if (gap > 0.15) pauseCount++;
    if (gap > 3) longPauseCount++;
  }
  
  return {
    overallScore,
    syllables: results,
    metrics: {
      onsetLatency: Math.round(onsetTime * 1000),
      speechDuration,
      charCount,
      charsPerMinute,
      pauseCount,
      longPauseCount,
      fillerCount: 0, // Would need VAD + ASR to detect
      viSegments: 0,
      toneAccuracy: overallScore,
    },
  };
}

// Minimal pairs data for Vietnamese learners
export const MINIMAL_PAIRS = [
  // zh/ch/sh vs z/c/s
  { pair: ['zhī', 'zī'], desc: 'zh vs z (chân âm vs 아니다)', ipa: ['ʈʂɨ', 'tsɨ'] },
  { pair: ['chī', 'cī'], desc: 'ch vs c', ipa: ['ʈʂʰɨ', 'tsʰɨ'] },
  { pair: ['shī', 'sī'], desc: 'sh vs s', ipa: ['ʂɨ', 'sɨ'] },
  { pair: ['zhǎng', 'zǎng'], desc: 'zh vs z', ipa: ['ʈʂɑŋ', 'tsɑŋ'] },
  { pair: ['cháng', 'cáng'], desc: 'ch vs c', ipa: ['ʈʂʰɑŋ', 'tsʰɑŋ'] },
  { pair: ['shàng', 'sàng'], desc: 'sh vs s', ipa: ['ʂɑŋ', 'sɑŋ'] },
  
  // j/q/x
  { pair: ['jī', 'qī'], desc: 'j vs q', ipa: ['tɕi', 'tɕʰi'] },
  { pair: ['jǐ', 'xǐ'], desc: 'j vs x', ipa: ['tɕi', 'ɕi'] },
  { pair: ['jiā', 'xiā'], desc: 'j vs x', ipa: ['tɕja', 'ɕja'] },
  { pair: ['qù', 'xù'], desc: 'q vs x', ipa: ['tɕʰy', 'ɕy'] },
  
  // ü vs u
  { pair: ['lǜ', 'lǔ'], desc: 'ü vs u', ipa: ['ly', 'lu'] },
  { pair: ['jǔ', 'jǔ'], desc: 'ju vs ju (same)', ipa: ['tɕy', 'tɕy'] },
  { pair: ['qún', 'cún'], desc: 'qun vs cun', ipa: ['tɕʰyn', 'tsʰən'] },
  { pair: ['xué', 'sué'], desc: 'xue vs sue (invalid)', ipa: ['ɕɥe', 'swe'] },
  
  // Tones 2 vs 3
  { pair: ['má', 'mǎ'], desc: 'thanh 2 vs 3', ipa: ['ma˧˥', 'ma˨˩˦'] },
  { pair: ['wén', 'wěn'], desc: 'thanh 2 vs 3', ipa: ['wən˧˥', 'wən˨˩˦'] },
  { pair: ['shuō', 'shuǒ'], desc: 'thanh 2 vs 3', ipa: ['ʂwo˧˥', 'ʂwo˨˩˦'] },
  
  // -n vs -ng
  { pair: ['ān', 'áng'], desc: 'an vs ang', ipa: ['an', 'ɑŋ'] },
  { pair: ['tiān', 'tiáng'], desc: 'tian vs tiang', ipa: ['tjen', 'tɕiɑŋ'] },
  { pair: ['jīn', 'jīng'], desc: 'jin vs jing', ipa: ['tɕin', 'tɕiŋ'] },
  
  // r vs l (common for Southern Vietnamese)
  { pair: ['rén', 'lén'], desc: 'r vs l', ipa: ['ʐən', 'lən'] },
  { pair: ['rì', 'lì'], desc: 'r vs l', ipa: ['ʐɨ', 'li'] },
  
  // h vs f
  { pair: ['hē', 'fēi'], desc: 'h vs f', ipa: ['xɤ', 'fei'] },
];

export type MinimalPair = typeof MINIMAL_PAIRS[0];

// Common pronunciation errors for Vietnamese learners
export const COMMON_ERRORS = [
  { pattern: /zh|ch|sh/, issue: 'Chân âm (retroflex) - lưỡi cuộn lên', tip: 'Lưỡi cuộn lên chạm vòm họng mềm' },
  { pattern: /z|c|s/, issue: 'Răng âm (dental) - lưỡi sau răng', tip: 'Lưỡi chạm sau răng cửa trên' },
  { pattern: /j|q|x/, issue: 'Ga âm (palatal) - thân lưỡi nâng', tip: 'Thân lưỡi nâng chạm vòm cứng' },
  { pattern: /[aeiou]3[aeiou]3/, issue: '3+3 biến điệu → 2+3', tip: 'Thanh 3 đầu biến thành thanh 2' },
  { pattern: /bu4/, issue: '不 biến điệu trước thanh 4', tip: 'bù → bú trước thanh 4' },
  { pattern: /yi1/, issue: '一 biến điệu', tip: 'yī → yí trước thanh 4, yì trước thanh 1/2/3' },
  { pattern: /n$/, issue: 'Cuối -n vs -ng', tip: '-n: lưỡi chạm răng; -ng: lưỡi hạ, vòm mềm nâng' },
  { pattern: /r/, issue: 'r vs l', tip: 'r: lưỡi cuộn không chạm; l: lưỡi chạm răng' },
];

// Generate practice suggestions based on weak syllables
export function getPracticeSuggestions(weakSyllables: string[]): { syllable: string; pairs: MinimalPair[]; tips: string[] }[] {
  const suggestions = weakSyllables.map(syl => {
    const pairs = MINIMAL_PAIRS.filter(p => 
      p.pair.some(s => s.includes(syl.replace(/\d/, '')))
    );
    const tips = COMMON_ERRORS
      .filter(e => e.pattern.test(syl))
      .map(e => e.tip);
    return { syllable: syl, pairs: pairs.slice(0, 3), tips: tips.slice(0, 2) };
  });
  return suggestions.filter(s => s.pairs.length > 0 || s.tips.length > 0);
}