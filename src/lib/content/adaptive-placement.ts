import type { PlacementQuestion } from "./placement";

export type AdaptivePlacementQuestion = PlacementQuestion & {
  nextIfCorrect?: string;
  nextIfWrong?: string;
};

export const ADAPTIVE_PLACEMENT_QUESTIONS: AdaptivePlacementQuestion[] = [
  { id: "ap-v01", type: "vocab", level: 1, prompt: "Xin chào", hanzi: "你好", pinyin: "nǐ hǎo", options: ["Cảm ơn", "Xin chào", "Tạm biệt", "Xin lỗi"], answer: 1, explanation: "你好 = Xin chào.", source: "HSK1", nextIfCorrect: "ap-v06", nextIfWrong: "ap-v02" },
  { id: "ap-v02", type: "vocab", level: 1, prompt: "Cảm ơn", hanzi: "谢谢", pinyin: "xiè xiè", options: ["Xin lỗi", "Cảm ơn", "Không có chi", "Tạm biệt"], answer: 1, explanation: "谢谢 = Cảm ơn.", source: "HSK1", nextIfCorrect: "ap-v03", nextIfWrong: "ap-v01" },
  { id: "ap-v03", type: "vocab", level: 1, prompt: "Tôi", hanzi: "我", pinyin: "wǒ", options: ["Bạn", "Anh ấy", "Tôi", "Chúng ta"], answer: 2, explanation: "我 = Tôi.", source: "HSK1", nextIfCorrect: "ap-v04", nextIfWrong: "ap-v02" },
  { id: "ap-v04", type: "vocab", level: 1, prompt: "Có", hanzi: "有", pinyin: "yǒu", options: ["Là", "Có", "Không", "Ở"], answer: 1, explanation: "有 = Có / sở hữu.", source: "HSK1", nextIfCorrect: "ap-v05", nextIfWrong: "ap-v03" },
  { id: "ap-v05", type: "vocab", level: 1, prompt: "Đi", hanzi: "去", pinyin: "qù", options: ["Đến", "Đi", "Ở", "Vào"], answer: 1, explanation: "去 = Đi.", source: "HSK1", nextIfCorrect: "ap-v06", nextIfWrong: "ap-v04" },
  
  { id: "ap-v06", type: "vocab", level: 2, prompt: "Bao nhiêu tiền?", hanzi: "多少钱？", pinyin: "duō shao qián", options: ["Rẻ quá", "Bao nhiêu tiền?", "Tính tiền", "Cho tôi"], answer: 1, explanation: "多少钱？ = Bao nhiêu tiền?, dùng hỏi giá.", source: "HSK2", nextIfCorrect: "ap-v07", nextIfWrong: "ap-g01" },
  { id: "ap-v07", type: "vocab", level: 2, prompt: "Sân bay", hanzi: "机场", pinyin: "jī chǎng", options: ["Ga tàu", "Sân bay", "Khách sạn", "Bến xe"], answer: 1, explanation: "机场 = Sân bay.", source: "HSK2", nextIfCorrect: "ap-v08", nextIfWrong: "ap-v06" },
  { id: "ap-v08", type: "vocab", level: 2, prompt: "Khách sạn", hanzi: "酒店", pinyin: "jiǔ diàn", options: ["Sân bay", "Khách sạn", "Hộ chiếu", "Vé"], answer: 1, explanation: "酒店 = Khách sạn.", source: "HSK2", nextIfCorrect: "ap-v09", nextIfWrong: "ap-v07" },
  { id: "ap-v09", type: "vocab", level: 2, prompt: "Rất đắt", hanzi: "太贵了", pinyin: "tài guì le", options: ["Rẻ hơn", "Quá đắt", "Rất ngon", "Rất tiện"], answer: 1, explanation: "太贵了 = Quá đắt.", source: "HSK2", nextIfCorrect: "ap-v10", nextIfWrong: "ap-v08" },
  { id: "ap-v10", type: "vocab", level: 2, prompt: "Hành lý", hanzi: "行李", pinyin: "xíng lǐ", options: ["Hộ chiếu", "Hành lý", "Vé máy bay", "Ga tàu"], answer: 1, explanation: "行李 = Hành lý.", source: "HSK2", nextIfCorrect: "ap-g01", nextIfWrong: "ap-v09" },

  { id: "ap-g01", type: "grammar", level: 1, prompt: "Tôi là học sinh.", hanzi: "我___学生。", pinyin: "wǒ ___ xué sheng", options: ["是", "有", "在", "的"], answer: 0, explanation: "Câu tóm tắt dùng 是: 我是学生.", source: "HSK1", nextIfCorrect: "ap-g02", nextIfWrong: "ap-v01" },
  { id: "ap-g02", type: "grammar", level: 1, prompt: "Bạn ở đâu?", hanzi: "你___哪里？", pinyin: "nǐ ___ nǎ lǐ", options: ["在", "是", "有", "去"], answer: 0, explanation: "Hỏi vị trí dùng 在: 你在哪里？.", source: "HSK1", nextIfCorrect: "ap-g03", nextIfWrong: "ap-g01" },
  { id: "ap-g03", type: "grammar", level: 1, prompt: "Tôi đã ăn cơm.", hanzi: "我吃___。", pinyin: "wǒ chī ___", options: ["了", "的", "在", "吗"], answer: 0, explanation: "了 sau động từ báo hoàn thành: 我吃了.", source: "HSK1", nextIfCorrect: "ap-g04", nextIfWrong: "ap-g02" },
  { id: "ap-g04", type: "grammar", level: 2, prompt: "Anh ấy cao hơn tôi.", hanzi: "他___我高。", pinyin: "tā ___ wǒ gāo", options: ["比", "跟", "和", "对"], answer: 0, explanation: "So sánh hơn: A 比 B + tính từ: 他比我高.", source: "HSK2", nextIfCorrect: "ap-g05", nextIfWrong: "ap-g03" },
  { id: "ap-g05", type: "grammar", level: 2, prompt: "Tôi chưa từng đến Bắc Kinh.", hanzi: "我___去过北京。", pinyin: "wǒ ___ qù guò běi jīng", options: ["没", "不", "别", "无"], answer: 0, explanation: "Chưa từng: 没 + động từ + 过: 我没去过北京.", source: "HSK2", nextIfCorrect: "ap-g06", nextIfWrong: "ap-g04" },
  { id: "ap-g06", type: "grammar", level: 2, prompt: "Tôi đặt sách lên bàn.", hanzi: "我___书放在桌子上。", pinyin: "wǒ ___ shū fàng zài zhuō zi shàng", options: ["把", "被", "给", "让"], answer: 0, explanation: "Xử lý dùng 把: 我把书放在桌子上.", source: "HSK2", nextIfCorrect: "ap-l01", nextIfWrong: "ap-g05" },

  { id: "ap-l01", type: "listening", level: 1, prompt: "Nghe: \"你好\" (nǐ hǎo). Nghĩa là gì?", hanzi: "你好", pinyin: "nǐ hǎo", options: ["Cảm ơn", "Xin chào", "Tạm biệt", "Xin lỗi"], answer: 1, explanation: "你好 = Xin chào.", source: "HSK1", audioHint: "nǐ hǎo", nextIfCorrect: "ap-l02", nextIfWrong: "ap-g01" },
  { id: "ap-l02", type: "listening", level: 1, prompt: "Nghe: \"谢谢\" (xiè xiè). Nghĩa là gì?", hanzi: "谢谢", pinyin: "xiè xiè", options: ["Xin lỗi", "Cảm ơn", "Không có chi", "Tạm biệt"], answer: 1, explanation: "谢谢 = Cảm ơn.", source: "HSK1", audioHint: "xiè xiè", nextIfCorrect: "ap-l03", nextIfWrong: "ap-l01" },
  { id: "ap-l03", type: "listening", level: 2, prompt: "Nghe: \"多少钱？\" (duō shao qián). Nghĩa là gì?", hanzi: "多少钱？", pinyin: "duō shao qián", options: ["Tính tiền", "Bao nhiêu tiền?", "Quá đắt", "Rẻ hơn"], answer: 1, explanation: "多少钱？ = Bao nhiêu tiền?", source: "HSK2", audioHint: "duō shao qián", nextIfCorrect: "ap-l04", nextIfWrong: "ap-l02" },
  { id: "ap-l04", type: "listening", level: 2, prompt: "Nghe: \"再见\" (zài jiàn). Nghĩa là gì?", hanzi: "再见", pinyin: "zài jiàn", options: ["Xin chào", "Tạm biệt", "Cảm ơn", "Xin lỗi"], answer: 1, explanation: "再见 = Tạm biệt.", source: "HSK1", audioHint: "zài jiàn", nextIfCorrect: "ap-l05", nextIfWrong: "ap-l03" },
  { id: "ap-l05", type: "listening", level: 2, prompt: "Nghe: \"请问，洗手间在哪里？\" (qǐng wèn, xǐ shǒu jiān zài nǎ lǐ?). Nghĩa là gì?", hanzi: "请问，洗手间在哪里？", pinyin: "qǐng wèn, xǐ shǒu jiān zài nǎ lǐ", options: ["Xin lỗi, nhà vệ sinh ở đâu?", "Xin chào bạn", "Cảm ơn bạn", "Tạm biệt"], answer: 0, explanation: "请问，洗手间在哪里？ = Xin lỗi, nhà vệ sinh ở đâu?", source: "HSK2", audioHint: "qǐng wèn, xǐ shǒu jiān zài nǎ lǐ", nextIfCorrect: "ap-l06", nextIfWrong: "ap-l04" },
  { id: "ap-l06", type: "listening", level: 2, prompt: "Nghe: \"这个多少钱？\" (zhè ge duō shao qián?). Nghĩa là gì?", hanzi: "这个多少钱？", pinyin: "zhè ge duō shao qián", options: ["Cái này bao nhiêu tiền?", "Cái này rất đẹp", "Cái này của tôi", "Cái này to quá"], answer: 0, explanation: "这个多少钱？ = Cái này bao nhiêu tiền?", source: "HSK2", audioHint: "zhè ge duō shao qián" },
];

