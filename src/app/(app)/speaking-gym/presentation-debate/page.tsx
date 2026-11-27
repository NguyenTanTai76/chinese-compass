"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, Clock, FileText, MessageSquare, Brain, Target, Star, Flag, Award, TrendingUp, Download } from "lucide-react";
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

export type PresentationTopic = {
  id: string;
  title: string;
  level: "HSK 4" | "HSK 5" | "HSK 6";
  category: "Presentation" | "Debate";
  prompt: string;
  promptVi: string;
  keyPoints: string[];
  vocab: { zh: string; pinyin: string; vi: string }[];
  structure: { label: string; zh: string; pinyin: string; vi: string }[];
  timeLimit: number;
  minWords: number;
};

export type DebateTopic = {
  id: string;
  title: string;
  level: "HSK 4" | "HSK 5" | "HSK 6";
  motion: string;
  motionVi: string;
  side: "affirmative" | "negative";
  arguments: { zh: string; pinyin: string; vi: string }[];
  rebuttals: { zh: string; pinyin: string; vi: string }[];
  vocab: { zh: string; pinyin: string; vi: string }[];
  timeLimit: number;
};

export type PracticeSession = {
  id: string;
  type: "presentation" | "debate";
  topicId: string;
  startTime: number;
  endTime?: number;
  transcript: string;
  metrics: {
    duration: number;
    wordsPerMinute: number;
    toneAccuracy: number;
    fillerCount: number;
    structureScore: number;
    vocabularyScore: number;
    fluencyScore: number;
  };
  aiFeedback?: {
    strengths: string[];
    improvements: string[];
    structure: string;
    vocabulary: string;
    grammar: string;
    pronunciation: string;
  };
};

