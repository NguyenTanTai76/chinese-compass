type GrammarExample = { zh: string; vi: string };
export type GrammarCard = {
  id: string;
  level: number;
  topic: string;
  title: string;
  summary: string;
  vietnamese: string;
  mistake: string;
  comparison: [pattern: string, usage: string][];
  example: GrammarExample;
  extra: GrammarExample[];
  parts: string[];
  tiles: string[];
  fill: { prompt: string; answer: string };
  correction: { prompt: string; answer: string };
  speaking: string;
};

export const grammarCards: GrammarCard[] = [
  {
    id: "le-guo", level: 2, topic: "Thể", title: "了 và 过",
    summary: "Sau động từ, 了 cho biết hành động đã xảy ra trong tình huống đang kể. 过 nói về trải nghiệm từng có.",
    vietnamese: "Tiếng Việt hay dùng “đã” cho cả hai. Nếu trọng tâm là “đã từng”, hãy cân nhắc 过. 了 ở cuối câu còn có thể báo tình huống mới.",
    mistake: "Khi hỏi đã từng đến Bắc Kinh chưa, dùng 去过北京吗？ Câu 去了北京吗？ hỏi về một chuyến đi cụ thể.",
    comparison: [["V + 了", "Sự việc đã xảy ra"], ["V + 过", "Đã từng có trải nghiệm"]],
    example: { zh: "我昨天买了一本书。", vi: "Hôm qua tôi mua một quyển sách." },
    extra: [
      { zh: "我去过北京。", vi: "Tôi đã từng đến Bắc Kinh." }, { zh: "我没去过北京。", vi: "Tôi chưa từng đến Bắc Kinh." },
      { zh: "下雨了。", vi: "Trời bắt đầu mưa rồi." },
    ],
    parts: ["我", "昨天", "买了", "一本书"], tiles: ["买了", "一本书", "我", "昨天"],
    fill: { prompt: "我以前没去___北京。 (Tôi chưa từng đến Bắc Kinh.)", answer: "过" },
    correction: { prompt: "我没去过了北京。 (Tôi chưa từng đến Bắc Kinh.)", answer: "我没去过北京" },
    speaking: "Nói một nơi bạn đã từng đến, rồi kể một việc bạn làm hôm qua.",
  },
  {
    id: "ba-bei", level: 3, topic: "Trật tự câu", title: "把 và 被",
    summary: "把 đưa vật chịu tác động lên trước động từ để nói cách xử lý hoặc kết quả. 被 đưa người hoặc vật chịu tác động lên đầu câu.",
    vietnamese: "Tiếng Việt thường nói “đóng cửa lại” với tân ngữ sau động từ. Trong 把门关上, 门 đứng trước 关上. 被 thường tương ứng với “bị” hoặc “được”.",
    mistake: "Trong câu dùng 把, hãy nêu kết quả hoặc hướng tác động khi ý câu cần nó. Nói 请把门关上 để diễn đạt đóng cửa lại.",
    comparison: [["A + 把 + B + V + kết quả", "Tập trung vào việc A xử lý B"], ["B + 被 + (A) + V", "Tập trung vào B chịu tác động"]],
    example: { zh: "请把门关上。", vi: "Vui lòng đóng cửa lại." },
    extra: [
      { zh: "门被风吹开了。", vi: "Cửa bị gió thổi mở." }, { zh: "我把书放在桌子上了。", vi: "Tôi đã đặt sách lên bàn." },
      { zh: "我的自行车被偷了。", vi: "Xe đạp của tôi bị lấy trộm." },
    ],
    parts: ["请", "把", "门", "关上"], tiles: ["门", "关上", "请", "把"],
    fill: { prompt: "门___风吹开了。 (Cửa bị gió thổi mở.)", answer: "被" },
    correction: { prompt: "我把放在桌子上书了。 (Tôi đã đặt sách lên bàn.)", answer: "我把书放在桌子上了" },
    speaking: "Nhờ ai đó đặt một món đồ lên bàn, dùng 把.",
  },
  {
    id: "hui-neng-keyi", level: 2, topic: "Động từ năng nguyện", title: "会, 能 và 可以",
    summary: "会 nói về kỹ năng đã học hoặc khả năng xảy ra. 能 nói về khả năng trong điều kiện hiện tại. 可以 thường dùng khi xin hoặc cho phép.",
    vietnamese: "Cả ba dễ dịch thành “có thể”. Hãy xác định ý tiếng Việt là “biết làm”, “đủ điều kiện” hay “được phép”.",
    mistake: "Nếu xin phép chụp ảnh, hỏi 可以拍照吗？ Câu 会拍照吗？ thường hỏi người nghe có biết chụp ảnh không.",
    comparison: [["会 + V", "Biết thực hiện kỹ năng"], ["能 + V", "Có khả năng hoặc điều kiện"], ["可以 + V", "Được phép hoặc có thể lựa chọn"]],
    example: { zh: "我会游泳。", vi: "Tôi biết bơi." },
    extra: [
      { zh: "我今天不能游泳。", vi: "Hôm nay tôi không bơi được." }, { zh: "这里可以拍照吗？", vi: "Ở đây có được chụp ảnh không?" },
      { zh: "明天会下雨。", vi: "Ngày mai có thể sẽ mưa." },
    ],
    parts: ["我", "会", "游泳"], tiles: ["游泳", "我", "会"],
    fill: { prompt: "Để xin phép, điền từ vào 这里___拍照吗？", answer: "可以" },
    correction: { prompt: "他游泳会。 (Anh ấy biết bơi.)", answer: "他会游泳" },
    speaking: "Nói một kỹ năng bạn biết, rồi xin phép dùng điện thoại.",
  },
  {
    id: "dou-ye", level: 1, topic: "Phó từ", title: "都 và 也",
    summary: "都 gom nhiều đối tượng vào cùng một nhận xét. 也 thêm một người hoặc một việc có điểm giống điều vừa nhắc đến.",
    vietnamese: "都 thường gần với “đều”. 也 gần với “cũng”. Hai phó từ thường đứng trước động từ hoặc tính từ.",
    mistake: "Khi muốn nói cả hai người đều bận, dùng 我们都很忙. 我们也很忙 bổ sung rằng chúng tôi cũng bận như người khác.",
    comparison: [["Nhiều đối tượng + 都 + V", "Tất cả đều như vậy"], ["Chủ ngữ + 也 + V", "Cũng như đối tượng đã nhắc"]],
    example: { zh: "我们都喜欢喝茶。", vi: "Chúng tôi đều thích uống trà." },
    extra: [
      { zh: "她也喜欢喝茶。", vi: "Cô ấy cũng thích uống trà." }, { zh: "他们都来了。", vi: "Họ đều đã đến." },
      { zh: "这两家店都不远。", vi: "Cả hai cửa hàng đều ở gần." },
    ],
    parts: ["我们", "都", "喜欢", "喝茶"], tiles: ["喝茶", "喜欢", "我们", "都"],
    fill: { prompt: "他们两个人___来了。 (Cả hai người đều đến.)", answer: "都" },
    correction: { prompt: "她喜欢也喝茶。 (Cô ấy cũng thích uống trà.)", answer: "她也喜欢喝茶" },
    speaking: "Nói một điều nhóm bạn đều thích, rồi nói bạn cũng thích một điều đã được nhắc đến.",
  },
  {
    id: "haishi-huozhe", level: 2, topic: "Liên từ", title: "还是 và 或者",
    summary: "Dùng 还是 khi đưa ra hai lựa chọn trong câu hỏi. Dùng 或者 để nêu các khả năng trong câu kể.",
    vietnamese: "Tiếng Việt dùng “hay” hoặc “hoặc” linh hoạt. Trong tiếng Trung, hãy xác định câu đang hỏi chọn A hay B, hay chỉ nêu các khả năng.",
    mistake: "Câu 你喝茶还是喝咖啡？ đã hỏi chọn loại đồ uống. Thông thường không thêm 吗 để hỏi lại.",
    comparison: [["A + 还是 + B？", "Hỏi chọn A hay B"], ["A + 或者 + B", "Nêu các lựa chọn có thể"]],
    example: { zh: "你喝茶还是喝咖啡？", vi: "Bạn uống trà hay cà phê?" },
    extra: [
      { zh: "我喝茶或者喝水都可以。", vi: "Tôi uống trà hay nước đều được." },
      { zh: "你今天去还是明天去？", vi: "Bạn đi hôm nay hay ngày mai?" }, { zh: "你可以坐地铁或者坐公交车。", vi: "Bạn có thể đi tàu điện ngầm hoặc xe buýt." },
    ],
    parts: ["你", "喝茶", "还是", "喝咖啡"], tiles: ["还是", "喝咖啡", "你", "喝茶"],
    fill: { prompt: "你去北京___去上海？ (Bạn đi Bắc Kinh hay Thượng Hải?)", answer: "还是" },
    correction: { prompt: "你今天去或者明天去吗？ (Hỏi chọn hôm nay hay ngày mai.)", answer: "你今天去还是明天去" },
    speaking: "Hỏi bạn muốn gặp hôm nay hay ngày mai.",
  },
  {
    id: "bi-meiyou-buru", level: 3, topic: "So sánh", title: "比, 没有 và 不如",
    summary: "比 nêu bên có mức cao hơn theo tiêu chí. 没有 diễn đạt “không bằng” theo một đặc điểm. 不如 đánh giá bên này kém hơn bên kia về mặt được nhắc tới.",
    vietnamese: "Trong “A cao hơn B”, tính từ đứng giữa. Mẫu tiếng Trung đặt 比 B trước tính từ: A 比 B 高.",
    mistake: "Không thêm 很 trước tính từ trong mẫu so sánh trung tính A 比 B 高. Muốn nói chênh một chút, dùng 高一点儿.",
    comparison: [["A + 比 + B + tính từ", "A hơn B theo tiêu chí"], ["A + 没有 + B + tính từ", "A không bằng B về đặc điểm"], ["A + 不如 + B", "A kém B về mặt đang bàn"]],
    example: { zh: "今天比昨天冷。", vi: "Hôm nay lạnh hơn hôm qua." },
    extra: [
      { zh: "我没有他高。", vi: "Tôi không cao bằng anh ấy." }, { zh: "这家店不如那家店。", vi: "Cửa hàng này không bằng cửa hàng kia." },
      { zh: "这本书比那本书便宜一点儿。", vi: "Cuốn sách này rẻ hơn cuốn kia một chút." },
    ],
    parts: ["今天", "比", "昨天", "冷"], tiles: ["冷", "昨天", "今天", "比"],
    fill: { prompt: "这本书___那本书便宜一点儿。 (Cuốn này rẻ hơn cuốn kia một chút.)", answer: "比" },
    correction: { prompt: "我高没有他。 (Tôi không cao bằng anh ấy.)", answer: "我没有他高" },
    speaking: "So sánh thời tiết hôm nay với hôm qua, hoặc giá của hai món đồ.",
  },
];

export function normalizeGrammarAnswer(value: string) {
  return value.normalize("NFKC").replace(/[\s\p{P}]/gu, "");
}
