import type { Level } from "./speaking";

/* ------------------------------------------------------------------ */
/*  P4 · Speaking Gym — nội dung Refex (Tiếng Trung đầu tiên)         */
/*  Nghe / hình / tình huống tiếng Trung → nói ngay. Không dịch Việt   */
/*  trừ khi bấm "pheo cứu sinh".                                      */
/* ------------------------------------------------------------------ */

export type ReflexType =
  | "question" // hỏi–đáp cá nhân
  | "situation" // phản ứng tình huống
  | "continue" // nói tiếp ≥ 3 câu
  | "rephrase" // nói cách khác
  | "circumlocution"; // nói vòng (quên từ → giải thích bằng từ đã biết)

export type ReflexPrompt = {
  id: string;
  type: ReflexType;
  level: Level;
  // Câu aprendiz nghe/đọc (tiếng Trung)
  promptZh: string;
  promptPinyin: string;
  // Nghĩa Việt — chỉ hiện khi bấm pheo cứu sinh
  promptVi: string;
  // Câu trả lời mẫu (đối chiếu sau khi tự chấm)
  sampleZh: string;
  samplePinyin: string;
  sampleVi: string;
  instructionVi: string;
};

// Gợi ý giọng nói nam/nữ luân phiên (dùng khi phát mẫu)
export const REFLEX_VOICES = ["female", "male"] as const;

