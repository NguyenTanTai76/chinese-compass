// Complete Pinyin data for Vietnamese learners
// Includes: initials (shengmu), finals (yunmu), tones, tone sandhi rules

export type Initial = {
  pinyin: string;
  ipa: string;
  viApprox: string;
  description: string;
  commonErrors: string[];
  audioHint?: string;
};

export type Final = {
  pinyin: string;
  ipa: string;
  viApprox: string;
  description: string;
  commonErrors: string[];
  audioHint?: string;
};

export type Tone = {
  number: 1 | 2 | 3 | 4 | 5;
  name: string;
  description: string;
  contour: string; // visual representation
  pitchPattern: number[]; // 0-1 normalized
  sandhiRules: string[];
};

// 21 Initials (声母) - Standard Mandarin
export const PINYIN_INITIALS: Initial[] = [
  // Bilabials
  { pinyin: "b", ipa: "p", viApprox: "b (nhẹ)", description: "Đ'ordre thanh, không khứ khí", commonErrors: ["Phát âm như 'p' tiếng Việt (có khứ khí)"] },
  { pinyin: "p", ipa: "pʰ", viApprox: "p (mạnh)", description: "Đ'ordre thanh, có khứ khí mạnh", commonErrors: ["Khứ khí quá yếu, nghe như 'b'"] },
  { pinyin: "m", ipa: "m", viApprox: "m", description: "Mũi thanh", commonErrors: [] },
  { pinyin: "f", ipa: "f", viApprox: "ph", description: "Răng môi thanh", commonErrors: ["Phát âm như 'f' tiếng Anh (quá mạnh)"] },
  
  // Alveolars
  { pinyin: "d", ipa: "t", viApprox: "đ (nhẹ)", description: "Đ'ordre thanh, không khứ khí", commonErrors: ["Phát âm như 'đ' tiếng Việt (có khứ khí)"] },
  { pinyin: "t", ipa: "tʰ", viApprox: "th (mạnh)", description: "Đ'ordre thanh, có khứ khí mạnh", commonErrors: ["Khứ khí quá yếu"] },
  { pinyin: "n", ipa: "n", viApprox: "n", description: "Mũi thanh", commonErrors: [] },
  { pinyin: "l", ipa: "l", viApprox: "l", description: "Bên thanh", commonErrors: [] },
  
  // Velars
  { pinyin: "g", ipa: "k", viApprox: "g (nhẹ)", description: "Đ'ordre thanh, không khứ khí", commonErrors: ["Phát âm như 'g' tiếng Việt (có khứ khí)"] },
  { pinyin: "k", ipa: "kʰ", viApprox: "kh (mạnh)", description: "Đ'ordre thanh, có khứ khí mạnh", commonErrors: ["Khứ khí quá yếu"] },
  { pinyin: "h", ipa: "x", viApprox: "h (kh)", description: "Cổ họng thanh", commonErrors: ["Phát âm như 'h' tiếng Việt (quá nhẹ)"] },
  
  // Retroflexes (Chân âm) - QUAN TRỌNG cho người Việt
  { pinyin: "zh", ipa: "ʈʂ", viApprox: "tr (nhẹ)", description: "Chân âm trật, không khứ khí - lưỡi cuộn lên", commonErrors: ["Phát âm như 'z' (răng âm)", "Không cuộn lưỡi đủ"] },
  { pinyin: "ch", ipa: "ʈʂʰ", viApprox: "tr (mạnh)", description: "Chân âm trật, có khứ khí - lưỡi cuộn lên", commonErrors: ["Phát âm như 'ch' (răng âm)", "Khứ khí quá yếu"] },
  { pinyin: "sh", ipa: "ʂ", viApprox: "x (tr)", description: "Chân âm ma sát - lưỡi cuộn lên", commonErrors: ["Phát âm như 's' (răng âm)", "Không cuộn lưỡi"] },
  { pinyin: "r", ipa: "ʐ", viApprox: "r (lưỡi cuộn)", description: "Chân âm tiếp xúc - lưỡi cuộn không chạm", commonErrors: ["Phát âm như 'l' hoặc 'gi' tiếng Việt", "Lưỡi chạm vòm (sai)"] },
  
  // Palatals (Ga âm)
  { pinyin: "j", ipa: "tɕ", viApprox: "gi (nhẹ)", description: "Ga âm trật, không khứ khí - thân lưỡi nâng", commonErrors: ["Phát âm như 'gi' tiếng Việt (có khứ khí)"] },
  { pinyin: "q", ipa: "tɕʰ", viApprox: "kh (gi)", description: "Ga âm trật, có khứ khí - thân lưỡi nâng", commonErrors: ["Khứ khí quá yếu"] },
  { pinyin: "x", ipa: "ɕ", viApprox: "s (gi)", description: "Ga âm ma sát - thân lưỡi nâng", commonErrors: ["Phát âm như 's' hoặc 'x' tiếng Việt"] },
  
  // Zero initial
  { pinyin: "", ipa: "∅", viApprox: "(không)", description: "Không phụ âm đầu", commonErrors: ["Thêm 'ng' hoặc 'h' khi không cần"] },
];

