"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, MessageSquare, Bot, Target, HelpCircle, Shield, Heart, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import { cn } from "@/lib/utils";

export type ConversationMode = "free" | "coach" | "mission";
export type ConversationRole = "user" | "assistant";

export interface Message {
  id: string;
  role: ConversationRole;
  content: string;
  pinyin?: string;
  timestamp: number;
  metrics?: {
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
  };
  coachFeedback?: {
    pronunciation: string;
    grammar: string;
    vocabulary: string;
  };
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  level: "Mới bắt đầu" | "HSK 1" | "HSK 2" | "HSK 3" | "HSK 4+";
  scenario: string;
  openingZh: string;
  openingPinyin: string;
  openingVi: string;
  objectives: string[];
  vocab: { zh: string; pinyin: string; vi: string }[];
  maxTurns: number;
}

const MAX_LIFELINE = 3;

export const MISSIONS: Mission[] = [
  {
    id: "mission-restaurant",
    title: "Gọi món ở nhà hàng",
    description: "Luyện gọi món, hỏi menu, yêu cầu đặc biệt",
    level: "HSK 1",
    scenario: "Bạn đang ngồi ở nhà hàng Trung Quốc, nhân viên đến hỏi món.",
    openingZh: "您好，请问您想点什么？",
    openingPinyin: "nín hǎo, qǐng wèn nín xiǎng diǎn shén me?",
    openingVi: "Chào bạn, bạn muốn gọi gì?",
    objectives: [
      "Gọi một món chính",
      "Yêu cầu ít cay/không cay",
      "Gọi thêm đồ uống",
      "Hỏi giá hoặc thanh toán",
    ],
    vocab: [
      { zh: "菜单", pinyin: "cài dān", vi: "Thực đơn" },
      { zh: "推荐", pinyin: "tuī jiàn", vi: "Gợi ý" },
      { zh: "不辣", pinyin: "bù là", vi: "Không cay" },
      { zh: "买单", pinyin: "mǎi dān", vi: "Thanh toán" },
    ],
    maxTurns: 8,
  },
  {
    id: "mission-hotel",
    title: "Đặt phòng khách sạn",
    description: "Luyện đặt phòng, hỏi tiện nghi, check-in",
    level: "HSK 2",
    scenario: "Bạn gọi điện cho khách sạn để đặt phòng.",
    openingZh: "您好，请问需要订什么类型的房间？",
    openingPinyin: "nín hǎo, qǐng wèn xū yào dìng shén me lèi xíng de fáng jiān?",
    openingVi: "Chào bạn, bạn muốn đặt loại phòng nào?",
    objectives: [
      "Đặt phòng đơn/phòng đôi",
      "Hỏi có WiFi/điều hòa không",
      "Xác nhận giá và check-in time",
      "Để số điện thoại liên lạc",
    ],
    vocab: [
      { zh: "单人间", pinyin: "dān rén jiān", vi: "Phòng đơn" },
      { zh: "双人间", pinyin: "shuāng rén jiān", vi: "Phòng đôi" },
      { zh: "入住", pinyin: "rù zhù", vi: "Check-in" },
      { zh: "退房", pinyin: "tuì fáng", vi: "Check-out" },
    ],
    maxTurns: 8,
  },
  {
    id: "mission-interview",
    title: "Phỏng vấn việc làm",
    description: "Luyện giới thiệu bản thân, trả lời câu hỏi phỏng vấn",
    level: "HSK 3",
    scenario: "Bạn đang phỏng vấn cho một vị trí sử dụng tiếng Trung.",
    openingZh: "请做一下自我介绍。",
    openingPinyin: "qǐng zuò yī xià zì wǒ jiè shào.",
    openingVi: "Làm ơn giới thiệu bản thân.",
    objectives: [
      "Giới thiệu tên, quốc tịch, học vấn",
      "Nêu kinh nghiệm liên quan",
      "Trả lời: tại sao muốn làm việc này",
      "Hỏi về lương/phúc lợi",
    ],
    vocab: [
      { zh: "面试", pinyin: "miàn shì", vi: "Phỏng vấn" },
      { zh: "经验", pinyin: "jīng yàn", vi: "Kinh nghiệm" },
      { zh: "优势", pinyin: "yōu shì", vi: "Ưu điểm" },
      { zh: "薪资", pinyin: "xīn zī", vi: "Lương" },
    ],
    maxTurns: 10,
  },
  {
    id: "mission-doctor",
    title: "Khám bệnh",
    description: "Luyện mô tả triệu chứng, hỏi đơn thuốc",
    level: "HSK 2",
    scenario: "Bạn đang ở phòng khám, bác sĩ hỏi triệu chứng.",
    openingZh: "您哪里不舒服？",
    openingPinyin: "nín nǎ lǐ bù shū fu?",
    openingVi: "Bạn đâu không khỏe?",
    objectives: [
      "Mô tả đau đầu, đau họng, sốt",
      "Nói bao lâu rồi",
      "Hỏi thuốc uống như thế nào",
      "Hỏi cần kiêng gì không",
    ],
    vocab: [
      { zh: "发烧", pinyin: "fā shāo", vi: "Sốt" },
      { zh: "嗓子疼", pinyin: "sǎng zi téng", vi: "Đau họng" },
      { zh: "吃药", pinyin: "chī yào", vi: "Uống thuốc" },
      { zh: "忌口", pinyin: "jì kǒu", vi: "Kiêng khem" },
    ],
    maxTurns: 8,
  },
  {
    id: "mission-rent",
    title: "Thuê nhà",
    description: "Luyện hỏi giá, điều kiện, ký hợp đồng",
    level: "HSK 3",
    scenario: "Bạn xem căn hộ và nói chuyện với chủ nhà.",
    openingZh: "这间房子每月租金多少？",
    openingPinyin: "zhè jiān fáng zi měi yuè zū jīn duō shǎo?",
    openingVi: "Căn phòng này thuê bao nhiêu một tháng?",
    objectives: [
      "Hỏi giá thuê và tiền đặt cọc",
      "Hỏi có nước/điện/Internet không",
      "Thỏa thuận ngày chuyển vào",
      "Hỏi về hợp đồng và tiền phạt",
    ],
    vocab: [
      { zh: "押金", pinyin: "yā jīn", vi: "Tiền đặt cọc" },
      { zh: "合同", pinyin: "hé tóng", vi: "Hợp đồng" },
      { zh: "水电费", pinyin: "shuǐ diàn fèi", vi: "Tiền nước điện" },
      { zh: "转租", pinyin: "zhuǎn zū", vi: "Chuyển thuê" },
    ],
    maxTurns: 10,
  },
  {
    id: "mission-directions",
    title: "Hỏi đường / Gọi xe",
    description: "Luyện chỉ đường, gọi Grab/DiDi, báo địa chỉ",
    level: "HSK 1",
    scenario: "Bạn đang trên đường, cần hỏi đường hoặc gọi xe.",
    openingZh: "师傅，去机场怎么走？",
    openingPinyin: "shī fu, qù jī chǎng zěn me zǒu?",
    openingVi: "Anh ơi, đi sân bay đường nào?",
    objectives: [
      "Báo địa chỉ đích",
      "Hỏi bao lâu đến",
      "Hỏi giá cước",
      "Nhắc lái xe chậm lại / đường nào",
    ],
    vocab: [
      { zh: "机场", pinyin: "jī chǎng", vi: "Sân bay" },
      { zh: "高速", pinyin: "gāo sù", vi: "Đường cao tốc" },
      { zh: "堵车", pinyin: "dǔ chē", vi: "Kẹt xe" },
      { zh: "导航", pinyin: "dǎo háng", vi: "Định vị/GPS" },
    ],
    maxTurns: 6,
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function AIConversationPage() {
  const [activeMode, setActiveMode] = useState<ConversationMode>("free");
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentMission, setCurrentMission] = useState<Mission | null>(MISSIONS[0]);
  const [turnCount, setTurnCount] = useState(0);
  const [lifelineUsed, setLifelineUsed] = useState(0);
  const [showVi, setShowVi] = useState(false);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [metrics, setMetrics] = useState<{ onsetLatency: number; toneAccuracy: number; charsPerMinute: number } | null>(null);
  const [coachFeedback, setCoachFeedback] = useState<{ pronunciation: string; grammar: string; vocabulary: string } | null>(null);
  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const speech = useSpeechMetrics({
    onResult: (result) => {
      setMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
        charsPerMinute: result.metrics.charsPerMinute,
      });
      setStep("result");
    },
  });

  const handleRecord = useCallback(async () => {
    if (step === "idle") {
      stopSpeaking();
      setStep("listening");
      setMetrics(null);
      setCoachFeedback(null);
      await speech.startRecording();
    } else if (step === "listening") {
      speech.stopRecording();
    }
  }, [step, speech]);

  const addMessage = useCallback((role: ConversationRole, content: string, pinyin?: string, extra?: Partial<Message>) => {
    const newMessage: Message = {
      id: crypto.randomUUID(),
      role,
      content,
      pinyin,
      timestamp: Date.now(),
      ...extra,
    };
    setMessages((prev) => [...prev, newMessage]);
    return newMessage;
  }, []);

  const speakAI = useCallback(async (text: string) => {
    setIsAISpeaking(true);
    await speakChinese(text, 0.9);
    setIsAISpeaking(false);
  }, []);

  const simulateAIResponse = useCallback(async (userMessage: string) => {
    setIsAISpeaking(true);
    
    // Simulate AI thinking
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));
    
    let response = "";
    let responsePinyin = "";
    
    if (activeMode === "mission" && currentMission) {
      // Mission-specific responses
      const responses = [
        { zh: "好的，明白了。", pinyin: "hǎo de, míng bái le." },
        { zh: "请问还有其他要求吗？", pinyin: "qǐng wèn hái yǒu qí tā yāo qiú ma?" },
        { zh: "这个没问题。", pinyin: "zhè ge méi wèn tí." },
        { zh: "请稍等，我帮您查一下。", pinyin: "qǐng shāo děng, wǒ bāng nín chá yī xià." },
        { zh: "好的，那我们就这么定了。", pinyin: "hǎo de, nà wǒ men jiù zhè me dìng le." },
      ];
      const idx = Math.floor(Math.random() * responses.length);
      response = responses[idx].zh;
      responsePinyin = responses[idx].pinyin;
    } else if (activeMode === "coach") {
      // Coach mode - give feedback + continue conversation
      const feedback = [
        "发音不错，注意 \"zh\" 和 \"z\" 的区别。",
        "语法正确，可以加上 \"了\" 表示完成。",
        "词汇用得很好，再加一个连词会更自然。",
      ];
      const fb = feedback[Math.floor(Math.random() * feedback.length)];
      response = fb + " 请继续说。";
      responsePinyin = "";
    } else {
      // Free talk - natural conversation
      const freeResponses = [
        { zh: "真的吗？那后来怎么样了？", pinyin: "zhēn de ma? nà hòu lái zěn me yàng le?" },
        { zh: "我也有类似的经历。", pinyin: "wǒ yě yǒu lèi sì de jīng lì." },
        { zh: "有意思，能多说一点吗？", pinyin: "yǒu yì si, néng duō shuō yī diǎn ma?" },
        { zh: "我明白了，谢谢你分享。", pinyin: "wǒ míng bái le, xiè xiè nǐ fēn xiǎng." },
      ];
      const resp = freeResponses[Math.floor(Math.random() * freeResponses.length)];
      response = resp.zh;
      responsePinyin = resp.pinyin;
    }
    
    addMessage("assistant", response, responsePinyin);
    await speakChinese(response, 0.9);
    setIsAISpeaking(false);
    setTurnCount((prev) => prev + 1);
  }, [activeMode, currentMission, addMessage]);

  const handleUserResponse = useCallback(async () => {
    if (!metrics) return;
    
    const userMessage = "用户的语音输入"; // In real implementation, this would be STT result
    const newMsg = addMessage("user", userMessage, "", { metrics });
    
    if (activeMode === "coach") {
      // Generate coach feedback
      const feedback = {
        pronunciation: metrics.toneAccuracy > 80 ? "Thanh điệu tốt!" : "Chú ý thanh điệu, hãy nghe mẫu và thử lại.",
        grammar: "Cấu trúc câu đúng.",
        vocabulary: "Từ vựng phù hợp.",
      };
      setCoachFeedback(feedback);
      newMsg.coachFeedback = feedback;
    }
    
    await simulateAIResponse(userMessage);
  }, [metrics, activeMode, addMessage, simulateAIResponse]);

  const toggleLifeline = useCallback(() => {
    if (lifelineUsed >= MAX_LIFELINE) {
      toast.info("Đã dùng hết pheo cứu sinh trong phiên này.");
      return;
    }
    setShowVi(true);
    setLifelineUsed((prev) => prev + 1);
  }, [lifelineUsed]);

  const resetConversation = useCallback(() => {
    stopSpeaking();
    setMessages([]);
    setTurnCount(0);
    setLifelineUsed(0);
    setShowVi(false);
    setStep("idle");
    setMetrics(null);
    setCoachFeedback(null);
  }, []);

  const switchMission = useCallback((mission: Mission) => {
    setCurrentMission(mission);
    resetConversation();
    // Auto-send opening message from AI
    setTimeout(() => {
      addMessage("assistant", mission.openingZh, mission.openingPinyin);
      speakChinese(mission.openingZh, 0.9);
      setTurnCount(1);
    }, 300);
  }, [addMessage, resetConversation]);

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "result" && metrics) {
      handleUserResponse();
    }
  }, [step, metrics, handleUserResponse]);

  const isRecording = speech.state === "listening" || speech.state === "speaking";
  const currentMissionObj = currentMission;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Hội thoại AI</h1>
          <p className="text-sm text-muted-foreground">
            {activeMode === "free" && "Free Talk: trò chuyện tự do, AI ≤ 25 chữ/lượt, tỷ lệ nói ≥ 70%"}
            {activeMode === "coach" && "Coach: phản hồi 3 ý (phát âm/ngữ pháp/từ vựng) sau mỗi lượt"}
            {activeMode === "mission" && `Mission: ${currentMissionObj?.title} — ${currentMissionObj?.scenario}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={toggleLifeline} disabled={lifelineUsed >= MAX_LIFELINE}>
            {showVi ? "Ẩn gợi ý" : `Pheo cứu sinh (${lifelineUsed}/${MAX_LIFELINE})`}
          </Button>
          <Button variant="outline" size="sm" onClick={resetConversation}>
            <RotateCcw className="h-4 w-4 mr-1" /> Mới
          </Button>
        </div>
      </header>

      <Tabs value={activeMode} onValueChange={value => { if (value === "free" || value === "coach" || value === "mission") setActiveMode(value); }}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="free">
            <MessageSquare className="h-4 w-4 mr-1" /> Free Talk
          </TabsTrigger>
          <TabsTrigger value="coach">
            <Bot className="h-4 w-4 mr-1" /> Coach
          </TabsTrigger>
          <TabsTrigger value="mission">
            <Target className="h-4 w-4 mr-1" /> Missions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="free">
          <div className="mt-4">
            <Card className="rounded-2xl border border-border p-4 shadow-sm">
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Sparkles className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Chào bạn! Tôi là AI luyện nói tiếng Trung.</p>
                    <p className="text-sm">Bấm micro bên dưới để bắt đầu nói chuyện.</p>
                    <p className="text-xs">Tôi sẽ trả lời ngắn, luôn kết thúc bằng câu hỏi mở.</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex gap-3",
                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2",
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground rounded-tr-none"
                            : "bg-muted text-foreground rounded-tl-none"
                        )}
                      >
                        <p className="hanzi">{msg.content}</p>
                        {msg.pinyin && <p className="text-xs text-primary/80 mt-1">{msg.pinyin}</p>}
                        {msg.metrics && (
                          <div className="flex gap-3 mt-1 text-[10px] text-muted-foreground">
                            <span>{msg.metrics.onsetLatency}ms</span>
                            <span>{Math.round(msg.metrics.toneAccuracy)}%</span>
                            <span>{msg.metrics.charsPerMinute} z/phút</span>
                          </div>
                        )}
                        {msg.coachFeedback && (
                          <div className="mt-2 p-2 bg-primary/10 rounded text-xs space-y-1">
                            <div><strong>Phát âm:</strong> {msg.coachFeedback.pronunciation}</div>
                            <div><strong>Ngữ pháp:</strong> {msg.coachFeedback.grammar}</div>
                            <div><strong>Từ vựng:</strong> {msg.coachFeedback.vocabulary}</div>
                          </div>
                        )}
                      </div>
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0", msg.role === "user" ? "bg-primary/10" : "bg-muted")}>
                        {msg.role === "user" ? <Heart className="h-4 w-4 text-primary" /> : <Bot className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="coach">
          <div className="mt-4">
            <Card className="rounded-2xl border border-border p-4 shadow-sm">
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Bot className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Chế độ Coach: sau mỗi lượt bạn nói, AI sẽ cho phản hồi 3 ý:</p>
                    <ul className="list-disc pl-5 mt-2 text-sm space-y-1">
                      <li>Phát âm & thanh điệu</li>
                      <li>Ngữ pháp</li>
                      <li>Từ vựng</li>
                    </ul>
                    <p className="text-xs mt-2">Bấm micro để bắt đầu.</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex gap-3",
                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2",
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground rounded-tr-none"
                            : "bg-muted text-foreground rounded-tl-none"
                        )}
                      >
                        <p className="hanzi">{msg.content}</p>
                        {msg.pinyin && <p className="text-xs text-primary/80 mt-1">{msg.pinyin}</p>}
                        {msg.coachFeedback && (
                          <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                            <div className="flex items-center gap-1"><Shield className="h-3 w-3" /><strong> Phát âm:</strong> {msg.coachFeedback.pronunciation}</div>
                            <div className="flex items-center gap-1"><Bot className="h-3 w-3" /><strong> Ngữ pháp:</strong> {msg.coachFeedback.grammar}</div>
                            <div className="flex items-center gap-1"><Sparkles className="h-3 w-3" /><strong> Từ vựng:</strong> {msg.coachFeedback.vocabulary}</div>
                          </div>
                        )}
                      </div>
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0", msg.role === "user" ? "bg-primary/10" : "bg-muted")}>
                        {msg.role === "user" ? <Heart className="h-4 w-4 text-primary" /> : <Bot className="h-4 w-4 text-muted-foreground" />}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="mission">
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              {MISSIONS.map((mission) => (
                <Button
                  key={mission.id}
                  variant={currentMissionObj?.id === mission.id ? "primary" : "outline"}
                  size="sm"
                  onClick={() => switchMission(mission)}
                  className="whitespace-nowrap"
                >
                  {mission.title}
                </Button>
              ))}
            </div>

            {currentMissionObj && (
              <Card className="rounded-2xl border border-border p-4 shadow-sm">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">{currentMissionObj.scenario}</p>
                  <div className="flex flex-wrap gap-1">
                    {currentMissionObj.vocab.map((v) => (
                      <span key={v.zh} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded">
                        {v.zh} ({v.pinyin}) — {v.vi}
                      </span>
                    ))}
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-xs font-medium text-muted-foreground">Mục tiêu:</p>
                    <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                      {currentMissionObj.objectives.map((obj, i) => (
                        <li key={i}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {activeMode === "mission" && currentMissionObj && turnCount >= currentMissionObj.maxTurns && (
        <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
          <p className="font-semibold text-emerald-700">🎉 Hoàn thành mission!</p>
          <p className="text-sm text-emerald-600 mt-1">Bạn đã đạt đủ số lượt hội thoại. Bấm \&quot;Mới\&quot; để chơi lại.</p>
        </div>
      )}

      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={handleRecord}
          disabled={speech.state === "processing" || isRecording || isAISpeaking || (activeMode === "mission" && turnCount >= (currentMissionObj?.maxTurns ?? 999))}
          className={cn(
            "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
            isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-primary hover:bg-primary/90",
            speech.state === "processing" && "opacity-70",
            isAISpeaking && "opacity-50 cursor-not-allowed",
          )}
          aria-label={isRecording ? "Dừng ghi âm" : "Bắt đầu nói"}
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
            ? "Đang phân tích..."
            : isRecording
            ? "Đang nghe… nói ngay"
            : isAISpeaking
            ? "AI đang nói…"
            : activeMode === "mission" && turnCount >= (currentMissionObj?.maxTurns ?? 999)
            ? "Mission hoàn thành"
            : "Bấm micro rồi nói"}
        </p>
        {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
      </div>

      {metrics && (
        <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="text-muted-foreground">Độ trễ</p>
            <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="text-muted-foreground">Thanh điệu</p>
            <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="text-muted-foreground">Tốc độ</p>
            <p className="font-semibold text-foreground">{metrics.charsPerMinute} z/phút</p>
          </div>
        </div>
      )}

      {coachFeedback && activeMode === "coach" && (
        <Card className="mt-4 border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="font-semibold text-amber-800 flex items-center gap-2">
              <Bot className="h-4 w-4" /> Phản hồi Coach
            </p>
            <div className="mt-2 grid gap-2 text-sm">
              <div className="p-2 bg-white rounded border"><strong>Phát âm:</strong> {coachFeedback.pronunciation}</div>
              <div className="p-2 bg-white rounded border"><strong>Ngữ pháp:</strong> {coachFeedback.grammar}</div>
              <div className="p-2 bg-white rounded border"><strong>Từ vựng:</strong> {coachFeedback.vocabulary}</div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Lưu ý</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>Free Talk: AI trả lời ≤ 25 chữ, luôn kết thúc bằng câu hỏi mở; bạn nói ≥ 70% thời gian.</li>
          <li>Coach: Sau mỗi lượt, AI cho 3 ý phản hồi (phát âm, ngữ pháp, từ vựng).</li>
          <li>Missions: Nhập vai tình huống thực tế (gọi món, thuê nhà, phỏng vấn...). Pheo cứu sinh 3 lần/phiên.</li>
          <li>Micro chỉ bật khi bạn bấm; không đỏ/không điểm trong lúc nói; &quot;Sai cũng được — cứ nói theo ý bạn&quot;.</li>
        </ul>
      </div>
    </div>
  );
}