export const REFLEX_PROMPTS: ReflexPrompt[] = [
  // ---------- Mới bắt đầu ----------
  {
    id: "reflex-hello",
    type: "question",
    level: "Mới bắt đầu",
    promptZh: "你好！你叫什么名字？",
    promptPinyin: "nǐ hǎo! nǐ jiào shén me míng zi?",
    promptVi: "Xin chào! Bạn tên là gì?",
    sampleZh: "你好！我叫林明，我是越南人。",
    samplePinyin: "nǐ hǎo! wǒ jiào lín míng, wǒ shì yuè nán rén.",
    sampleVi: "Xin chào! Tôi tên Lâm Minh, tôi là người Việt Nam.",
    instructionVi: "Trả lời tên và quốc tịch của bạn trong một câu.",
  },
  {
    id: "reflex-howareyou",
    type: "question",
    level: "Mới bắt đầu",
    promptZh: "你今天好吗？",
    promptPinyin: "nǐ jīn tiān hǎo ma?",
    promptVi: "Hôm nay bạn khỏe không?",
    sampleZh: "我很好，谢谢你。你呢？",
    samplePinyin: "wǒ hěn hǎo, xiè xiè nǐ. nǐ ne?",
    sampleVi: "Tôi khỏe, cảm ơn bạn. Còn bạn thì sao?",
    instructionVi: "Nói bạn khỏe, cảm ơn, rồi hỏi lại người đối diện.",
  },
  {
    id: "reflex-thankyou",
    type: "situation",
    level: "Mới bắt đầu",
    promptZh: "Người bạn tặng bạn một ly trà.",
    promptPinyin: "",
    promptVi: "Một người bạn tặng bạn một ly trà.",
    sampleZh: "谢谢！这茶很好喝。",
    samplePinyin: "xiè xiè! zhè chá hěn hǎo hē.",
    sampleVi: "Cảm ơn! Ly trà này ngon uống quá.",
    instructionVi: "Phản ứng bằng lời cảm ơn và nhận xét ngắn về trà.",
  },
  {
    id: "reflex-wait",
    type: "situation",
    level: "HSK 1",
    promptZh: "对不起，我迟到了。",
    promptPinyin: "duì bu qǐ, wǒ chí dào le.",
    promptVi: "Bạn về hẹn giờ muộn và cần xin lỗi.",
    sampleZh: "对不起，我迟到了。",
    samplePinyin: "duì bu qǐ, wǒ chí dào le.",
    sampleVi: "Xin lỗi, tôi đến muộn.",
    instructionVi: "Xin lỗi vì đến muộn, giải thích ngắn.",
  },
  {
    id: "reflex-water",
    type: "question",
    level: "HSK 1",
    promptZh: "你想喝水还是喝茶？",
    promptPinyin: "nǐ xiǎng hē shuǐ hái shì hē chá?",
    promptVi: "Bạn muốn uống nước hay uống trà?",
    sampleZh: "我想喝水，谢谢。",
    samplePinyin: "wǒ xiǎng hē shuǐ, xiè xiè.",
    sampleVi: "Tôi muốn uống nước, cảm ơn.",
    instructionVi: "Chọn một loại đồ uống và cảm ơn.",
  },
  {
    id: "reflex-continue-intro",
    type: "continue",
    level: "HSK 1",
    promptZh: "Hãy nói về bản thân bạn: tên, quốc tịch, nghề nghiệp.",
    promptPinyin: "",
    promptVi: "Hãy nói về bản thân bạn: tên, quốc tịch, nghề nghiệp.",
    sampleZh: "我叫安。我是越南人。我是学生。",
    samplePinyin: "wǒ jiào ān. wǒ shì yuè nán rén. wǒ shì xué sheng.",
    sampleVi: "Tôi tên An. Tôi là người Việt Nam. Tôi là học sinh.",
    instructionVi: "Nói ít nhất 3 câu về bản thân.",
  },
  {
    id: "reflex-rephrase-thirsty",
    type: "rephrase",
    level: "HSK 1",
    promptZh: "Tôi khát nước.",
    promptPinyin: "wǒ kě le.",
    promptVi: "Tôi khát nước.",
    sampleZh: "我想喝水。",
    samplePinyin: "wǒ xiǎng hē shuǐ.",
    sampleVi: "Tôi muốn uống nước.",
    instructionVi: "Nói cách khác có cùng ý nghĩa (không dùng từ \"khát\").",
  },
  {
    id: "reflex-circumlocution-apple",
    type: "circumlocution",
    level: "HSK 1",
    promptZh: "Trái cây này màu đỏ, ngọt, người ta thường gọi là...?",
    promptPinyin: "",
    promptVi: "Trái cây này màu đỏ, ngọt, người ta thường gọi là...?",
    sampleZh: "苹果。",
    samplePinyin: "píng guǒ.",
    sampleVi: "Táo.",
    instructionVi: "Quên từ \"táo\" → mô tả bằng từ đã biết (màu đỏ, ngọt, trái cây).",
  },
  {
    id: "reflex-work-busy",
    type: "question",
    level: "HSK 2",
    promptZh: "Hôm nay công việc bạn có bận không?",
    promptPinyin: "jīn tiān gōng zuò máng ma?",
    promptVi: "Hôm nay công việc bạn có bận không?",
    sampleZh: "Hôm nay rất bận. Tôi có nhiều việc phải làm.",
    samplePinyin: "jīn tiān hěn máng. wǒ yǒu hěn duō shì yào zuò.",
    sampleVi: "Hôm nay rất bận. Tôi có nhiều việc phải làm.",
    instructionVi: "Trả lời và nói một lý do ngắn.",
  },
  {
    id: "reflex-weekend",
    type: "question",
    level: "HSK 2",
    promptZh: "Cuối tuần bạn thường làm gì?",
    promptPinyin: "zhōu mò nǐ cháng cháng zuò shén me?",
    promptVi: "Cuối tuần bạn thường làm gì?",
    sampleZh: "Cuối tuần tôi thường đọc sách hoặc đi dạo công viên.",
    samplePinyin: "zhōu mò wǒ cháng cháng dú shū huò zhě zǒu dǎo gōng yuán.",
    sampleVi: "Cuối tuần tôi thường đọc sách hoặc đi dạo công viên.",
    instructionVi: "Nêu một hoạt động thường lệ vào cuối tuần.",
  },
  {
    id: "reflex-order-drink",
    type: "situation",
    level: "HSK 2",
    promptZh: "Bạn đang ở quán cà phê, nhân viên hỏi bạn muốn gọi gì.",
    promptPinyin: "",
    promptVi: "Bạn đang ở quán cà phê, nhân viên hỏi bạn muốn gọi gì.",
    sampleZh: "我想点一杯冰美式，不加糖。",
    samplePinyin: "wǒ xiǎng diǎn yī bēi bīng měi shì, bù jiā táng.",
    sampleVi: "Tôi muốn gọi một ly americano đá, không đường.",
    instructionVi: "Gọi một loại đồ uống kèm yêu cầu (ít đường/đá…).",
  },
  {
    id: "reflex-directions",
    type: "situation",
    level: "HSK 2",
    promptZh: "Người lạ hỏi bạn đường đến ga tàu điện ngầm gần nhất.",
    promptPinyin: "",
    promptVi: "Người lạ hỏi bạn đường đến ga tàu điện ngầm gần nhất.",
    sampleZh: "直走，然后左转，就是地铁站。",
    samplePinyin: "zhí zǒu, rán hòu zuǒ zhuǎn, jiù shì dì tiě zhàn.",
    sampleVi: "Đi thẳng, sau đó rẽ trái, đó là ga tàu điện ngầm.",
    instructionVi: "Hướng dẫn đường đi ngắn gọn (đi thẳng, rẽ trái/phải).",
  },
  {
    id: "reflex-continue-hobby",
    type: "continue",
    level: "HSK 2",
    promptZh: "Hãy nói về một sở thích bạn thích và lý do.",
    promptPinyin: "",
    promptVi: "Hãy nói về một sở thích bạn thích và lý do.",
    sampleZh: "我喜欢听音乐，因为音乐让我很放松。",
    samplePinyin: "wǒ xǐ huan tīng yīn yuè, yīn wèi yīn yuè ràng wǒ hěn fàng sōng.",
    sampleVi: "Tôi thích nghe nhạc, vì nhạc giúp tôi rất thư giãn.",
    instructionVi: "Nói một sở thích và lý do thích (ít nhất 2 câu).",
  },
  {
    id: "reflex-rephrase-busy",
    type: "rephrase",
    level: "HSK 2",
    promptZh: "Tôi rất bận.",
    promptPinyin: "wǒ hěn máng.",
    promptVi: "Tôi rất bận.",
    sampleZh: "我现在没有空闲。",
    samplePinyin: "wǒ xiàn zài méi yǒu kòng xián.",
    sampleVi: "Tôi hiện không rảnh rỗi.",
    instructionVi: "Nói cách khác (không dùng \"bận\").",
  },
  {
    id: "reflex-circumlocution-hospital",
    type: "circumlocution",
    level: "HSK 2",
    promptZh: "Nơi đó có bác sĩ và thuốc, người đi đó khi bị ốm.",
    promptPinyin: "",
    promptVi: "Nơi đó có bác sĩ và thuốc, người đi đó khi bị ốm.",
    sampleZh: "医院。",
    samplePinyin: "yī yuàn.",
    sampleVi: "Bệnh viện.",
    instructionVi: "Quên từ \"bệnh viện\" → mô tả bằng từ đã biết.",
  },
  {
    id: "reflex-interview",
    type: "question",
    level: "HSK 3",
    promptZh: "Tại sao bạn muốn ứng tuyển vị trí này?",
    promptPinyin: "wèi shén me nǐ xiǎng yìng yíng zhè gè wèi wèi?",
    promptVi: "Tại sao bạn muốn ứng tuyển vị trí này?",
    sampleZh: "Vì tôi thích tiếng Trung và muốn dùng nó trong công việc.",
    samplePinyin: "yīn wèi wǒ xǐ huan zhōng wén, yào yòng zài gōng zuò li.",
    sampleVi: "Vì tôi thích tiếng Trung và muốn dùng nó trong công việc.",
    instructionVi: "Nêu một lý do ứng tuyển và một kinh nghiệm ngắn.",
  },
  {
    id: "reflex-doctor",
    type: "situation",
    level: "HSK 3",
    promptZh: "Bạn đang ở phòng khám, bác sĩ hỏi bạn không khỏe ở đâu.",
    promptPinyin: "",
    promptVi: "Bạn đang ở phòng khám, bác sĩ hỏi bạn không khỏe ở đâu.",
    sampleZh: "我头疼，而且嗓子也疼。",
    samplePinyin: "wǒ tóu téng, ér qiě sǎng zi yě téng.",
    sampleVi: "Tôi đau đầu, và cổ họng cũng đau.",
    instructionVi: "Mô tả triệu chứng và theo dõi đơn thuốc (nếu có).",
  },
  {
    id: "reflex-rent",
    type: "situation",
    level: "HSK 3",
    promptZh: "Bạn xem căn hộ và hỏi chủ nhà giá thuê một tháng.",
    promptPinyin: "",
    promptVi: "Bạn xem căn hộ và hỏi chủ nhà giá thuê một tháng.",
    sampleZh: "这间公寓每月多少租金？可以签合同吗？",
    samplePinyin: "zhè jiān gōng yù měi yuè duō shǎo zū jīn? kě yǐ qiān hé tóng ma?",
    sampleVi: "Căn hộ này thuê bao nhiêu một tháng? Có thể ký hợp đồng không?",
    instructionVi: "Hỏi giá thuê và điều kiện thuê (hợp đồng…).",
  },
  {
    id: "reflex-continue-travel",
    type: "continue",
    level: "HSK 3",
    promptZh: "Kể về một chuyến đi bạn đã trải qua: nơi đến, cảm nhận.",
    promptPinyin: "",
    promptVi: "Kể về một chuyến đi bạn đã trải qua: nơi đến, cảm nhận.",
    sampleZh: "去年我去了泰国。那里的海滩很美，人们也很友好。",
    samplePinyin: "qù nián wǒ qù le tài guó. nà lǐ de hǎi tān hěn měi, rén men yě hěn yǒu hǎo.",
    sampleVi: "Năm ngoái tôi đi Thái Lan. Biển ở đó rất đẹp, người dân cũng rất thân thiện.",
    instructionVi: "Nêu địa điểm đã đến và cảm nhận (ít nhất 3 câu).",
  },
  {
    id: "reflex-rephrase-opinion",
    type: "rephrase",
    level: "HSK 3",
    promptZh: "Tôi nghĩ việc này đúng.",
    promptPinyin: "wǒ jué de zhè ge shì zhèng que de.",
    promptVi: "Tôi nghĩ việc này đúng.",
    sampleZh: "在我看来，这件事是对的。",
    samplePinyin: "zài wǒ kàn lái, zhè jiàn shì shì duì de.",
    sampleVi: "Theo tôi, chuyện này là đúng.",
    instructionVi: "Nói cách khác (thay \"tôi nghĩ\" bằng \"theo tôi\").",
  },
  {
    id: "reflex-circumlocution-wifi",
    type: "circumlocution",
    level: "HSK 3",
    promptZh: "Bạn cần mật khẩu này để kết nối internet không dây ở quán cà phê.",
    promptPinyin: "",
    promptVi: "Bạn cần mật khẩu này để kết nối internet không dây ở quán cà phê.",
    sampleZh: "WiFi密码。",
    samplePinyin: "WiFi mì mǎ.",
    sampleVi: "Mật khẩu WiFi.",
    instructionVi: "Quên từ \"mật khẩu WiFi\" → mô tả bằng từ đã biết.",
  },
];