// 38 Finals (韵母) - Standard Mandarin
export const PINYIN_FINALS: Final[] = [
  // Simple finals
  { pinyin: "a", ipa: "a", viApprox: "a", description: "Mở miệng rộng", commonErrors: ["Mở miệng không đủ"] },
  { pinyin: "o", ipa: "o", viApprox: "ô", description: "Môi tròn", commonErrors: ["Môi không tròn đủ"] },
  { pinyin: "e", ipa: "ɤ", viApprox: "ê (ngang)", description: "Mở miệng nửa, lưỡi giữa", commonErrors: ["Phát âm như 'e' tiếng Việt"] },
  { pinyin: "i", ipa: "i", viApprox: "i", description: "Mở miệng ngang, lưỡi cao", commonErrors: [] },
  { pinyin: "u", ipa: "u", viApprox: "u", description: "Môi tròn nhỏ, lưỡi sau", commonErrors: [] },
  { pinyin: "ü", ipa: "y", viApprox: "ư", description: "Môi tròn, lưỡi trước cao - viết 'v' khi gõ", commonErrors: ["Phát âm như 'u'", "Không tròn môi"] },
  
  // Compound finals
  { pinyin: "ai", ipa: "ai̯", viApprox: "ai", description: "a → i", commonErrors: ["Kết thúc không rõ 'i'"] },
  { pinyin: "ei", ipa: "ei̯", viApprox: "ây", description: "e → i", commonErrors: ["Đọc thành 'ê-i' tách biệt"] },
  { pinyin: "ao", ipa: "au̯", viApprox: "ao", description: "a → o", commonErrors: ["o không tròn"] },
  { pinyin: "ou", ipa: "ou̯", viApprox: "âu", description: "o → u", commonErrors: ["u không rõ"] },
  
  // Nasal finals
  { pinyin: "an", ipa: "an", viApprox: "an", description: "a + n", commonErrors: ["n quá nặng hoặc quá nhẹ"] },
  { pinyin: "en", ipa: "ən", viApprox: "ên", description: "e + n", commonErrors: ["Phát âm như 'en' tiếng Việt"] },
  { pinyin: "in", ipa: "in", viApprox: "in", description: "i + n", commonErrors: [] },
  { pinyin: "un", ipa: "uən", viApprox: "uân", description: "u + en", commonErrors: ["Đọc thành 'un' tiếng Việt"] },
  { pinyin: "ün", ipa: "yn", viApprox: "ưm", description: "ü + n", commonErrors: ["Phát âm như 'un'"] },
  
  { pinyin: "ang", ipa: "aŋ", viApprox: "ang", description: "a + ng (vòm mềm)", commonErrors: ["Phát âm như 'an'"] },
  { pinyin: "eng", ipa: "əŋ", viApprox: "eng", description: "e + ng", commonErrors: ["Phát âm như 'en'"] },
  { pinyin: "ing", ipa: "iŋ", viApprox: "inh", description: "i + ng", commonErrors: [] },
  { pinyin: "ong", ipa: "uŋ", viApprox: "ong", description: "o + ng", commonErrors: ["Phát âm như 'on'"] },
  
  // i/yu combinations
  { pinyin: "ia", ipa: "i̯a", viApprox: "ia", description: "i + a", commonErrors: [] },
  { pinyin: "iao", ipa: "i̯au", viApprox: "iao", description: "i + ao", commonErrors: [] },
  { pinyin: "ie", ipa: "i̯e", viApprox: "iê", description: "i + e", commonErrors: [] },
  { pinyin: "iu", ipa: "i̯ou", viApprox: "iu", description: "i + ou (viết tắt iou)", commonErrors: ["Đọc thành 'i-u' tách"] },
  { pinyin: "ian", ipa: "i̯ɛn", viApprox: "iên", description: "i + an (viết tắt ien)", commonErrors: ["Phát âm 'an' như tiếng Việt"] },
  { pinyin: "in", ipa: "in", viApprox: "in", description: "i + n", commonErrors: [] },
  { pinyin: "iang", ipa: "i̯aŋ", viApprox: "iang", description: "i + ang", commonErrors: [] },
  { pinyin: "ing", ipa: "iŋ", viApprox: "inh", description: "i + ng", commonErrors: [] },
  
  { pinyin: "ua", ipa: "u̯a", viApprox: "ua", description: "u + a", commonErrors: [] },
  { pinyin: "uo", ipa: "u̯o", viApprox: "ua", description: "u + o (viết tắt uo)", commonErrors: ["Đọc thành 'u-o'"] },
  { pinyin: "uai", ipa: "u̯ai", viApprox: "uai", description: "u + ai", commonErrors: [] },
  { pinyin: "ui", ipa: "u̯ei", viApprox: "uây", description: "u + ei (viết tắt uei)", commonErrors: ["Đọc thành 'u-i'"] },
  { pinyin: "uan", ipa: "u̯an", viApprox: "uân", description: "u + an (viết tắt uen)", commonErrors: ["Phát âm 'an' như tiếng Việt"] },
  { pinyin: "un", ipa: "u̯ən", viApprox: "uân", description: "u + en", commonErrors: [] },
  { pinyin: "uang", ipa: "u̯aŋ", viApprox: "uang", description: "u + ang", commonErrors: [] },
  { pinyin: "ong", ipa: "u̯ŋ", viApprox: "ong", description: "u + eng", commonErrors: [] },
  
  { pinyin: "üe", ipa: "ɥe", viApprox: "uê", description: "ü + e", commonErrors: ["Phát âm như 'ue'"] },
  { pinyin: "üan", ipa: "ɥɛn", viApprox: "uân", description: "ü + an", commonErrors: ["Phát âm như 'uan'"] },
  { pinyin: "ün", ipa: "yn", viApprox: "ưm", description: "ü + n", commonErrors: [] },
  
  // Special: er
  { pinyin: "er", ipa: "ɚ", viApprox: "éc", description: "Âm tiết đặc biệt", commonErrors: ["Thêm 'r' tiếng Việt"] },
];

