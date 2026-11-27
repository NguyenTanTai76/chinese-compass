"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, Square, Volume2, RotateCcw, Clock, FileText, MessageSquare, Target, Star, Award, Flag, CheckCircle, AlertTriangle, SkipBack, SkipForward, Play, Pause } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import { cn } from "@/lib/utils";

export type ExamType = "hskk-beginner" | "hskk-intermediate" | "hskk-advanced" | "hsk-speaking";

export interface ExamQuestion {
  id: string;
  part: number;
  partName: string;
  instruction: string;
  instructionVi: string;
  prompt: string;
  promptPinyin?: string;
  promptVi?: string;
  audioUrl?: string;
  imageUrl?: string;
  prepTime: number;
  speakTime: number;
  sampleAnswer?: string;
  samplePinyin?: string;
  scoringCriteria: string[];
}

export interface ExamSection {
  id: string;
  name: string;
  description: string;
  questions: ExamQuestion[];
  totalTime: number;
}

export const HSKK_BEGINNER: ExamSection = {
  id: "hskk-beginner",
  name: "HSKK Sơ cấp",
  description: "27 phút, 3 phần, 25 câu. Dành cho trình độ HSK 1-2.",
  questions: [
    // Part 1: Listen and repeat (15 câu)
    ...Array.from({ length: 15 }, (_, i) => ({
      id: `hskk-beginner-p1-${i + 1}`,
      part: 1,
      partName: "Nghe và lặp lại",
      instruction: "请听录音，重复你听到的内容。",
      instructionVi: "Nghe bản ghi âm, lặp lại nội dung bạn nghe được.",
      prompt: `Câu mẫu ${i + 1}: 今天天气很好，我们去公园散步吧。`,
      promptPinyin: "jīn tiān tiān qì hěn hǎo, wǒ men qù gōng yuán sàn bù ba.",
      promptVi: "Hôm nay thời tiết rất đẹp, chúng ta đi dạo công viên nhé.",
      prepTime: 3,
      speakTime: 8,
      scoringCriteria: ["Phát âm chuẩn", "Thanh điệu đúng", "Nhịp độ tự nhiên"],
    })),
    // Part 2: Listen and answer (10 câu)
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `hskk-beginner-p2-${i + 1}`,
      part: 2,
      partName: "Nghe và trả lời",
      instruction: "请听问题，简短回答。",
      instructionVi: "Nghe câu hỏi, trả lời ngắn gọn.",
      prompt: `Câu hỏi ${i + 1}: 你喜欢吃中国菜吗？`,
      promptPinyin: "nǐ xǐ huān chī zhōng guó cài ma?",
      promptVi: "Bạn có thích ăn món Trung không?",
      prepTime: 3,
      speakTime: 10,
      sampleAnswer: "喜欢，我特别喜欢吃饺子。",
      samplePinyin: "xǐ huān, wǒ tè bié xǐ huān chī jiǎo zi.",
      scoringCriteria: ["Hiểu câu hỏi", "Trả lời đúng ý", "Ngữ pháp cơ bản"],
    })),
  ],
  totalTime: 27 * 60,
};

