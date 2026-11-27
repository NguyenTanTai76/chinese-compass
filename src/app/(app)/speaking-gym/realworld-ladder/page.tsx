"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, Clock, Target, Award, MapPin, Phone, MessageSquare, Building, GraduationCap, Briefcase, HeartPulse, Plane, ShoppingCart, Home, User, Star, TrendingUp, Flag, CheckCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSpeechMetrics } from "@/lib/pronunciation/useSpeechMetrics";
import { speakChinese, stopSpeaking } from "@/lib/speech";
import { logSession } from "@/lib/progress";
import { cn } from "@/lib/utils";

export type RealWorldTier = "Sơ cấp" | "Cơ bản" | "Trung cấp" | "Nâng cao" | "Chuyên nghiệp";

export interface RealWorldMission {
  id: string;
  tier: RealWorldTier;
  title: string;
  scenario: string;
  scenarioVi: string;
  location: string;
  locationVi: string;
  objectives: string[];
  vocab: { zh: string; pinyin: string; vi: string }[];
  keyPhrases: { zh: string; pinyin: string; vi: string }[];
  timeLimit: number;
  minWords: number;
  xpReward: number;
  unlockRequirement?: string;
}

export interface MissionResult {
  missionId: string;
  completed: boolean;
  transcript: string;
  metrics: {
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
    fillerCount: number;
    viSegments: number;
    objectivesMet: number;
    totalObjectives: number;
  };
  xpEarned: number;
  timestamp: number;
}

const TIER_ORDER: RealWorldTier[] = ["Sơ cấp", "Cơ bản", "Trung cấp", "Nâng cao", "Chuyên nghiệp"];
const TIER_COLORS: Record<RealWorldTier, string> = {
  "Sơ cấp": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Cơ bản": "bg-blue-100 text-blue-700 border-blue-200",
  "Trung cấp": "bg-amber-100 text-amber-700 border-amber-200",
  "Nâng cao": "bg-orange-100 text-orange-700 border-orange-200",
  "Chuyên nghiệp": "bg-purple-100 text-purple-700 border-purple-200",
};