const QUESTION_MAP = new Map<string, AdaptivePlacementQuestion>(
  ADAPTIVE_PLACEMENT_QUESTIONS.map(q => [q.id, q])
);

export function getAdaptivePlacementQuestions(): AdaptivePlacementQuestion[] {
  return [...ADAPTIVE_PLACEMENT_QUESTIONS];
}

export interface AdaptivePlacementState {
  currentQuestionId: string | null;
  answered: Map<string, { chosenIndex: number; correct: boolean; timeSpent: number }>;
  score: number;
  total: number;
  level: "beginner" | "hsk1" | "hsk2" | "hsk3" | "hsk4";
  questionsSeen: number;
  startTime: number;
}

export function createInitialAdaptiveState(): AdaptivePlacementState {
  return {
    currentQuestionId: "ap-v01",
    answered: new Map(),
    score: 0,
    total: 0,
    level: "beginner",
    questionsSeen: 0,
    startTime: Date.now(),
  };
}

export function getNextAdaptiveQuestion(state: AdaptivePlacementState, currentCorrect: boolean): AdaptivePlacementQuestion | null {
  const current = state.currentQuestionId ? QUESTION_MAP.get(state.currentQuestionId) : null;
  if (!current) return null;

  const nextId = currentCorrect ? current.nextIfCorrect : current.nextIfWrong;
  if (!nextId) return null;

  return QUESTION_MAP.get(nextId) ?? null;
}