export const HSKK_INTERMEDIATE: ExamSection = {
  id: "hskk-intermediate",
  name: "HSKK Trung cấp",
  description: "21 phút, 3 phần, 14 câu. Dành cho trình độ HSK 3-4.",
  questions: [
    // Part 1: Listen and repeat (10 câu)
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `hskk-intermediate-p1-${i + 1}`,
      part: 1,
      partName: "Nghe và lặp lại",
      instruction: "请听录音，重复你听到的内容。",
      instructionVi: "Nghe bản ghi âm, lặp lại nội dung bạn nghe được.",
      prompt: `Câu mẫu ${i + 1}: 虽然今天下雨，但我还是决定去图书馆看书。`,
      promptPinyin: "suī rán jīn tiān xià yǔ, dàn wǒ hái shì jué dìng qù tú shū guǎn kàn shū.",
      promptVi: "Mặc dù hôm nay mưa, nhưng tôi vẫn quyết định đi thư viện đọc sách.",
      prepTime: 3,
      speakTime: 10,
      scoringCriteria: ["Phát âm chuẩn", "Thanh điệu đúng", "Xử lý câu phức"],
    })),
    // Part 2: Picture description (2 câu)
    ...Array.from({ length: 2 }, (_, i) => ({
      id: `hskk-intermediate-p2-${i + 1}`,
      part: 2,
      partName: "Mô tả hình ảnh",
      instruction: "请看图片，用中文描述图片内容。",
      instructionVi: "Xem hình ảnh, dùng tiếng Trung mô tả nội dung.",
      prompt: `Hình ${i + 1}: [Hình ảnh: Một gia đình đang ăn tối cùng nhau, không khí vui vẻ]`,
      promptVi: "Một gia đình đang ăn tối cùng nhau, không khí vui vẻ.",
      prepTime: 30,
      speakTime: 60,
      sampleAnswer: "这是一张家庭晚餐的照片。一家四口围坐在餐桌旁，桌上摆着丰盛的菜肴。大家脸上都洋溢着幸福的笑容，看来是在庆祝什么特别的日子。",
      samplePinyin: "zhè shì yī zhāng jiā tíng wǎn cān de zhào piàn. yī jiā sì kǒu wéi zuò zài cān zhuō páng, zhuō shàng bǎi zhe fēng shèng de cài yáo. dà jiā liǎn shàng dōu yáng yì zhe xìng fú de xiào róng, kàn lái shì zài qìng zhù shén me tè bié de rì zi.",
      scoringCriteria: ["Mô tả chi tiết", "Từ vựng phong phú", "Cấu trúc liên mạch"],
    })),
    // Part 3: Answer questions (2 câu)
    ...Array.from({ length: 2 }, (_, i) => ({
      id: `hskk-intermediate-p3-${i + 1}`,
      part: 3,
      partName: "Trả lời câu hỏi",
      instruction: "请回答以下两个问题。",
      instructionVi: "Trả lời 2 câu hỏi sau.",
      prompt: `Câu hỏi ${i + 1}: 你认为学习外语最重要的是什么？为什么？`,
      promptPinyin: "nǐ rèn wéi xué xí wài yǔ zuì zhòng yào de shì shén me? wèi shén me?",
      promptVi: "Bạn nghĩ học ngoại ngữ quan trọng nhất là gì? Tại sao?",
      prepTime: 30,
      speakTime: 60,
      sampleAnswer: "我认为最重要是坚持和实践。语言学习不是一蹴而就的，需要每天积累。同时要敢于开口说，不要怕犯错，在实践中不断进步。",
      samplePinyin: "wǒ rèn wéi zuì zhòng yào shì jiān chí hé shí jiàn. yǔ yán xué xí bù shì yī cù ér jiù de, xū yào měi tiān jī lěi. tóng shí yào gǎn yú kāi kǒu shuō, bù yào pà fàn cuò, zài shí jiàn zhōng bù duàn jìn bù.",
      scoringCriteria: ["Lập luận rõ ràng", "Từ vựng trừu tượng", "Câu phức, liên từ"],
    })),
  ],
  totalTime: 21 * 60,
};

