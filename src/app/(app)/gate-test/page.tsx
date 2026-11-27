"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, CheckCircle, AlertCircle, Lock, ArrowRight, Trophy, Flame, Unlock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth/context";
import { logSession } from "@/lib/progress";
import type { Skill } from "@/lib/plan/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const LEVELS = [
  { id: "hsk1", label: "HSK 1", words: 150, passingScore: 80 },
  { id: "hsk2", label: "HSK 2", words: 300, passingScore: 80 },
  { id: "hsk3", label: "HSK 3", words: 600, passingScore: 80 },
  { id: "hsk4", label: "HSK 4", words: 1200, passingScore: 80 },
  { id: "hsk5", label: "HSK 5", words: 2500, passingScore: 80 },
  { id: "hsk6", label: "HSK 6", words: 5000, passingScore: 80 },
];

const GATE_TEST_QUESTIONS: Record<string, Array<{ question: string; options: string[]; answer: number; skill: Skill }>> = {
  hsk1: [
    { question: "你好 (nǐ hǎo) có nghĩa là gì?", options: ["Tạm biệt", "Xin chào", "Cảm ơn", "Xin lỗi"], answer: 1, skill: "vocab" },
    { question: "Chọn phát âm đúng của '我' (wǒ):", options: ["wò", "wǒ", "wō", "wó"], answer: 1, skill: "pinyin" },
    { question: "我 是 越南 人 (Wǒ shì Yuènán rén) - Tôi là người Việt. Từ '是' (shì) nghĩa là:", options: ["Có", "Là", "Không", "Đi"], answer: 1, skill: "grammar" },
    { question: "Nghe và chọn từ đúng: 音乐 (yīn yuè)", options: ["Âm nhạc", "Điện ảnh", "Thể thao", "Du lịch"], answer: 0, skill: "listening" },
    { question: "Viết đúng thứ tự nét của chữ: 人", options: ["Ngang trước,撇 sau", "撇 trước, ngang sau", "Hai nét ngang", "Một nét"], answer: 1, skill: "writing" },
    { question: "Dịch sang tiếng Trung: 'Tôi yêu bạn'", options: ["我爱你 (Wǒ ài nǐ)", "我喜欢你 (Wǒ xǐhuan nǐ)", "我是你 (Wǒ shì nǐ)", "我去你 (Wǒ qù nǐ)"], answer: 0, skill: "speaking" },
    { question: "Tones của '妈' (mā) là thanh:", options: ["Thanh 1 (ngang)", "Thanh 2 (sắc)", "Thanh 3 (huyền)", "Thanh 4 (nặng)"], answer: 0, skill: "pinyin" },
    { question: "完成句子: 我 ___ 中文 (Wǒ ___ Zhōngwén) - Tôi học tiếng Trung", options: ["学习 (xuéxí)", "吃 (chī)", "睡觉 (shuìjiào)", "跑步 (pǎobù)"], answer: 0, skill: "grammar" },
    { question: "Chọn từ trái nghĩa với '大' (dà - to):", options: ["小 (xiǎo)", "多 (duō)", "高 (gāo)", "长 (cháng)"], answer: 0, skill: "vocab" },
    { question: "Sắp xếp thành câu đúng: 你 / 好 / 吗 / ?", options: ["你好吗?", "好吗你?", "你好?", "吗好你?"], answer: 0, skill: "grammar" },
  ],
  hsk2: [
    { question: "因为...所以... (yīnwèi... suǒyǐ...) dùng để:", options: ["So sánh", "Nguyên nhân - kết quả", "Điều kiện", "Mục đích"], answer: 1, skill: "grammar" },
    { question: "发音正确的是:", options: ["zhōng guó", "zhòng guó", "zhōng guò", "zhǒng guó"], answer: 0, skill: "pinyin" },
    { question: "请帮我一个忙 (Qǐng bāng wǒ yí gè máng) nghĩa là:", options: ["Xin lỗi", "Làm ơn giúp tôi một chút", "Cảm ơn", "Không sao"], answer: 1, skill: "vocab" },
    { question: "Nghe và điền từ còn thiếu: 我 ___ 去北京 (Wǒ ___ qù Běijīng)", options: ["想 (xiǎng)", "不 (bù)", "很 (hěn)", "在 (zài)"], answer: 0, skill: "listening" },
    { question: "Thứ tự nét chữ '永' (yǒng) bắt đầu bằng nét:", options: ["点 (diǎn)", "横 (héng)", "竖 (shù)", "撇 (piě)"], answer: 0, skill: "writing" },
    { question: "Dịch: 'Chúc bạn sinh nhật vui vẻ'", options: ["生日快乐 (Shēngrì kuàilè)", "新年快乐 (Xīnnián kuàilè)", "圣诞快乐 (Shèngdàn kuàilè)", "中秋快乐 (Zhōngqiū kuàilè)"], answer: 0, skill: "speaking" },
    { question: "Thanh của '马' (mǎ) là:", options: ["Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4"], answer: 2, skill: "pinyin" },
    { question: "语法点 '了' (le) ở cuối câu biểu thị:", options: ["Quá khứ", "Hoàn thành", "Tiếp diễn", "Sự thay đổi"], answer: 3, skill: "grammar" },
    { question: "Đọc hiểu: '今天天气很好，我们去公园散步。' - Hôm nay thời tiết đẹp, chúng ta: ", options: ["Đi làm", "Đi dạo công viên", "Ở nhà", "Đi học"], answer: 1, skill: "reading" },
    { question: "Từ '慢' (màn) có nghĩa:", options: ["Nhanh", "Chậm", "To", "Nhỏ"], answer: 1, skill: "vocab" },
  ],
};