export const PRESENTATION_TOPICS: PresentationTopic[] = [
  {
    id: "pres-env",
    title: "Bảo vệ môi trường",
    level: "HSK 4",
    category: "Presentation",
    prompt: "请谈谈你对环境保护的看法，并提出至少三个建议。",
    promptVi: "Hãy nói về quan điểm của bạn về bảo vệ môi trường và đưa ra ít nhất 3 đề xuất.",
    keyPoints: [
      "现状描述",
      "危害分析",
      "个人行动建议",
      "社会层面建议",
      "总结呼吁",
    ],
    vocab: [
      { zh: "环境污染", pinyin: "huán jìng wū rǎn", vi: "Ô nhiễm môi trường" },
      { zh: "可持续发展", pinyin: "kě chí xù fā zhǎn", vi: "Phát triển bền vững" },
      { zh: "减少排放", pinyin: "jiǎn shǎo pái fàng", vi: "Giảm phát thải" },
      { zh: "循环经济", pinyin: "xún huán jīng jì", vi: "Kinh tế tuần hoàn" },
      { zh: "垃圾分类", pinyin: "lā jī fēn lèi", vi: "Phân loại rác" },
    ],
    structure: [
      { label: "Mở đầu", zh: "大家好，今天我想谈谈……", pinyin: "dà jiā hǎo, jīn tiān wǒ xiǎng tán tán…", vi: "Chào mọi người, hôm nay tôi muốn nói về…" },
      { label: "Trạng thái", zh: "目前，环境污染越来越严重……", pinyin: "mù qián, huán jìng wū rǎn yuè lái yuè yán zhòng…", vi: "Hiện nay, ô nhiễm môi trường ngày càng nghiêm trọng…" },
      { label: "Nguy hại", zh: "这会导致气候变化、健康问题……", pinyin: "zhè huì dǎo zhì qì hòu biàn huà, jiàn kāng wèn tí…", vi: "Điều này dẫn đến biến đổi khí hậu, vấn đề sức khỏe…" },
      { label: "Đề xuất 1", zh: "首先，我们应该减少使用一次性塑料……", pinyin: "shǒu xiān, wǒ men yīng gāi jiǎn shǎo shǐ yòng yī cì xìng sù liào…", vi: "Thứ nhất, chúng ta nên giảm dùng nhựa dùng một lần…" },
      { label: "Đề xuất 2", zh: "其次，垃圾分类非常重要……", pinyin: "qí cì, lā jī fēn lèi fēi cháng zhòng yào…", vi: "Thứ hai, phân loại rác rất quan trọng…" },
      { label: "Đề xuất 3", zh: "最后，支持绿色出行，少开车……", pinyin: "zuì hòu, zhī chí lǜ sè chū xíng, shǎo kāi chē…", vi: "Cuối cùng, hỗ trợ đi xanh, ít đi xe…" },
      { label: "Kết luận", zh: "只要人人都行动，地球会更美好。", pinyin: "zhǐ yào rén rén dōu xíng dòng, dì qiú huì gèng měi hǎo.", vi: "Chỉ cần mọi người hành động, trái đất sẽ đẹp hơn." },
    ],
    timeLimit: 120,
    minWords: 150,
  },
  {
    id: "pres-tech",
    title: "Công nghệ và cuộc sống",
    level: "HSK 5",
    category: "Presentation",
    prompt: "谈谈人工智能对未来工作的影响，你是乐观还是悲观？",
    promptVi: "Nói về ảnh hưởng của AI đến việc làm trong tương lai, bạn lạc quan hay bi quan?",
    keyPoints: [
      "AI发展现状",
      "积极影响：效率、创新",
      "消极影响：失业、不平等",
      "个人应对策略",
      "结论展望",
    ],
    vocab: [
      { zh: "人工智能", pinyin: "rén gōng zhì néng", vi: "Trí tuệ nhân tạo" },
      { zh: "自动化", pinyin: "zì dòng huà", vi: "Tự động hóa" },
      { zh: "岗位替代", pinyin: "gǎng wèi tì dài", vi: "Thay thế vị trí việc làm" },
      { zh: "终身学习", pinyin: "zhōng shēn xué xí", vi: "Học tập suốt đời" },
      { zh: "核心竞争力", pinyin: "hé xīn jìng zhēng lì", vi: "Sự cạnh tranh cốt lõi" },
    ],
    structure: [
      { label: "Mở đầu", zh: "随着科技飞速发展，人工智能已经……", pinyin: "suí zhe kē jì fēi sù fā zhǎn, rén gōng zhì néng yǐ jīng…", vi: "Theo sự phát triển nhanh chóng của khoa học, AI đã…" },
      { label: "Tích cực", zh: "一方面，AI提高了生产效率，创造了新岗位……", pinyin: "yī fāng miàn, AI tí gāo le shēng chǎn xiào lǜ, chuàng zào le xīn gǎng wèi…", vi: "Một mặt, AI nâng cao hiệu suất sản xuất, tạo ra vị trí việc mới…" },
      { label: "Tiêu cực", zh: "另一方面，重复性工作面临被替代风险……", pinyin: "lìng wài yī fāng miàn, chóng fù xìng gōng zuò miàn lín bèi tì dài fēng xiǎn…", vi: "Mặt khác, công việc lặp lại đối mặt rủi ro bị thay thế…" },
      { label: "Ứng phó", zh: "我们要培养不可替代的软技能：创新、同理心、复杂决策……", pinyin: "wǒ men yào péi yǎng bù kě tì dài de ruǎn jì néng: chuàng xīn, tóng lǐ xīn, fù zá jué cè…", vi: "Chúng ta cần rèn luyện kỹ năng mềm không thể thay thế: sáng tạo, thấu hiểu, ra quyết định phức tạp…" },
      { label: "Kết luận", zh: "拥抱变化，终身学习，才能在AI时代立足。", pinyin: "yōng bào biàn huà, zhōng shēn xué xí, cái néng zài AI shí dài lì zú.", vi: "Ôm thay đổi, học tập suốt đời, mới đứng vững trong kỷ nguyên AI." },
    ],
    timeLimit: 180,
    minWords: 200,
  },
  {
    id: "pres-culture",
    title: "Truyền thống và hiện đại",
    level: "HSK 6",
    category: "Presentation",
    prompt: "在全球化背景下，如何平衡传统文化传承与现代化发展？",
    promptVi: "Trong bối cảnh toàn cầu hóa, làm thế nào cân bằng truyền thừa văn hóa truyền thống và phát triển hiện đại?",
    keyPoints: [
      "全球化冲击传统",
      "传统文化的价值",
      "现代化的必然性",
      "创新性传承路径",
      "文化自信",
    ],
    vocab: [
      { zh: "文化传承", pinyin: "wén huà chuán chéng", vi: "Truyền thừa văn hóa" },
      { zh: "非物质文化遗产", pinyin: "fēi wù zhì wén huà yí chǎn", vi: "Di sản văn hóa phi vật thể" },
      { zh: "创新性发展", pinyin: "chuàng xīn xìng fā zhǎn", vi: "Phát triển đổi mới" },
      { zh: "文化自信", pinyin: "wén huà zì xìn", vi: "Tự tin văn hóa" },
      { zh: "辩证看待", pinyin: "biàn zhèng kàn dài", vi: "Nhìn nhận biện chứng" },
    ],
    structure: [
      { label: "Mở đầu", zh: "全球化浪潮下，传统文化面临前所未有的挑战……", pinyin: "quán qiú huà làng cháo xià, chuán tǒng wén huà miàn lín qián suǒ wèi yǒu de tiǎo zhàn…", vi: "Dưới làn sóng toàn cầu hóa, văn hóa truyền thống đối mặt thách thức chưa từng có…" },
      { label: "Giá trị", zh: "传统文化是民族的根和魂，蕴含着智慧……", pinyin: "chuán tǒng wén huà shì mín zú de gēn hé hún, yùn hán zhe zhì huì…", vi: "Văn hóa truyền thống là rễ và hồn của dân tộc, chứa đựng trí tuệ…" },
      { label: "Hiện đại", zh: "现代化是历史潮流，不能因噎废食……", pinyin: "xiàn dài huà shì lì shǐ cháo liú, bù néng yīn yē fèi shí…", vi: "Hiện đại hóa là xu hướng lịch sử, không thể từ chối vì sợ khó khăn…" },
      { label: "Đường lối", zh: "要实现创造性转化、创新性发展……", pinyin: "yào shí xiàn chuàng zào xìng zhuǎn huà, chuàng xīn xìng fā zhǎn…", vi: "Cần thực hiện chuyển hóa sáng tạo, phát triển đổi mới…" },
      { label: "Kết luận", zh: "坚定文化自信，让传统在现代中焕发新生。", pinyin: "jiān dìng wén huà zì xìn, ràng chuán tǒng zài xiàn dài zhōng huàn fā xīn shēng.", vi: "Kiên định tự tin văn hóa, để truyền thống tỏa sáng mới trong hiện đại." },
    ],
    timeLimit: 240,
    minWords: 250,
  },
];