export function getReflexPrompt(id: string): ReflexPrompt | undefined {
  return REFLEX_PROMPTS.find((p) => p.id === id);
}

export function reflexPromptsByLevel(level: Level): ReflexPrompt[] {
  return REFLEX_PROMPTS.filter((p) => p.level === level);
}

/* ------------------------------------------------------------------ */
/*  Picture Talk — nội dung                                             */
/* ------------------------------------------------------------------ */

export type PictureLevel = "mô tả" | "kể chuyện" | "ý kiến" | "dạy lại";

export type PictureTalkItem = {
  id: string;
  level: PictureLevel;
  titleVi: string;
  imageUrl: string;
  altVi: string;
  promptVi: string;
  timeLimitSec: number;
};

export const PICTURE_TALK: PictureTalkItem[] = [
  {
    id: "pic-market",
    level: "mô tả",
    titleVi: "1 · Mô tả tranh",
    imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23f5f5f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='20' fill='%23666'>Ảnh chợ rua</text></svg>",
    altVi: "Tranh chợ rua",
    promptVi: "Mô tả tất cả những gì bạn thấy trong tranh này.",
    timeLimitSec: 60,
  },
  {
    id: "pic-market",
    level: "kể chuyện",
    titleVi: "2 · Kể chuyện",
    imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23f5f5f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='20' fill='%23666'>Kể chuyện từ ảnh</text></svg>",
    altVi: "Kể chuyện",
    promptVi: "Hãy kể lại bối cảnh xảy ra trong ảnh này.",
    timeLimitSec: 90,
  },
  {
    id: "pic-market",
    level: "ý kiến",
    titleVi: "3 · Ý kiến",
    imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23f5f5f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='20' fill='%23666'>Đưa ý kiến</text></svg>",
    altVi: "Ý kiến",
    promptVi: "Bạn nghĩ gì về bối cảnh này? Hãy đưa ý kiến.",
    timeLimitSec: 90,
  },
  {
    id: "pic-market",
    level: "dạy lại",
    titleVi: "4 · Dạy lại",
    imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23f5f5f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='20' fill='%23666'>Dạy lại</text></svg>",
    altVi: "Dạy lại",
    promptVi: "Hãy dạy lại nội dung vừa nghe/nói bằng lời của bạn.",
    timeLimitSec: 60,
  },
];