export default function GateTestPage() {
  const searchParams = useSearchParams();
  const levelId = searchParams.get("level") ?? "hsk1";
  return <GateAttempt key={levelId} levelId={levelId} />;
}

function GateAttempt({ levelId }: { levelId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [questions, setQuestions] = useState(GATE_TEST_QUESTIONS[levelId] ?? []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userLevel, setUserLevel] = useState<string>("beginner");

  const checkUserLevel = async (currentUser: typeof user) => {
    if (!currentUser) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase
        .from("Profile")
        .select("level")
        .eq("user_id", currentUser.id)
        .single();
      if (data) setUserLevel(data.level);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      checkUserLevel(user);
    }
  }, [user]);

  const handleAnswer = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleSubmit = () => {
    if (submitted || !questions.length) return;
    if (Object.keys(answers).length < questions.length) {
      alert("Vui lòng trả lời tất cả các câu hỏi!");
      return;
    }
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct++;
    });
    const percentage = Math.round((correct / questions.length) * 100);
    setScore(percentage);
    setPassed(correct * 100 >= questions.length * 80);
    logSession({ type: "test", score: correct, total: questions.length, examId: `gate-${levelId}-v1`, examKind: "unit" }, 0);
    setSubmitted(true);
    setShowResult(true);
  };

  const handleUnlockNext = async () => {
    if (!user) return;
    const currentLevelIndex = LEVELS.findIndex(l => l.id === levelId);
    if (currentLevelIndex >= 0 && currentLevelIndex < LEVELS.length - 1) {
      const nextLevel = LEVELS[currentLevelIndex + 1].id;
      try {
        const supabase = createSupabaseBrowserClient();
        await supabase
          .from("Profile")
          .update({ level: nextLevel, updated_at: new Date().toISOString() })
          .eq("user_id", user.id);
        alert(`Chúc mừng! Bạn đã mở khóa ${LEVELS[currentLevelIndex + 1].label}!`);
        router.push("/dashboard");
        router.refresh();
      } catch (err) {
        console.error(err);
        alert("Có lỗi xảy ra khi cập nhật cấp độ.");
      }
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setShowResult(false);
    setCurrentIndex(0);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  const levelInfo = LEVELS.find(l => l.id === levelId);
  if (!questions.length) return <div className="space-y-2">
    <h1 className="text-xl font-semibold">Cấp này chưa có Gate Test</h1>
    <Link className="underline" href="/hsk-mock">Mở đề luyện</Link>
  </div>;
  const progress = ((currentIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="text-center">
          <div className="flex items-center justify-center gap-2 text-primary mb-2">
            <Lock className="h-6 w-6" />
            <h1 className="text-2xl font-bold">Gate Test - {levelInfo?.label}</h1>
          </div>
          <p className="text-muted-foreground">Cần đạt ≥ 80% để mở khóa cấp độ tiếp theo</p>
        </header>

        <Progress value={progress} className="h-2" />

        {showResult ? (
          <Card className={passed ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"}>
            <CardContent className="pt-6 text-center space-y-4">
              {passed ? (
                <>
                  <div className="text-6xl">🎉</div>
                  <h2 className="text-2xl font-bold text-green-700">Chúc mừng! Bạn đã PASS!</h2>
                  <p className="text-green-600">Điểm: {score}% (≥ 80% yêu cầu)</p>
                  <Link href="/assessment" className="text-sm underline">Tải chứng nhận PDF</Link>
                  <p className="text-sm text-muted-foreground">Bạn đủ điểm để mở cấp tiếp theo.</p>
                  <Button onClick={handleUnlockNext} className="w-full" size="lg">
                    <Unlock className="h-4 w-4 mr-2" />
                    Mở khóa cấp độ tiếp theo
                  </Button>
                </>
              ) : (
                <>
                  <div className="text-6xl">😔</div>
                  <h2 className="text-2xl font-bold text-red-700">Chưa đạt điểm yêu cầu</h2>
                  <p className="text-red-600">Điểm: {score}% (Cần ≥ 80%)</p>
                  <p className="text-sm text-muted-foreground">Hãy ôn tập thêm và thử lại nhé!</p>
                  <Button variant="outline" onClick={handleRetake} className="w-full" size="lg">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Làm lại bài test
                  </Button>
                </>
              )}
              <Link href="/dashboard" className="text-sm text-primary hover:underline block mt-4">
                Về Dashboard
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Câu {currentIndex + 1} / {questions.length}</span>
                  <span className="text-sm text-muted-foreground">{Object.keys(answers).length}/{questions.length} đã trả lời</span>
                </CardTitle>
                <CardDescription>Chọn đáp án đúng nhất</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-lg font-medium mb-4">{questions[currentIndex]?.question}</p>
                  <div className="grid gap-2">
                    {questions[currentIndex]?.options.map((option, i) => (
                      <Button
                        key={i}
                        variant={answers[currentIndex] === i ? "primary" : "outline"}
                        className="w-full text-left justify-start"
                        onClick={() => handleAnswer(currentIndex, i)}
                      >
                        <span className="mr-2 font-medium w-6">{String.fromCharCode(65 + i)}.</span>
                        {option}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
              >
                Trước
              </Button>
              <Button
                onClick={() => {
                  if (currentIndex < questions.length - 1) {
                    setCurrentIndex(prev => prev + 1);
                  } else {
                    handleSubmit();
                  }
                }}
                className="flex-1"
              >
                {currentIndex < questions.length - 1 ? "Tiếp" : "Nộp bài"}
              </Button>
            </div>
          </>
        )}

        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <div>
            <div className="font-bold text-primary">{userLevel.toUpperCase()}</div>
            <div className="text-muted-foreground">Cấp độ hiện tại</div>
          </div>
          <div>
            <div className="font-bold text-primary">{LEVELS.findIndex(l => l.id === userLevel) + 1}/6</div>
            <div className="text-muted-foreground">Tiến độ HSK</div>
          </div>
          <div>
            <div className="font-bold text-primary">{passed ? "PASS" : "CHƯA TEST"}</div>
            <div className="text-muted-foreground">Trạng thái</div>
          </div>
        </div>
      </div>
    </div>
  );
}