// 5 Tones (声调)
export const PINYIN_TONES: Tone[] = [
  { number: 1, name: "Thanh 1 (Yin Ping)", description: "Cao bằng", contour: "ˉ", pitchPattern: [0.8, 0.85, 0.9, 0.95, 1, 1, 1, 1, 1, 1], sandhiRules: [] },
  { number: 2, name: "Thanh 2 (Yang Ping)", description: "Dâng", contour: "ˊ", pitchPattern: [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95], sandhiRules: [] },
  { number: 3, name: "Thanh 3 (Shang Sheng)", description: "Hỏi (xuống lên)", contour: "ˇ", pitchPattern: [0.5, 0.45, 0.4, 0.35, 0.3, 0.3, 0.35, 0.4, 0.5, 0.6], sandhiRules: ["3+3 → 2+3", "3+1/2/4 → bán thanh 3 (chỉ xuống)"] },
  { number: 4, name: "Thanh 4 (Qu Sheng)", description: "Ngã (xuống mạnh)", contour: "ˋ", pitchPattern: [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1], sandhiRules: [] },
  { number: 5, name: "Thanh 5 (Qing Sheng)", description: "Thanh nhẹ (không dấu)", contour: "˙", pitchPattern: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], sandhiRules: ["Độ dài ~1/3 thanh thường", "Thanh điệu phụ thuộc thanh trước"] },
];

// Common spelling rules for Vietnamese learners
export const PINYIN_SPELLING_RULES = [
  { rule: "ü viết thành u sau j, q, x, y", example: "jù → ju, qún → qun, xǔ → xu, yǔ → yu", note: "Vì j/q/x/y không bao giờ đi với u" },
  { rule: "i, u, ü không bao giờ đứng một mình", example: "yī, wū, yǔ", note: "Thêm y/w làm đệm" },
  { rule: "iou, uei, uen viết tắt iu, ui, un", example: "liù → liu, duì → dui, tuén → tun", note: "Khi không có phụ âm đầu thì viết you, wei, wen" },
  { rule: "üe viết thành ue sau j, q, x, y", example: "jué → jue, quyē → que, xué → xue, yuē → yue", note: "" },
  { rule: "Dấu thanh đặt trên nguyên âm chính", example: "ā, ó, ě, ì, ū, ǖ", note: "Thứ tự ưu tiên: a > o > e > i > u > ü" },
];

// Generate all valid syllables for HSK levels
export function generateSyllables(maxTone: number = 4): string[] {
  const syllables: string[] = [];
  PINYIN_INITIALS.forEach(initial => {
    PINYIN_FINALS.forEach(final => {
      for (let tone = 1; tone <= maxTone; tone++) {
        syllables.push(`${initial.pinyin}${final.pinyin}${tone}`);
      }
    });
  });
  return syllables;
}

// Pinyin keyboard layout for Vietnamese (standard + tone keys)
export const PINYIN_KEYBOARD_LAYOUT = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
  ["1", "2", "3", "4", "5"], // tone keys
];

