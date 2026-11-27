import { HSK1_MOCK_QUESTIONS, HSK2_MOCK_QUESTIONS, HSK3_MOCK_QUESTIONS, HSK4_MOCK_QUESTIONS } from "./hsk-mock";

export type AssessmentPart = "listening" | "reading";
export type Question = { id: string; part: AssessmentPart; text: string; prompt: string; options: string[]; correct: number; explanation: string };
export type Paper = { id: string; label: string; seconds: number; questions: Question[]; writingTask?: string };
export type OralTask = { id: string; label: string; prompt: string; seconds: number; cues: string[]; readAloud?: string };

type Item = [AssessmentPart, string, string, string, string, string, string];
function paper(id: string, label: string, seconds: number, items: Item[], writingTask?: string): Paper {
  return { id, label, seconds, writingTask, questions: items.map(([part, text, prompt, answer, a, b, explanation], index) => {
    const options = [answer, a, b];
    const correct = index % options.length;
    [options[0], options[correct]] = [options[correct], options[0]];
    return { id: `${id}-${index + 1}`, part, text, prompt, options, correct, explanation };
  }) };
}

const starter: Item[] = [
  ["listening", "我是越南人。", "Người nói đến từ đâu?", "Việt Nam", "Trung Quốc", "Nhật Bản", "越南 là Việt Nam."],
  ["listening", "我今天不去学校。", "Hôm nay người nói sẽ làm gì?", "Không đến trường", "Đi học", "Đến nhà bạn", "不去学校 nghĩa là không đến trường."],
  ["listening", "现在三点。", "Bây giờ là mấy giờ?", "Ba giờ", "Bốn giờ", "Năm giờ", "三点 là ba giờ."],
  ["reading", "桌子上有两本书。", "Có gì trên bàn?", "Hai quyển sách", "Hai cái cốc", "Một quyển sách", "两本书 là hai quyển sách."],
  ["reading", "妈妈喜欢喝茶。", "Mẹ thích uống gì?", "Trà", "Nước", "Cà phê", "喝茶 là uống trà."],
  ["reading", "星期六我去看朋友。", "Người kể đi thăm bạn khi nào?", "Thứ Bảy", "Thứ Hai", "Chủ nhật", "星期六 là thứ Bảy."],
];
const elementary: Item[] = [
  ["listening", "我没坐公交车，是跟朋友一起走过来的。", "Người nói đến bằng cách nào?", "Đi bộ cùng bạn", "Đi xe buýt một mình", "Bạn chở bằng xe", "一起走过来 là đi bộ cùng nhau đến đây."],
  ["listening", "店里没有牛奶了，你帮我买一瓶橙汁吧。", "Người nói nhờ mua gì?", "Một chai nước cam", "Một chai sữa", "Một quả cam", "橙汁 là nước cam."],
  ["reading", "今天作业不多，我做完就给你打电话。", "Khi nào người viết sẽ gọi?", "Sau khi làm xong bài tập", "Trước khi làm bài tập", "Sáng mai", "做完就打电话 chỉ trình tự làm xong rồi gọi."],
  ["reading", "这件衣服比那件便宜，但是有点儿小。", "Người viết thấy món đồ thế nào?", "Rẻ hơn nhưng hơi nhỏ", "Đắt hơn nhưng vừa", "Rẻ hơn và rất rộng", "便宜 và 有点儿小 là rẻ hơn và hơi nhỏ."],
];
const intermediate: Item[] = [
  ["listening", "因为地铁临时停运，活动改到下午三点开始。", "Hoạt động thay đổi ra sao?", "Bắt đầu lúc ba giờ chiều", "Chuyển sang sáng mai", "Bị hủy", "改到下午三点开始 là chuyển giờ bắt đầu sang ba giờ chiều."],
  ["listening", "我已经把要还的书放在门边了，出门时别忘了拿。", "Người nói nhắc làm gì?", "Mang sách đi khi ra ngoài", "Mua sách mới", "Đóng cửa thư viện", "别忘了拿 nhắc đừng quên mang theo sách."],
  ["reading", "小林原来打算在家复习，后来发现图书馆更安静，就改了计划。", "Vì sao Tiểu Lâm đổi kế hoạch?", "Thư viện yên tĩnh hơn", "Thư viện đóng cửa", "Không cần ôn bài nữa", "更安静 đưa ra lý do đổi kế hoạch."],
  ["reading", "报名时请留下手机号码；如果时间有变化，工作人员会发短信通知。", "Nếu đổi giờ, người đăng ký sẽ nhận gì?", "Tin nhắn", "Thư giấy", "Hóa đơn", "发短信通知 là thông báo bằng tin nhắn."],
];
const upper: Item[][] = [
  [
    ["listening", "原来的方案虽然成本低，但安装要停工两天。我们考虑换一个不影响营业的方案。", "Vì sao họ cân nhắc đổi phương án?", "Giữ hoạt động kinh doanh", "Tăng thời gian ngừng việc", "Giảm thêm chi phí lắp đặt", "不影响营业 là không làm gián đoạn kinh doanh."],
    ["listening", "展览除了介绍旧照片，还请居民录下他们记得的街道故事。", "Người dân được mời làm gì?", "Ghi âm chuyện về khu phố", "Chụp ảnh hộ khách", "Quản lý vé triển lãm", "录下故事 nghĩa là thu âm câu chuyện."],
    ["reading", "报告指出，平均等待时间缩短了，但周五晚上的等候情况没有明显改善。", "Kết quả nào vẫn chưa cải thiện rõ?", "Chờ vào tối thứ Sáu", "Thời gian chờ trung bình", "Chờ vào sáng thứ Hai", "周五晚上没有明显改善 nêu ngoại lệ."],
    ["reading", "如果用户在提交后发现地址有误，须先撤回原申请，再重新提交。", "Bước đầu tiên khi phát hiện sai địa chỉ là gì?", "Rút đơn ban đầu", "Nộp ngay một đơn khác", "Gọi người giao hàng", "先撤回 chỉ việc phải làm trước."],
  ],
  [
    ["listening", "先别急着把投诉数量下降解释成服务改善。新的入口太难找，也可能让顾客放弃反馈。", "Người nói nêu cách giải thích nào khác?", "Khách bỏ phản hồi vì khó tìm chỗ gửi", "Khách được phục vụ nhanh hơn", "Số người dùng tăng", "放弃反馈 nghĩa là từ bỏ phản hồi."],
    ["listening", "补贴延长以后，报名人数确实增加了。不过能不能稳定下来，还要看补贴结束后的情况。", "Cần theo dõi thời điểm nào?", "Sau khi kết thúc trợ cấp", "Trước khi có thông báo", "Ngay sau khi đăng ký", "补贴结束后 là sau khi trợ cấp kết thúc."],
    ["reading", "这项研究不是要证明阅读量越大越好，而是想了解不同阅读策略在什么条件下有效。", "Nghiên cứu tập trung vào điều gì?", "Điều kiện giúp từng chiến lược đọc hiệu quả", "Chứng minh đọc càng nhiều càng tốt", "Đo tốc độ đọc theo tuổi", "而是 chuyển sang mục tiêu thật."],
    ["reading", "即使合同允许延期，供应商也须提前说明原因，否则对方无法调整后续安排。", "Nhà cung cấp vẫn phải làm gì?", "Báo trước lý do chậm", "Hủy hợp đồng", "Tăng phí vận chuyển", "即使…也… giữ nguyên nghĩa vụ báo trước."],
  ],
  [
    ["listening", "我们并不反对在社区引入新技术，但必须让居民在使用前知道自己的数据会被怎样处理。", "Người nói đặt điều kiện gì?", "Giải thích cách xử lý dữ liệu trước khi dùng", "Cấm đưa công nghệ vào khu dân cư", "Bắt buộc công bố dữ liệu cá nhân", "必须…知道…怎样处理 là yêu cầu minh bạch."],
    ["listening", "这两份统计数据看似矛盾，其实一个按家庭计算，另一个以个人为单位。", "Tại sao hai thống kê khác nhau?", "Đơn vị thống kê khác nhau", "Một bảng dùng dữ liệu giả", "Hai nghiên cứu ở hai thế kỷ", "按家庭 và 以个人为单位 là hai đơn vị khác nhau."],
    ["reading", "扩大样本只能减少随机误差，无法弥补因招募方式而产生的系统偏差。", "Tăng cỡ mẫu có hạn chế gì?", "Không tự khắc phục thiên lệch tuyển mẫu", "Làm tăng mọi sai số ngẫu nhiên", "Khiến việc tuyển mẫu không cần thiết", "无法弥补…系统偏差 phân biệt sai số hệ thống."],
    ["reading", "与其在报告中罗列指标，不如解释哪些变化值得关注，以及这些变化为何出现。", "Tác giả ưu tiên điều gì?", "Giải thích thay đổi đáng chú ý và nguyên nhân", "Liệt kê càng nhiều chỉ số càng tốt", "Bỏ hết các thay đổi", "不如 giới thiệu phương án tác giả ưu tiên."],
  ],
  [
    ["listening", "制度的正当性不单取决于结果是否有利，还取决于受影响的人能否了解规则、提出异议并得到回应。", "Người nói nhấn mạnh điều gì ngoài kết quả?", "Cơ hội hiểu luật, phản đối và được phản hồi", "Tăng quyền phê duyệt cho một người", "Bảo mật toàn bộ quy tắc", "还取决于 nêu thêm các điều kiện về quy trình."],
    ["listening", "若把短期波动当作长期趋势，政策可能在尚未辨明原因时就频繁转向。", "Rủi ro nào được nêu?", "Đổi chính sách liên tục khi chưa rõ nguyên nhân", "Thiếu dữ liệu theo ngày", "Không thể tác động đến ngắn hạn", "频繁转向 là đổi hướng thường xuyên."],
    ["reading", "研究结论在样本内部成立，并不意味着能够直接迁移到制度环境截然不同的地区。", "Tác giả cảnh báo điều gì?", "Cần thận trọng khi áp dụng sang bối cảnh khác", "Kết luận trong mẫu luôn sai", "Không được nghiên cứu nhiều vùng", "并不意味着能够直接迁移 nói về giới hạn ngoại suy."],
    ["reading", "为避免公共议题被简化为非此即彼的选择，讨论应把各项方案的适用前提及潜在代价公开呈现。", "Đề xuất của tác giả là gì?", "Nêu công khai điều kiện áp dụng và cái giá của từng phương án", "Chỉ cho phép hai phương án", "Bỏ qua các chi phí", "适用前提及潜在代价 là điều kiện và chi phí tiềm ẩn."],
  ],
];