export const HSKK_ADVANCED: ExamSection = {
  id: "hskk-advanced",
  name: "HSKK Cao cấp",
  description: "24 phút, 3 phần, 6 câu. Dành cho trình độ HSK 5-6.",
  questions: [
    // Part 1: Listen and repeat (3 câu - dài, phức tạp)
    ...Array.from({ length: 3 }, (_, i) => ({
      id: `hskk-advanced-p1-${i + 1}`,
      part: 1,
      partName: "Nghe và lặp lại (đoạn dài)",
      instruction: "请听录音，重复你听到的内容。",
      instructionVi: "Nghe bản ghi âm, lặp lại nội dung bạn nghe được.",
      prompt: `Đoạn ${i + 1}: 随着全球化进程的加速，跨文化交际变得日益频繁。语言不仅是沟通的工具，更是文化的载体。学习一门外语，就是打开了一扇了解另一个世界的窗户。`,
      promptPinyin: "suí zhe quán qiú huà jìn chéng de jiā sù, kuà wén huà jiāo jì biàn de rì yì pín fán. yǔ yán bù jǐn shì gōu tōng de gōng jù, gèng shì wén huà de zài tǐ. xué xí yī mén wài yǔ, jiù shì dǎ kāi le yī shàn liǎo jiě lìng yī gè shì jiè de chuāng hu.",
      promptVi: "Theo quá trình toàn cầu hóa đẩy nhanh, giao tiếp cross-cultural ngày càng thường xuyên. Ngôn ngữ không chỉ là công cụ giao tiếp, mà là载体 của văn hóa. Học một ngoại ngữ là mở một cửa sổ hiểu thế giới khác.",
      prepTime: 5,
      speakTime: 20,
      scoringCriteria: ["Phát âm chuẩn đoạn dài", "Thanh điệu tự nhiên", "Xử lý từ nối, ngắt nghỉ"],
    })),
    // Part 2: Read aloud (1 câu)
    {
      id: "hskk-advanced-p2-1",
      part: 2,
      partName: "Đọc to văn bản",
      instruction: "请朗读屏幕上的短文。",
      instructionVi: "Đọc to đoạn văn trên màn hình.",
      prompt: `Văn bản: 人工智能技术的快速发展正在深刻改变我们的生活方式。从智能手机到自动驾驶汽车，从医疗诊断到金融风控，AI的应用场景无处不在。然而，技术的进步也带来了伦理、隐私和就业等方面的挑战。我们需要在拥抱科技的同时，建立完善的法律法规和伦理规范，确保技术造福人类，而非带来风险。`,
      promptPinyin: "rén gōng zhì néng jì shù de kuài sù fā zhǎn zhèng zài shēn kē gǎi biàn wǒ men de shēng huó fāng shì. cóng zhì néng shǒu jī dào zì dòng jià shǐ qì chē, cóng yī liáo zhěn duàn dào jīn róng fēng kòng, AI de yìng yòng chǎng jǐng wú chù bù zài. rán ér, jì shù de jìn bù yě dài lái le lún lǐ, yǐn sī hé jiù yè děng fāng miàn de tiǎo zhàn. wǒ men xū yào zài yōng bào kē jì de tóng shí, jiàn lì wán shàn de fǎ lǜ fǎ guī hé lún lǐ guī fàn, quǎo bǎo jì shù zào fú rén lèi, ér fēi dài lái fēng xiǎn.",
      promptVi: "Sự phát triển nhanh của AI đang thay đổi sâu sắc lối sống. Từ smartphone đến xe tự lái, chẩn đoán y tế đến rủi ro tài chính, AI xuất hiện khắp nơi. Tuy nhiên, tiến bộ công nghệ cũng mang lại thách thức về đạo đức, quyền riêng tư và việc làm. Chúng ta cần vừa đón nhận công nghệ, vừa xây dựng khung pháp lý và chuẩn mực đạo đức hoàn chỉnh, đảm bảo công nghệ phục vụ nhân loại chứ không gây rủi ro.",
      prepTime: 60,
      speakTime: 90,
      scoringCriteria: ["Đọc chính xác", "Ngữ điệu, nhấn mạnh", "Xử lý thuật ngữ chuyên ngành"],
    },
    // Part 3: Free speech (2 câu)
    ...Array.from({ length: 2 }, (_, i) => ({
      id: `hskk-advanced-p3-${i + 1}`,
      part: 3,
      partName: "Bài nói tự do",
      instruction: "请就给定话题发表看法。",
      instructionVi: "Nêu quan điểm về chủ đề cho sẵn.",
      prompt: `Chủ đề ${i + 1}: 谈谈你对"终身学习"的理解，并结合个人经历举例说明。`,
      promptPinyin: "tán tán nǐ duì \"zhōng shēn xué xí\" de lǐ jiě, bìng jié hé gè rén jīng lì jǔ lì shuō míng.",
      promptVi: "Nói về hiểu biết của bạn về 'học tập suốt đời', kết hợp ví dụ kinh nghiệm cá nhân.",
      prepTime: 60,
      speakTime: 120,
      sampleAnswer: "终身学习在我看来是一种生活态度，而非单纯的技能获取。随着知识半衰期缩短，只有持续学习才能保持竞争力。我自己从HSK4备考到现在能用中文工作，就是坚持每天输入输出的结果。",
      samplePinyin: "zhōng shēn xué xí zài wǒ kàn lái shì yī zhǒng shēng huó tài dù, ér fēi dān chún de jì néng huò qǔ. suí zhe zhī shì bàn shuāi qī suō duǎn, zhǐ yǒu chí xù xué xí cái néng bǎo chí jìng zhēng lì. wǒ zì jǐ cóng HSK4 bèi kǎo dào xiàn zài néng yòng zhōng wén gōng zuò, jiù shì jiān chí měi tiān shū rù shū chū de jié guǒ.",
      scoringCriteria: ["Tư duy sâu", "Cấu trúc bài nói", "Từ vựng HSK 5-6", "Câu phức, liên từ đa dạng"],
    })),
  ],
  totalTime: 24 * 60,
};

