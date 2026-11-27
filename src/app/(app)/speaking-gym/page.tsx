"use client";

import { useEffect, useState } from "react";
import { Headphones, HelpCircle, Image, Mic, Target, Users, Video, BookOpen, MapPin, Phone, MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/lib/auth/context";
import { isEnabled, type FeatureFlag } from "@/lib/feature-flags";

type GymMode = {
  flag: FeatureFlag;
  path: string;
  title: string;
  description: string;
  icon: React.ElementType;
  label: string;
};

const MODES: GymMode[] = [
  {
    flag: "speaking_gym_reflex",
    path: "/speaking-gym/reflex",
    title: "Phản xạ giao tiếp (Reflex)",
    description:
      "Nghe / hình / tình huống tiếng Trung → nói ngay. VAD đo độ trễ, tự chấm, nói lại không giới hạn, pheo cứu sinh tiếng Việt.",
    icon: Mic,
    label: "Nói đầu tiên",
  },
  {
    flag: "speaking_gym_shadowing",
    path: "/speaking-gym/shadowing",
    title: "Shadowing đồng bộ",
    description:
      "Nghe từng câu, nhại lại ngữ điệu; transcript nhảy mốc, đường cao độ chồng, tốc độ 0.6×/0.8×/1×.",
    icon: Headphones,
    label: "Gương âm",
  },
  {
    flag: "speaking_gym_picture_talk",
    path: "/speaking-gym/picture-talk",
    title: "Mô tả tranh (Picture Talk)",
    description:
      "4 tầng: mô tả → kể → ý kiến → dạy lại; bài 4/3/2; luật \"không dừng\" + gợi ý từ đệm tiếng Trung.",
    icon: Image,
    label: "Kỹ năng nói",
  },
  {
    flag: "speaking_gym_ai_conversation",
    path: "/speaking-gym/ai-conversation",
    title: "Hội thoại AI (Free Talk / Coach / Missions)",
    description:
      "Nhập vai tình huống (gọi món, thuê nhà, phỏng vấn…); AI phản hồi ≤ 3 ý mỗi lượt; pheo cứu sinh 3 lần/phiên.",
    icon: Users,
    label: "AI hội thoại",
  },
  {
    flag: "speaking_gym_branched_dialogs",
    path: "/speaking-gym/branched-dialogs",
    title: "Hội thoại nhánh (scripted, offline)",
    description: "Kịch bản nhánh không AI, chạy hoàn toàn phía khách — phù hợp khi mất mạng hoặc AI sập.",
    icon: BookOpen,
    label: "Offline",
  },
  {
    flag: "speaking_gym_presentation",
    path: "/speaking-gym/presentation-debate",
    title: "Thuyết trình & tranh biện (HSK4+)",
    description: "Chuẩn bị 2′ → nói → nhận xét cấu trúc; liên từ 首先/其次/然而/因此/总之.",
    icon: Target,
    label: "HSK4+",
  },
  {
    flag: "speaking_gym_exam_mock",
    path: "/speaking-gym/exam-mock",
    title: "Luyện thi nói (HSKK / HSK Speaking)",
    description: "Mô phỏng đúng cấu trúc HSKK sơ/trung/cao và HSK 3–6/7–9 Speaking, có đồng hồ + rubric chấm điểm.",
    icon: Video,
    label: "Thi nói",
  },
  {
    flag: "real_world_ladder",
    path: "/speaking-gym/realworld-ladder",
    title: "Real-World Ladder (Thang tiến thực chiến)",
    description: "5 cấp độ HSK1-6+, 15+ nhiệm vụ: gọi món, hỏi đường, khám bệnh, thuê nhà, phỏng vấn, đàm phán, thuyết trình... Mở khóa theo trình độ.",
    icon: MapPin,
    label: "Thực chiến",
  },
  {
    flag: "speaking_gym_phone_wechat",
    path: "/speaking-gym/phone-wechat",
    title: "Phone / WeChat Voice (模拟通话)",
    description: "12 kịch bản: shipper giao hàng, tài xế DiDi, đặt phòng, khám bệnh, ngân hàng, phỏng việc... Có IVR, nhạc chờ, nhiễu tiếng ồn, kết nối yếu, xử lý sự cố.",
    icon: Phone,
    label: "Mô phỏng gọi",
  },
  {
    flag: "voice_diary",
    path: "/speaking-gym/voice-diary",
    title: "Voice Diary & Mirror",
    description: "Ghi 4 bản × 60s mỗi tuần; so sánh tuần 1 vs hiện tại; theo dõi tiến bộ nói.",
    icon: Mic,
    label: "Nhật ký nói",
  },
];

export default function SpeakingGymPage() {
  const { user, loading } = useAuth();
  const [flags, setFlags] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!user) return;
    const next: Record<string, boolean> = {};
    for (const mode of MODES) {
      next[mode.flag] = isEnabled(user.id, mode.flag);
    }
    setFlags(next);
  }, [user]);

  if (loading) return null;

  const available = MODES.filter((m) => flags[m.flag]);
  const locked = MODES.filter((m) => !flags[m.flag]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold text-primary">Speaking Gym</h1>
        <p className="text-sm text-muted-foreground">
          Trung tâm luyện nói — nghe, phản xạ, gương âm, mô tả tranh và nhật ký nói.
        </p>
      </header>

      <section>
        <h2 className="text-lg font-semibold text-foreground">Hôm nay</h2>
        <p className="text-sm text-muted-foreground max-w-3xl">
          Chọn một hình thức nói. Mỗi phiên nói ≥ 3′ tính streak, nhận XP theo thời gian nói.
        </p>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Các hình thức nói
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((mode) => (
            <Card key={mode.flag} className="group hover:bg-primary/5 transition border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold">{mode.title}</CardTitle>
                <span className="rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {mode.label}
                </span>
              </CardHeader>
              <CardDescription>{mode.description}</CardDescription>
              <CardFooter>
                <a
                  href={mode.path}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  Vào <mode.icon className="ml-2 h-4 w-4" />
                </a>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {locked.length > 0 && (
        <section className="rounded-xl border border-border bg-muted/50 p-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Tạm thời ẩn (kích hoạt bằng cờ tính năng)
          </h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {locked.map((mode) => (
              <div key={mode.flag} className="rounded-lg border border-dashed border-border/50 bg-muted p-3 text-xs opacity-60">
                <div className="flex items-center gap-2 mb-1">
                  <mode.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{mode.title}</span>
                </div>
                <p className="text-muted-foreground">{mode.description}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Bật/tắt cờ trong trang cài đặt hoặc localStorage khóa {"cc_feature_flags:<userId>"}.
          </p>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Lưu ý khi nói
        </h3>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
          <li>Micro chỉ được bật khi bạn nhấn nút ghi — không tự động chia sẻ ghi âm.</li>
          <li>Không đỏ, không điểm trong lúc nói; phản hồi ≤ 3 ý, gợi ý &quot;Sai cũng được — cứ nói theo ý bạn&quot;.</li>
          <li>Pheo cứu sinh (nghĩa Việt) chỉ hiện khi bạn tự chọn, và được ghi lại để theo dõi.</li>
          <li>Nếu AI hoặc STT sập, Reflex / Shadowing / Picture Talk vẫn chạy offline.</li>
        </ul>
      </section>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <HelpCircle className="h-4 w-4" /> Cần microphone. Trên iOS Safari hãy cho phép ghi âm khi trình duyệt hỏi.
      </div>
    </div>
  );
}