export function shouldEndAdaptiveTest(state: AdaptivePlacementState): boolean {
  const elapsedMinutes = (Date.now() - state.startTime) / 60000;
  
  if (elapsedMinutes >= 15) return true;
  if (state.questionsSeen >= 25) return true;
  
  const current = state.currentQuestionId ? QUESTION_MAP.get(state.currentQuestionId) : null;
  if (!current) return true;
  
  if (state.total > 0) {
    const accuracy = state.score / state.total;
    if (state.questionsSeen >= 10 && accuracy >= 0.85 && state.level !== "hsk4") return true;
    if (state.questionsSeen >= 10 && accuracy <= 0.3) return true;
  }
  
  return false;
}

export function calculateAdaptiveLevel(state: AdaptivePlacementState): "beginner" | "hsk1" | "hsk2" | "hsk3" | "hsk4" {
  if (state.total === 0) return "beginner";
  
  const accuracy = state.score / state.total;
  const hsk1Questions = ADAPTIVE_PLACEMENT_QUESTIONS.filter(q => q.level === 1);
  const hsk2Questions = ADAPTIVE_PLACEMENT_QUESTIONS.filter(q => q.level === 2);
  
  const answeredHsk1 = Array.from(state.answered.entries()).filter(([id]) => QUESTION_MAP.get(id)?.level === 1);
  const answeredHsk2 = Array.from(state.answered.entries()).filter(([id]) => QUESTION_MAP.get(id)?.level === 2);
  
  const hsk1Correct = answeredHsk1.filter(([, v]) => v.correct).length;
  const hsk2Correct = answeredHsk2.filter(([, v]) => v.correct).length;
  const hsk1Total = answeredHsk1.length;
  const hsk2Total = answeredHsk2.length;
  
  if (hsk2Total >= 3 && hsk2Correct / hsk2Total >= 0.7) return "hsk3";
  if (hsk1Total >= 5 && hsk1Correct / hsk1Total >= 0.7) {
    if (hsk2Total >= 3 && hsk2Correct / hsk2Total >= 0.5) return "hsk2";
    return "hsk1";
  }
  
  if (accuracy >= 0.6 && hsk1Total >= 3) return "hsk1";
  
  return "beginner";
}

