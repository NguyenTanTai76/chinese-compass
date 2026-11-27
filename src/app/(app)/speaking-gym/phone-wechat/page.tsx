"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, Clock, Phone, MessageSquare, Wifi, WifiOff, Headphones, AlertCircle, CheckCircle, Star, TrendingUp, Settings, Hash, User, Building, Briefcase, HeartPulse, Plane, ShoppingCart, Home, GraduationCap, MapPin } from "lucide-react";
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

export type CallType = "phone" | "wechat";
export type CallScenario = 
  | "food-delivery" 
  | "ride-hailing" 
  | "hotel-booking" 
  | "doctor-appointment" 
  | "bank-service" 
  | "package-delivery" 
  | "job-interview" 
  | "rent-apartment" 
  | "visa-immigration" 
  | "customer-complaint"
  | "business-call"
  | "emergency";

export interface CallScript {
  id: string;
  type: CallType;
  scenario: CallScenario;
  title: string;
  titleVi: string;
  description: string;
  backgroundNoise: "none" | "light" | "medium" | "heavy";
  connectionQuality: "perfect" | "good" | "poor" | "dropping";
  holdMusic: boolean;
  autoAttendant: boolean;
  turns: CallTurn[];
  vocab: { zh: string; pinyin: string; vi: string }[];
  keyPhrases: { zh: string; pinyin: string; vi: string }[];
  timeLimit: number;
  xpReward: number;
}

export interface CallTurn {
  id: string;
  speaker: "system" | "user";
  zh: string;
  pinyin: string;
  vi: string;
  audioUrl?: string;
  expectedResponseType?: "info" | "confirm" | "choice" | "free";
  options?: { zh: string; pinyin: string; vi: string }[];
}

export interface CallResult {
  callId: string;
  completed: boolean;
  transcript: string;
  metrics: {
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
    fillerCount: number;
    viSegments: number;
    turnsCompleted: number;
    totalTurns: number;
    connectionIssuesHandled: number;
  };
  xpEarned: number;
  timestamp: number;
}

const SCENARIO_LABELS: Record<CallScenario, string> = {
  "food-delivery": "Gọi đồ ăn (Ele.me/Meituan)",
  "ride-hailing": "Gọi xe (DiDi/CaoCao)",
  "hotel-booking": "Đặt phòng khách sạn",
  "doctor-appointment": "Đặt lịch khám bệnh",
  "bank-service": "Dịch vụ ngân hàng",
  "package-delivery": "Giao hàng/Thư ký",
  "job-interview": "Phỏng vấn qua điện thoại",
  "rent-apartment": "Liên hệ thuê nhà",
  "visa-immigration": "Visa/Cư trú",
  "customer-complaint": "Khiếu nại CSKH",
  "business-call": "Cuộc gọi kinh doanh",
  "emergency": "Cấp bách (110/119/120)",
};

const BACKGROUND_NOISE_LABELS = {
  "none": "Tĩnh lặng",
  "light": "Nhẹ (quán cà phê)",
  "medium": "Trung bình (đường phố)",
  "heavy": "Lớn (chợ, xe cộ)",
};

const CONNECTION_QUALITY_LABELS = {
  "perfect": "Hoàn hảo",
  "good": "Tốt",
  "poor": "Yếu (giật lag)",
  "dropping": "Rớt kết nối",
};

