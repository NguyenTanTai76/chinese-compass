"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Headphones, Image, Mic, Target, Users, Video, BookOpen, MapPin, Phone, AudioLines } from "lucide-react";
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
      "Nghe câu hỏi hoặc xem tình huống rồi trả lời ngay. Tập rút ngắn thời gian bắt đầu nói.",
    icon: Mic,
    label: "Phản xạ",
  },
  {
    flag: "speaking_gym_shadowing",
    path: "/speaking-gym/shadowing",
    title: "Shadowing đồng bộ",
    description:
      "Nghe và nói theo từng câu để luyện ngữ điệu. Điều chỉnh tốc độ theo khả năng nghe của bạn.",
    icon: Headphones,
    label: "Ngữ điệu",
  },
  {
    flag: "speaking_gym_picture_talk",
    path: "/speaking-gym/picture-talk",
    title: "Mô tả tranh (Picture Talk)",
    description:
      "Nhìn tranh, mô tả điều bạn thấy rồi kể chuyện hoặc nêu ý kiến bằng tiếng Trung.",
    icon: Image,
    label: "Nói theo tranh",
  },
  {
    flag: "speaking_gym_ai_conversation",
    path: "/speaking-gym/ai-conversation",
    title: "Hội thoại với AI",
    description:
      "Trò chuyện tự do hoặc nhập vai gọi món, thuê nhà và phỏng vấn. Nhận góp ý sau mỗi lượt.",
    icon: Users,
    label: "Có AI",
  },
  {
    flag: "speaking_gym_branched_dialogs",
    path: "/speaking-gym/branched-dialogs",
    title: "Hội thoại theo kịch bản",
    description: "Chọn câu trả lời để dẫn cuộc trò chuyện theo các hướng khác nhau. Có thể luyện khi mất mạng.",
    icon: BookOpen,
    label: "Offline",
  },
  {
    flag: "speaking_gym_presentation",
    path: "/speaking-gym/presentation-debate",
    title: "Thuyết trình và tranh biện",
    description: "Chuẩn bị ý trong hai phút rồi trình bày quan điểm. Tập dùng liên từ để nối các luận điểm.",
    icon: Target,
    label: "HSK 4+",
  },
  {
    flag: "speaking_gym_exam_mock",
    path: "/speaking-gym/exam-mock",
    title: "Luyện thi nói",
    description: "Luyện HSKK và HSK Speaking có đồng hồ, nghe lại bản ghi và nhận góp ý theo tiêu chí của bài.",
    icon: Video,
    label: "HSKK / HSK",
  },
  {
    flag: "real_world_ladder",
    path: "/speaking-gym/realworld-ladder",
    title: "Tình huống đời thường",
    description: "Luyện gọi món, hỏi đường, đi khám và phỏng vấn. Chọn nhiệm vụ theo trình độ của bạn.",
    icon: MapPin,
    label: "Thực chiến",
  },
  {
    flag: "speaking_gym_phone_wechat",
    path: "/speaking-gym/phone-wechat",
    title: "Gọi điện và nhắn thoại",
    description: "Tập nhận hàng, đặt phòng hoặc hẹn khám qua cuộc gọi có tiếng ồn và gián đoạn.",
    icon: Phone,
    label: "Mô phỏng",
  },
  {
    flag: "voice_diary",
    path: "/speaking-gym/voice-diary",
    title: "Nhật ký giọng nói",
    description: "Ghi âm ngắn theo tuần rồi nghe lại để nhận ra bạn đã nói tự nhiên hơn ở đâu.",
    icon: Mic,
    label: "Theo dõi tiến bộ",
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

  if (loading) return <p role="status" className="py-8 text-sm text-muted-foreground">Đang tải bài luyện nói…</p>;

  const available = MODES.filter((m) => flags[m.flag]);
  const first = available[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-8">
      <header className="relative isolate overflow-hidden rounded-3xl bg-[#103d2e] p-5 text-white sm:p-8">
        <AudioLines aria-hidden className="pointer-events-none absolute -right-6 -bottom-8 -z-10 size-44 text-white/10 sm:right-4 sm:size-56" strokeWidth={1} />
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Phòng luyện nói</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#d8eee4] sm:text-base">
          Luyện nói tiếng Trung từ câu ngắn đến hội thoại thực tế.
        </p>
        {first?.flag === "speaking_gym_reflex" && (
          <Link href={first.path} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#103d2e] hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            Luyện phản xạ <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </header>

      <section aria-labelledby="gym-exercises" className="space-y-4">
        <h2 id="gym-exercises" className="text-xl font-semibold tracking-tight">Chọn bài luyện</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {available.map((mode) => (
            <article key={mode.flag} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><mode.icon aria-hidden className="size-5" /></span>
                <span className="text-xs font-medium text-muted-foreground">{mode.label}</span>
              </div>
              <h3 className="mt-4 font-semibold leading-snug">{mode.title}</h3>
              <p className="mb-4 mt-2 text-sm leading-relaxed text-muted-foreground">{mode.description}</p>
              <Link href={mode.path} aria-label={`Mở bài: ${mode.title}`} className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-primary/10 px-3 text-sm font-semibold text-primary hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                Mở bài <ArrowRight aria-hidden className="size-4" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <Mic aria-hidden className="mt-0.5 size-4 shrink-0" /> Bật quyền micro khi bạn bắt đầu bài có ghi âm.
      </p>
    </div>
  );
}
