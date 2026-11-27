export type FeatureFlag =
  | "v2_roadmap"
  | "fsrs_enabled"
  | "tone_scoring"
  | "speaking_gym_reflex"
  | "speaking_gym_shadowing"
  | "speaking_gym_picture_talk"
  | "speaking_gym_ai_conversation"
  | "speaking_gym_branched_dialogs"
  | "speaking_gym_presentation"
  | "speaking_gym_exam_mock"
  | "voice_diary"
  | "real_world_ladder"
  | "speaking_gym_phone_wechat"
  | "resource_hub"
  | "grammar_wiki_vi"
  | "listening_graded"
  | "reading_karaoke"
  | "content_pipeline"
  | "exam_mock_hsk3"
  | "exam_mock_hskk"
  | "exam_mock_tocfl"
  | "community"
  | "push_notifications"
  | "byok"
  | "google_oauth"
  | "pwa_offline"
  | "hanzi_writer_local"
  | "dictionary_offline"
  | "ai_router"
  | "graceful_degradation";

export const FEATURE_FLAGS: Record<FeatureFlag, { name: string; description: string; defaultEnabled: boolean }> = {
  v2_roadmap: { name: "Lộ trình v2", description: "Lộ trình HSK 3.0 9 cấp đầy đủ", defaultEnabled: true },
  fsrs_enabled: { name: "FSRS", description: "Thay SM-2 bằng FSRS (ts-fsrs)", defaultEnabled: true },
  tone_scoring: { name: "Chấm thanh điệu", description: "Chấm đường cao độ F0 client-side", defaultEnabled: true },
  speaking_gym_reflex: { name: "Reflex mới", description: "Nghe/hình/tình huống Trung → nói ngay", defaultEnabled: true },
  speaking_gym_shadowing: { name: "Shadowing đồng bộ", description: "Transcript nhảy mốc + đường cao độ chồng", defaultEnabled: true },
  speaking_gym_picture_talk: { name: "Picture Talk", description: "4 tầng + bài 4/3/2 + filler Trung", defaultEnabled: true },
  speaking_gym_ai_conversation: { name: "AI Hội thoại", description: "Free Talk / Coach / Missions nhập vai", defaultEnabled: true },
  speaking_gym_branched_dialogs: { name: "Hội thoại nhánh", description: "Scripted offline, không AI", defaultEnabled: true },
  speaking_gym_presentation: { name: "Thuyết trình/Tranh biện", description: "HSK4+ chuẩn bị 2' → nói → nhận xét cấu trúc", defaultEnabled: true },
  speaking_gym_exam_mock: { name: "Mock thi nói", description: "HSKK + HSK 3-9 Speaking theo đề mẫu chính thức", defaultEnabled: true },
  voice_diary: { name: "Voice Diary", description: "4 bản × 60s/tuần, so sánh tuần 1 vs hiện tại", defaultEnabled: true },
  real_world_ladder: { name: "Real-World Ladder", description: "Tự ghi → voice note → trao đổi ngôn ngữ → người thật", defaultEnabled: true },
  speaking_gym_phone_wechat: { name: "Điện thoại và WeChat", description: "Luyện hội thoại qua cuộc gọi", defaultEnabled: true },
  resource_hub: { name: "Resource Hub", description: "Tuyển chọn video/nguồn thật cho từ/âm/ngữ pháp", defaultEnabled: true },
  grammar_wiki_vi: { name: "Grammar Wiki Việt", description: "Công thức, so sánh, lỗi người Việt, bài tập nói", defaultEnabled: true },
  listening_graded: { name: "Nghe phân cấp", description: "Clip tốc độ 0.5-1.5x, loop, ẩn/hiện transcript", defaultEnabled: true },
  reading_karaoke: { name: "Đọc karaoke", description: "Highlight đồng bộ audio, bấm tra, dịch ẩn/hiện", defaultEnabled: true },
  content_pipeline: { name: "Pipeline nội dung", description: "Sinh HSK1→9 bằng AI + kiểm định schema", defaultEnabled: true },
  exam_mock_hsk3: { name: "HSK Mock 3.0", description: "Đề mô phỏng HSK 3.0 cấp 1-9 + giữ đề 2.0", defaultEnabled: true },
  exam_mock_hskk: { name: "HSKK Mock", description: "Sơ/Trung/Cao theo rubric chính thức", defaultEnabled: true },
  exam_mock_tocfl: { name: "TOCFL Mock", description: "Band A/B/C ↔ CEFR, hỗ trợ Giản↔Phồn", defaultEnabled: true },
  community: { name: "Cộng đồng", description: "Huy hiệu, thử thách tuần, bảng xếp hạng opt-in", defaultEnabled: false },
  push_notifications: { name: "Thông báo đẩy", description: "PWA push nhắc học", defaultEnabled: true },
  byok: { name: "BYOK", description: "Người dùng tự nhập key AI, lưu mã hoá server", defaultEnabled: true },
  google_oauth: { name: "Google OAuth", description: "Đăng nhập Google", defaultEnabled: true },
  pwa_offline: { name: "PWA Offline", description: "Cài được, học offline, sync nền", defaultEnabled: true },
  hanzi_writer_local: { name: "Hanzi Writer local", description: "Dữ liệu nét đóng gói local/IndexedDB", defaultEnabled: true },
  dictionary_offline: { name: "Từ điển offline", description: "CC-CEDICT + Viet gloss + Han-Viet + vẽ tay", defaultEnabled: true },
  ai_router: { name: "AI Router", description: "Circuit breaker, quota, cache, fallback chain", defaultEnabled: true },
  graceful_degradation: { name: "Graceful Degradation", description: "AI chết vẫn học 100% phần lõi", defaultEnabled: true },
};

export const DEFAULT_FLAGS: Record<FeatureFlag, boolean> = Object.fromEntries(
  Object.entries(FEATURE_FLAGS).map(([key, value]) => [key, value.defaultEnabled])
) as Record<FeatureFlag, boolean>;

export function loadFlags(userId: string): Record<FeatureFlag, boolean> {
  if (typeof window === "undefined") return DEFAULT_FLAGS;
  try {
    const raw = window.localStorage.getItem(`cc_feature_flags:${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_FLAGS, ...parsed };
    }
  } catch {
    // ignore
  }
  return DEFAULT_FLAGS;
}

export function saveFlags(userId: string, flags: Partial<Record<FeatureFlag, boolean>>) {
  if (typeof window === "undefined") return;
  const current = loadFlags(userId);
  const updated = { ...current, ...flags };
  window.localStorage.setItem(`cc_feature_flags:${userId}`, JSON.stringify(updated));
}

export function isEnabled(userId: string, flag: FeatureFlag): boolean {
  const flags = loadFlags(userId);
  return flags[flag] ?? DEFAULT_FLAGS[flag];
}

export function toggleFlag(userId: string, flag: FeatureFlag, enabled?: boolean) {
  const current = loadFlags(userId);
  const newValue = enabled ?? !current[flag];
  saveFlags(userId, { [flag]: newValue });
  return newValue;
}

export function getAllFlags(userId: string): Array<{ key: FeatureFlag; name: string; description: string; enabled: boolean }> {
  const flags = loadFlags(userId);
  return Object.entries(FEATURE_FLAGS).map(([key, value]) => ({
    key: key as FeatureFlag,
    name: value.name,
    description: value.description,
    enabled: flags[key as FeatureFlag] ?? value.defaultEnabled,
  }));
}