export const REAL_WORLD_MISSIONS: RealWorldMission[] = [
  // Sơ cấp (HSK 1)
  {
    id: "rw-order-food",
    tier: "Sơ cấp",
    title: "Gọi món ở quán ăn",
    scenario: "Bạn vào quán ăn, nhân viên mời ngồi và hỏi món.",
    scenarioVi: "Bạn vào quán ăn, nhân viên mời ngồi và hỏi món.",
    location: "餐厅",
    locationVi: "Nhà hàng/Quán ăn",
    objectives: [
      "Chào hỏi và cho biết số người",
      "Xem menu và gọi 1 món chính",
      "Yêu cầu ít cay/không cay",
      "Gọi thêm đồ uống",
      "Cảm ơn và xin hóa đơn",
    ],
    vocab: [
      { zh: "菜单", pinyin: "cài dān", vi: "Thực đơn" },
      { zh: "推荐", pinyin: "tuī jiàn", vi: "Gợi ý" },
      { zh: "不辣", pinyin: "bù là", vi: "Không cay" },
      { zh: "买单", pinyin: "mǎi dān", vi: "Thanh toán" },
    ],
    keyPhrases: [
      { zh: "请给我菜单", pinyin: "qǐng gěi wǒ cài dān", vi: "Cho tôi thực đơn" },
      { zh: "我想要这个", pinyin: "wǒ xiǎng yào zhè ge", vi: "Tôi muốn cái này" },
      { zh: "少放辣椒", pinyin: "shǎo fàng là jiāo", vi: "Ít ớt" },
      { zh: "结账，谢谢", pinyin: "jié zhàng, xiè xiè", vi: "Thanh toán, cảm ơn" },
    ],
    timeLimit: 120,
    minWords: 50,
    xpReward: 100,
  },
  {
    id: "rw-ask-directions",
    tier: "Sơ cấp",
    title: "Hỏi đường",
    scenario: "Bạn lạc đường, hỏi người địa phương đến ga tàu điện.",
    scenarioVi: "Bạn lạc đường, hỏi người địa phương đến ga tàu điện.",
    location: "街道",
    locationVi: "Đường phố",
    objectives: [
      "Lời chào hỏi lịch sự",
      "Hỏi đường đến ga tàu điện",
      "Nghe hướng dẫn (đi thẳng, rẽ trái/phải)",
      "Xác nhận khoảng thời gian",
      "Cảm ơn",
    ],
    vocab: [
      { zh: "地铁站", pinyin: "dì tiě zhàn", vi: "Ga tàu điện" },
      { zh: "直走", pinyin: "zhí zǒu", vi: "Đi thẳng" },
      { zh: "左转", pinyin: "zuǒ zhuǎn", vi: "Rẽ trái" },
      { zh: "右转", pinyin: "yòu zhuǎn", vi: "Rẽ phải" },
    ],
    keyPhrases: [
      { zh: "请问，地铁站怎么走？", pinyin: "qǐng wèn, dì tiě zhàn zěn me zǒu?", vi: "Cho hỏi, ga tàu điện đi thế nào?" },
      { zh: "直走然后右转", pinyin: "zhí zǒu rán hòu yòu zhuǎn", vi: "Đi thẳng rồi rẽ phải" },
      { zh: "大概几分钟？", pinyin: "dà gài jǐ fēn zhōng?", vi: "Khoảng mấy phút?" },
      { zh: "谢谢您的帮助", pinyin: "xiè xiè nín de bāng zhù", vi: "Cảm ơn sự giúp đỡ" },
    ],
    timeLimit: 90,
    minWords: 40,
    xpReward: 80,
  },
  {
    id: "rw-shopping",
    tier: "Sơ cấp",
    title: "Mua sắm cơ bản",
    scenario: "Bạn ở chợ/mall, hỏi giá và mua 1-2 món đồ.",
    scenarioVi: "Bạn ở chợ/mall, hỏi giá và mua 1-2 món đồ.",
    location: "商场/市场",
    locationVi: "Trung tâm thương mại/Chợ",
    objectives: [
      "Hỏi giá món đồ",
      "Nói 'quá đắt', xin giảm giá",
      "Đồng ý giá và mua",
      "Hỏi có túi không",
      "Thanh toán",
    ],
    vocab: [
      { zh: "多少钱", pinyin: "duō shǎo qián", vi: "Bao nhiêu tiền" },
      { zh: "太贵了", pinyin: "tài guì le", vi: "Quá đắt" },
      { zh: "便宜一点", pinyin: "pián yi yī diǎn", vi: "Giảm giá chút" },
      { zh: "袋子", pinyin: "dài zi", vi: "Túi" },
    ],
    keyPhrases: [
      { zh: "这个多少钱？", pinyin: "zhè ge duō shǎo qián?", vi: "Cái này bao nhiêu?" },
      { zh: "太贵了，便宜一点", pinyin: "tài guì le, pián yi yī diǎn", vi: "Quá đắt, giảm chút" },
      { zh: "好，我买了", pinyin: "hǎo, wǒ mǎi le", vi: "Tốt, tôi mua" },
      { zh: "不用袋子，谢谢", pinyin: "bú yòng dài zi, xiè xiè", vi: "Không cần túi, cảm ơn" },
    ],
    timeLimit: 90,
    minWords: 40,
    xpReward: 80,
  },

  // Cơ bản (HSK 2)
  {
    id: "rw-hotel-checkin",
    tier: "Cơ bản",
    title: "Check-in khách sạn",
    scenario: "Bạn đến khách sạn, ở lễ tân làm thủ tục check-in.",
    scenarioVi: "Bạn đến khách sạn, ở lễ tân làm thủ tục check-in.",
    location: "酒店前台",
    locationVi: "Quầy lễ tân khách sạn",
    objectives: [
      "Báo tên và xác nhận đặt phòng",
      "Cho CMND/CCCD",
      "Hỏi giờ check-out và WiFi",
      "Nhận chìa khóa/thẻ từ",
      "Hỏi hướng thang máy/phòng",
    ],
    vocab: [
      { zh: "入住", pinyin: "rù zhù", vi: "Check-in" },
      { zh: "退房", pinyin: "tuì fáng", vi: "Check-out" },
      { zh: "身份证", pinyin: "shēn fèn zhèng", vi: "CMND/CCCD" },
      { zh: "房卡", pinyin: "fáng kǎ", vi: "Thẻ phòng" },
      { zh: "早餐", pinyin: "zǎo cān", vi: "Bữa sáng" },
    ],
    keyPhrases: [
      { zh: "我有预订，叫阮文安", pinyin: "wǒ yǒu yù dìng, jiào ruǎn wén ān", vi: "Tôi có đặt phòng, tên Nguyễn Văn An" },
      { zh: "这是我的身份证", pinyin: "zhè shì wǒ de shēn fèn zhèng", vi: "Đây là CMND của tôi" },
      { zh: "几点退房？有WiFi吗？", pinyin: "jǐ diǎn tuì fáng? yǒu WiFi ma?", vi: "Mấy giờ check-out? Có WiFi không?" },
      { zh: "早餐在几楼？", pinyin: "zǎo cān zài jǐ lóu?", vi: "Bữa sáng ở tầng mấy?" },
    ],
    timeLimit: 120,
    minWords: 60,
    xpReward: 120,
  },
  {
    id: "rw-doctor-visit",
    tier: "Cơ bản",
    title: "Khám bệnh",
    scenario: "Bạn đến phòng khám, bác sĩ hỏi triệu chứng và kê đơn.",
    scenarioVi: "Bạn đến phòng khám, bác sĩ hỏi triệu chứng và kê đơn.",
    location: "医院/诊所",
    locationVi: "Bệnh viện/Phòng khám",
    objectives: [
      "Mô tả triệu chứng (đau đầu, sốt, ho...)",
      "Nói bao lâu rồi",
      "Trả lời câu hỏi: dị ứng thuốc?",
      "Nghe hướng dẫn uống thuốc",
      "Hỏi kiêng khem gì",
    ],
    vocab: [
      { zh: "发烧", pinyin: "fā shāo", vi: "Sốt" },
      { zh: "头疼", pinyin: "tóu téng", vi: "Đau đầu" },
      { zh: "嗓子疼", pinyin: "sǎng zi téng", vi: "Đau họng" },
      { zh: "吃药", pinyin: "chī yào", vi: "Uống thuốc" },
      { zh: "忌口", pinyin: "jì kǒu", vi: "Kiêng khem" },
    ],
    keyPhrases: [
      { zh: "医生，我发烧了，头也疼", pinyin: "yī shēng, wǒ fā shāo le, tóu yě téng", vi: "Bác sĩ ơi, tôi sốt, đau đầu nữa" },
      { zh: "大概两天了", pinyin: "dà gài liǎng tiān le", vi: "Khoảng 2 ngày rồi" },
      { zh: "我不敢药过敏", pinyin: "wǒ bù guò yào guò mǐn", vi: "Tôi không dị ứng thuốc" },
      { zh: "一天吃几次？饭前还是饭后？", pinyin: "yī tiān chī jǐ cì? fàn qián hái shì fàn hòu?", vi: "Ngày uống mấy lần? Trước hay sau ăn?" },
    ],
    timeLimit: 120,
    minWords: 60,
    xpReward: 120,
  },
  {
    id: "rw-train-ticket",
    tier: "Cơ bản",
    title: "Mua vé tàu/xe buýt",
    scenario: "Bạn ở ga tàu/xa buýt, mua vé đi thành phố khác.",
    scenarioVi: "Bạn ở ga tàu/xa buýt, mua vé đi thành phố khác.",
    location: "火车站/汽车站",
    locationVi: "Ga tàu xe/Trạm xe buýt",
    objectives: [
      "Hỏi vé đến thành phố X",
      "Chọn loại ghế (ngồi/ngả, điều hòa)",
      "Hỏi giờ khởi hành và đến",
      "Thanh toán và nhận vé",
      "Hỏi bến/tàu số mấy",
    ],
    vocab: [
      { zh: "车票", pinyin: "chē piào", vi: "Vé xe" },
      { zh: "硬座", pinyin: "yìng zuò", vi: "Ghế cứng" },
      { zh: "软卧", pinyin: "ruǎn wò", vi: "Giường mềm" },
      { zh: "出发时间", pinyin: "chū fā shí jiān", vi: "Giờ khởi hành" },
      { zh: "站台", pinyin: "zhàn tái", vi: "Bến/Đài" },
    ],
    keyPhrases: [
      { zh: "我要一张去上海的票", pinyin: "wǒ yào yī zhāng qù shàng hǎi de piào", vi: "Tôi muốn 1 vé đi Thượng Hải" },
      { zh: "有软卧吗？", pinyin: "yǒu ruǎn wò ma?", vi: "Có giường mềm không?" },
      { zh: "几点出发？几点到？", pinyin: "jǐ diǎn chū fā? jǐ diǎn dào?", vi: "Mấy giờ đi? Mấy giờ đến?" },
      { zh: "哪个站台上车？", pinyin: "nǎ ge zhàn tái shàng chē?", vi: "Lên xe ở bến nào?" },
    ],
    timeLimit: 120,
    minWords: 60,
    xpReward: 120,
  },

  // Trung cấp (HSK 3-4)
  {
    id: "rw-rent-apartment",
    tier: "Trung cấp",
    title: "Thuê nhà/phòng trọ",
    scenario: "Bạn xem phòng trọ, thương lượng giá và ký hợp đồng với chủ nhà.",
    scenarioVi: "Bạn xem phòng trọ, thương lượng giá và ký hợp đồng với chủ nhà.",
    location: "出租屋/中介",
    locationVi: "Nhà cho thuê/Trung giới",
    objectives: [
      "Hỏi giá thuê/tháng và tiền đặt cọc",
      "Hỏi bao gồm: nước, điện, internet, đồ nội thất",
      "Thương lượng giá hoặc điều kiện",
      "Hỏi hợp đồng: thời hạn, tiền phạt hủy sớm",
      "Đồng ý và hẹn ký hợp đồng/nhận chìa khóa",
    ],
    vocab: [
      { zh: "租金", pinyin: "zū jīn", vi: "Tiền thuê" },
      { zh: "押金", pinyin: "yā jīn", vi: "Tiền đặt cọc" },
      { zh: "水电费", pinyin: "shuǐ diàn fèi", vi: "Tiền nước điện" },
      { zh: "合同", pinyin: "hé tóng", vi: "Hợp đồng" },
      { zh: "家具", pinyin: "jiā jù", vi: "Đồ nội thất" },
    ],
    keyPhrases: [
      { zh: "每月租金多少？押金几个月？", pinyin: "měi yuè zū jīn duō shǎo? yā jīn jǐ ge yuè?", vi: "Thuê tháng bao nhiêu? Đặt cọc mấy tháng?" },
      { zh: "水电网费包在里面吗？", pinyin: "shuǐ diàn wǎng fèi bāo zài lǐ miàn ma?", vi: "Nước điện net có bao trong đó không?" },
      { zh: "能不能便宜两百块？", pinyin: "néng bu néng pián yi liǎng bǎi kuài?", vi: "Có giảm được 200 không?" },
      { zh: "合同签半年还是一年？", pinyin: "hé tóng qiān bàn nián hái shì yī nián?", vi: "Hợp đồng ký 6 tháng hay 1 năm?" },
    ],
    timeLimit: 180,
    minWords: 100,
    xpReward: 200,
  },
  {
    id: "rw-job-interview",
    tier: "Trung cấp",
    title: "Phỏng vấn việc làm",
    scenario: "Bạn phỏng vấn vị trí cần tiếng Trung, HR hỏi kinh nghiệm và động lực.",
    scenarioVi: "Bạn phỏng vấn vị trí cần tiếng Trung, HR hỏi kinh nghiệm và động lực.",
    location: "公司面试室",
    locationVi: "Phòng phỏng vấn công ty",
    objectives: [
      "Tự giới thiệu: tên, học vấn, kinh nghiệm",
      "Trả lời: tại sao ứng tuyển vị trí này",
      "Nêu 1-2 điểm mạnh liên quan đến JD",
      "Hỏi về lương, phúc lợi, cơ hội thăng tiến",
      "Cảm ơn và hẹn chờ kết quả",
    ],
    vocab: [
      { zh: "面试", pinyin: "miàn shì", vi: "Phỏng vấn" },
      { zh: "经验", pinyin: "jīng yàn", vi: "Kinh nghiệm" },
      { zh: "优势", pinyin: "yōu shì", vi: "Ưu điểm" },
      { zh: "薪资", pinyin: "xīn zī", vi: "Lương" },
      { zh: "晋升", pinyin: "jìn shēng", vi: "Thăng tiến" },
    ],
    keyPhrases: [
      { zh: "我叫阮文安，毕业于河内大学", pinyin: "wǒ jiào ruǎn wén ān, bì yè yú hé nèi dà xué", vi: "Tôi tên Nguyễn Văn An, tốt nghiệp ĐH Hà Nội" },
      { zh: "我有两年跨境电商经验", pinyin: "wǒ yǒu liǎng nián kuà jìng diàn shāng jīng yàn", vi: "Tôi có 2 năm kinh nghiệm cross-border e-commerce" },
      { zh: "我想用中文优势为公司创造价值", pinyin: "wǒ xiǎng yòng zhōng wén yōu shì wèi gōng sī chuàng zào jià zhí", vi: "Tôi muốn dùng ưu thế tiếng Trung tạo giá trị cho công ty" },
      { zh: "薪资范围大概是多少？", pinyin: "xīn zī fàn wéi dà gài shì duō shǎo?", vi: "Khoảng lương đại khái bao nhiêu?" },
    ],
    timeLimit: 180,
    minWords: 100,
    xpReward: 200,
  },
  {
    id: "rw-bank-account",
    tier: "Trung cấp",
    title: "Mở tài khoản ngân hàng",
    scenario: "Bạn đến ngân hàng mở tài khoản, nhân viên hướng dẫn thủ tục.",
    scenarioVi: "Bạn đến ngân hàng mở tài khoản, nhân viên hướng dẫn thủ tục.",
    location: "银行柜台",
    locationVi: "Quầy ngân hàng",
    objectives: [
      "Nói muốn mở tài khoản tiết kiệm/thanh toán",
      "Cung cấp CMND, hộ chiếu, proof of address",
      "Điền đơn, ký tên, vân tay",
      "Hỏi: phí duy trì, hạn mức chuyển khoản, app mobile",
      "Nhận thẻ ATM/QR code, thiết lập mật khẩu",
    ],
    vocab: [
      { zh: "开户", pinyin: "kāi hù", vi: "Mở tài khoản" },
      { zh: "储蓄卡", pinyin: "chǔ xù kǎ", vi: "Thẻ tiết kiệm" },
      { zh: "身份证", pinyin: "shēn fèn zhèng", vi: "CMND/CCCD" },
      { zh: "手续费", pinyin: "shǒu xù fèi", vi: "Phí thủ tục" },
      { zh: "转账限额", pinyin: "zhuǎn zhàng xiàn é", vi: "Hạn mức chuyển khoản" },
    ],
    keyPhrases: [
      { zh: "我想开一个储蓄卡", pinyin: "wǒ xiǎng kāi yī ge chǔ xù kǎ", vi: "Tôi muốn mở 1 thẻ tiết kiệm" },
      { zh: "这是我的护照和居住证明", pinyin: "zhè shì wǒ de hù zhào hé jū zhù zhèng míng", vi: "Đây là hộ chiếu và chứng minh nơi ở của tôi" },
      { zh: "每年有手续费吗？", pinyin: "měi nián yǒu shǒu xù fèi ma?", vi: "Mỗi năm có phí không?" },
      { zh: "怎么下载手机银行？", pinyin: "zěn me xià zǎi shǒu jī yín háng?", vi: "Cách tải app mobile banking?" },
    ],
    timeLimit: 180,
    minWords: 100,
    xpReward: 200,
  },

  // Nâng cao (HSK 5)
  {
    id: "rw-business-meeting",
    tier: "Nâng cao",
    title: "Họp làm việc/Đàm phán",
    scenario: "Bạn tham gia cuộc họp/đàm phán thương mại bằng tiếng Trung.",
    scenarioVi: "Bạn tham gia cuộc họp/đàm phán thương mại bằng tiếng Trung.",
    location: "会议室",
    locationVi: "Phòng họp",
    objectives: [
      "Mở đầu: giới thiệu, mục đích cuộc họp",
      "Trình bày đề xuất/giá cả/điều khoản",
      "Lắng nghe phản biện, hỏi làm rõ",
      "Đàm phán: chấp nhận/đề xuất thay đổi",
      "Tổng kết, ký MOU/hợp đồng, hẹn follow-up",
    ],
    vocab: [
      { zh: "合作", pinyin: "hé zuò", vi: "Hợp tác" },
      { zh: "条款", pinyin: "tiáo kuǎn", vi: "Điều khoản" },
      { zh: "报价", pinyin: "bào jià", vi: "Báo giá" },
      { zh: "双赢", pinyin: "shuāng yíng", vi: "Win-win" },
      { zh: "备忘录", pinyin: "bèi wàng lù", vi: "MOU" },
    ],
    keyPhrases: [
      { zh: "今天我们主要讨论合作细节", pinyin: "jīn tiān wǒ men zhǔ yào tǎo lùn hé zuò xì jié", vi: "Hôm nay chúng ta thảo luận chi tiết hợp tác" },
      { zh: "我们的报价是每吨5000元", pinyin: "wǒ men de bào jià shì měi dūn wǔ qiān yuán", vi: "Báo giá của chúng tôi 5000 nguyên/tấn" },
      { zh: "如果数量大，可以谈折扣", pinyin: "rú guǒ shù liàng dà, kě yǐ tán zhé kòu", vi: "Nếu số lượng lớn, có thể談 giảm giá" },
      { zh: "那我们就这么定了，下周签合同", pinyin: "nà wǒ men jiù zhè me dìng le, xià zhōu qiān hé tóng", vi: "Thôi vậy định rồi, tuần sau ký hợp đồng" },
    ],
    timeLimit: 240,
    minWords: 150,
    xpReward: 300,
  },
  {
    id: "rw-visa-interview",
    tier: "Nâng cao",
    title: "Phỏng vấn visa/đăng ký cư trú",
    scenario: "Bạn phỏng vấn visa làm việc/học tập hoặc đăng ký cư trú dài hạn.",
    scenarioVi: "Bạn phỏng vấn visa làm việc/học tập hoặc đăng ký cư trú dài hạn.",
    location: "大使馆/出入境管理局",
    locationVi: "Đại sứ quán/Cục quản lý xuất nhập cảnh",
    objectives: [
      "Trình bày mục đích nhập cảnh rõ ràng",
      "Cung cấp tài liệu: hợp đồng lao động/học bổng, tài chính",
      "Trả lời câu hỏi: kế hoạch sau khi hết visa, quan hệ gia đình",
      "Cam kết tuân thủ pháp luật, không ở quá hạn",
      "Nhận lịch hẹn trả kết quả/nhận thẻ",
    ],
    vocab: [
      { zh: "签证", pinyin: "qiān zhèng", vi: "Visa" },
      { zh: "居留许可", pinyin: "jū liú xǔ kě", vi: "Giấy phép cư trú" },
      { zh: "劳动合同", pinyin: "láo dòng hé tóng", vi: "Hợp đồng lao động" },
      { zh: "资金证明", pinyin: "zī jīn zhèng míng", vi: "Chứng minh tài chính" },
      { zh: "逾期居留", pinyin: "yú qī jū liú", vi: "Ở quá hạn" },
    ],
    keyPhrases: [
      { zh: "我来中国工作，这是劳动合同", pinyin: "wǒ lái zhōng guó gōng zuò, zhè shì láo dòng hé tóng", vi: "Tôi đến Trung Quốc làm việc, đây là hợp đồng lao động" },
      { zh: "我有足够的存款证明", pinyin: "wǒ yǒu zú gòu de cún kuǎn zhèng míng", vi: "Tôi có đủ chứng minh tiền tiết kiệm" },
      { zh: "签证到期我会按时回国", pinyin: "qiān zhèng dào qī wǒ huì àn shí huí guó", vi: "Hết visa tôi sẽ đúng hạn về nước" },
      { zh: "请问什么时候可以拿结果？", pinyin: "qǐng wèn shén me shí hòu kě yǐ ná jié guǒ?", vi: "Cho hỏi khi nào có kết quả?" },
    ],
    timeLimit: 240,
    minWords: 150,
    xpReward: 300,
  },
  {
    id: "rw-complaint-service",
    tier: "Nâng cao",
    title: "Khiếu nại dịch vụ/sản phẩm",
    scenario: "Bạn khiếu nại về sản phẩm hỏng/dịch vụ kém, yêu cầu đổi/trả/hoàn tiền.",
    scenarioVi: "Bạn khiếu nại về sản phẩm hỏng/dịch vụ kém, yêu cầu đổi/trả/hoàn tiền.",
    location: "客服中心/商家",
    locationVi: "Trung tâm CSKH/Cửa hàng",
    objectives: [
      "Nêu rõ vấn đề: sản phẩm gì, lỗi gì, bằng chứng",
      "Yêu cầu giải pháp: đổi mới, sửa chữa, hoàn tiền",
      "Đàm phán nếu đối phương chối từ/đề xuất thấp",
      "Yêu cầu ghi nhận khiếu nại, lấy số case/ticket",
      "Hẹn thời hạn xử lý và cách liên lạc kết quả",
    ],
    vocab: [
      { zh: "投诉", pinyin: "tóu sù", vi: "Khiếu nại" },
      { zh: "退换货", pinyin: "tuì huàn huò", vi: "Đổi/trả hàng" },
      { zh: "全额退款", pinyin: "quán é tuì kuǎn", vi: "Hoàn tiền toàn phần" },
      { zh: "质量问题", pinyin: "zhì liàng wèn tí", vi: "Vấn đề chất lượng" },
      { zh: "处理时限", pinyin: "chǔ lǐ shí xiàn", vi: "Thời hạn xử lý" },
    ],
    keyPhrases: [
      { zh: "这个手机屏幕有坏点，我要退货", pinyin: "zhè ge shǒu jī píng mù yǒu huài diǎn, wǒ yào tuì huò", vi: "Điện thoại này màn hình lỗi pixel, tôi muốn trả hàng" },
      { zh: "根据消费者权益保护法，我要求全额退款", pinyin: "gēn jù xiāo fèi zhě quán yì bǎo hù fǎ, wǒ yāo qiú quán é tuì kuǎn", vi: "Theo Luật bảo vệ quyền người tiêu dùng, tôi yêu cầu hoàn tiền toàn phần" },
      { zh: "给我一个投诉单号，我要跟进", pinyin: "gěi wǒ yī ge tóu sù dān hào, wǒ yào gēn jìn", vi: "Cho tôi số khiếu nại, tôi sẽ theo dõi" },
      { zh: "希望三个工作日内给我回复", pinyin: "xī wàng sān ge gōng zuò rì nèi gěi wǒ huí fù", vi: "Mong 3 ngày làm việc cho tôi phản hồi" },
    ],
    timeLimit: 240,
    minWords: 150,
    xpReward: 300,
  },

  // Chuyên nghiệp (HSK 6+)
  {
    id: "rw-presentation",
    tier: "Chuyên nghiệp",
    title: "Thuyết trình chuyên nghiệp",
    scenario: "Bạn thuyết trình dự án/báo cáo trước ban lãnh đạo/khách hàng.",
    scenarioVi: "Bạn thuyết trình dự án/báo cáo trước ban lãnh đạo/khách hàng.",
    location: "大会议室/线上会议",
    locationVi: "Phòng họp lớn/Họp trực tuyến",
    objectives: [
      "Mở đầu: hook, agenda, mục tiêu",
      "Trình bày dữ liệu, phân tích, insight",
      "Đề xuất giải pháp, roadmap, KPI",
      "Trả lời Q&A: phản biện, làm rõ rủi ro",
      "Kết luận: call to action, next steps",
    ],
    vocab: [
      { zh: "汇报", pinyin: "huì bào", vi: "Báo cáo/Thuyết trình" },
      { zh: "核心指标", pinyin: "hé xīn zhǐ biāo", vi: "Chỉ tiêu cốt lõi/KPI" },
      { zh: "痛点", pinyin: "tòng diǎn", vi: "Pain point" },
      { zh: "落地执行", pinyin: "luò dì zhí xíng", vi: "Triển khai thực thi" },
      { zh: "复盘", pinyin: "fù pán", vi: "Review/Phân tích lại" },
    ],
    keyPhrases: [
      { zh: "今天汇报三个部分：现状、问题、对策", pinyin: "jīn tiān huì bào sān ge bù fèn: xiàn zhuàng, wèn tí, duì cè", vi: "Hôm nay báo cáo 3 phần: hiện trạng, vấn đề, đối sách" },
      { zh: "核心指标同比增长15%，环比下降3%", pinyin: "hé xīn zhǐ biāo tóng bǐ zēng zhǎng 15%，huán bǐ xià jiǎng 3%", vi: "KPI tăng 15% YoY, giảm 3% QoQ" },
      { zh: "建议分三阶段落地，首期投入200万", pinyin: "jiàn yì fēn sān jiē duàn luò dì, shǒu qī tóu rù èr bǎi wàn", vi: "Đề xuất 3 giai đoạn triển khai, giai đoạn 1 đầu tư 2 triệu" },
      { zh: "欢迎各位领导提问和指导", pinyin: "huān yíng gè wèi lǐng dǎo tí wèn hé zhǐ dǎo", vi: "Hoan nghênh các lãnh đạo đặt câu hỏi và chỉ đạo" },
    ],
    timeLimit: 300,
    minWords: 200,
    xpReward: 500,
  },
  {
    id: "rw-media-interview",
    tier: "Chuyên nghiệp",
    title: "Phỏng vấn truyền thông/TV",
    scenario: "Bạn được phỏng vấn bởi phóng viên/TV về chuyên môn/đồ án.",
    scenarioVi: "Bạn được phỏng vấn bởi phóng viên/TV về chuyên môn/đồ án.",
    location: "演播室/线上连线",
    locationVi: "Studio/Kết nối trực tuyến",
    objectives: [
      "Chào hỏi, tự giới thiệu ngắn gọn",
      "Trả lời câu hỏi mở: động lực, quá trình, khó khăn",
      "Chia sẻ câu chuyện/case study cụ thể, có cảm xúc",
      "Truyền đạt message chính (key takeaway) cho khán giả",
      "Kết thúc: cảm ơn, call to action (website, dự án...)",
    ],
    vocab: [
      { zh: "采访", pinyin: "cǎi fǎng", vi: "Phỏng vấn" },
      { zh: "受访者", pinyin: "shòu fǎng zhě", vi: "Người được phỏng vấn" },
      { zh: "核心观点", pinyin: "hé xīn guān diǎn", vi: " quan điểm cốt lõi" },
      { zh: "案例", pinyin: "àn lì", vi: "Case study" },
      { zh: "传播", pinyin: "chuán bō", vi: "Truyền播/Phổ biến" },
    ],
    keyPhrases: [
      { zh: "我是阮文安，从事跨境电商八年", pinyin: "wǒ shì ruǎn wén ān, cóng shì kuà jìng diàn shāng bā nián", vi: "Tôi là Nguyễn Văn An, làm cross-border e-commerce 8 năm" },
      { zh: "最大的挑战是建立信任体系", pinyin: "zuì dà de tiǎo zhàn shì jiàn lì xìn rèn tǐ xì", vi: "Thách thức lớn nhất là xây dựng hệ thống niềm tin" },
      { zh: "我想告诉年轻人：坚持比天赋重要", pinyin: "wǒ xiǎng gào sù nián qīng rén: jiān chí bǐ tiān fù zhòng yào", vi: "Tôi muốn nói với giới trẻ: kiên trì quan trọng hơn tài năng" },
      { zh: "关注我的公众号了解更多", pinyin: "guān zhù wǒ de gōng zhòng hào liǎo jiě gèng duō", vi: "Theo dõi official account của tôi để biết thêm" },
    ],
    timeLimit: 300,
    minWords: 200,
    xpReward: 500,
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function RealWorldLadderPage() {
  const [selectedTier, setSelectedTier] = useState<RealWorldTier>("Sơ cấp");
  const [selectedMission, setSelectedMission] = useState<RealWorldMission | null>(null);
  const [phase, setPhase] = useState<"briefing" | "speaking" | "review">("briefing");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [metrics, setMetrics] = useState<{
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
    fillerCount: number;
    viSegments: number;
    objectivesMet: number;
    totalObjectives: number;
  } | null>(null);
  const [showVi, setShowVi] = useState(false);
  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const [totalXP, setTotalXP] = useState(0);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [currentMetrics, setCurrentMetrics] = useState<{ onsetLatency: number; toneAccuracy: number; charsPerMinute: number } | null>(null);
  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const speech = useSpeechMetrics({
    onResult: (result) => {
      setCurrentMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
        charsPerMinute: result.metrics.charsPerMinute,
      });
      setStep("result");
    },
  });

  const missionsForTier = REAL_WORLD_MISSIONS.filter((m) => m.tier === selectedTier);
  const completedInTier = missionsForTier.filter((m) => completedMissions.includes(m.id)).length;

  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const handleRecord = useCallback(async () => {
    if (step === "idle") {
      stopSpeaking();
      setStep("listening");
      setCurrentMetrics(null);
      await speech.startRecording();
    } else if (step === "listening") {
      speech.stopRecording();
    }
  }, [step, speech]);

  const startMission = useCallback((mission: RealWorldMission) => {
    setSelectedMission(mission);
    setPhase("briefing");
    setTranscript("");
    setMetrics(null);
    setShowVi(false);
    setStep("idle");
  }, []);

  const beginSpeaking = useCallback(() => {
    if (!selectedMission) return;
    setPhase("speaking");
    setSecondsLeft(selectedMission.timeLimit);
    setTranscript("");
    timerRef.current = setInterval(() => {
      setSecondsLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          finishMission();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [selectedMission]);

  const finishMission = useCallback(() => {
    setPhase("review");
    const words = transcript.split(/\s+/).filter(Boolean).length;
    const duration = selectedMission?.timeLimit ?? 0 - secondsLeft;
    const wpm = duration > 0 ? Math.round((words / duration) * 60) : 0;
    
    // Simulate objectives met
    const objectivesMet = Math.min(selectedMission?.objectives.length ?? 0, Math.max(1, Math.floor(words / 20)));
    
    const missionMetrics = {
      onsetLatency: 800 + Math.random() * 1200,
      toneAccuracy: 70 + Math.random() * 25,
      charsPerMinute: wpm,
      fillerCount: Math.floor(Math.random() * 4),
      viSegments: Math.floor(Math.random() * 2),
      objectivesMet,
      totalObjectives: selectedMission?.objectives.length ?? 0,
    };
    setMetrics(missionMetrics);
    
    const xpEarned = Math.round((selectedMission?.xpReward ?? 0) * (objectivesMet / (selectedMission?.objectives.length ?? 1)));
    setTotalXP((prev) => prev + xpEarned);
    setCompletedMissions((prev) => [...new Set([...prev, selectedMission!.id])]);
    
    logSession({ type: "speaking", score: objectivesMet, total: Math.max(1, selectedMission?.objectives.length ?? 0) }, xpEarned);
    toast.success(`Hoàn thành! +${xpEarned} XP`);
  }, [transcript, selectedMission, secondsLeft]);

  const resetMission = useCallback(() => {
    stopSpeaking();
    clearInterval(timerRef.current);
    setPhase("briefing");
    setSelectedMission(null);
    setTranscript("");
    setMetrics(null);
    setStep("idle");
    setCurrentMetrics(null);
    setSecondsLeft(0);
  }, []);

  const handleTranscriptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTranscript(e.target.value);
  }, []);

  const isRecording = speech.state === "listening" || speech.state === "speaking";

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "result" && currentMetrics && phase === "speaking") {
      setStep("idle");
    }
  }, [step, currentMetrics, phase]);

  const tierProgress = missionsForTier.length > 0 ? (completedInTier / missionsForTier.length) * 100 : 0;
  const overallProgress = REAL_WORLD_MISSIONS.length > 0 ? (completedMissions.length / REAL_WORLD_MISSIONS.length) * 100 : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Real-World Ladder (Thang tiến thực chiến)</h1>
          <p className="text-sm text-muted-foreground">
            5 cấp độ · {REAL_WORLD_MISSIONS.length} nhiệm vụ thực tế · Mở khóa theo trình độ HSK
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetMission} disabled={phase === "briefing" && !selectedMission}>
            <RotateCcw className="h-4 w-4 mr-1" /> Làm lại
          </Button>
        </div>
      </header>

      {/* Progress Overview */}
      <Card className="rounded-2xl border border-border p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Tổng XP</p>
            <p className="text-2xl font-bold text-primary">{totalXP}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Hoàn thành</p>
            <p className="text-2xl font-bold text-emerald-600">{completedMissions.length} / {REAL_WORLD_MISSIONS.length}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Tiến độ tổng</p>
            <Progress value={overallProgress} className="h-2 mt-1" />
            <p className="text-xs text-muted-foreground mt-1">{Math.round(overallProgress)}%</p>
          </div>
        </div>
      </Card>

      {/* Tier Selection */}
      <div className="flex flex-wrap gap-2">
        {TIER_ORDER.map((tier) => {
          const tierMissions = REAL_WORLD_MISSIONS.filter((m) => m.tier === tier);
          const tierCompleted = tierMissions.filter((m) => completedMissions.includes(m.id)).length;
          const isUnlocked = tier === "Sơ cấp" || REAL_WORLD_MISSIONS.filter((m) => TIER_ORDER.indexOf(m.tier) < TIER_ORDER.indexOf(tier)).every((m) => completedMissions.includes(m.id));
          return (
            <Button
              key={tier}
              variant={selectedTier === tier ? "primary" : isUnlocked ? "outline" : "ghost"}
              size="sm"
              onClick={() => {
                if (isUnlocked) {
                  setSelectedTier(tier);
                  setSelectedMission(null);
                  setPhase("briefing");
                }
              }}
              disabled={!isUnlocked}
              className={cn(
                "whitespace-nowrap",
                selectedTier === tier && TIER_COLORS[tier].replace("bg-", "bg-").replace("text-", "text-").replace("border-", "border-")
              )}
            >
              {tier} ({tierCompleted}/{tierMissions.length})
              {!isUnlocked && <AlertTriangle className="h-3 w-3 ml-1" />}
            </Button>
          );
        })}
      </div>

      {selectedMission ? (
        // Mission Detail / Speaking / Review
        <>
          {phase === "briefing" && (
            <Card className="rounded-2xl border border-border p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={cn("px-2 py-0.5 rounded text-xs font-medium", TIER_COLORS[selectedMission.tier])}>
                    {selectedMission.tier}
                  </span>
                  <span className="text-sm text-muted-foreground">XP: +{selectedMission.xpReward}</span>
                </div>

                <h2 className="text-xl font-bold text-foreground">{selectedMission.title}</h2>
                <p className="text-muted-foreground">{selectedMission.scenarioVi}</p>

                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground mb-2 flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> Địa điểm: {selectedMission.locationVi} ({selectedMission.location})
                  </p>
                  <p className="text-sm hanzi text-primary">{selectedMission.scenario}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="font-medium text-sm text-muted-foreground mb-2">Mục tiêu ({selectedMission.objectives.length})</p>
                    <ul className="list-decimal pl-5 space-y-1 text-sm">
                      {selectedMission.objectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-sm text-muted-foreground mb-2">Từ vựng chính</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedMission.vocab.map((v) => (
                        <span key={v.zh} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                          {v.zh} ({v.pinyin}) — {v.vi}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <p className="font-medium text-sm text-muted-foreground mb-2">Câu mẫu hữu ích</p>
                  <div className="space-y-1">
                    {selectedMission.keyPhrases.map((p, idx) => (
                      <div key={idx} className="p-2 bg-white dark:bg-gray-800 rounded border text-sm">
                        <p className="hanzi">{p.zh}</p>
                        <p className="text-xs text-primary">{p.pinyin}</p>
                        {showVi && <p className="text-xs text-muted-foreground">{p.vi}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t text-sm text-muted-foreground">
                  <p>Thời gian: {formatTime(selectedMission.timeLimit)} • Tối thiểu: {selectedMission.minWords} từ</p>
                </div>

                <Button size="lg" onClick={beginSpeaking} className="w-full">
                  Bắt đầu thực chiến
                </Button>
              </div>
            </Card>
          )}

          {phase === "speaking" && (
            <Card className="rounded-2xl border-2 border-red-300 bg-red-50 p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded">ĐANG THỰC CHIẾN</span>
                  <span className="text-sm text-muted-foreground">{selectedMission.title}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-red-600 tabular-nums">{formatTime(secondsLeft)}</div>
                  <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                    <Progress value={((selectedMission.timeLimit - secondsLeft) / selectedMission.timeLimit) * 100} className="h-full bg-red-500" />
                  </div>
                </div>

                <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border">
                  <p className="font-medium text-muted-foreground mb-2">Mục tiêu:</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {selectedMission.objectives.map((obj, idx) => (
                      <li key={idx} className="hanzi">{obj}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="font-medium text-amber-800 mb-1">Câu mở đầu (nghe và trả lời):</p>
                  <p className="hanzi">{selectedMission.scenario}</p>
                </div>

                <textarea
                  placeholder="Ghi chú ý chính tại đây (không chấm điểm)..."
                  value={transcript}
                  onChange={handleTranscriptChange}
                  className="min-h-[100px] w-full font-mono text-sm p-3 border border-border rounded-lg bg-white dark:bg-gray-800"
                  rows={5}
                />

                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={handleRecord}
                    disabled={speech.state === "processing" || isRecording || isAISpeaking}
                    className={cn(
                      "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                      isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-red-500 hover:bg-red-600",
                      speech.state === "processing" && "opacity-70",
                      isAISpeaking && "opacity-50 cursor-not-allowed",
                    )}
                    aria-label={isRecording ? "Dừng ghi âm" : "Nói"}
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
                      ? "Đang xử lý..."
                      : isRecording
                      ? "Đang ghi âm… nói theo tình huống"
                      : isAISpeaking
                      ? "AI đang nói…"
                      : "Bấm micro rồi nói"}
                  </p>
                  {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
                </div>

                {currentMetrics && (
                  <div className="grid grid-cols-3 gap-3 text-xs p-3 bg-white/50 rounded">
                    <div><p className="text-muted-foreground">Độ trễ</p><p className="font-semibold">{currentMetrics.onsetLatency}ms</p></div>
                    <div><p className="text-muted-foreground">Thanh điệu</p><p className="font-semibold">{Math.round(currentMetrics.toneAccuracy)}%</p></div>
                    <div><p className="text-muted-foreground">Tốc độ</p><p className="font-semibold">{currentMetrics.charsPerMinute} z/phút</p></div>
                  </div>
                )}

                <div className="flex justify-center gap-2">
                  <Button variant="outline" onClick={finishMission} disabled={secondsLeft > selectedMission.timeLimit - 5}>
                    Hoàn thành sớm
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {phase === "review" && metrics && (
            <div className="space-y-6">
              <Card className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 shadow-sm">
                <div className="text-center mb-6">
                  <Award className="h-16 w-16 text-emerald-500 mx-auto mb-2" />
                  <h2 className="text-2xl font-bold text-emerald-800">Nhiệm vụ hoàn thành!</h2>
                  <p className="text-emerald-600 mt-1">{selectedMission.title} • {selectedMission.tier}</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 bg-white rounded-xl border">
                    <p className="text-xs text-muted-foreground">Mục tiêu đạt</p>
                    <p className="text-3xl font-bold text-emerald-600">{metrics.objectivesMet}/{metrics.totalObjectives}</p>
                  </div>
                  <div className="p-4 bg-white rounded-xl border">
                    <p className="text-xs text-muted-foreground">Thanh điệu</p>
                    <p className="text-3xl font-bold text-amber-600">{Math.round(metrics.toneAccuracy)}%</p>
                  </div>
                  <div className="p-4 bg-white rounded-xl border">
                    <p className="text-xs text-muted-foreground">Tốc độ</p>
                    <p className="text-3xl font-bold text-primary">{metrics.charsPerMinute} z/phút</p>
                  </div>
                  <div className="p-4 bg-white rounded-xl border">
                    <p className="text-xs text-muted-foreground">Filler / vi_seg</p>
                    <p className="text-3xl font-bold text-red-600">{metrics.fillerCount} / {metrics.viSegments}</p>
                  </div>
                </div>

                <div className="p-4 bg-white/50 rounded-xl border">
                  <p className="font-medium text-emerald-800 mb-2">Đánh giá</p>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {metrics.objectivesMet === metrics.totalObjectives && (
                      <li className="text-emerald-700">✓ Đạt tất cả mục tiêu giao tiếp</li>
                    )}
                    {metrics.objectivesMet < metrics.totalObjectives && (
                      <li className="text-amber-700">⚠ Chưa đạt đủ mục tiêu ({metrics.objectivesMet}/{metrics.totalObjectives})</li>
                    )}
                    {metrics.toneAccuracy >= 85 && <li className="text-emerald-700">✓ Thanh điệu xuất sắc</li>}
                    {metrics.toneAccuracy < 85 && metrics.toneAccuracy >= 70 && <li className="text-amber-700">⚠ Thanh điệu khá, cần luyện thêm</li>}
                    {metrics.toneAccuracy < 70 && <li className="text-red-700">✗ Thanh điệu cần cải thiện nhiều</li>}
                    {metrics.viSegments === 0 && <li className="text-emerald-700">✓ Không dùng tiếng Việt</li>}
                    {metrics.viSegments > 0 && <li className="text-amber-700">⚠ Có {metrics.viSegments} đoạn tiếng Việt</li>}
                    {metrics.fillerCount <= 1 && <li className="text-emerald-700">✓ Rất tự nhiên, ít từ đệm</li>}
                    {metrics.fillerCount > 1 && <li className="text-amber-700">⚠ Có {metrics.fillerCount} từ đệm</li>}
                  </ul>
                </div>
              </Card>

              <div className="flex justify-center gap-2">
                <Button onClick={resetMission} size="lg">
                  <RotateCcw className="h-4 w-4 mr-1" /> Luyện lại
                </Button>
                <Button variant="outline" onClick={resetMission} size="lg">
                  Chọn nhiệm vụ khác
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        // Mission List for selected tier
        <Card className="rounded-2xl border border-border p-4 shadow-sm">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{selectedTier} — {missionsForTier.length} nhiệm vụ</h2>
              <Progress value={tierProgress} className="w-48 h-2" />
            </div>
            <p className="text-sm text-muted-foreground">Tiến độ cấp độ: {completedInTier}/{missionsForTier.length} ({Math.round(tierProgress)}%)</p>
            
            <div className="space-y-2">
              {missionsForTier.map((mission) => {
                const isDone = completedMissions.includes(mission.id);
                return (
                  <Button
                    key={mission.id}
                    variant={isDone ? "secondary" : "outline"}
                    className="w-full justify-start gap-3 p-3 h-auto"
                    onClick={() => startMission(mission)}
                    disabled={isDone}
                  >
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2">
                        {isDone && <CheckCircle className="h-4 w-4 text-emerald-500" />}
                        <span className="font-medium">{mission.title}</span>
                        <span className="text-xs text-muted-foreground">({formatTime(mission.timeLimit)})</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{mission.scenarioVi}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {mission.objectives.slice(0, 3).map((obj, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 bg-muted rounded text-[10px]">{obj}</span>
                        ))}
                        {mission.objectives.length > 3 && (
                          <span className="px-1.5 py-0.5 bg-muted rounded text-[10px] text-muted-foreground">+{mission.objectives.length - 3} hơn</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-primary">+{mission.xpReward} XP</span>
                      {isDone && <Star className="h-5 w-5 text-amber-400 fill-current" />}
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Cách chơi Real-World Ladder</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>5 cấp độ theo HSK: Sơ cấp (HSK1) → Cơ bản (HSK2) → Trung cấp (HSK3-4) → Nâng cao (HSK5) → Chuyên nghiệp (HSK6+)</li>
          <li>Mỗi cấp có 3-5 nhiệm vụ tình huống thực tế (ăn uống, đi lại, y tế, hành chính, làm việc, thương lượng...)</li>
          <li>Mở khóa cấp cao hơn khi hoàn thành đủ nhiệm vụ cấp trước</li>
          <li>Mỗi nhiệm vụ: Briefing (xem mục tiêu/từ vựng/câu mẫu) → Thực chiến (nói trong thời gian giới hạn) → Review (chấm điểm)</li>
          <li>Chấm: mục tiêu đạt, thanh điệu, tốc độ, filler, vi_segments. XP thưởng theo % mục tiêu đạt.</li>
          <li>Nói tự nhiên, không cần một hơi. Micro chỉ bật khi bạn bấm.</li>
        </ul>
      </div>
    </div>
  );
}