export const DEBATE_TOPICS: DebateTopic[] = [
  {
    id: "debate-online-edu",
    title: "Giáo dục trực tuyến vs truyền thống",
    level: "HSK 4",
    motion: "在线教育可以完全取代传统课堂教学。",
    motionVi: "Giáo dục trực tuyến có thể hoàn toàn thay thế dạy học truyền thống.",
    side: "affirmative",
    arguments: [
      { zh: "灵活性强，随时随地学习。", pinyin: "líng huó xìng qiáng, suí shí suí dì xué xí.", vi: "Linh hoạt, học bất cứ lúc nào, đâu đó." },
      { zh: "成本低，资源共享，教育公平。", pinyin: "chéng běn dī, zī yuán gòng xiǎng, jiào yù gōng píng.", vi: "Chi phí thấp, chia sẻ nguồn lực, công bằng giáo dục." },
      { zh: "数据追踪，个性化教学。", pinyin: "shù jù zhuī zōng, gè xìng huà jiào xué.", vi: "Theo dõi dữ liệu, dạy học cá nhân hóa." },
    ],
    rebuttals: [
      { zh: "缺乏面对面互动，社交技能退化。", pinyin: "quē fá miàn duì miàn hù dòng, shè jiāo jì néng tuì huà.", vi: "Thiếu tương tác trực tiếp, kĩ năng xã hội suy giảm." },
      { zh: "自律性差的学生难以坚持。", pinyin: "zì lǜ xìng chà de xué shēng nán yǐ jiān chí.", vi: "Học sinh kém tự giác khó kiên trì." },
      { zh: "实验、体育、艺术等实践课无法在线完成。", pinyin: "shí yàn, tǐ yù, yì shù děng shí jiàn kè wú fǎ zài xiàn wán chéng.", vi: "Thí nghiệm, thể dục, nghệ thuật... không thể làm trực tuyến." },
    ],
    vocab: [
      { zh: "取代", pinyin: "qǔ dài", vi: "Thay thế" },
      { zh: "灵活性", pinyin: "líng huó xìng", vi: "Tính linh hoạt" },
      { zh: "资源共享", pinyin: "zī yuán gòng xiǎng", vi: "Chia sẻ nguồn lực" },
      { zh: "个性化", pinyin: "gè xìng huà", vi: "Cá nhân hóa" },
      { zh: "自律性", pinyin: "zì lǜ xìng", vi: "Tính tự giác" },
    ],
    timeLimit: 180,
  },
  {
    id: "debate-ai-jobs",
    title: "AI và việc làm",
    level: "HSK 5",
    motion: "人工智能创造的就业机会比消灭的更多。",
    motionVi: "AI tạo ra cơ hội việc làm nhiều hơn là tiêu diệt.",
    side: "negative",
    arguments: [
      { zh: "新岗位多为高技能，门槛高。", pinyin: "xīn gǎng wèi duō wéi gāo jì néng, mén kǎn gāo.", vi: "Vị trí mới đa phần cao cấp, ngưỡng cao." },
      { zh: "低技能岗位大量消失，结构性失业。", pinyin: "dī jì néng gǎng wèi dà liàng xiāo shī, jié gòu xìng shī yè.", vi: "Vị trí thấp kỹ năng biến mất hàng loạt, thất nghiệp cấu trúc." },
      { zh: "财富分配不均加剧，贫富差距扩大。", pinyin: "cái fù fēn pèi bù jūn jiā jù, pín fù chā jù kuò dà.", vi: "Phân phối tài sản không đều gia tăng, khoảng cách giàu nghèo mở rộng." },
    ],
    rebuttals: [
      { zh: "历史上每次技术革命最终都创造更多就业。", pinyin: "lì shǎng měi cì jì shù gé mìng zhōng yú dōu chuàng zào gèng duō jiù yè.", vi: "Lịch sử mỗi cuộc cách mạng công nghệ cuối cùng đều tạo ra nhiều việc làm hơn." },
      { zh: "AI催生全新行业：数据标注、提示工程、算法伦理。", pinyin: "AI cuī shēng quán xīn háng yè: shù jù biāo zhù, tí shì gōng chéng, suàn fǎ lún lǐ.", vi: "AI催生全新行业：数据标注、提示工程、算法伦理。" },
      { zh: "人机协作模式提升整体生产力。", pinyin: "rén jī xié zuò mó shì tí shēng zhěng tǐ shēng chǎn lì.", vi: "Chế độ hợp tác người-máy nâng cao năng suất tổng thể." },
    ],
    vocab: [
      { zh: "结构性失业", pinyin: "jié gòu xìng shī yè", vi: "Thất nghiệp cấu trúc" },
      { zh: "门槛", pinyin: "mén kǎn", vi: "Ngưỡng" },
      { zh: "贫富差距", pinyin: "pín fù chā jù", vi: "Khoảng cách giàu nghèo" },
      { zh: "数据标注", pinyin: "shù jù biāo zhù", vi: "Gán nhãn dữ liệu" },
      { zh: "提示工程", pinyin: "tí shì gōng chéng", vi: "Kỹ thuật prompt" },
    ],
    timeLimit: 240,
  },
  {
    id: "debate-social-media",
    title: "Mạng xã hội: lợi hay hại?",
    level: "HSK 6",
    motion: "社交媒体对青少年的危害大于益处。",
    motionVi: "Mạng xã hội gây hại cho thanh thiếu niên nhiều hơn lợi ích.",
    side: "affirmative",
    arguments: [
      { zh: "算法推荐制造信息茧房，极化认知。", pinyin: "suàn fǎ tuī jiàn zhì zào xìn xī jián fáng, jí huà rèn zhī.", vi: "Thuật toán tạo ra information cocoon, cực hóa nhận thức." },
      { zh: "网络暴力、隐私泄露、心理健康危机。", pinyin: "wǎng luò bào lì, yǐn sī xiè lù, xīn lǐ jiàn kāng wēi jī.", vi: "Bạo lực mạng, rò rỉ thông tin, khủng hoảng sức khỏe tinh thần." },
      { zh: "碎片化阅读削弱深度思考能力。", pinyin: "suì piàn huà yuè dú xuē ruò shēn dù sī kǎo néng lì.", vi: "Đọc mảnh vỡ làm suy yếu khả năng tư duy sâu." },
    ],
    rebuttals: [
      { zh: "打破信息壁垒，让边缘群体发声。", pinyin: "dǎ pò xìn xī bì lěi, ràng biān yuán qún tǐ fā shēng.", vi: "Phá vỡ rào cản thông tin, cho nhóm thiểu số tiếng nói." },
      { zh: "知识普及、技能学习、社群支持的重要渠道。", pinyin: "zhī shì pǔ jí, jì néng xué xí, shè qún zhī chí de zhòng yào qú dào.", vi: "Kênh quan trọng phổ cập kiến thức, học kỹ năng, hỗ trợ cộng đồng." },
      { zh: "关键在于媒介素养教育，而非禁止。", pinyin: "guān jiàn zài yú méi jiè sù yǎng jiào yù, ér fēi jìn zhǐ.", vi: "Chìa khóa nằm ở giáo dục media literacy, không phải cấm đoán." },
    ],
    vocab: [
      { zh: "信息茧房", pinyin: "xìn xī jián fáng", vi: "Information cocoon" },
      { zh: "极化", pinyin: "jí huà", vi: "Cực hóa" },
      { zh: "网络暴力", pinyin: "wǎng luò bào lì", vi: "Bạo lực mạng" },
      { zh: "媒介素养", pinyin: "méi jiè sù yǎng", vi: "Media literacy" },
      { zh: "碎片化", pinyin: "suì piàn huà", vi: "Mảnh vỡ" },
    ],
    timeLimit: 300,
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function PresentationDebatePage() {
  const [activeTab, setActiveTab] = useState<"presentation" | "debate">("presentation");
  const [selectedTopic, setSelectedTopic] = useState<PresentationTopic | DebateTopic | null>(PRESENTATION_TOPICS[0]);
  const [phase, setPhase] = useState<"prep" | "speaking" | "review">("prep");
  const [prepTime, setPrepTime] = useState(60);
  const [speakTime, setSpeakTime] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [metrics, setMetrics] = useState<{
    duration: number;
    wordsPerMinute: number;
    toneAccuracy: number;
    fillerCount: number;
    structureScore: number;
    vocabularyScore: number;
    fluencyScore: number;
  } | null>(null);
  const [aiFeedback, setAiFeedback] = useState<{
    strengths: string[];
    improvements: string[];
    structure: string;
    vocabulary: string;
    grammar: string;
    pronunciation: string;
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

  const startPrep = useCallback(() => {
    setPhase("prep");
    setPrepTime(selectedTopic ? (selectedTopic as PresentationTopic).timeLimit : 60);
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
  }, [selectedTopic]);

  const startSpeaking = useCallback(() => {
    if (!selectedTopic) return;
    setPhase("speaking");
    setSpeakTime((selectedTopic as PresentationTopic).timeLimit);
    speakTimerRef.current = setInterval(() => {
      setSpeakTime((t) => {
        if (t <= 1) {
          clearInterval(speakTimerRef.current!);
          finishSpeaking();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [selectedTopic]);

  const finishSpeaking = useCallback(() => {
    setPhase("review");
    // Simulate metrics calculation
    const words = transcript.split(/\s+/).filter(Boolean).length;
    const duration = (selectedTopic as PresentationTopic).timeLimit - speakTime;
    const wpm = Math.round((words / duration) * 60);
    
    setMetrics({
      duration,
      wordsPerMinute: wpm,
      toneAccuracy: 75 + Math.random() * 20,
      fillerCount: Math.floor(Math.random() * 5),
      structureScore: 70 + Math.random() * 25,
      vocabularyScore: 65 + Math.random() * 30,
      fluencyScore: 70 + Math.random() * 25,
    });

    // Simulate AI feedback
    setTimeout(() => {
      setAiFeedback({
        strengths: [
          "Cấu trúc bài nói rõ ràng, có mở đầu - thân bài - kết luận",
          "Từ vựng chuyên ngành sử dụng khá đúng ngữ cảnh",
          "Ngữ pháp cơ bản đúng, ít lỗi nghiêm trọng",
        ],
        improvements: [
          "Cần giảm từ ngữ lặp (那个、然后、就是) - có " + Math.floor(Math.random() * 5) + " lần",
          "Thanh điệu vẫn còn bị phẳng, cần tập nhấn mạnh ý chính",
          "Kết nối giữa các ý chưa mượt mà, cần thêm từ liên kết",
        ],
        structure: "Bài nói có 3 phần rõ rệt, nhưng chuyển đoạn giữa thân bài và kết luận hơi gấp.",
        vocabulary: "Đã dùng được từ vựng HSK 5-6 (可持续发展、结构性失业), nhưng còn lặp từ đơn giản.",
        grammar: "Câu phức còn ít, chủ yếu câu đơn. Nên dùng更多连词 (不仅……而且、虽然……但是).",
        pronunciation: "Thanh điệu 1, 4 khá tốt, thanh 2, 3 còn nhầm. Nên luyện minimal pairs.",
      });
    }, 1000);
  }, [transcript, selectedTopic, speakTime]);

  const resetSession = useCallback(() => {
    stopSpeaking();
    clearInterval(prepTimerRef.current);
    clearInterval(speakTimerRef.current);
    setPhase("prep");
    setPrepTime(60);
    setSpeakTime(0);
    setTranscript("");
    setMetrics(null);
    setAiFeedback(null);
    setStep("idle");
    setCurrentMetrics(null);
  }, []);

  const handleTranscriptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTranscript(e.target.value);
  }, []);

  const isRecording = speech.state === "listening" || speech.state === "speaking";

  const currentTopic = selectedTopic as PresentationTopic | DebateTopic;
  const isPresentation = activeTab === "presentation";

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "result" && currentMetrics && phase === "speaking") {
      // In real implementation, append STT result to transcript
      // setTranscript(prev => prev + " " + sttResult);
      setStep("idle");
    }
  }, [step, currentMetrics, phase]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Bài phát biểu / Tranh biện (HSK 4+)</h1>
          <p className="text-sm text-muted-foreground">
            {isPresentation ? "Presentation: chuẩn bị 1-2' → nói 2-4' → AI chấm cấu trúc/từ vựng/ngữ pháp/phát âm" : "Debate: chọn phía'affirmative/negative' → lập luận 3 điểm → phản biện → AI chấm"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetSession} disabled={phase === "prep" && !prepTimerRef.current}>
            <RotateCcw className="h-4 w-4 mr-1" /> Làm lại
          </Button>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={value => { if (value === "presentation" || value === "debate") setActiveTab(value); }}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="presentation">
            <FileText className="h-4 w-4 mr-1" /> Presentation
          </TabsTrigger>
          <TabsTrigger value="debate">
            <MessageSquare className="h-4 w-4 mr-1" /> Debate
          </TabsTrigger>
        </TabsList>

        <TabsContent value="presentation">
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              {PRESENTATION_TOPICS.map((topic) => (
                <Button
                  key={topic.id}
                  variant={selectedTopic?.id === topic.id ? "primary" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSelectedTopic(topic);
                    resetSession();
                  }}
                  className="whitespace-nowrap"
                >
                  {topic.title} ({topic.level})
                </Button>
              ))}
            </div>

            {selectedTopic && "category" in selectedTopic && (
              <Card className="rounded-2xl border border-border p-4 shadow-sm">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold hanzi">{selectedTopic.title}</h3>
                    <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded">{selectedTopic.level}</span>
                  </div>
                  <p className="text-muted-foreground">{selectedTopic.promptVi}</p>
                  <p className="text-primary font-medium hanzi">{selectedTopic.prompt}</p>

                  <div className="pt-3 border-t">
                    <p className="font-medium text-sm text-muted-foreground">Cấu trúc gợi ý ({selectedTopic.timeLimit / 60} phút):</p>
                    <div className="space-y-1 mt-2">
                      {selectedTopic.structure.map((s, idx) => (
                        <div key={idx} className="flex gap-2 text-sm p-2 bg-muted/50 rounded">
                          <span className="font-medium text-primary w-20">{s.label}</span>
                          <span className="hanzi flex-1">{s.zh}</span>
                          {showVi && <span className="text-muted-foreground">{s.vi}</span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <p className="font-medium text-sm text-muted-foreground">Từ vựng chủ đề:</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedTopic.vocab.map((v) => (
                        <span key={v.zh} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                          {v.zh} ({v.pinyin}) — {v.vi}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="debate">
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              {DEBATE_TOPICS.map((topic) => (
                <Button
                  key={topic.id}
                  variant={selectedTopic?.id === topic.id ? "primary" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSelectedTopic(topic);
                    resetSession();
                  }}
                  className="whitespace-nowrap"
                >
                  {topic.title} ({topic.level})
                </Button>
              ))}
            </div>

            {selectedTopic && "motion" in selectedTopic && (
              <Card className="rounded-2xl border border-border p-4 shadow-sm">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold hanzi">{selectedTopic.title}</h3>
                    <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded">{selectedTopic.level}</span>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="font-medium text-amber-800">Đề bài:</p>
                    <p className="hanzi mt-1">{selectedTopic.motion}</p>
                    {showVi && <p className="text-sm text-amber-700 mt-1">{selectedTopic.motionVi}</p>}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <p className="font-medium text-emerald-800 flex items-center gap-1">
                        <Brain className="h-4 w-4" /> Lập luận chính ({selectedTopic.side === "affirmative" ? "Phía đồng ý" : "Phía phản đối"}):
                      </p>
                      <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                        {selectedTopic.arguments.map((arg, idx) => (
                          <li key={idx} className="hanzi">{arg.zh}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="font-medium text-red-800 flex items-center gap-1">
                        <Target className="h-4 w-4" /> Phản biện dự kiến:
                      </p>
                      <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                        {selectedTopic.rebuttals.map((rep, idx) => (
                          <li key={idx} className="hanzi">{rep.zh}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t">
                    <p className="font-medium text-sm text-muted-foreground">Từ vựng chủ đề:</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedTopic.vocab.map((v) => (
                        <span key={v.zh} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                          {v.zh} ({v.pinyin}) — {v.vi}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {phase === "prep" && (
        <Card className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-6 shadow-sm">
          <div className="text-center">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="text-4xl font-bold text-primary tabular-nums">{formatTime(prepTime)}</div>
              <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                <Progress value={((selectedTopic as PresentationTopic).timeLimit - prepTime) / (selectedTopic as PresentationTopic).timeLimit * 100} className="h-full" />
              </div>
            </div>
            <p className="text-lg text-muted-foreground">Thời gian chuẩn bị: suy nghĩ dàn ý, ghi từ khóa</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => { clearInterval(prepTimerRef.current); startSpeaking(); }}>
                Bắt đầu nói ngay
              </Button>
            </div>
          </div>
        </Card>
      )}

      {phase === "speaking" && (
        <Card className="rounded-2xl border-2 border-red-300 bg-red-50 p-6 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-3xl font-bold text-red-600 tabular-nums">{formatTime(speakTime)}</div>
              <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                <Progress value={((selectedTopic as PresentationTopic).timeLimit - speakTime) / (selectedTopic as PresentationTopic).timeLimit * 100} className="h-full bg-red-500" />
              </div>
            </div>

            <Textarea
              placeholder="Ghi chú ý chính, từ khóa, dàn ý tại đây... (không chấm điểm phần này)"
              value={transcript}
              onChange={handleTranscriptChange}
              className="min-h-[150px] font-mono text-sm"
              rows={8}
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
                aria-label={isRecording ? "Dừng ghi âm" : "Nói bài"}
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
                  ? "Đang ghi âm… nói bài phát biểu"
                  : isAISpeaking
                  ? "AI đang nói…"
                  : "Bấm micro rồi nói bài (có thể nói giữa chừng, không cần một hơi)"}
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
          </div>
        </Card>
      )}

      {phase === "review" && metrics && (
        <div className="space-y-6">
          <Card className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-emerald-800 flex items-center gap-2 mb-4">
              <Award className="h-6 w-6" /> Kết quả chấm điểm
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="p-4 bg-white rounded-xl border">
                <p className="text-3xl font-bold text-primary">{metrics.duration}s</p>
                <p className="text-xs text-muted-foreground">Thời gian</p>
              </div>
              <div className="p-4 bg-white rounded-xl border">
                <p className="text-3xl font-bold text-emerald-600">{metrics.wordsPerMinute}</p>
                <p className="text-xs text-muted-foreground">Từ/phút</p>
              </div>
              <div className="p-4 bg-white rounded-xl border">
                <p className="text-3xl font-bold text-amber-600">{Math.round(metrics.toneAccuracy)}%</p>
                <p className="text-xs text-muted-foreground">Thanh điệu</p>
              </div>
              <div className="p-4 bg-white rounded-xl border">
                <p className="text-3xl font-bold text-red-600">{metrics.fillerCount}</p>
                <p className="text-xs text-muted-foreground">Từ lặp (filler)</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-white rounded-xl border">
                <p className="font-medium text-muted-foreground">Cấu trúc</p>
                <div className="mt-2">
                  <Progress value={metrics.structureScore} className="h-3" />
                  <p className="text-2xl font-bold text-primary mt-1">{Math.round(metrics.structureScore)}%</p>
                </div>
              </div>
              <div className="p-4 bg-white rounded-xl border">
                <p className="font-medium text-muted-foreground">Từ vựng</p>
                <div className="mt-2">
                  <Progress value={metrics.vocabularyScore} className="h-3" />
                  <p className="text-2xl font-bold text-emerald-600 mt-1">{Math.round(metrics.vocabularyScore)}%</p>
                </div>
              </div>
              <div className="p-4 bg-white rounded-xl border">
                <p className="font-medium text-muted-foreground">Sự trôi chảy</p>
                <div className="mt-2">
                  <Progress value={metrics.fluencyScore} className="h-3" />
                  <p className="text-2xl font-bold text-amber-600 mt-1">{Math.round(metrics.fluencyScore)}%</p>
                </div>
              </div>
            </div>
          </Card>

          {aiFeedback && (
            <Card className="rounded-2xl border border-border p-6 shadow-sm">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2 mb-4">
                <Brain className="h-6 w-6" /> Phản hồi AI chi tiết
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <p className="font-medium text-emerald-800 flex items-center gap-1 mb-2">
                    <Star className="h-4 w-4" /> Điểm mạnh
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {aiFeedback.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="font-medium text-amber-800 flex items-center gap-1 mb-2">
                    <TrendingUp className="h-4 w-4" /> Cần cải thiện
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {aiFeedback.improvements.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="grid gap-3 mt-4">
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground">Cấu trúc</p>
                  <p className="text-sm">{aiFeedback.structure}</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground">Từ vựng</p>
                  <p className="text-sm">{aiFeedback.vocabulary}</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground">Ngữ pháp</p>
                  <p className="text-sm">{aiFeedback.grammar}</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground">Phát âm</p>
                  <p className="text-sm">{aiFeedback.pronunciation}</p>
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-center gap-2">
            <Button onClick={resetSession} size="lg">
              <RotateCcw className="h-4 w-4 mr-1" /> Luyện lại chủ đề này
            </Button>
            <Button variant="outline" onClick={() => resetSession()} size="lg">
              Chọn chủ đề khác
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Hướng dẫn</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>Presentation: chuẩn bị 1-2 phút → nói 2-4 phút liên tục. AI chấm: cấu trúc (mở đầu/thân bài/kết luận), từ vựng (độ đa dạng, đúng ngữ cảnh), ngữ pháp (câu phức, liên từ), phát âm (thanh điệu, ngữ điệu).</li>
          <li>Debate: chọn phía đồng ý/phản đối → chuẩn bị 3 lập luận → nói 3 phút → AI chấm logic, từ vựng tranh biện, phản biện.</li>
          <li>Ghi chú ý chính trong khung văn bản (không chấm điểm phần này).</li>
          <li>Bấm micro để nói; có thể dừng giữa chừng, nói theo ý mình.</li>
          <li>Yêu cầu HSK 4+ (có cấu trúc bài nói, từ vựng trừu tượng, câu phức).</li>
        </ul>
      </div>
    </div>
  );
}