export const HSK_SPEAKING: ExamSection = {
  id: "hsk-speaking",
  name: "HSK Speaking (HSK 3.0)",
  description: "HSK 3.0 Speaking module: 3 cấp độ, machine-scored. Luyện theo format mới.",
  questions: [
    // Level 1-2: Read aloud + Listen repeat + Answer questions
    ...Array.from({ length: 5 }, (_, i) => ({
      id: `hsk-speaking-l12-${i + 1}`,
      part: 1,
      partName: "Đọc to / Lặp lại / Trả lời",
      instruction: "Theo chỉ dẫn trên màn hình.",
      instructionVi: "Làm theo hướng dẫn.",
      prompt: `Câu ${i + 1}: 请朗读: 学习语言需要坚持不懈的努力。`,
      promptPinyin: "qǐng lǎng dú: xué xí yǔ yán xū yào jiān chí bù xiè de nǔ lì.",
      promptVi: "Đọc to: Học ngôn ngữ cần nỗ lực kiên trì.",
      prepTime: 5,
      speakTime: 15,
      scoringCriteria: ["Phát âm", "Thanh điệu", "Tự động chấm (machine scoring)"],
    })),
    // Level 3-4: Picture description + Opinion
    ...Array.from({ length: 4 }, (_, i) => ({
      id: `hsk-speaking-l34-${i + 1}`,
      part: 2,
      partName: "Mô tả hình / Nêu quan điểm",
      instruction: "Mô tả hình hoặc nêu quan điểm trong thời gian cho phép.",
      instructionVi: "Mô tả hình hoặc nêu quan điểm.",
      prompt: `Chủ đề ${i + 1}: 请看图，描述图片内容并谈谈你的看法。`,
      promptVi: "Xem hình, mô tả và nêu quan điểm.",
      prepTime: 20,
      speakTime: 60,
      scoringCriteria: ["Nội dung", "Cấu trúc", "Từ vựng", "Ngữ pháp", "Phát âm"],
    })),
    // Level 5-6: Presentation + Discussion
    ...Array.from({ length: 3 }, (_, i) => ({
      id: `hsk-speaking-l56-${i + 1}`,
      part: 3,
      partName: "Phát biểu / Thảo luận",
      instruction: "Chuẩn bị và trình bày quan điểm, sau đó trả lời câu hỏi follow-up.",
      instructionVi: "Chuẩn bị trình bày, sau đó trả lời câu hỏi thêm.",
      prompt: `Chủ đề ${i + 1}: 在全球化背景下，如何保护本土文化特色？`,
      promptPinyin: "zài quán qiú huà jǐng xià, rú hé bǎo hù běn tǔ wén huà tè sè?",
      promptVi: "Trong bối cảnh toàn cầu hóa, làm thế nào bảo vệ đặc sắc văn hóa bản địa?",
      prepTime: 60,
      speakTime: 120,
      scoringCriteria: ["Tư duy phản biện", "Cấu trúc logic", "Từ vựng học thuật", "Phát âm chuẩn"],
    })),
  ],
  totalTime: 30 * 60,
};