export const FILLER_CUES = [
  { zh: "嗯…", pinyin: "ēn…", vi: "ừ…" },
  { zh: "这个嘛…", pinyin: "zhè ge ma…", vi: "cái này…" },
  { zh: "让我想想…", pinyin: "ràng wǒ xiǎng xiǎng…", vi: "để tôi nghĩ…" },
  { zh: "说实话…", pinyin: "lǎo shí shuō…", vi: "thật ra…" },
  { zh: "怎么说呢…", pinyin: "zěn me shuō ne…", vi: "nói thế nào đây…" },
] as const;

/* ------------------------------------------------------------------ */
/*  Voice Diary — chủ đề tuần                                         */
/* ------------------------------------------------------------------ */

export type DiaryEntry = {
  id: string;
  week: number;
  topicZh: string;
  topicPinyin: string;
  topicVi: string;
  seconds: number;
};

export const DIARY_TOPICS: DiaryEntry[] = [
  {
    id: "diary-1",
    week: 1,
    topicZh: "Cuối tuần vừa qua",
    topicPinyin: "",
    topicVi: "Cuối tuần vừa qua bạn làm gì?",
    seconds: 60,
  },
  {
    id: "diary-2",
    week: 2,
    topicZh: "Ngày làm việc",
    topicPinyin: "",
    topicVi: "Một ngày làm việc điển hình của bạn là như thế nào?",
    seconds: 60,
  },
  {
    id: "diary-3",
    week: 3,
    topicZh: "Món ăn yêu thích",
    topicPinyin: "",
    topicVi: "Món ăn bạn thích nhất là gì? Tại sao?",
    seconds: 60,
  },
  {
    id: "diary-4",
    week: 4,
    topicZh: "Du lịch",
    topicPinyin: "",
    topicVi: "Nơi bạn muốn đến du lịch nhất là đâu?",
    seconds: 60,
  },
];