export type PinyinSyllable = {
  initial: string;
  final: string;
  tone: number;
  pinyin: string;
  hanzi?: string;
  meaning?: string;
  hskLevel?: number;
};

// Example HSK 1 syllables for practice
export const HSK1_SYLLABLES: PinyinSyllable[] = [
  { initial: "", final: "a", tone: 1, pinyin: "ā", hanzi: "啊", meaning: "à/ô", hskLevel: 1 },
  { initial: "b", final: "a", tone: 1, pinyin: "bā", hanzi: "八", meaning: "số 8", hskLevel: 1 },
  { initial: "m", final: "a", tone: 1, pinyin: "mā", hanzi: "妈", meaning: "mẹ", hskLevel: 1 },
  { initial: "", final: "ai", tone: 4, pinyin: "ài", hanzi: "爱", meaning: "yêu/thích", hskLevel: 1 },
  { initial: "h", final: "ao", tone: 3, pinyin: "hǎo", hanzi: "好", meaning: "tốt", hskLevel: 1 },
  { initial: "n", final: "i", tone: 3, pinyin: "nǐ", hanzi: "你", meaning: "bạn", hskLevel: 1 },
  { initial: "x", final: "ie", tone: 4, pinyin: "xiè", hanzi: "谢", meaning: "cảm ơn", hskLevel: 1 },
  { initial: "w", final: "o", tone: 3, pinyin: "wǒ", hanzi: "我", meaning: "tôi", hskLevel: 1 },
  { initial: "zh", final: "ong", tone: 1, pinyin: "zhōng", hanzi: "中", meaning: "Trung/giữa", hskLevel: 1 },
  { initial: "gu", final: "o", tone: 2, pinyin: "guó", hanzi: "国", meaning: "nước", hskLevel: 1 },
];

// Minimal pairs for Vietnamese learners (imported from tone-scoring for consistency)
export type MinimalPair = {
  pair: [string, string];
  desc: string;
  ipa: [string, string];
  answer?: number; // 0 or 1 for correct answer in quiz mode
};

export const MINIMAL_PAIRS: MinimalPair[] = [
  // zh/ch/sh vs z/c/s
  { pair: ['zhī', 'zī'], desc: 'zh vs z (chân âm vs răng âm)', ipa: ['ʈʂɨ', 'tsɨ'] },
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
  { pair: ['qún', 'cún'], desc: 'qun vs cun', ipa: ['tɕʰyn', 'tsʰən'] },
  { pair: ['xué', 'sué'], desc: 'xue vs sue', ipa: ['ɕɥe', 'swe'] },
  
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

// Common pronunciation errors for Vietnamese learners
export type CommonError = {
  pattern: RegExp | string;
  issue: string;
  tip: string;
};

export const COMMON_ERRORS: CommonError[] = [
  { pattern: /zh|ch|sh/, issue: 'Chân âm (retroflex) - lưỡi cuộn lên', tip: 'Lưỡi cuộn lên chạm vòm họng mềm' },
  { pattern: /z|c|s/, issue: 'Răng âm (dental) - lưỡi sau răng', tip: 'Lưỡi chạm sau răng cửa trên' },
  { pattern: /j|q|x/, issue: 'Ga âm (palatal) - thân lưỡi nâng', tip: 'Thân lưỡi nâng chạm vòm cứng' },
  { pattern: /[aeiou]3[aeiou]3/, issue: '3+3 biến điệu → 2+3', tip: 'Thanh 3 đầu biến thành thanh 2' },
  { pattern: /bu4/, issue: '不 biến điệu trước thanh 4', tip: 'bù → bú trước thanh 4' },
  { pattern: /yi1/, issue: '一 biến điệu', tip: 'yī → yí trước thanh 4, yì trước thanh 1/2/3' },
  { pattern: /n$/, issue: 'Cuối -n vs -ng', tip: '-n: lưỡi chạm răng; -ng: lưỡi hạ, vòm mềm nâng' },
  { pattern: /r/, issue: 'r vs l', tip: 'r: lưỡi cuộn không chạm; l: lưỡi chạm răng' },
];

// Tone sandhi rules
export type ToneSandhiRule = {
  pattern: string;
  rule: string;
  example?: string;
};

export const TONE_SANDHI_RULES: ToneSandhiRule[] = [
  { pattern: "3+3", rule: "Thanh 3 đầu biến thành thanh 2", example: "nǐ hǎo → ní hǎo" },
  { pattern: "bù (不)", rule: "Trước thanh 4 → thanh 2; trước thanh 1/2/3 → thanh 4", example: "bú shì, bù yào" },
  { pattern: "yī (一)", rule: "Đơn độc/thang 1/2/3 → thanh 1; trước thanh 4 → thanh 2; cuối câu → thanh 4", example: "yí gè, yì tiáo, yī" },
];