const writing = [
  "Viết một tin nhắn tiếng Trung để báo đổi giờ hẹn. Nêu lý do, giờ mới và hỏi người nhận có thuận tiện không.",
  "Viết một email ngắn đề xuất cải thiện một dịch vụ. Nêu vấn đề, giải pháp và lợi ích.",
  "Viết đoạn trình bày hai mặt của việc dùng công nghệ trong lớp rồi đưa ra quan điểm.",
  "Viết đoạn biện luận về cách sử dụng số liệu khi đánh giá một chính sách.",
  "Viết một bài nghị luận ngắn về sự minh bạch trong quy trình ra quyết định và cách cân bằng với quyền riêng tư.",
];

export const modernPapers = [
  paper("hsk30-1-v1", "HSK 3.0 · Cấp 1", 360, starter),
  paper("hsk30-2-v1", "HSK 3.0 · Cấp 2", 360, elementary),
  paper("hsk30-3-v1", "HSK 3.0 · Cấp 3", 480, intermediate, writing[0]),
  ...upper.map((items, index) => paper(
    `hsk30-${index === 3 ? "7-9" : index + 4}-v1`, `HSK 3.0 · Cấp ${index === 3 ? "7–9" : index + 4}`, 600, items, writing[index + 1],
  )),
];

export const legacyPapers: Paper[] = [HSK1_MOCK_QUESTIONS, HSK2_MOCK_QUESTIONS, HSK3_MOCK_QUESTIONS, HSK4_MOCK_QUESTIONS].map((rows, index) => ({
  id: `hsk${index + 1}-mock-v1`, label: `HSK 2.0 · Cấp ${index + 1}`, seconds: [35, 35, 40, 45][index] * 60,
  questions: rows.flatMap(row => {
    if (row.part === "speaking" || (row.part === "listening" && !row.hanzi)) return [];
    const cue = row.prompt.replace(/"[^"]*"|\([^)]*\)|\p{Script=Han}+/gu, "")
      .split(/[.!。]/).map(text => text.trim()).filter(Boolean).at(-1);
    return [{
      id: row.id, part: row.part, text: row.hanzi ?? "",
      prompt: row.part === "listening" ? cue?.endsWith("?") ? cue : "Nghe rồi chọn đáp án." : row.prompt,
      options: row.options, correct: row.answer, explanation: row.explanation,
    }];
  }),
}));