export function recordAdaptiveAnswer(
  state: AdaptivePlacementState,
  questionId: string,
  chosenIndex: number,
  timeSpent: number
): AdaptivePlacementState {
  const question = QUESTION_MAP.get(questionId);
  if (!question) return state;
  
  const correct = chosenIndex === question.answer;
  const newAnswered = new Map(state.answered);
  newAnswered.set(questionId, { chosenIndex, correct, timeSpent });
  
  const nextQuestion = getNextAdaptiveQuestion({ ...state, currentQuestionId: questionId, answered: newAnswered }, correct);
  
  return {
    currentQuestionId: nextQuestion?.id ?? null,
    answered: newAnswered,
    score: state.score + (correct ? 1 : 0),
    total: state.total + 1,
    level: calculateAdaptiveLevel({ ...state, answered: newAnswered, total: state.total + 1, score: state.score + (correct ? 1 : 0) }),
    questionsSeen: state.questionsSeen + 1,
    startTime: state.startTime,
  };
}

export function scoreAdaptivePlacement(state: AdaptivePlacementState): {
  level: "beginner" | "hsk1" | "hsk2" | "hsk3" | "hsk4";
  score: number;
  total: number;
  percent: number;
  detail: { id: string; correct: boolean; explanation: string }[];
  elapsedMinutes: number;
} {
  const detail = Array.from(state.answered.entries()).map(([id, v]) => {
    const q = QUESTION_MAP.get(id);
    return { id, correct: v.correct, explanation: q?.explanation ?? "" };
  });
  
  const elapsedMinutes = Math.round((Date.now() - state.startTime) / 60000);
  
  return {
    level: state.level,
    score: state.score,
    total: state.total,
    percent: state.total === 0 ? 0 : Math.round((state.score / state.total) * 100),
    detail,
    elapsedMinutes,
  };
}