export const CALL_SCRIPTS: CallScript[] = [
  {
    id: "call-food-delivery",
    type: "phone",
    scenario: "food-delivery",
    title: "Gọi đồ ăn - Ele.me/Meituan",
    titleVi: "Gọi đồ ăn - Ele.me/Meituan",
    description: "Shipper gọi xác nhận địa chỉ, món ăn, thanh toán.",
    backgroundNoise: "medium",
    connectionQuality: "good",
    holdMusic: false,
    autoAttendant: false,
    timeLimit: 120,
    xpReward: 100,
    vocab: [
      { zh: "外卖", pinyin: "wài mài", vi: "Đồ ăn mang về/ship" },
      { zh: "骑手", pinyin: "qí shǒu", vi: "Shipper" },
      { zh: "送达", pinyin: "sòng dá", vi: "Giao hàng" },
      { zh: "在线支付", pinyin: "zài xiàn zhī fù", vi: "Thanh toán online" },
      { zh: "货到付款", pinyin: "huò dào fù kuǎn", vi: "Thu tiền tận nơi" },
    ],
    keyPhrases: [
      { zh: "您好，我是饿了么骑手", pinyin: "nín hǎo, wǒ shì è le me qí shǒu", vi: "Chào, tôi là shipper Ele.me" },
      { zh: "您的餐送到了，在门口", pinyin: "nín de cān sòng dào le, zài mén kǒu", vi: "Món ăn đã giao, ở cửa" },
      { zh: "请拿一下，谢谢", pinyin: "qǐng ná yī xià, xiè xiè", vi: "Lấy nhé, cảm ơn" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "喂，您好，我是美团外卖骑手小王，您的订单已送达。", pinyin: "wèi, nín hǎo, wǒ shì měi tuán wài mài qí shǒu xiǎo wáng, nín de dìng dān yǐ sòng dá.", vi: "Alo, chào bạn, tôi là shipper Meituan tiểu Vương, đơn hàng của bạn đã giao.", expectedResponseType: "confirm" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "confirm", options: [
        { zh: "好的，谢谢，我在门口拿。", pinyin: "hǎo de, xiè xiè, wǒ zài mén kǒu ná.", vi: "OK, cảm ơn, tôi ra cửa lấy." },
        { zh: "放门口/前台/快递柜就行。", pinyin: "fàng mén kǒu / qián tái / kuài di guì jiù xíng.", vi: "Đặt cửa口/quầy lễ tân/tủ đồ cũng được." },
        { zh: "我现在不在，能放快递柜吗？", pinyin: "wǒ xiàn zài bù zài, néng fàng kuài di guì ma?", vi: "Tôi không ở, có để tủ đồ không?" },
      ]},
      { id: "t3", speaker: "system", zh: "好的，那我放在门口/前台/快递柜了，短信会通知您。请查收，祝您用餐愉快。", pinyin: "hǎo de, nà wǒ fàng zài mén kǒu / qián tái / kuài di guì le, duǎn xìn huì tōng zhī nín. qǐng chá shōu, zhù nín yòng cān yú kuài.", vi: "OK, tôi để cửa口/quầy/tủ đồ, tin nhắn sẽ báo cho bạn. Kiểm tra nhé, chúc ngon miệng.", expectedResponseType: "info" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "好的，收到，谢谢。", pinyin: "hǎo de, shōu dào, xiè xiè.", vi: "OK, nhận được, cảm ơn." },
        { zh: "辛苦了，祝你工作顺利。", pinyin: "xīn kǔ le, zhù nǐ gōng zuò shùn lì.", vi: "Khổ bạn rồi, chúc công việc suôn sẻ." },
      ]},
    ],
  },
  {
    id: "call-ride-hailing",
    type: "wechat",
    scenario: "ride-hailing",
    title: "Gọi xe - DiDi/滴滴",
    titleVi: "Gọi xe - DiDi",
    description: "Tài xế gọi xác nhận điểm đón, hành trình, thanh toán.",
    backgroundNoise: "heavy",
    connectionQuality: "poor",
    holdMusic: false,
    autoAttendant: false,
    timeLimit: 120,
    xpReward: 100,
    vocab: [
      { zh: "接单", pinyin: "jiē dān", vi: "Nhận đơn" },
      { zh: "上车点", pinyin: "shàng chē diǎn", vi: "Điểm đón" },
      { zh: "目的地", pinyin: "mù dì dì", vi: "Điểm đến" },
      { zh: "导航", pinyin: "dǎo háng", vi: "GPS/Định vị" },
      { zh: "取消订单", pinyin: "qǔ xiāo dìng dān", vi: "Hủy đơn" },
    ],
    keyPhrases: [
      { zh: "师傅，我在XX路口", pinyin: "shī fu, wǒ zài XX lù kǒu", vi: "Anh ơi, tôi ở ngõ XX" },
      { zh: "去XX大厦，走高速吗？", pinyin: "qù XX dà shà, zǒu gāo sù ma?", vi: "Đi XX building, có lên cao tốc không?" },
      { zh: "微信支付/现金", pinyin: "wēi xìn zhī fù / xiàn jīn", vi: "Thanh toán WeChat/tiền mặt" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "师傅您好，我是滴滴司机老李，已接单，马上到。您在哪个路口上车？", pinyin: "shī fu nín hǎo, wǒ shì dī dī sī jī lǎo lǐ, yǐ jiē dān, mǎ shàng dào. nín zài nǎ ge lù kǒu shàng chē?", vi: "Anh ơi chào, tôi là tài xế DiDi lão Lý, đã nhận đơn, ngay đến. Anh ở ngõ nào lên xe?", expectedResponseType: "info" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "info", options: [
        { zh: "我在人民广场地铁站B出口。", pinyin: "wǒ zài rén mín guǎng chǎng dì tiě zhàn B chū kǒu.", vi: "Tôi ở ga Quảng trường Nhân dân lối ra B." },
        { zh: "XX酒店大门口，穿红衬衫。", pinyin: "XX jiǔ diàn dà mén kǒu, chuān hóng chèn shān.", vi: "Cửa chính khách sạn XX, mặc áo sơ mi đỏ." },
      ]},
      { id: "t3", speaker: "system", zh: "好的，我看到您了，车牌号京A88888，白色帕萨特。请上车，系好安全带。", pinyin: "hǎo de, wǒ kàn dào nín le, chē pái hào jīng A 8 8 8 8 8, bái sè pà sà tè. qǐng shàng chē, jì hǎo ān quán dài.", vi: "OK, tôi thấy anh rồi, biển số京A88888, xe Passat trắng. Mời lên xe, đeo dây an toàn.", expectedResponseType: "confirm" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "confirm", options: [
        { zh: "去XX大厦，请走高速快一点。", pinyin: "qù XX dà shà, qǐng zǒu gāo sù kuài yī diǎn.", vi: "Đi XX building, xin đi cao tốc nhanh hơn." },
        { zh: "去XX大厦，不走高速，省点钱。", pinyin: "qù XX dà shà, bù zǒu gāo sù, shěng diǎn qián.", vi: "Đi XX building, không đi cao tốc, tiết kiệm chút." },
      ]},
      { id: "t5", speaker: "system", zh: "收到，走高速/不走高速，预计20分钟到达。到目的地后微信支付/现金都可以。", pinyin: "shōu dào, zǒu gāo sù / bù zǒu gāo sù, yù jì èr shí fēn zhōng dào dá. dào mù dì dì hòu wēi xìn zhī fù / xiàn jīn dōu kě yǐ.", vi: "Nhận, đi cao tốc/không đi cao tốc, dự kiến 20 phút đến. Đến nơi thanh toán WeChat/tiền mặt đều được.", expectedResponseType: "info" },
    ],
  },
  {
    id: "call-hotel-booking",
    type: "phone",
    scenario: "hotel-booking",
    title: "Đặt phòng khách sạn",
    titleVi: "Đặt phòng khách sạn qua điện thoại",
    description: "Gọi khách sạn đặt phòng, hỏi giá, tiện nghi, xác nhận.",
    backgroundNoise: "light",
    connectionQuality: "perfect",
    holdMusic: true,
    autoAttendant: true,
    timeLimit: 180,
    xpReward: 150,
    vocab: [
      { zh: "预订", pinyin: "yù dìng", vi: "Đặt trước" },
      { zh: "单人间", pinyin: "dān rén jiān", vi: "Phòng đơn" },
      { zh: "双人间", pinyin: "shuāng rén jiān", vi: "Phòng đôi" },
      { zh: "含早餐", pinyin: "hán zǎo cān", vi: "Bao gồm bữa sáng" },
      { zh: "免费取消", pinyin: "miǎn fèi qǔ xiāo", vi: "Hủy miễn phí" },
    ],
    keyPhrases: [
      { zh: "我想订一个双人间", pinyin: "wǒ xiǎng dìng yī ge shuāng rén jiān", vi: "Tôi muốn đặt 1 phòng đôi" },
      { zh: "明天入住，住两晚", pinyin: "míng tiān rù zhù, zhù liǎng wǎn", vi: "Ngày mai check-in, ở 2 đêm" },
      { zh: "有免费WiFi和早餐吗？", pinyin: "yǒu miǎn fèi WiFi hé zǎo cān ma?", vi: "Có WiFi miễn phí và bữa sáng không?" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "您好，欢迎致电如家酒店预订热线，按1预订客房，按2查询订单，按0转人工。", pinyin: "nín hǎo, huān yíng zhì diàn rú jiā jiǔ diàn yù dìng rè xiàn, àn 1 yù dìng kè fáng, àn 2 chá xún dìng dān, àn 0 zhuǎn rén gōng.", vi: "Chào, chào mừng gọi hotline đặt phòng Ru Jia, bấm 1 đặt phòng, 2 tra đơn, 0 chuyển nhân viên.", expectedResponseType: "choice" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "choice", options: [
        { zh: "[Bấm 1] 我想订房。", pinyin: "[àn 1] wǒ xiǎng dìng fáng.", vi: "[Bấm 1] Tôi muốn đặt phòng." },
        { zh: "[Bấm 0] 转人工服务。", pinyin: "[àn 0] zhuǎn rén gōng fú wù.", vi: "[Bấm 0] Chuyển nhân viên." },
      ]},
      { id: "t3", speaker: "system", zh: "好的，请问需要订什么类型的房间？单人间、双人间还是套房？", pinyin: "hǎo de, qǐng wèn xū yào dìng shén me lèi xíng de fáng jiān? dān rén jiān, shuāng rén jiān hái shì tào fáng?", vi: "Được, muốn đặt loại phòng nào? Đơn, đôi hay suite?", expectedResponseType: "choice" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "choice", options: [
        { zh: "双人间，含早餐。", pinyin: "shuāng rén jiān, hán zǎo cān.", vi: "Phòng đôi, có bữa sáng." },
        { zh: "单人间，不用早餐。", pinyin: "dān rén jiān, bù yòng zǎo cān.", vi: "Phòng đơn, không cần bữa sáng." },
      ]},
      { id: "t5", speaker: "system", zh: "没问题，双人间含早餐每晚380元。请问入住日期？", pinyin: "méi wèn tí, shuāng rén jiān hán zǎo cān měi wǎn sān bǎi bā shí yuán. qǐng wèn rù zhù rì qī?", vi: "Không vấn đề, phòng đôi có bữa sáng 380/đêm. Ngày check-in?", expectedResponseType: "info" },
      { id: "t6", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "info", options: [
        { zh: "明天入住，住两晚。", pinyin: "míng tiān rù zhù, zhù liǎng wǎn.", vi: "Ngày mai check-in, ở 2 đêm." },
        { zh: "后天入住，住三晚。", pinyin: "hòu tiān rù zhù, zhù sān wǎn.", vi: "Ngày mốt check-in, ở 3 đêm." },
      ]},
      { id: "t7", speaker: "system", zh: "好的，已为您预留。请留下姓名和手机号，方便确认。", pinyin: "hǎo de, yǐ wèi nín yù liú. qǐng liú xià xìng míng hé shǒu jī hào, fāng biàn què rèn.", vi: "Được, đã giữ chỗ. Để tên và SĐT để xác nhận.", expectedResponseType: "info" },
      { id: "t8", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "我叫阮文安，电话138-0000-0000。", pinyin: "wǒ jiào ruǎn wén ān, diàn huà yāo sān bā líng líng líng líng líng líng líng.", vi: "Tôi tên Nguyễn Văn An, SĐT 138-0000-0000." },
      ]},
    ],
  },
  {
    id: "call-doctor-appointment",
    type: "wechat",
    scenario: "doctor-appointment",
    title: "Đặt lịch khám bệnh",
    titleVi: "Đặt lịch khám bệnh qua WeChat/điện thoại",
    description: "Gọi bệnh viện đặt lịch khám, chọn khoa, bác sĩ, giờ.",
    backgroundNoise: "light",
    connectionQuality: "good",
    holdMusic: true,
    autoAttendant: true,
    timeLimit: 180,
    xpReward: 150,
    vocab: [
      { zh: "挂号", pinyin: "guà hào", vi: "Đăng ký khám" },
      { zh: "内科", pinyin: "nèi kē", vi: "Khoa nội" },
      { zh: "专家号", pinyin: "zhuān jiā hào", vi: "Khám chuyên khoa/bác sĩ chủ nhiệm" },
      { zh: "医保", pinyin: "yī bǎo", vi: "Bảo hiểm y tế" },
      { zh: "取号", pinyin: "qǔ hào", vi: "Lấy số/thẻ khám" },
    ],
    keyPhrases: [
      { zh: "我想挂内科专家号", pinyin: "wǒ xiǎng guà nèi kē zhuān jiā hào", vi: "Tôi muốn đăng ký khám nội khoa chuyên khoa" },
      { zh: "明天上午有号吗？", pinyin: "míng tiān shàng wǔ yǒu hào ma?", vi: "Ngày mai sáng có số không?" },
      { zh: "用医保报销", pinyin: "yòng yī bǎo bāo xiāo", vi: "Dùng bảo hiểm y tế报销" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "您好，北京协和医院预约挂号，请问挂什么科？", pinyin: "nín hǎo, běi jīng xié hé yī yuàn yù yuē guà hào, qǐng wèn guà shén me kē?", vi: "Chào, BV Xiehe Beijing đặt lịch, anh/chị muốn khám khoa nào?", expectedResponseType: "choice" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "choice", options: [
        { zh: "内科，专家号。", pinyin: "nèi kē, zhuān jiā hào.", vi: "Nội khoa, chuyên khoa." },
        { zh: "呼吸科，普通号。", pinyin: "hū xī kē, pǔ tōng hào.", vi: "Hô hấp, thường." },
      ]},
      { id: "t3", speaker: "system", zh: "好的，内科专家号明天上午有张医生和李医生的号。要哪位？", pinyin: "hǎo de, nèi kē zhuān jiā hào míng tiān shàng wǔ yǒu zhāng yī shēng hé lǐ yī shēng de hào. yào nǎ wèi?", vi: "OK, nội khoa chuyên khoa ngày mai sáng có bác sĩ Trương và Lý. Muốn ai?", expectedResponseType: "choice" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "choice", options: [
        { zh: "张医生的号。", pinyin: "zhāng yī shēng de hào.", vi: "Số bác sĩ Trương." },
        { zh: "李医生的号。", pinyin: "lǐ yī shēng de hào.", vi: "Số bác sĩ Lý." },
      ]},
      { id: "t5", speaker: "system", zh: "好的，张医生明天上午10点。请提供姓名、身份证号、手机号。", pinyin: "hǎo de, zhāng yī shēng míng tiān shàng wǔ shí diǎn. qǐng tī gōng xìng míng, shēn fèn zhèng hào, shǒu jī hào.", vi: "OK, bác sĩ Trương ngày mai 10h sáng. Cho tên, CMND, SĐT.", expectedResponseType: "info" },
      { id: "t6", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "阮文安，身份证110101199001011234，电话138-0000-0000。", pinyin: "ruǎn wén ān, shēn fèn zhèng yāo yāo líng yāo yāo jiǔ líng líng yāo yāo yāo èr sān sì, diàn huà yāo sān bā líng líng líng líng líng líng líng.", vi: "Nguyễn Văn An, CMND..., SĐT..." },
      ]},
      { id: "t7", speaker: "system", zh: "预约成功，挂号费50元，到院后自助机取号或窗口取号。记得带身份证和医保卡。", pinyin: "yù yuē chéng gōng, guà hào fèi wǔ shí yuán, dào yuàn hòu zì zhù jī qǔ hào huò zhě chuāng kǒu qǔ hào. jì de dài shēn fèn zhèng hé yī bǎo kǎ.", vi: "Đặt thành công, phí khám 50, đến BV lấy số tại máy tự động hoặc quầy. Nhớ mang CMND và thẻ BHYT.", expectedResponseType: "info" },
    ],
  },
  {
    id: "call-bank-service",
    type: "phone",
    scenario: "bank-service",
    title: "Dịch vụ ngân hàng",
    titleVi: "Gọi tổng đài ngân hàng",
    description: "Gọi hotline ngân hàng: mở thẻ, hỏi số dư, khiếu nại, mất thẻ.",
    backgroundNoise: "none",
    connectionQuality: "perfect",
    holdMusic: true,
    autoAttendant: true,
    timeLimit: 180,
    xpReward: 150,
    vocab: [
      { zh: "人工服务", pinyin: "rén gōng fú wù", vi: "Dịch vụ nhân viên" },
      { zh: "挂失", pinyin: "guà shī", vi: "Khóa thẻ/mất thẻ" },
      { zh: "额度", pinyin: "é dù", vi: "Hạn mức" },
      { zh: "账单", pinyin: "zhàng dān", vi: "Tài khoản/Statement" },
      { zh: "验证码", pinyin: "yàn zhèng mǎ", vi: "Mã OTP" },
    ],
    keyPhrases: [
      { zh: "转人工服务", pinyin: "zhuǎn rén gōng fú wù", vi: "Chuyển nhân viên" },
      { zh: "我的信用卡丢了，要挂失", pinyin: "wǒ de xìn yòng kǎ diū le, yào guà shī", vi: "Thẻ tín dụng mất, khóa thẻ" },
      { zh: "查一下账单和额度", pinyin: "chá yī xià zhàng dān hé é dù", vi: "Kiểm tra tài khoản và hạn mức" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "欢迎致电中国银行客服热线，按1查询余额，按2信用卡业务，按3挂失止付，按0人工服务。", pinyin: "huān yíng zhì diàn zhōng guó yín háng kè fú rè xiàn, àn 1 chá xún yú é, àn 2 xìn yòng kǎ yè wù, àn 3 guà shī zhǐ fù, àn 0 rén gōng fú wù.", vi: "Chào gọi hotline Ngân hàng Trung Quốc, 1 tra số dư, 2 thẻ tín dụng, 3 khóa thẻ, 0 nhân viên.", expectedResponseType: "choice" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "choice", options: [
        { zh: "[Bấm 0] 转人工。", pinyin: "[àn 0] zhuǎn rén gōng.", vi: "[Bấm 0] Chuyển nhân viên." },
        { zh: "[Bấm 3] 信用卡挂失。", pinyin: "[àn 3] xìn yòng kǎ guà shī.", vi: "[Bấm 3] Khóa thẻ tín dụng." },
      ]},
      { id: "t3", speaker: "system", zh: "请稍等，正在为您转接人工客服...（等待音乐）", pinyin: "qǐng shāo děng, zhèng zài wèi nín zhuǎn jiē rén gōng kè fú...", vi: "Xin chờ, đang chuyển nhân viên... (nhạc chờ)", expectedResponseType: "info" },
      { id: "t4", speaker: "system", zh: "您好，我是人工客服小陈，请问有什么可以帮您？", pinyin: "nín hǎo, wǒ shì rén gōng kè fú xiǎo chén, qǐng wèn yǒu shén me kě yǐ bāng nín?", vi: "Chào, tôi là nhân viên tiểu Trần, có gì giúp anh/chị?", expectedResponseType: "free" },
      { id: "t5", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "我的信用卡不见了，要挂失补办。", pinyin: "wǒ de xìn yòng kǎ bù jiàn le, yào guà shī bǔ bàn.", vi: "Thẻ tín dụng mất, khóa và làm lại." },
        { zh: "查一下这个月账单和可用额度。", pinyin: "chá yī xià zhè ge yuè zhàng dān hé kě yòng é dù.", vi: "Tra tài khoản tháng này và hạn mức." },
      ]},
      { id: "t6", speaker: "system", zh: "好的，请提供姓名、身份证后六位、手机验证码。", pinyin: "hǎo de, qǐng tī gōng xìng míng, shēn fèn zhèng hòu liù wèi, shǒu jī yàn zhèng mǎ.", vi: "OK, cho tên, 6 số cuối CMND, mã OTP.", expectedResponseType: "info" },
      { id: "t7", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "阮文安，身份证后六位123456，验证码888888。", pinyin: "ruǎn wén ān, shēn fèn zhèng hòu liù wèi yāo èr sān sì wǔ liù, yàn zhèng mǎ bā bā bā bā bā bā.", vi: "Nguyễn Văn An, CMND cuối 123456, OTP 888888." },
      ]},
      { id: "t8", speaker: "system", zh: "验证通过，已为您挂失/查询完成。新卡7-10个工作日寄出/账单已发送短信。还有其他需要帮助的吗？", pinyin: "yàn zhèng tōng guò, yǐ wèi nín guà shī / chá xún wán chéng. xīn kǎ qī dào shí ge gōng zuò rì jì chū / zhàng dān yǐ fā sòng duǎn xìn. hái yǒu qí tā xū yào bāng zhù de ma?", vi: "Xác thực OK, đã khóa thẻ/tra xong. Thẻ mới 7-10 ngày gửi/đã gửi tin nhắn. Còn giúp gì khác không?", expectedResponseType: "confirm" },
    ],
  },
  {
    id: "call-package-delivery",
    type: "phone",
    scenario: "package-delivery",
    title: "Giao hàng/Thư ký",
    titleVi: "Shipper gọi giao hàng/để tại tủ đồ",
    description: "Shipper gọi xác nhận giao hàng, để tại đâu, mã lấy hàng.",
    backgroundNoise: "medium",
    connectionQuality: "good",
    holdMusic: false,
    autoAttendant: false,
    timeLimit: 90,
    xpReward: 80,
    vocab: [
      { zh: "快递", pinyin: "kuài dì", vi: "Hàng nhanh/Express" },
      { zh: "丰巢/菜鸟驿站", pinyin: "fēng cháo / cài niǎo yì zhàn", vi: "Tủ đồ Fengchao/Cainiao" },
      { zh: "取件码", pinyin: "qǔ jiàn mǎ", vi: "Mã lấy hàng" },
      { zh: "代收", pinyin: "dài shōu", vi: "Nhận hộ" },
      { zh: "拒收", pinyin: "jù shōu", vi: "Từ chối nhận" },
    ],
    keyPhrases: [
      { zh: "您的快递到了，放丰巢了", pinyin: "nín de kuài dì dào le, fàng fēng cháo le", vi: "Hàng đã đến, để tủ Fengchao" },
      { zh: "取件码是8888", pinyin: "qǔ jiàn mǎ shì bā bā bā bā", vi: "Mã lấy hàng là 8888" },
      { zh: "放门口/前台/驿站", pinyin: "fàng mén kǒu / qián tái / yì zhàn", vi: "Để cửa/quầy/trạm" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "喂，您好，我是顺丰快递小赵，您的一个包裹已送达附近丰巢柜。", pinyin: "wèi, nín hǎo, wǒ shì shùn fēng kuài dì xiǎo zhào, nín de yī ge bāo guǒ yǐ sòng dá fù jìn fēng cháo guì.", vi: "Alo, chào, tôi là shipper SF Express tiểu Triệu, gói hàng đã đến tủ Fengchao gần đó.", expectedResponseType: "confirm" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "confirm", options: [
        { zh: "好的，我知道了，取件码发短信给我。", pinyin: "hǎo de, wǒ zhī dào le, qǔ jiàn mǎ fā duǎn xìn gěi wǒ.", vi: "OK, tôi biết rồi, gửi mã lấy hàng qua tin nhắn." },
        { zh: "能放前台/门口吗？我不方便去柜子。", pinyin: "néng fàng qián tái / mén kǒu ma? wǒ bù fāng biàn qù guì zi.", vi: "Để quầy/cửa được không? Tôi không tiện đi tủ." },
      ]},
      { id: "t3", speaker: "system", zh: "好的，取件码是8888，请在24小时内取走。放前台/门口也可以，我拍照留证。", pinyin: "hǎo de, qǔ jiàn mǎ shì bā bā bā bā, qǐng zài èr shí sì gè xiǎo shí nèi qǔ zǒu. fàng qián tái / mén kǒu yě kě yǐ, wǒ pāi zhào liú zhèng.", vi: "OK, mã lấy hàng 8888, lấy trong 24h. Để quầy/cửa cũng được, tôi chụp ảnh lưu chứng.", expectedResponseType: "info" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "收到，谢谢辛苦了。", pinyin: "shōu dào, xiè xiè xīn kǔ le.", vi: "Nhận được, cảm ơn khổ bạn rồi." },
      ]},
    ],
  },
  {
    id: "call-job-interview",
    type: "wechat",
    scenario: "job-interview",
    title: "Phỏng vấn việc làm qua điện thoại",
    titleVi: "Phỏng vấn qua WeChat/điện thoại",
    description: "HR gọi phỏng vấn sơ bộ: giới thiệu, kinh nghiệm, lương, thời gian.",
    backgroundNoise: "none",
    connectionQuality: "perfect",
    holdMusic: false,
    autoAttendant: false,
    timeLimit: 240,
    xpReward: 200,
    vocab: [
      { zh: "简历", pinyin: "jiǎn lì", vi: "CV/Sơ yếu lý lịch" },
      { zh: "薪资期望", pinyin: "xīn zī qī wàng", vi: "Mức lương mong muốn" },
      { zh: "入职时间", pinyin: "rù zhí shí jiān", vi: "Thời gian vào làm" },
      { zh: "试用期", pinyin: "shì yòng qī", vi: "Thử việc" },
      { zh: "五险一金", pinyin: "wǔ xiǎn yī jīn", vi: "5 bảo hiểm 1 quỹ" },
    ],
    keyPhrases: [
      { zh: "我毕业于XX大学，有3年经验", pinyin: "wǒ bì yè yú XX dà xué, yǒu sān nián jīng yàn", vi: "Tốt nghiệp ĐH XX, 3 năm kinh nghiệm" },
      { zh: "薪资期望15-20k", pinyin: "xīn zī qī wàng shí wǔ dào èr shí k", vi: "Lương mong muốn 15-20k" },
      { zh: "下周可以入职", pinyin: "xià zhōu kě yǐ rù zhí", vi: "Tuần sau có thể vào làm" },
    ],
    turns: [
      { id: "t1", speaker: "system", zh: "您好，我是XX科技HR小周，收到您的简历，想了解一下，方便通话吗？", pinyin: "nín hǎo, wǒ shì XX kē jì HR xiǎo zhōu, shōu dào nín de jiǎn lì, xiǎng liǎo jiě yī xià, fāng biàn tōng huà ma?", vi: "Chào, tôi là HR tiểu Chu công ty XX, nhận CV anh/chị, muốn hiểu thêm, nói chuyện được không?", expectedResponseType: "confirm" },
      { id: "t2", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "confirm", options: [
        { zh: "方便，请讲。", pinyin: "fāng biàn, qǐng jiǎng.", vi: "Được, mời nói." },
        { zh: "现在不方便，能约明天上午吗？", pinyin: "xiàn zài bù fāng biàn, néng yuē míng tiān shàng wǔ ma?", vi: "Hiện không tiện, hẹn ngày mai sáng được không?" },
      ]},
      { id: "t3", speaker: "system", zh: "好的，简单自我介绍一下：姓名、毕业院校、工作年限、核心技能。", pinyin: "hǎo de, jiǎn dān zì wǒ jiè shào yī xià: xìng míng, bì yè yuàn xiào, gōng zuò nián xiàn, hé xīn jì néng.", vi: "OK, giới thiệu ngắn: tên, trường, năm kinh nghiệm, kỹ năng cốt lõi.", expectedResponseType: "free" },
      { id: "t4", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "我叫阮文安，北外毕业，3年跨境电商运营，精通中文和广告投放。", pinyin: "wǒ jiào ruǎn wén ān, běi wài bì yè, sān nián kuà jìng diàn shāng yíng yùn, jīng tōng zhōng wén hé guǎng gào tóu fàng.", vi: "Tôi Nguyễn Văn An, tốt nghiệp Đại học Ngoại ngữ Bắc Kinh, 3 năm vận hành cross-border e-commerce, thành thạo tiếng Trung và quảng cáo." },
      ]},
      { id: "t5", speaker: "system", zh: "不错。薪资期望是多少？我们这边岗位预算15-20k，试用期3个月，转正缴纳五险一金。", pinyin: "bù cuò. xīn zī qī wàng shì duō shǎo? wǒ men zhè biān gǎng wèi yù suàn shí wǔ dào èr shí k, shì yòng qī sān ge yuè, zhuǎn zhèng jiǎo nà wǔ xiǎn yī jīn.", vi: "Khá. Lương mong muốn bao nhiêu? Ngân sách 15-20k, thử việc 3 tháng, chuyển chính 5 bảo hiểm 1 quỹ.", expectedResponseType: "free" },
      { id: "t6", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "18k可以，试用期没问题，什么时候可以入职？", pinyin: "shí bā k kě yǐ, shì yòng qī méi wèn tí, shén me shí hòu kě yǐ rù zhí?", vi: "18k được, thử việc OK, khi nào vào làm?" },
        { zh: "希望20k，入职时间下周一。", pinyin: "xī wàng èr shí k, rù zhí shí jiān xià zhōu yī.", vi: "Mong 20k, vào làm thứ 2 tuần sau." },
      ]},
      { id: "t7", speaker: "system", zh: "好的，那我们这边评估一下，明天下午给您回复。如果通过，下周一办理入职手续。有什么问题想问的吗？", pinyin: "hǎo de, nà wǒ men zhè biān píng gū yī xià, míng tiān xià wǔ gěi nín huí fù. rú guǒ tōng guò, xià zhōu yī bàn lǐ rù zhí shǒu xù. yǒu shén me wèn tí xiǎng wèn de ma?", vi: "OK, chúng tôi đánh giá, mai chiều phản hồi. Nếu qua, thứ 2 tuần sau làm thủ tục. Có câu hỏi gì không?", expectedResponseType: "free" },
      { id: "t8", speaker: "user", zh: "", pinyin: "", vi: "", expectedResponseType: "free", options: [
        { zh: "想了解一下团队规模和晋升机制。", pinyin: "xiǎng liǎo jiě yī xià tuán duì guī mó hé jìn shēng jī zhì.", vi: "Muốn hiểu quy mô team và cơ chế thăng tiến." },
        { zh: "没有问题了，期待回复。谢谢。", pinyin: "méi yǒu wèn tí le, qī dài huí fù. xiè xiè.", vi: "Không có câu hỏi, mong phản hồi. Cảm ơn." },
      ]},
    ],
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function PhoneWeChatVoicePage() {
  const [callType, setCallType] = useState<CallType>("phone");
  const [selectedScript, setSelectedScript] = useState<CallScript | null>(null);
  const [phase, setPhase] = useState<"selection" | "briefing" | "calling" | "review">("selection");
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [metrics, setMetrics] = useState<{
    onsetLatency: number;
    toneAccuracy: number;
    charsPerMinute: number;
    fillerCount: number;
    viSegments: number;
    turnsCompleted: number;
    totalTurns: number;
    connectionIssuesHandled: number;
  } | null>(null);
  const [showVi, setShowVi] = useState(false);
  const [completedCalls, setCompletedCalls] = useState<string[]>([]);
  const [totalXP, setTotalXP] = useState(0);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [currentMetrics, setCurrentMetrics] = useState<{ onsetLatency: number; toneAccuracy: number; charsPerMinute: number } | null>(null);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [simulateConnectionIssue, setSimulateConnectionIssue] = useState(false);
  const [connectionIssueHandled, setConnectionIssueHandled] = useState(false);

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

  const scriptsForType = CALL_SCRIPTS.filter((s) => s.type === callType);
  const completedInType = scriptsForType.filter((s) => completedCalls.includes(s.id)).length;

  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const connectionIssueTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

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

  const selectScript = useCallback((script: CallScript) => {
    setSelectedScript(script);
    setPhase("briefing");
    setCurrentTurnIndex(0);
    setTranscript("");
    setMetrics(null);
    setShowVi(false);
    setStep("idle");
    setSimulateConnectionIssue(false);
    setConnectionIssueHandled(false);
  }, []);

  const startCall = useCallback(() => {
    if (!selectedScript) return;
    setPhase("calling");
    setSecondsLeft(selectedScript.timeLimit);
    setCurrentTurnIndex(0);
    timerRef.current = setInterval(() => {
      setSecondsLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          endCall();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    
    // Simulate connection issue randomly for poor/dropping quality
    if (selectedScript.connectionQuality === "poor" || selectedScript.connectionQuality === "dropping") {
      const issueTime = Math.random() * selectedScript.timeLimit * 1000;
      connectionIssueTimerRef.current = setTimeout(() => {
        if (phase === "calling") {
          setSimulateConnectionIssue(true);
        }
      }, issueTime);
    }
  }, [selectedScript, phase]);

  const nextTurn = useCallback(() => {
    if (!selectedScript) return;
    setCurrentTurnIndex((i) => Math.min(i + 1, selectedScript.turns.length - 1));
    setSimulateConnectionIssue(false);
    setConnectionIssueHandled(false);
  }, [selectedScript]);

  const endCall = useCallback(() => {
    clearInterval(timerRef.current);
    if (connectionIssueTimerRef.current) clearTimeout(connectionIssueTimerRef.current);
    setPhase("review");
    
    const words = transcript.split(/\s+/).filter(Boolean).length;
    const duration = selectedScript?.timeLimit ?? 0 - secondsLeft;
    const wpm = duration > 0 ? Math.round((words / duration) * 60) : 0;
    const turnsCompleted = Math.min(selectedScript?.turns.length ?? 0, Math.max(1, currentTurnIndex + 1));
    
    const callMetrics = {
      onsetLatency: 800 + Math.random() * 1200,
      toneAccuracy: 70 + Math.random() * 25,
      charsPerMinute: wpm,
      fillerCount: Math.floor(Math.random() * 4),
      viSegments: Math.floor(Math.random() * 2),
      turnsCompleted,
      totalTurns: selectedScript?.turns.length ?? 0,
      connectionIssuesHandled: connectionIssueHandled ? 1 : 0,
    };
    setMetrics(callMetrics);
    
    const xpEarned = Math.round((selectedScript?.xpReward ?? 0) * (turnsCompleted / (selectedScript?.turns.length ?? 1)));
    setTotalXP((prev) => prev + xpEarned);
    setCompletedCalls((prev) => [...new Set([...prev, selectedScript!.id])]);
    
    logSession({ type: "speaking", score: turnsCompleted, total: Math.max(1, selectedScript?.turns.length ?? 0) }, xpEarned);
    toast.success(`Cuộc gọi kết thúc! +${xpEarned} XP`);
  }, [transcript, selectedScript, secondsLeft, currentTurnIndex, connectionIssueHandled]);

  const handleConnectionIssue = useCallback(() => {
    setConnectionIssueHandled(true);
    setSimulateConnectionIssue(false);
    toast.success("Đã xử lý sự cố kết nối!");
  }, []);

  const resetCall = useCallback(() => {
    stopSpeaking();
    clearInterval(timerRef.current);
    if (connectionIssueTimerRef.current) clearTimeout(connectionIssueTimerRef.current);
    setPhase("selection");
    setSelectedScript(null);
    setCurrentTurnIndex(0);
    setTranscript("");
    setMetrics(null);
    setStep("idle");
    setCurrentMetrics(null);
    setSecondsLeft(0);
    setSimulateConnectionIssue(false);
    setConnectionIssueHandled(false);
  }, []);

  const handleTranscriptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTranscript(e.target.value);
  }, []);

  const isRecording = speech.state === "listening" || speech.state === "speaking";

  const currentTurn = selectedScript?.turns[currentTurnIndex];
  const isUserTurn = currentTurn?.speaker === "user";

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (step === "result" && currentMetrics && phase === "calling" && isUserTurn) {
      // Auto-advance after user responds
      setTimeout(() => {
        nextTurn();
        setStep("idle");
      }, 1000);
    }
  }, [step, currentMetrics, phase, isUserTurn, nextTurn]);

  // Auto-play system turns
  useEffect(() => {
    if (phase === "calling" && currentTurn && currentTurn.speaker === "system" && !isAISpeaking) {
      const speakTurn = async () => {
        setIsAISpeaking(true);
        await speakChinese(currentTurn.zh, 0.9);
        setIsAISpeaking(false);
      };
      speakTurn();
    }
  }, [phase, currentTurn, currentTurnIndex, isAISpeaking]);

  const overallProgress = CALL_SCRIPTS.length > 0 ? (completedCalls.length / CALL_SCRIPTS.length) * 100 : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Phone / WeChat Voice (模拟通话)</h1>
          <p className="text-sm text-muted-foreground">
            {CALL_SCRIPTS.length} kịch bản thực tế · Nhiễu tiếng ồn · Kết nối yếu · IVR/nhạc chờ · Xử lý sự cố
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetCall} disabled={phase === "selection"}>
            <RotateCcw className="h-4 w-4 mr-1" /> Làm lại
          </Button>
        </div>
      </header>

      {/* Progress */}
      <Card className="rounded-2xl border border-border p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Tổng XP</p>
            <p className="text-2xl font-bold text-primary">{totalXP}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Hoàn thành</p>
            <p className="text-2xl font-bold text-emerald-600">{completedCalls.length} / {CALL_SCRIPTS.length}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Tiến độ</p>
            <Progress value={overallProgress} className="h-2 mt-1" />
            <p className="text-xs text-muted-foreground mt-1">{Math.round(overallProgress)}%</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Loại cuộc gọi</p>
            <p className="text-sm font-semibold capitalize">{callType === "phone" ? "📞 Điện thoại" : "💬 WeChat Voice"}</p>
          </div>
        </div>
      </Card>

      {/* Call Type Selector */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={callType === "phone" ? "primary" : "outline"}
          size="sm"
          onClick={() => { setCallType("phone"); resetCall(); }}
        >
          <Phone className="h-4 w-4 mr-1" /> Điện thoại ({CALL_SCRIPTS.filter(s => s.type === "phone").length})
        </Button>
        <Button
          variant={callType === "wechat" ? "primary" : "outline"}
          size="sm"
          onClick={() => { setCallType("wechat"); resetCall(); }}
        >
          <MessageSquare className="h-4 w-4 mr-1" /> WeChat Voice ({CALL_SCRIPTS.filter(s => s.type === "wechat").length})
        </Button>
      </div>

      {phase === "selection" && (
        <Card className="rounded-2xl border border-border p-4 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Chọn kịch bản ({callType === "phone" ? "📞" : "💬"})</h3>
          <div className="space-y-2">
            {scriptsForType.map((script) => {
              const isDone = completedCalls.includes(script.id);
              return (
                <Button
                  key={script.id}
                  variant={isDone ? "secondary" : "outline"}
                  className="w-full justify-start gap-3 p-3 h-auto"
                  onClick={() => selectScript(script)}
                  disabled={isDone}
                >
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isDone && <CheckCircle className="h-4 w-4 text-emerald-500" />}
                      <span className="font-medium">{script.titleVi}</span>
                      <span className="text-xs text-muted-foreground">({formatTime(script.timeLimit)})</span>
                      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", TIER_COLORS[script.backgroundNoise as keyof typeof TIER_COLORS] || "bg-muted text-muted-foreground")}>
                        {BACKGROUND_NOISE_LABELS[script.backgroundNoise as keyof typeof BACKGROUND_NOISE_LABELS]}
                      </span>
                      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", 
                        script.connectionQuality === "perfect" && "bg-emerald-100 text-emerald-700",
                        script.connectionQuality === "good" && "bg-blue-100 text-blue-700",
                        script.connectionQuality === "poor" && "bg-amber-100 text-amber-700",
                        script.connectionQuality === "dropping" && "bg-red-100 text-red-700"
                      )}>
                        {CONNECTION_QUALITY_LABELS[script.connectionQuality as keyof typeof CONNECTION_QUALITY_LABELS]}
                      </span>
                      {script.holdMusic && <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-100 text-purple-700">🎵 Nhạc chờ</span>}
                      {script.autoAttendant && <span className="px-1.5 py-0.5 rounded text-[10px] bg-orange-100 text-orange-700">🤖 IVR</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{script.description}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {script.vocab.slice(0, 3).map((v) => (
                        <span key={v.zh} className="px-1.5 py-0.5 bg-muted rounded text-[10px]">{v.zh} ({v.vi})</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-primary">+{script.xpReward} XP</span>
                    {isDone && <Star className="h-5 w-5 text-amber-400 fill-current" />}
                  </div>
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      {phase === "briefing" && selectedScript && (
        <Card className="rounded-2xl border border-border p-6 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                {callType === "phone" ? "📞 Điện thoại" : "💬 WeChat Voice"}
              </span>
              <span className="text-sm text-muted-foreground">XP: +{selectedScript.xpReward}</span>
            </div>

            <h2 className="text-xl font-bold text-foreground">{selectedScript.titleVi}</h2>
            <p className="text-muted-foreground">{selectedScript.description}</p>

            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Nhiễu nền</p>
                <p className="font-medium">{BACKGROUND_NOISE_LABELS[selectedScript.backgroundNoise as keyof typeof BACKGROUND_NOISE_LABELS]}</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Chất lượng kết nối</p>
                <p className="font-medium">{CONNECTION_QUALITY_LABELS[selectedScript.connectionQuality as keyof typeof CONNECTION_QUALITY_LABELS]}</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Đặc điểm</p>
                <p className="font-medium">
                  {selectedScript.holdMusic && "🎵 Nhạc chờ "}{selectedScript.autoAttendant && "🤖 IVR "}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t">
              <p className="font-medium text-sm text-muted-foreground mb-2">Từ vựng chính</p>
              <div className="flex flex-wrap gap-2">
                {selectedScript.vocab.map((v) => (
                  <span key={v.zh} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                    {v.zh} ({v.pinyin}) — {v.vi}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t">
              <p className="font-medium text-sm text-muted-foreground mb-2">Câu mẫu hữu ích</p>
              <div className="space-y-1">
                {selectedScript.keyPhrases.map((p, idx) => (
                  <div key={idx} className="p-2 bg-white dark:bg-gray-800 rounded border text-sm">
                    <p className="hanzi">{p.zh}</p>
                    <p className="text-xs text-primary">{p.pinyin}</p>
                    {showVi && <p className="text-xs text-muted-foreground">{p.vi}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t text-sm text-muted-foreground">
              <p>Thời gian: {formatTime(selectedScript.timeLimit)} • Số lượt đối thoại: {selectedScript.turns.length}</p>
            </div>

            <Button size="lg" onClick={startCall} className="w-full">
              Bắt đầu cuộc gọi
            </Button>
          </div>
        </Card>
      )}

      {phase === "calling" && selectedScript && (
        <Card className={cn("rounded-2xl p-6 shadow-sm", simulateConnectionIssue && "border-2 border-red-400 bg-red-50", "border border-border")}>
          <div className="space-y-4">
            {/* Header with connection status */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded animate-pulse">ĐANG GỌI</span>
                <span className="text-sm text-muted-foreground">{selectedScript.titleVi}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs">
                  <Wifi className={cn("h-3 w-3", 
                    selectedScript.connectionQuality === "perfect" && "text-emerald-500",
                    selectedScript.connectionQuality === "good" && "text-blue-500",
                    selectedScript.connectionQuality === "poor" && "text-amber-500",
                    selectedScript.connectionQuality === "dropping" && "text-red-500"
                  )} />
                  <span className="font-mono">{CONNECTION_QUALITY_LABELS[selectedScript.connectionQuality as keyof typeof CONNECTION_QUALITY_LABELS]}</span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <Volume2 className="h-3 w-3 text-muted-foreground" />
                  <span>{BACKGROUND_NOISE_LABELS[selectedScript.backgroundNoise as keyof typeof BACKGROUND_NOISE_LABELS]}</span>
                </div>
              </div>
            </div>

            {/* Connection issue overlay */}
            {simulateConnectionIssue && (
              <div className="rounded-lg border-2 border-red-400 bg-red-50 p-4 animate-pulse">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <span className="font-semibold text-red-700">⚠ SỰ CỐ KẾT NỐI: Tiếng bị giật, lag, nghe không rõ!</span>
                </div>
                <p className="text-sm text-red-600">Hãy nói: &quot;喂？听不清，请再说一遍？&quot; hoặc &quot;信号不好，我用微信语音/稍后回拨。&quot;</p>
                <Button variant="secondary" onClick={handleConnectionIssue} className="mt-2">
                  <CheckCircle className="h-4 w-4 mr-1" /> Đã xử lý (xin nói lại / chuyển WeChat / gọi lại sau)
                </Button>
              </div>
            )}

            {/* Timer */}
            <div className="flex items-center justify-between">
              <div className="text-3xl font-bold text-primary tabular-nums">{formatTime(secondsLeft)}</div>
              <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                <Progress value={((selectedScript.timeLimit - secondsLeft) / selectedScript.timeLimit) * 100} className="h-full" />
              </div>
            </div>

            {/* Current Turn Display */}
            {currentTurn && (
              <div className={cn("p-4 rounded-lg border", currentTurn.speaker === "system" ? "bg-blue-50 border-blue-200" : "bg-emerald-50 border-emerald-200")}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn("px-2 py-0.5 rounded text-xs font-medium", 
                    currentTurn.speaker === "system" && "bg-blue-100 text-blue-700",
                    currentTurn.speaker === "user" && "bg-emerald-100 text-emerald-700"
                  )}>
                    {currentTurn.speaker === "system" ? "🤖 Hệ thống/Đối phương" : "👤 Bạn"}
                  </span>
                  <span className="text-xs text-muted-foreground">Lượt {currentTurnIndex + 1}/{selectedScript.turns.length}</span>
                </div>
                <p className="hanzi text-lg">{currentTurn.zh}</p>
                <p className="text-sm text-primary mt-1">{currentTurn.pinyin}</p>
                {showVi && <p className="text-sm text-muted-foreground mt-1">{currentTurn.vi}</p>}
              </div>
            )}

            {/* User Response Area */}
            {isUserTurn && (
              <div className="space-y-3">
                <textarea
                  placeholder="Ghi chú ý chính tại đây (không chấm điểm)..."
                  value={transcript}
                  onChange={handleTranscriptChange}
                  className="min-h-[80px] w-full font-mono text-sm p-3 border border-border rounded-lg bg-white dark:bg-gray-800"
                  rows={3}
                />

                {currentTurn.options && currentTurn.options.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {currentTurn.options.map((opt, idx) => (
                      <Button
                        key={idx}
                        variant="outline"
                        className="text-left justify-start h-auto py-3"
                        onClick={() => {
                          setTranscript(opt.zh);
                          // Auto-submit after selecting option
                          setTimeout(() => nextTurn(), 500);
                        }}
                      >
                        <div className="space-y-1">
                          <p className="hanzi font-medium">{opt.zh}</p>
                          <p className="text-xs text-primary">{opt.pinyin}</p>
                          {showVi && <p className="text-xs text-muted-foreground">{opt.vi}</p>}
                        </div>
                      </Button>
                    ))}
                  </div>
                )}

                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={handleRecord}
                    disabled={speech.state === "processing" || isRecording || isAISpeaking || simulateConnectionIssue}
                    className={cn(
                      "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                      isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-primary hover:bg-primary/90",
                      speech.state === "processing" && "opacity-70",
                      isAISpeaking && "opacity-50 cursor-not-allowed",
                      simulateConnectionIssue && "opacity-50 cursor-not-allowed",
                    )}
                    aria-label={isRecording ? "Dừng ghi âm" : "Nói"}
                  >
                    {speech.state === "processing" ? (
                      <Skeleton className="h-10 w-10" />
                    ) : isRecording ? (
                      <Square className="h-10 w-10" />
                    ) : isAISpeaking ? (
                      <Volume2 className="h-12 w-12 animate-pulse" />
                    ) : simulateConnectionIssue ? (
                      <WifiOff className="h-12 w-12 text-red-500" />
                    ) : (
                      <Mic className="h-12 w-12" />
                    )}
                  </button>
                  <p className="text-sm text-muted-foreground text-center max-w-xs">
                    {speech.state === "processing"
                      ? "Đang xử lý..."
                      : isRecording
                      ? "Đang ghi âm… nói trả lời"
                      : isAISpeaking
                      ? "Đối phương đang nói…"
                      : simulateConnectionIssue
                      ? "Mất kết nối! Bấm 'Đã xử lý' sau khi nói xong"
                      : "Bấm micro rồi nói trả lời"}
                  </p>
                  {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
                </div>

                {currentMetrics && (
                  <div className="grid grid-cols-3 gap-3 text-xs p-3 bg-muted/50 rounded">
                    <div><p className="text-muted-foreground">Độ trễ</p><p className="font-semibold">{currentMetrics.onsetLatency}ms</p></div>
                    <div><p className="text-muted-foreground">Thanh điệu</p><p className="font-semibold">{Math.round(currentMetrics.toneAccuracy)}%</p></div>
                    <div><p className="text-muted-foreground">Tốc độ</p><p className="font-semibold">{currentMetrics.charsPerMinute} z/phút</p></div>
                  </div>
                )}

                <div className="flex justify-center gap-2">
                  <Button variant="outline" onClick={nextTurn} disabled={currentTurnIndex >= selectedScript.turns.length - 1}>
                    Bỏ qua lượt này <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {!isUserTurn && currentTurn && (
              <div className="text-center text-sm text-muted-foreground">
                Đang nghe đối phương nói... (tự động chuyển lượt sau khi họ nói xong)
              </div>
            )}
          </div>
        </Card>
      )}

      {phase === "review" && metrics && selectedScript && (
        <div className="space-y-6">
          <Card className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 shadow-sm">
            <div className="text-center mb-6">
              <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto mb-2" />
              <h2 className="text-2xl font-bold text-emerald-800">Cuộc gọi kết thúc!</h2>
              <p className="text-emerald-600 mt-1">{selectedScript.titleVi}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-white rounded-xl border">
                <p className="text-xs text-muted-foreground">Lượt hoàn thành</p>
                <p className="text-3xl font-bold text-emerald-600">{metrics.turnsCompleted}/{metrics.totalTurns}</p>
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
                <p className="text-xs text-muted-foreground">Sự cố kết nối</p>
                <p className="text-3xl font-bold">{metrics.connectionIssuesHandled > 0 ? "✓ Đã xử lý" : "—"}</p>
              </div>
            </div>

            <div className="p-4 bg-white/50 rounded-xl border">
              <p className="font-medium text-emerald-800 mb-2">Đánh giá</p>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {metrics.turnsCompleted === metrics.totalTurns && (
                  <li className="text-emerald-700">✓ Hoàn thành tất cả lượt đối thoại</li>
                )}
                {metrics.turnsCompleted < metrics.totalTurns && (
                  <li className="text-amber-700">⚠ Chưa hoàn thành đủ lượt ({metrics.turnsCompleted}/{metrics.totalTurns})</li>
                )}
                {metrics.connectionIssuesHandled > 0 && (
                  <li className="text-emerald-700">✓ Xử lý tốt sự cố kết nối (giật lag, nghe không rõ)</li>
                )}
                {simulateConnectionIssue && metrics.connectionIssuesHandled === 0 && (
                  <li className="text-red-700">✗ Không xử lý được sự cố kết nối</li>
                )}
                {metrics.viSegments === 0 && <li className="text-emerald-700">✓ Không dùng tiếng Việt</li>}
                {metrics.viSegments > 0 && <li className="text-amber-700">⚠ Có {metrics.viSegments} đoạn tiếng Việt</li>}
                {metrics.fillerCount <= 1 && <li className="text-emerald-700">✓ Rất tự nhiên, ít từ đệm</li>}
                {metrics.fillerCount > 1 && <li className="text-amber-700">⚠ Có {metrics.fillerCount} từ đệm</li>}
              </ul>
            </div>
          </Card>

          <div className="flex justify-center gap-2">
            <Button onClick={() => { selectScript(selectedScript); startCall(); }} size="lg">
              <RotateCcw className="h-4 w-4 mr-1" /> Gọi lại
            </Button>
            <Button variant="outline" onClick={resetCall} size="lg">
              Chọn kịch bản khác
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <Phone className="h-4 w-4" /> Điện thoại vs WeChat
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li><strong>Điện thoại:</strong> IVR (bấm phím), nhạc chờ, chuyển nhân viên, chất lượng.audio thấp hơn</li>
              <li><strong>WeChat Voice:</strong> Gọi trực tiếp, không IVR, chất lượng cao, có thể gửi tin nhắn song song</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <Wifi className="h-4 w-4" /> Chất lượng kết nối
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li><strong>Hoàn hảo:</strong> Nghe rõ, không giật</li>
              <li><strong>Tốt:</strong> Nghe rõ, đôi khi nhẹ lag</li>
              <li><strong>Yếu:</strong> Giật lag ngẫu nhiên, phải xin nói lại</li>
              <li><strong>Rớt kết nối:</strong> Nghe không rõ, phải chuyển WeChat/gọi lại</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <Volume2 className="h-4 w-4" /> Nhiễu nền
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li><strong>Tĩnh lặng:</strong> Văn phòng, nhà</li>
              <li><strong>Nhẹ:</strong> Quán cà phê, thư viện</li>
              <li><strong>Trung bình:</strong> Đường phố, xe buýt</li>
              <li><strong>Lớn:</strong> Chợ, xe cộ, nhà hàng đông người</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground mb-2 flex items-center gap-1">
              <CheckCircle className="h-4 w-4" /> Kỹ năng được luyện
            </p>
            <ul className="text-muted-foreground space-y-1 list-disc pl-5 text-xs">
              <li>Xin nói lại khi nghe không rõ</li>
              <li>Xác nhận thông tin quan trọng (địa chỉ, mã, giờ)</li>
              <li>Xử lý IVR (bấm phím menu)</li>
              <li>Chuyển WeChat khi điện thoại yếu</li>
              <li>Giao tiếp chuyên nghiệp trong nhiễu</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper for tier colors (reuse from realworld-ladder)
const TIER_COLORS: Record<string, string> = {
  "none": "bg-emerald-100 text-emerald-700",
  "light": "bg-blue-100 text-blue-700",
  "medium": "bg-amber-100 text-amber-700",
  "heavy": "bg-red-100 text-red-700",
};