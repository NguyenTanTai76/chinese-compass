import samples from "../../../data/p9/draft-samples.json" with { type: "json" };
import type { ReadingPassage } from "./reading";

const checks: Record<string, NonNullable<ReadingPassage["check"]>> = {
  "p9-hsk1-family": { prompt: "Nhà người kể có bao nhiêu người?", options: ["Hai người", "Ba người", "Bốn người"],
    answer: "Ba người", explanation: "三口人 nghĩa là ba người trong gia đình." },
  "p9-hsk2-school": { prompt: "Người kể đến trường lúc mấy giờ?", options: ["Bảy giờ", "Tám giờ", "Chín giờ"],
    answer: "Tám giờ", explanation: "八点 là tám giờ." },
  "p9-hsk3-weekend": { prompt: "Nếu trời mưa, cả nhóm sẽ đi đâu?", options: ["Công viên", "Trường học", "Thư viện"],
    answer: "Thư viện", explanation: "如果下雨，我们就去图书馆 nói rằng nếu trời mưa, cả nhóm sẽ đến thư viện." },
};

export const P9_READING: ReadingPassage[] = samples.map(row => {
  const sentences = row.lines.map(line => line.zh);
  return { id: row.id, title: row.title, level: row.level, topic: "Đời sống", sentences,
    wordCount: (sentences.join("").match(/\p{Script=Han}/gu) ?? []).length, check: checks[row.id] };
});

export const P9_TRANSLATIONS = Object.fromEntries(samples.map(row => [row.id, row.lines.map(line => line.vi)]));