export const tocflPaper = paper("tocfl-a2-v1", "TOCFL · Band A (A2)", 420, [
  ["listening", "火車快到了，請先準備好車票。", "Hành khách cần chuẩn bị gì?", "Vé tàu", "Hành lý mới", "Thẻ ngân hàng", "準備好車票 là chuẩn bị sẵn vé."],
  ["listening", "這家店星期一公休，我們星期二再來。", "Cửa hàng nghỉ ngày nào?", "Thứ Hai", "Thứ Ba", "Thứ Tư", "星期一公休 là nghỉ thứ Hai."],
  ["reading", "本圖書館閉館前十分鐘停止借書。", "Khi nào thư viện ngừng cho mượn?", "Mười phút trước khi đóng cửa", "Mười phút sau khi mở cửa", "Cả ngày", "閉館前十分鐘 là mười phút trước lúc đóng cửa."],
  ["reading", "如果下雨，野餐取消，大家改到教室吃午餐。", "Nếu trời mưa, cả nhóm ăn trưa ở đâu?", "Trong lớp học", "Ở công viên", "Ở nhà ga", "改到教室 nghĩa là chuyển đến lớp học."],
]);

export const anchorPaper = paper("p10-anchor-v1", "Bài đối chiếu tiến bộ", 480, [starter[0], starter[3], elementary[0], elementary[3], intermediate[0], intermediate[3]]);

