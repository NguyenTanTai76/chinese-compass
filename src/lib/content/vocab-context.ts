import { pinyin } from "pinyin-pro";
import { DICTATION_ITEMS } from "@/lib/content/dictation";
import { PHRASES } from "@/lib/content/phrases";

type Example = { chinese: string; vietnamese: string; pinyin: string };
type Context = { chunk: string; cue: string; category: string; examples: Example[] };

const entries = [
  ["你好", "你好，欢迎你", "👋", "greeting", "你好，我叫小明。", "Xin chào, tôi tên là Tiểu Minh."],
  ["谢谢", "谢谢你的帮助", "🙏", "greeting", "谢谢你帮我找到了手机。", "Cảm ơn bạn đã giúp tôi tìm được điện thoại."],
  ["学习", "学习中文", "📚", "language", "我每天学习中文。", "Tôi học tiếng Trung mỗi ngày."],
  ["学校", "去学校", "🏫", "daily", "我早上八点去学校。", "Tôi đến trường lúc tám giờ sáng."],
  ["工作", "找工作", "💼", "work", "我想在上海找工作。", "Tôi muốn tìm việc ở Thượng Hải."],
  ["公司", "去公司", "🏢", "work", "她坐地铁去公司。", "Cô ấy đi tàu điện ngầm đến công ty."],
  ["开会", "一起开会", "🗓️", "work", "我们下午三点一起开会。", "Chúng ta họp cùng nhau lúc ba giờ chiều."],
  ["吃饭", "一起吃饭", "🍚", "food", "我们中午一起吃饭吧。", "Trưa nay mình ăn cơm cùng nhau nhé."],
  ["水", "喝一杯水", "💧", "food", "我想喝一杯水。", "Tôi muốn uống một cốc nước."],
  ["书", "看一本书", "📖", "daily", "我每天晚上都看书。", "Tối nào tôi cũng đọc sách."],
  ["朋友", "跟朋友见面", "🤝", "daily", "我明天跟朋友见面。", "Ngày mai tôi gặp bạn."],
  ["方便", "很方便", "🚇", "transport", "坐地铁去机场很方便。", "Đi tàu điện ngầm đến sân bay rất tiện."],
  ["医生", "去看医生", "🩺", "health", "他不舒服，想去看医生。", "Anh ấy thấy không khỏe và muốn đi khám."],
  ["喜欢", "喜欢喝茶", "🍵", "daily", "我妈妈喜欢喝茶。", "Mẹ tôi thích uống trà."],
  ["兴趣", "对中文感兴趣", "💬", "language", "她对中文很感兴趣。", "Cô ấy rất quan tâm đến tiếng Trung."],
  ["多少", "多少钱", "🛒", "shopping", "请问，这本书多少钱？", "Xin hỏi, quyển sách này giá bao nhiêu?"],
  ["买", "买东西", "🛍️", "shopping", "我去超市买东西。", "Tôi đi siêu thị mua đồ."],
  ["今天", "今天下午", "📅", "time", "今天下午我有空。", "Chiều nay tôi rảnh."],
  ["天气", "今天天气很好", "☀️", "weather", "今天天气很好，我们出去走走吧。", "Hôm nay thời tiết đẹp, mình ra ngoài đi dạo nhé."],
  ["苹果", "买两个苹果", "🍎", "food", "我想买两个苹果。", "Tôi muốn mua hai quả táo."],
];

const contexts = new Map(entries.map(([hanzi, chunk, cue, category, chinese, vietnamese]) =>
  [hanzi, { chunk, cue, category, examples: [{ chinese, vietnamese, pinyin: pinyin(chinese) }] }]));
const dictationExamples = DICTATION_ITEMS.map(item => ({
  chinese: item.hanzi, vietnamese: item.meaningVi, pinyin: item.pinyin,
}));
const contextCache = new Map<string, Context | undefined>();

export function vocabularyContext(hanzi: string): Context | undefined {
  if (contextCache.has(hanzi)) return contextCache.get(hanzi);
  const base = contexts.get(hanzi);
  const phrases = PHRASES.filter(item => item.chinese !== hanzi && item.chinese.includes(hanzi));
  const dictation = dictationExamples.filter(item => item.chinese !== hanzi && item.chinese.includes(hanzi));
  const examples = [...(base?.examples ?? []), ...phrases, ...dictation]
    .filter((item, index, items) => items.findIndex(example => example.chinese === item.chinese) === index).slice(0, 3);
  const context = examples.length ? {
    chunk: base?.chunk ?? phrases.find(item => item.chinese.length <= hanzi.length + 5)?.chinese ?? hanzi,
    cue: base?.cue ?? "",
    category: base?.category ?? phrases[0]?.category ?? "",
    examples,
  } : undefined;
  contextCache.set(hanzi, context);
  return context;
}