const EXAM_SECTIONS: Record<ExamType, ExamSection> = {
  "hskk-beginner": HSKK_BEGINNER,
  "hskk-intermediate": HSKK_INTERMEDIATE,
  "hskk-advanced": HSKK_ADVANCED,
  "hsk-speaking": HSK_SPEAKING,
};

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function ExamMockSpeakingPage() {
  if (process.env.NEXT_PUBLIC_LEGACY_ORAL_PREVIEW !== "true") {
    return <section className="mx-auto max-w-xl space-y-4 rounded-2xl border border-border bg-card p-6">
      <h1 className="text-2xl font-bold">Luyện thi nói</h1>
      <p className="text-sm text-muted-foreground">Chọn bài HSK Speaking hoặc HSKK để ghi âm, nghe lại và nhận góp ý theo tiêu chí của từng bài.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/hsk-mock?track=speaking" className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground">HSK Speaking</Link>
        <Link href="/hsk-mock?track=hskk" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 font-semibold">HSKK</Link>
      </div>
    </section>;
  }
  return <LegacySpeakingPreview />;
}

function LegacySpeakingPreview() {
  const [examType, setExamType] = useState<ExamType>("hskk-beginner");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [phase, setPhase] = useState<"intro" | "prep" | "speaking" | "review" | "result">("intro");
  const [prepTime, setPrepTime] = useState(0);
  const [speakTime, setSpeakTime] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [answers, setAnswers] = useState<Array<{ questionId: string; transcript: string; metrics: { onsetLatency: number; toneAccuracy: number; charsPerMinute: number } | null }>>([]);
  const [overallMetrics, setOverallMetrics] = useState<{
    pronunciation: number;
    fluency: number;
    vocabulary: number;
    grammar: number;
    taskCompletion: number;
    totalScore: number;
    level: string;
  } | null>(null);
  const [showVi, setShowVi] = useState(false);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [currentMetrics, setCurrentMetrics] = useState<{ onsetLatency: number; toneAccuracy: number; charsPerMinute: number } | null>(null);
  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const speech = useSpeechMetrics({
    onResult: (result) => {
      setCurrentMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
        charsPerMinute: result.metrics.charsPerMinute,
      });
      setStep("result");
    },
  });

  const exam = EXAM_SECTIONS[examType];
  const questions = exam.questions;
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex >= questions.length - 1;

  const prepTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const speakTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const handleRecord = useCallback(async () => {
    if (step === "idle") {
      stopSpeaking();
      setStep("listening");
      setCurrentMetrics(null);
      await speech.startRecording();
    } else if (step === "listening") {
      speech.stopRecording();
    }
  }, [step, speech]);

  const startExam = useCallback(() => {
    setPhase("prep");
    if (currentQuestion) {
      setPrepTime(currentQuestion.prepTime);
      prepTimerRef.current = setInterval(() => {
        setPrepTime((t) => {
          if (t <= 1) {
            clearInterval(prepTimerRef.current!);
            startSpeaking();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
  }, [currentQuestion]);

  const startSpeaking = useCallback(() => {
    if (currentQuestion) {
      setPhase("speaking");
      setSpeakTime(currentQuestion.speakTime);
      setTranscript("");
      speakTimerRef.current = setInterval(() => {
        setSpeakTime((t) => {
          if (t <= 1) {
            clearInterval(speakTimerRef.current!);
            nextQuestion();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
  }, [currentQuestion]);

  const nextQuestion = useCallback(() => {
    // Save answer
    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQuestion?.id ?? "",
        transcript,
        metrics: currentMetrics,
      },
    ]);

    if (isLastQuestion) {
      calculateResults();
    } else {
      setCurrentQuestionIndex((i) => i + 1);
      setPhase("prep");
      const nextQ = questions[currentQuestionIndex + 1];
      if (nextQ) {
        setPrepTime(nextQ.prepTime);
        prepTimerRef.current = setInterval(() => {
          setPrepTime((t) => {
            if (t <= 1) {
              clearInterval(prepTimerRef.current!);
              startSpeaking();
              return 0;
            }
            return t - 1;
          });
        }, 1000);
      }
    }
  }, [currentQuestion, currentQuestionIndex, isLastQuestion, questions, transcript, currentMetrics]);

  const calculateResults = useCallback(() => {
    setPhase("result");
    // Simulate scoring
    const pronunciation = 65 + Math.random() * 30;
    const fluency = 60 + Math.random() * 35;
    const vocabulary = 55 + Math.random() * 40;
    const grammar = 50 + Math.random() * 45;
    const taskCompletion = 70 + Math.random() * 25;
    const totalScore = Math.round((pronunciation + fluency + vocabulary + grammar + taskCompletion) / 5);
    
    let level = "Chưa đạt";
    if (totalScore >= 80) level = "Xuất sắc";
    else if (totalScore >= 60) level = "Đạt";
    else if (totalScore >= 40) level = "Cần cải thiện";

    setOverallMetrics({
      pronunciation: Math.round(pronunciation),
      fluency: Math.round(fluency),
      vocabulary: Math.round(vocabulary),
      grammar: Math.round(grammar),
      taskCompletion: Math.round(taskCompletion),
      totalScore,
      level,
    });
  }, []);

  const resetExam = useCallback(() => {
    stopSpeaking();
    clearInterval(prepTimerRef.current);
    clearInterval(speakTimerRef.current);
    setCurrentQuestionIndex(0);
    setPhase("intro");
    setPrepTime(0);
    setSpeakTime(0);
    setTranscript("");
    setAnswers([]);
    setOverallMetrics(null);
    setStep("idle");
    setCurrentMetrics(null);
  }, []);

  const handleTranscriptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTranscript(e.target.value);
  }, []);

  const isRecording = speech.state === "listening" || speech.state === "speaking";

  const progress = ((currentQuestionIndex) / questions.length) * 100;

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "result" && currentMetrics && phase === "speaking") {
      setStep("idle");
    }
  }, [step, currentMetrics, phase]);

  const partQuestions = currentQuestion ? questions.filter(q => q.part === currentQuestion.part) : [];
  const currentPartIndex = partQuestions.findIndex(q => q.id === currentQuestion?.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Thi thực Saying (HSKK / HSK Speaking)</h1>
          <p className="text-sm text-muted-foreground">{exam.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetExam} disabled={phase === "intro"}>
            <RotateCcw className="h-4 w-4 mr-1" /> Làm lại
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 mb-4">
        {(Object.keys(EXAM_SECTIONS) as ExamType[]).map((type) => (
          <Button
            key={type}
            variant={examType === type ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setExamType(type);
              resetExam();
            }}
            className="whitespace-nowrap"
          >
            {EXAM_SECTIONS[type].name}
          </Button>
        ))}
      </div>

      <Progress value={progress} className="h-2 mb-4" />
      <p className="text-sm text-muted-foreground text-center">Câu {currentQuestionIndex + 1} / {questions.length} • {exam.name}</p>

      {phase === "intro" && (
        <Card className="rounded-2xl border border-border p-6 shadow-sm text-center">
          <div className="space-y-4">
            <FileText className="h-16 w-16 text-primary mx-auto opacity-50" />
            <div>
              <h2 className="text-xl font-bold text-foreground">{exam.name}</h2>
              <p className="text-muted-foreground mt-1">{exam.description}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3 text-sm">
              {Array.from(new Set(questions.map(q => q.partName))).map((partName, idx) => {
                const partQuestionsShort = questions.filter(q => q.partName === partName);
                return (
                  <div key={idx} className="p-4 bg-muted/50 rounded-lg">
                    <p className="font-medium">{partName}</p>
                    <p className="text-muted-foreground">{partQuestionsShort.length} câu</p>
                    <p className="text-muted-foreground">Chuẩn bị: {partQuestionsShort[0]?.prepTime}s • Nói: {partQuestionsShort[0]?.speakTime}s</p>
                  </div>
                );
              })}
            </div>
            <Button size="lg" onClick={startExam} className="w-full max-w-xs mx-auto mt-4">
              Bắt đầu thi
            </Button>
          </div>
        </Card>
      )}

      {phase === "prep" && currentQuestion && (
        <Card className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-6 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded">{currentQuestion.partName}</span>
              <span className="text-sm text-muted-foreground">Phần {currentQuestion.part} • Câu {currentPartIndex + 1}/{partQuestions.length}</span>
            </div>

            <div className="text-center">
              <div className="text-4xl font-bold text-primary tabular-nums mb-2">{formatTime(prepTime)}</div>
              <div className="w-48 h-2 bg-muted rounded-full overflow-hidden mx-auto">
                <Progress value={(currentQuestion.prepTime - prepTime) / currentQuestion.prepTime * 100} className="h-full" />
              </div>
              <p className="text-muted-foreground mt-2">Thời gian chuẩn bị</p>
            </div>

            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border">
              <p className="font-medium text-muted-foreground mb-2">Yêu cầu:</p>
              <p className="hanzi text-lg">{currentQuestion.instruction}</p>
              {showVi && <p className="text-muted-foreground mt-1">{currentQuestion.instructionVi}</p>}
            </div>

            {currentQuestion.prompt && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="font-medium text-amber-800 mb-2">Nội dung:</p>
                <p className="hanzi text-lg">{currentQuestion.prompt}</p>
                {currentQuestion.promptPinyin && <p className="text-primary mt-1">{currentQuestion.promptPinyin}</p>}
                {showVi && currentQuestion.promptVi && <p className="text-muted-foreground mt-1">{currentQuestion.promptVi}</p>}
              </div>
            )}

            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={() => { clearInterval(prepTimerRef.current); startSpeaking(); }}>
                Bắt đầu nói ngay
              </Button>
            </div>
          </div>
        </Card>
      )}

      {phase === "speaking" && currentQuestion && (
        <Card className="rounded-2xl border-2 border-red-300 bg-red-50 p-6 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded">ĐANG NÓI</span>
              <span className="text-sm text-muted-foreground">Phần {currentQuestion.part} • Câu {currentPartIndex + 1}/{partQuestions.length}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-3xl font-bold text-red-600 tabular-nums">{formatTime(speakTime)}</div>
              <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                <Progress value={(currentQuestion.speakTime - speakTime) / currentQuestion.speakTime * 100} className="h-full bg-red-500" />
              </div>
            </div>

            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border">
              <p className="font-medium text-muted-foreground mb-2">Yêu cầu:</p>
              <p className="hanzi">{currentQuestion.instruction}</p>
              {showVi && <p className="text-muted-foreground mt-1">{currentQuestion.instructionVi}</p>}
            </div>

            {currentQuestion.prompt && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="hanzi text-lg">{currentQuestion.prompt}</p>
                {currentQuestion.promptPinyin && <p className="text-primary mt-1">{currentQuestion.promptPinyin}</p>}
                {showVi && currentQuestion.promptVi && <p className="text-muted-foreground mt-1">{currentQuestion.promptVi}</p>}
              </div>
            )}

            <Textarea
              placeholder="Ghi chú ý chính tại đây (không chấm điểm)..."
              value={transcript}
              onChange={handleTranscriptChange}
              className="min-h-[100px] font-mono text-sm"
              rows={5}
            />

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleRecord}
                disabled={speech.state === "processing" || isRecording || isAISpeaking}
                className={cn(
                  "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                  isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-red-500 hover:bg-red-600",
                  speech.state === "processing" && "opacity-70",
                  isAISpeaking && "opacity-50 cursor-not-allowed",
                )}
                aria-label={isRecording ? "Dừng ghi âm" : "Nói"}
              >
                {speech.state === "processing" ? (
                  <Skeleton className="h-10 w-10" />
                ) : isRecording ? (
                  <Square className="h-10 w-10" />
                ) : isAISpeaking ? (
                  <Volume2 className="h-12 w-12 animate-pulse" />
                ) : (
                  <Mic className="h-12 w-12" />
                )}
              </button>
              <p className="text-sm text-muted-foreground text-center max-w-xs">
                {speech.state === "processing"
                  ? "Đang xử lý..."
                  : isRecording
                  ? "Đang ghi âm… nói theo yêu cầu"
                  : isAISpeaking
                  ? "AI đang nói…"
                  : "Bấm micro rồi nói"}
              </p>
              {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
            </div>

            {currentMetrics && (
              <div className="grid grid-cols-3 gap-3 text-xs p-3 bg-white/50 rounded">
                <div><p className="text-muted-foreground">Độ trễ</p><p className="font-semibold">{currentMetrics.onsetLatency}ms</p></div>
                <div><p className="text-muted-foreground">Thanh điệu</p><p className="font-semibold">{Math.round(currentMetrics.toneAccuracy)}%</p></div>
                <div><p className="text-muted-foreground">Tốc độ</p><p className="font-semibold">{currentMetrics.charsPerMinute} z/phút</p></div>
              </div>
            )}

            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={nextQuestion} disabled={speakTime > currentQuestion.speakTime - 2}>
                <SkipForward className="h-4 w-4 mr-1" /> Chuyển câu tiếp
              </Button>
            </div>
          </div>
        </Card>
      )}

      {phase === "result" && overallMetrics && (
        <div className="space-y-6">
          <Card className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 shadow-sm">
            <div className="text-center mb-6">
              <Award className="h-16 w-16 text-emerald-500 mx-auto mb-2" />
              <h2 className="text-2xl font-bold text-emerald-800">Hoàn thành bài thi!</h2>
              <p className="text-emerald-600 mt-1">Tổng điểm: <span className="text-3xl font-bold">{overallMetrics.totalScore}/100</span> — <span className="font-semibold">{overallMetrics.level}</span></p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              {[
                { label: "Phát âm", value: overallMetrics.pronunciation, color: "text-primary" },
                { label: "Trôi chảy", value: overallMetrics.fluency, color: "text-emerald-600" },
                { label: "Từ vựng", value: overallMetrics.vocabulary, color: "text-amber-600" },
                { label: "Ngữ pháp", value: overallMetrics.grammar, color: "text-blue-600" },
                { label: "Hoàn thành", value: overallMetrics.taskCompletion, color: "text-purple-600" },
              ].map((item) => (
                <div key={item.label} className="p-4 bg-white rounded-xl border">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className={`text-3xl font-bold ${item.color}`}>{item.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 text-sm">
              <div className="p-3 bg-white/50 rounded-lg">
                <p className="font-medium">Phát âm ({overallMetrics.pronunciation}%): Thanh điệu, âm vị, ngữ điệu, liên âm.</p>
              </div>
              <div className="p-3 bg-white/50 rounded-lg">
                <p className="font-medium">Trôi chảy ({overallMetrics.fluency}%): Tốc độ, độ trễ, từ lặp, tự sửa.</p>
              </div>
              <div className="p-3 bg-white/50 rounded-lg">
                <p className="font-medium">Từ vựng ({overallMetrics.vocabulary}%): Độ đa dạng, đúng ngữ cảnh, cấp độ HSK.</p>
              </div>
              <div className="p-3 bg-white/50 rounded-lg">
                <p className="font-medium">Ngữ pháp ({overallMetrics.grammar}%): Câu phức, liên từ, cấu trúc, lỗi.</p>
              </div>
              <div className="p-3 bg-white/50 rounded-lg">
                <p className="font-medium">Hoàn thành nhiệm vụ ({overallMetrics.taskCompletion}%): Đúng yêu cầu, đủ ý, logic.</p>
              </div>
            </div>
          </Card>

          <div className="flex justify-center gap-2">
            <Button onClick={resetExam} size="lg">
              <RotateCcw className="h-4 w-4 mr-1" /> Thi lại đề này
            </Button>
            <Button variant="outline" onClick={resetExam} size="lg">
              Chọn đề khác
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Lưu ý quan trọng</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>HSKK Sơ cấp: 27&#39;, 3 phần (Lặp 15 câu, Trả lời 10 câu). HSKK Trung cấp: 21&#39;, 3 phần (Lặp 10, Mô tả hình 2, Trả lời 2). HSKK Cao cấp: 24&#39;, 3 phần (Lặp đoạn dài 3, Đọc to 1, Tự do 2).</li>
          <li>HSK Speaking (HSK 3.0): machine-scored, 3 cấp độ (1-2, 3-4, 5-6), format đọc to/mô tả hình/phát biểu.</li>
          <li>Chấm tự động mô phỏng: phát âm, trôi chảy, từ vựng, ngữ pháp, hoàn thành nhiệm vụ. Điểm thực tế có thể khác.</li>
          <li>Mỗi câu: có thời gian chuẩn bị → nói. Hết giờ tự chuyển câu tiếp. Có thể bấm &quot;Chuyển câu tiếp&quot; sớm.</li>
          <li>Ghi chú trong khung văn bản (không chấm). Bấm micro để nói; nói tự nhiên, không cần một hơi.</li>
        </ul>
      </div>
    </div>
  );
}