export const speakingTasks: OralTask[] = [
  { id: "speaking-3", label: "HSK Speaking · Cấp 3", seconds: 45, prompt: "说一说你上个周末做了什么。", cues: ["Nêu thời gian và nơi chốn", "Kể hai việc theo thứ tự", "Nói cảm nhận của bạn"] },
  { id: "speaking-4", label: "HSK Speaking · Cấp 4", seconds: 75, prompt: "你更喜欢在家学习还是去图书馆学习？为什么？", cues: ["Nêu lựa chọn", "Giải thích lý do", "Đưa ra một ví dụ"] },
  { id: "speaking-5", label: "HSK Speaking · Cấp 5", seconds: 120, prompt: "学校应该限制学生使用手机吗？请说明你的看法。", cues: ["Trình bày ý kiến", "Xem xét hai phía", "Đề xuất một quy tắc cụ thể"] },
  { id: "speaking-6", label: "HSK Speaking · Cấp 6", seconds: 150, prompt: "如果一座城市想鼓励居民少开车，你认为应该先改善什么？", cues: ["Nêu ưu tiên", "Phân tích một đánh đổi", "Kết luận có điều kiện"] },
];
export const hskkTasks: OralTask[] = [
  { id: "hskk-basic", label: "HSKK · Sơ cấp", seconds: 40, prompt: "你每天几点起床？起床后做什么？", cues: ["Trả lời giờ", "Nêu hai việc làm buổi sáng"] },
  { id: "hskk-intermediate", label: "HSKK · Trung cấp", seconds: 75, prompt: "请介绍一次你和朋友一起旅行的经历。", cues: ["Nêu bối cảnh", "Kể diễn biến", "Nói điều bạn nhớ nhất"] },
  { id: "hskk-advanced", label: "HSKK · Cao cấp", seconds: 120, prompt: "有人说，工作效率比工作时间更重要。你同意吗？", cues: ["Nêu lập trường", "Phân tích và nêu ngoại lệ", "Kết luận"] },
  { id: "hskk-read", label: "HSKK · Luyện đọc thành tiếng", seconds: 40, prompt: "请朗读下面的句子。",
    readAloud: "这本书是我昨天在图书馆借的。", cues: ["Đọc trọn câu", "Chú ý các thanh điệu"] },
];
