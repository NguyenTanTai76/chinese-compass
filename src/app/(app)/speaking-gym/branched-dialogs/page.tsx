"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, RotateCcw, ChevronRight, MessageSquare, ArrowRight, CheckCircle, AlertTriangle, Flag, Star } from "lucide-react";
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

export type DialogChoice = {
  id: string;
  text: string;
  pinyin: string;
  vi: string;
  nextNodeId: string;
  toneCheck?: string;
};

export type DialogNode = {
  id: string;
  speaker: "npc" | "user";
  zh: string;
  pinyin: string;
  vi: string;
  audioUrl?: string;
  choices?: DialogChoice[];
  isEnding?: boolean;
  endingType?: "success" | "fail" | "neutral";
  feedback?: string;
};

export type BranchedDialog = {
  id: string;
  title: string;
  level: "Mới bắt đầu" | "HSK 1" | "HSK 2" | "HSK 3" | "HSK 4+";
  topic: string;
  description: string;
  startNodeId: string;
  nodes: Record<string, DialogNode>;
  vocab: { zh: string; pinyin: string; vi: string }[];
};

export const BRANCHED_DIALOGS: BranchedDialog[] = [
  {
    id: "dialog-restaurant",
    title: "Ăn ở nhà hàng",
    level: "HSK 1",
    topic: "Gọi món, hỏi vị, thanh toán",
    description: "Luyện gọi món, yêu cầu thay đổi, hỏi giá và thanh toán.",
    startNodeId: "start",
    vocab: [
      { zh: "菜单", pinyin: "cài dān", vi: "Thực đơn" },
      { zh: "推荐", pinyin: "tuī jiàn", vi: "Gợi ý" },
      { zh: "不辣", pinyin: "bù là", vi: "Không cay" },
      { zh: "买单", pinyin: "mǎi dān", vi: "Thanh toán" },
      { zh: "发票", pinyin: "fā piào", vi: "Hóa đơn" },
    ],
    nodes: {
      start: {
        id: "start",
        speaker: "npc",
        zh: "您好，几位？",
        pinyin: "nín hǎo, jǐ wèi?",
        vi: "Chào bạn, mấy vị?",
        choices: [
          { id: "c1", text: "两位。", pinyin: "liǎng wèi.", vi: "Hai người.", nextNodeId: "table" },
          { id: "c2", text: "一个人。", pinyin: "yī ge rén.", vi: "Một mình.", nextNodeId: "table" },
        ],
      },
      table: {
        id: "table",
        speaker: "npc",
        zh: "请坐，这是菜单。",
        pinyin: "qǐng zuò, zhè shì cài dān.",
        vi: "Xin mời ngồi, đây là thực đơn.",
        choices: [
          { id: "c1", text: "我想看看推荐。", pinyin: "wǒ xiǎng kàn kàn tuī jiàn.", vi: "Tôi muốn xem món gợi ý.", nextNodeId: "recommend" },
          { id: "c2", text: "我已经知道吃什么了。", pinyin: "wǒ yǐ jīng zhī dào chī shén me le.", vi: "Tôi đã biết ăn gì rồi.", nextNodeId: "order" },
        ],
      },
      recommend: {
        id: "recommend",
        speaker: "npc",
        zh: "我们这儿的宫保鸡丁和麻婆豆腐很有名。",
        pinyin: "wǒ men zhèr de gōng bǎo jī dīng hé má pó dòu fu hěn yǒu míng.",
        vi: "Quán chúng tôi gà kho nồng và đậu phụ má pó rất nổi tiếng.",
        choices: [
          { id: "c1", text: "那我要一份宫保鸡丁。", pinyin: "nà wǒ yào yī fèn gōng bǎo jī dīng.", vi: "Vậy tôi lấy một phần gà kho nồng.", nextNodeId: "spicy" },
          { id: "c2", text: "麻婆豆腐我不吃辣。", pinyin: "má pó dòu fu wǒ bù chī là.", vi: "Đậu phụ má pó tôi không ăn cay.", nextNodeId: "mild" },
        ],
      },
      spicy: {
        id: "spicy",
        speaker: "npc",
        zh: "好的，宫保鸡丁要微辣、中辣还是特辣？",
        pinyin: "hǎo de, gōng bǎo jī dīng yào wēi là, zhōng là hái shì tè là?",
        vi: "Được, gà kho nồng muốn cay nhẹ, vừa hay cay đặc biệt?",
        choices: [
          { id: "c1", text: "中辣就好。", pinyin: "zhōng là jiù hǎo.", vi: "Cay vừa thôi.", nextNodeId: "drink" },
          { id: "c2", text: "微辣，我吃不了太辣。", pinyin: "wēi là, wǒ chī bù liǎo tài là.", vi: "Cay nhẹ, tôi ăn không được quá cay.", nextNodeId: "drink" },
        ],
      },
      mild: {
        id: "mild",
        speaker: "npc",
        zh: "没问题，麻婆豆腐可以做不辣的。",
        pinyin: "méi wèn tí, má pó dòu fu kě yǐ zuò bù là de.",
        vi: "Không vấn đề, đậu phụ má pó có thể làm không cay.",
        choices: [
          { id: "c1", text: "好，那我要麻婆豆腐不辣。", pinyin: "hǎo, nà wǒ yào má pó dòu fu bù là.", vi: "Tốt, vậy tôi lấy đậu phụ không cay.", nextNodeId: "drink" },
        ],
      },
      order: {
        id: "order",
        speaker: "npc",
        zh: "好的，您想点什么？",
        pinyin: "hǎo de, nín xiǎng diǎn shén me?",
        vi: "Được, bạn muốn gọi gì?",
        choices: [
          { id: "c1", text: "我要一份炒饭。", pinyin: "wǒ yào yī fèn chǎo fàn.", vi: "Tôi muốn một phần cơm chiên.", nextNodeId: "drink" },
          { id: "c2", text: "来一碗牛肉面。", pinyin: "lái yī wǎn niú ròu miàn.", vi: "Cho một bát mì bò.", nextNodeId: "drink" },
        ],
      },
      drink: {
        id: "drink",
        speaker: "npc",
        zh: "要喝点什么？我们有可乐、雪碧、茶、啤酒。",
        pinyin: "yào hē diǎn shén me? wǒ men yǒu kě lè, xuě bì, chá, pí jiǔ.",
        vi: "Uống gì? Chúng tôi có Coca, Sprite, trà, bia.",
        choices: [
          { id: "c1", text: "我要一瓶可乐。", pinyin: "wǒ yào yī píng kě lè.", vi: "Tôi muốn một chai Coca.", nextNodeId: "confirm" },
          { id: "c2", text: "给我一杯热茶。", pinyin: "gěi wǒ yī bēi rè chá.", vi: "Cho tôi một cốc trà nóng.", nextNodeId: "confirm" },
          { id: "c3", text: "不喝了，谢谢。", pinyin: "bù hē le, xiè xiè.", vi: "Không uống nữa, cảm ơn.", nextNodeId: "confirm" },
        ],
      },
      confirm: {
        id: "confirm",
        speaker: "npc",
        zh: "好的，您稍等。",
        pinyin: "hǎo de, nín shāo děng.",
        vi: "Được, bạn chờ một chút.",
        isEnding: true,
        endingType: "success",
        feedback: "Đã gọi món thành công! Bạn đã luyện được: gọi món, hỏi vị cay, gọi đồ uống.",
      },
    },
  },
  {
    id: "dialog-hotel",
    title: "Đặt phòng khách sạn",
    level: "HSK 2",
    topic: "Đặt phòng, hỏi tiện nghi, check-in",
    description: "Luyện đặt phòng qua điện thoại, hỏi loại phòng, tiện nghi, xác nhận thông tin.",
    startNodeId: "start",
    vocab: [
      { zh: "预订", pinyin: "yù dìng", vi: "Đặt trước" },
      { zh: "单人间", pinyin: "dān rén jiān", vi: "Phòng đơn" },
      { zh: "双人间", pinyin: "shuāng rén jiān", vi: "Phòng đôi" },
      { zh: "入住", pinyin: "rù zhù", vi: "Check-in" },
      { zh: "退房", pinyin: "tuì fáng", vi: "Check-out" },
      { zh: "宽带", pinyin: "kuān dài", vi: "Internet dây" },
      { zh: "早餐", pinyin: "zǎo cān", vi: "Bữa sáng" },
    ],
    nodes: {
      start: {
        id: "start",
        speaker: "npc",
        zh: "您好，欢迎致电如家酒店，请问需要订房吗？",
        pinyin: "nín hǎo, huān yíng zhì diàn rú jiā jiǔ diàn, qǐng wèn xū yào dìng fáng ma?",
        vi: "Chào bạn, chào mừng gọi điện khách sạn Ru Jia, bạn muốn đặt phòng không?",
        choices: [
          { id: "c1", text: "是的，我想订一个单人间。", pinyin: "shì de, wǒ xiǎng dìng yī ge dān rén jiān.", vi: "Đúng, tôi muốn đặt một phòng đơn.", nextNodeId: "dates" },
          { id: "c2", text: "我想订双人间，住两晚。", pinyin: "wǒ xiǎng dìng shuāng rén jiān, zhù liǎng wǎn.", vi: "Tôi muốn đặt phòng đôi, ở 2 đêm.", nextNodeId: "dates" },
        ],
      },
      dates: {
        id: "dates",
        speaker: "npc",
        zh: "好的，请问入住日期是哪天？",
        pinyin: "hǎo de, qǐng wèn rù zhù rì qī shì nǎ tiān?",
        vi: "Được, ngày check-in là ngày nào?",
        choices: [
          { id: "c1", text: "明天入住。", pinyin: "míng tiān rù zhù.", vi: "Ngày mai check-in.", nextNodeId: "wifi" },
          { id: "c2", text: "后天入住，住三晚。", pinyin: "hòu tiān rù zhù, zhù sān wǎn.", vi: "Ngày mốt check-in, ở 3 đêm.", nextNodeId: "wifi" },
        ],
      },
      wifi: {
        id: "wifi",
        speaker: "npc",
        zh: "没问题。我们这儿有免费宽带和早餐。",
        pinyin: "méi wèn tí. wǒ men zhèr yǒu miǎn fèi kuān dài hé zǎo cān.",
        vi: "Không vấn đề. Chúng tôi có Internet miễn phí và bữa sáng.",
        choices: [
          { id: "c1", text: "早餐包含在里面吗？", pinyin: "zǎo cān bāo hán zài lǐ miàn ma?", vi: "Bữa sáng có bao gồm không?", nextNodeId: "confirm" },
          { id: "c2", text: "宽带密码是什么？", pinyin: "kuān dài mì mǎ shì shén me?", vi: "Mật khẩu Internet là gì?", nextNodeId: "confirm" },
          { id: "c3", text: "好的，帮我订下吧。", pinyin: "hǎo de, bāng wǒ dìng xià ba.", vi: "Được, giúp tôi đặt nhé.", nextNodeId: "confirm" },
        ],
      },
      confirm: {
        id: "confirm",
        speaker: "npc",
        zh: "好的，已为您预订成功。入住时请出示身份证。",
        pinyin: "hǎo de, yǐ wèi nín yù dìng chéng gōng. rù zhù shí qǐng chū shì shēn fèn zhèng.",
        vi: "Được, đã đặt phòng thành công cho bạn. Khi check-in vui lòng xuất trình CMND/CCCD.",
        isEnding: true,
        endingType: "success",
        feedback: "Đặt phòng thành công! Bạn đã luyện: đặt phòng, hỏi ngày, hỏi tiện nghi, xác nhận.",
      },
    },
  },
  {
    id: "dialog-shopping",
    title: "Mua sắm / Trả giá",
    level: "HSK 2",
    topic: "Hỏi giá, trả giá, mua nhiều",
    description: "Luyện hỏi giá, thương lượng, mua số lượng lớn, hỏi giảm giá.",
    startNodeId: "start",
    vocab: [
      { zh: "多少钱", pinyin: "duō shǎo qián", vi: "Bao nhiêu tiền" },
      { zh: "太贵了", pinyin: "tài guì le", vi: "Quá đắt" },
      { zh: "便宜一点", pinyin: "pián yi yī diǎn", vi: "Giảm giá chút" },
      { zh: "打折", pinyin: "dǎ zhé", vi: "Giảm giá" },
      { zh: "发票", pinyin: "fā piào", vi: "Hóa đơn" },
    ],
    nodes: {
      start: {
        id: "start",
        speaker: "npc",
        zh: "姑娘/小伙子，买点什么？",
        pinyin: "gū niang / xiǎo huǒ zi, mǎi diǎn shén me?",
        vi: "Chị/anh ơi, mua gì?",
        choices: [
          { id: "c1", text: "这件衣服多少钱？", pinyin: "zhè jiàn yī fu duō shǎo qián?", vi: "Cái áo này bao nhiêu?", nextNodeId: "price" },
          { id: "c2", text: "那双鞋多少钱？", pinyin: "nà shuāng xié duō shǎo qián?", vi: "Đôi giày kia bao nhiêu?", nextNodeId: "price" },
        ],
      },
      price: {
        id: "price",
        speaker: "npc",
        zh: "这件一百八十块，质量特别好。",
        pinyin: "zhè jiàn yī bǎi bā shí kuài, zhì liàng tè bié hǎo.",
        vi: "Cái này 180, chất lượng đặc biệt tốt.",
        choices: [
          { id: "c1", text: "太贵了，能便宜一点吗？", pinyin: "tài guì le, néng pián yi yī diǎn ma?", vi: "Quá đắt, có giảm được không?", nextNodeId: "bargain" },
          { id: "c2", text: "能打折吗？", pinyin: "néng dǎ zhé ma?", vi: "Có giảm giá không?", nextNodeId: "bargain" },
          { id: "c3", text: "好，我买了。", pinyin: "hǎo, wǒ mǎi le.", vi: "Tốt, tôi mua.", nextNodeId: "quantity" },
        ],
      },
      bargain: {
        id: "bargain",
        speaker: "npc",
        zh: "最低一百五十，再低就不赚钱了。",
        pinyin: "zuì dī yī bǎi wǔ shí, zài dī jiù bù zhuàn qián le.",
        vi: "Thấp nhất 150, thấp hơn thì không lời.",
        choices: [
          { id: "c1", text: "行，一百五十我买两件。", pinyin: "xíng, yī bǎi wǔ shí wǒ mǎi liǎng jiàn.", vi: "Được, 150 tôi mua 2 cái.", nextNodeId: "quantity" },
          { id: "c2", text: "一百四十成交。", pinyin: "yī bǎi sì shí chéng jiāo.", vi: "140 là xong.", nextNodeId: "fail" },
          { id: "c3", text: "那我再看看别的。", pinyin: "nà wǒ zài kàn kàn bié de.", vi: "Thôi tôi xem cái khác.", nextNodeId: "leave" },
        ],
      },
      quantity: {
        id: "quantity",
        speaker: "npc",
        zh: "好嘞，要袋子吗？",
        pinyin: "hǎo le, yào dài zi ma?",
        vi: "Ừa, có cần túi không?",
        choices: [
          { id: "c1", text: "要，给个袋子。", pinyin: "yào, gěi ge dài zi.", vi: "Có, cho cái túi.", nextNodeId: "receipt" },
          { id: "c2", text: "不用袋子，我自带袋子。", pinyin: "bú yòng dài zi, wǒ zì dài dài zi.", vi: "Không cần túi, tôi tự mang túi.", nextNodeId: "receipt" },
        ],
      },
      receipt: {
        id: "receipt",
        speaker: "npc",
        zh: "给您扫码付款，要发票吗？",
        pinyin: "gěi nín sǎo mǎ fù kuǎn, yào fā piào ma?",
        vi: "Quét mã thanh toán, cần hóa đơn không?",
        choices: [
          { id: "c1", text: "要发票，开公司抬头。", pinyin: "yào fā piào, kāi gōng sī tái tóu.", vi: "Cần hóa đơn, mở tên công ty.", nextNodeId: "end" },
          { id: "c2", text: "不用发票，微信付款。", pinyin: "bú yòng fā piào, wēi xìn fù kuǎn.", vi: "Không cần hóa đơn, thanh toán WeChat.", nextNodeId: "end" },
        ],
      },
      end: {
        id: "end",
        speaker: "npc",
        zh: "收款成功，欢迎下次光临！",
        pinyin: "shōu kuǎn chéng gōng, huān yíng xià cì guāng lín!",
        vi: "Thu tiền thành công, chào đón lần sau!",
        isEnding: true,
        endingType: "success",
        feedback: "Mua hàng thành công! Bạn đã luyện: hỏi giá, trả giá, mua số lượng, thanh toán.",
      },
      fail: {
        id: "fail",
        speaker: "npc",
        zh: "一百四十真不行，那是成本价。",
        pinyin: "yī bǎi sì shí zhēn bù xíng, nà shì chéng běn jià.",
        vi: "140 thật không được, đó là giá vốn.",
        choices: [
          { id: "c1", text: "那一百五十成交。", pinyin: "nà yī bǎi wǔ shí chéng jiāo.", vi: "Thôi 150 xong.", nextNodeId: "quantity" },
          { id: "c2", text: "算了，不买了。", pinyin: "suàn le, bù mǎi le.", vi: "Thôi, không mua nữa.", nextNodeId: "leave" },
        ],
      },
      leave: {
        id: "leave",
        speaker: "npc",
        zh: "没关系，慢走，欢迎下次再来。",
        pinyin: "méi guān xì, màn zǒu, huān yíng xià cì zài lái.",
        vi: "Không sao, đi cẩn thận, chào đón lần sau.",
        isEnding: true,
        endingType: "neutral",
        feedback: "Bạn đã rời cửa hàng mà không mua. Thử lại để luyện kỹ năng thương lượng!",
      },
    },
  },
  {
    id: "dialog-doctor",
    title: "Khám bệnh",
    level: "HSK 3",
    topic: "Mô tả triệu chứng, hỏi thuốc",
    description: "Luyện mô tả bệnh, trả lời câu hỏi bác sĩ, hỏi cách uống thuốc.",
    startNodeId: "start",
    vocab: [
      { zh: "发烧", pinyin: "fā shāo", vi: "Sốt" },
      { zh: "嗓子疼", pinyin: "sǎng zi téng", vi: "Đau họng" },
      { zh: "咳嗽", pinyin: "ké sou", vi: "Ho" },
      { zh: "头疼", pinyin: "tóu téng", vi: "Đau đầu" },
      { zh: "吃药", pinyin: "chī yào", vi: "Uống thuốc" },
      { zh: "忌口", pinyin: "jì kǒu", vi: "Kiêng khem" },
    ],
    nodes: {
      start: {
        id: "start",
        speaker: "npc",
        zh: "您好，哪里不舒服？",
        pinyin: "nín hǎo, nǎ lǐ bù shū fu?",
        vi: "Chào bạn, đâu không khỏe?",
        choices: [
          { id: "c1", text: "我发烧了，还有嗓子疼。", pinyin: "wǒ fā shāo le, hái yǒu sǎng zi téng.", vi: "Tôi bị sốt, còn đau họng.", nextNodeId: "duration" },
          { id: "c2", text: "我头疼，咳嗽两天了。", pinyin: "wǒ tóu téng, ké sou liǎng tiān le.", vi: "Tôi đau đầu, ho 2 ngày rồi.", nextNodeId: "duration" },
        ],
      },
      duration: {
        id: "duration",
        speaker: "npc",
        zh: "大概几天了？有没有吃药？",
        pinyin: "dà gài jǐ tiān le? yǒu méi yǒu chī yào?",
        vi: "Khoảng mấy ngày rồi? Có uống thuốc không?",
        choices: [
          { id: "c1", text: "两天了，没吃药。", pinyin: "liǎng tiān le, méi chī yào.", vi: "2 ngày rồi, chưa uống thuốc.", nextNodeId: "allergy" },
          { id: "c2", text: "三天了，吃了感冒灵。", pinyin: "sān tiān le, chī le gǎn mào líng.", vi: "3 ngày rồi, uống Cảm mạo linh.", nextNodeId: "allergy" },
        ],
      },
      allergy: {
        id: "allergy",
        speaker: "npc",
        zh: "对药物过敏吗？",
        pinyin: "duì yào wù guò mǐn ma?",
        vi: "Có dị ứng thuốc không?",
        choices: [
          { id: "c1", text: "不敢过敏。", pinyin: "bù guò mǐn.", vi: "Không dị ứng.", nextNodeId: "prescription" },
          { id: "c2", text: "青霉素过敏。", pinyin: "qīng méi sù guò mǐn.", vi: "Dị ứng penicillin.", nextNodeId: "prescription" },
        ],
      },
      prescription: {
        id: "prescription",
        speaker: "npc",
        zh: "我给您开点药，一天三次，饭后吃。",
        pinyin: "wǒ gěi nín kāi diǎn yào, yī tiān sān cì, fàn hòu chī.",
        vi: "Tôi kê đơn thuốc, ngày 3 lần, sau ăn.",
        choices: [
          { id: "c1", text: "好，谢谢医生。需不需要忌口？", pinyin: "hǎo, xiè xiè yī shēng. xū bù xū yào jì kǒu?", vi: "Tốt, cảm ơn bác sĩ. Cần kiêng gì không?", nextNodeId: "diet" },
          { id: "c2", text: "这个药有副作用吗？", pinyin: "zhè ge yào yǒu fù zuò yòng ma?", vi: "Thuốc này có tác dụng phụ không?", nextNodeId: "sideeffect" },
        ],
      },
      diet: {
        id: "diet",
        speaker: "npc",
        zh: "忌辛辣、油腻、生冷，多喝水，多休息。",
        pinyin: "jì xīn là, yóu nì, shēng lěng, duō hē shuǐ, duō xiū xi.",
        vi: "Kiêng cay, dầu mỡ, sống lạnh, uống nhiều nước, nghỉ ngơi nhiều.",
        isEnding: true,
        endingType: "success",
        feedback: "Khám xong! Bạn đã luyện: mô tả triệu chứng, hỏi thuốc, hỏi kiêng khem.",
      },
      sideeffect: {
        id: "sideeffect",
        speaker: "npc",
        zh: "少数人会嗜睡、口干，喝水多就缓解。",
        pinyin: "shǎo shù rén huì shì shuì, kǒu gān, hē shuǐ duō jiù huǎn jiě.",
        vi: "Ít người bị buồn ngủ, khô miệng, uống nhiều nước sẽ đỡ.",
        isEnding: true,
        endingType: "success",
        feedback: "Khám xong! Bạn đã hỏi về tác dụng phụ - kỹ năng quan trọng.",
      },
    },
  },
];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function BranchedDialogsPage() {
  const [dialog, setDialog] = useState<BranchedDialog>(BRANCHED_DIALOGS[0]);
  const [currentNodeId, setCurrentNodeId] = useState<string>(dialog.startNodeId);
  const [history, setHistory] = useState<Array<{ nodeId: string; choiceId?: string }>>([]);
  const [showVi, setShowVi] = useState(false);
  const [step, setStep] = useState<"idle" | "listening" | "result">("idle");
  const [metrics, setMetrics] = useState<{ onsetLatency: number; toneAccuracy: number } | null>(null);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [showEnding, setShowEnding] = useState(false);
  const [endingData, setEndingData] = useState<{ type: string; feedback: string } | null>(null);

  const speech = useSpeechMetrics({
    targetPinyin: dialog.nodes[currentNodeId]?.choices?.[0]?.pinyin,
    onResult: (result) => {
      setMetrics({
        onsetLatency: result.metrics.onsetLatency,
        toneAccuracy: result.metrics.toneAccuracy,
      });
      setStep("result");
    },
  });

  const currentNode = dialog.nodes[currentNodeId];
  const isEnding = currentNode?.isEnding;
  const isUserTurn = currentNode?.speaker === "user";

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  useEffect(() => {
    if (isEnding && !showEnding) {
      setShowEnding(true);
      setEndingData({
        type: currentNode?.endingType ?? "neutral",
        feedback: currentNode?.feedback ?? "",
      });
    }
  }, [isEnding, showEnding, currentNode]);

  const speakNode = useCallback(async (node: DialogNode) => {
    setIsAISpeaking(true);
    await speakChinese(node.zh, 0.9);
    setIsAISpeaking(false);
  }, []);

  useEffect(() => {
    if (currentNode && currentNode.speaker === "npc" && !history.some(h => h.nodeId === currentNodeId)) {
      speakNode(currentNode);
    }
  }, [currentNodeId, currentNode, history, speakNode]);

  const handleRecord = useCallback(async () => {
    if (step === "idle") {
      stopSpeaking();
      setStep("listening");
      setMetrics(null);
      await speech.startRecording();
    } else if (step === "listening") {
      speech.stopRecording();
    }
  }, [step, speech]);

  const selectChoice = useCallback((choice: DialogChoice) => {
    stopSpeaking();
    setStep("idle");
    setMetrics(null);
    setHistory((prev) => [...prev, { nodeId: currentNodeId, choiceId: choice.id }]);
    setCurrentNodeId(choice.nextNodeId);
  }, [currentNodeId]);

  const handleUserResponse = useCallback(async () => {
    if (!metrics || !currentNode?.choices) return;
    // In real implementation, match speech to choice
    // For now, just advance to next node
    const firstChoice = currentNode.choices[0];
    selectChoice(firstChoice);
  }, [metrics, currentNode, selectChoice]);

  const resetDialog = useCallback(() => {
    stopSpeaking();
    setCurrentNodeId(dialog.startNodeId);
    setHistory([]);
    setShowEnding(false);
    setEndingData(null);
    setStep("idle");
    setMetrics(null);
  }, [dialog.startNodeId]);

  const switchDialog = useCallback((newDialog: BranchedDialog) => {
    setDialog(newDialog);
    setCurrentNodeId(newDialog.startNodeId);
    setHistory([]);
    setShowEnding(false);
    setEndingData(null);
    setStep("idle");
    setMetrics(null);
  }, []);

  const isRecording = speech.state === "listening" || speech.state === "speaking";

  const progress = history.length / (Object.keys(dialog.nodes).length * 0.5) * 100;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary">Hội thoại phân nhánh</h1>
          <p className="text-sm text-muted-foreground">
            {dialog.title} · {dialog.level} · {dialog.topic}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVi((p) => !p)}>
            {showVi ? "Ẩn dịch Việt" : "Dịch Việt"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetDialog}>
            <RotateCcw className="h-4 w-4 mr-1" /> Chơi lại
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 mb-4">
        {BRANCHED_DIALOGS.map((d) => (
          <Button
            key={d.id}
            variant={dialog.id === d.id ? "primary" : "outline"}
            size="sm"
            onClick={() => switchDialog(d)}
            className="whitespace-nowrap"
          >
            {d.title}
          </Button>
        ))}
      </div>

      <Progress value={Math.min(progress, 100)} className="h-2 mb-4" />

      <Card className="rounded-2xl border border-border p-4 shadow-sm">
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {history.map((h, idx) => {
            const node = dialog.nodes[h.nodeId];
            const choice = node?.choices?.find(c => c.id === h.choiceId);
            return (
              <div key={idx} className="space-y-2">
                {node && node.speaker === "npc" && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 bg-muted text-foreground rounded-2xl px-4 py-2 rounded-tl-none">
                      <p className="hanzi">{node.zh}</p>
                      {showVi && <p className="text-sm text-muted-foreground mt-1">{node.vi}</p>}
                    </div>
                  </div>
                )}
                {choice && (
                  <div className="flex gap-3 flex-row-reverse">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 bg-primary text-primary-foreground rounded-2xl px-4 py-2 rounded-tr-none">
                      <p className="hanzi">{choice.text}</p>
                      {showVi && <p className="text-sm text-primary/80 mt-1">{choice.vi}</p>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {currentNode && currentNode.speaker === "npc" && !history.some(h => h.nodeId === currentNodeId) && (
            <div className="flex gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex-1 bg-muted text-foreground rounded-2xl px-4 py-2 rounded-tl-none">
                <p className="hanzi">{currentNode.zh}</p>
                {showVi && <p className="text-sm text-muted-foreground mt-1">{currentNode.vi}</p>}
              </div>
            </div>
          )}
        </div>
      </Card>

      {showEnding && endingData && (
        <Card className={cn("rounded-2xl p-4 shadow-sm", endingData.type === "success" && "border-2 border-emerald-300 bg-emerald-50", endingData.type === "fail" && "border-2 border-red-300 bg-red-50", endingData.type === "neutral" && "border-2 border-amber-300 bg-amber-50")}>
          <div className="text-center">
            {endingData.type === "success" && <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-2" />}
            {endingData.type === "fail" && <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-2" />}
            {endingData.type === "neutral" && <Flag className="h-12 w-12 text-amber-500 mx-auto mb-2" />}
            <p className="font-semibold text-lg">
              {endingData.type === "success" && "Hoàn thành!"}
              {endingData.type === "fail" && "Thất bại"}
              {endingData.type === "neutral" && "Kết thúc"}
            </p>
            <p className="text-sm text-muted-foreground mt-2">{endingData.feedback}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={resetDialog}>
                <RotateCcw className="h-4 w-4 mr-1" /> Chơi lại
              </Button>
            </div>
          </div>
        </Card>
      )}

      {isUserTurn && currentNode?.choices && !showEnding && (
        <>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground text-center">Lựa chọn của bạn (nói một trong các câu dưới):</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {currentNode.choices.map((choice) => (
                <Button
                  key={choice.id}
                  variant="outline"
                  className="text-left justify-start h-auto py-3"
                  onClick={() => selectChoice(choice)}
                >
                  <div className="space-y-1">
                    <p className="hanzi font-medium">{choice.text}</p>
                    <p className="text-xs text-primary">{choice.pinyin}</p>
                    {showVi && <p className="text-xs text-muted-foreground">{choice.vi}</p>}
                  </div>
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 mt-4">
            <button
              type="button"
              onClick={handleRecord}
              disabled={speech.state === "processing" || isRecording || isAISpeaking}
              className={cn(
                "relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all",
                isRecording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-primary hover:bg-primary/90",
                speech.state === "processing" && "opacity-70",
                isAISpeaking && "opacity-50 cursor-not-allowed",
              )}
              aria-label={isRecording ? "Dừng ghi âm" : "Nói lựa chọn"}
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
                ? "Đang phân tích..."
                : isRecording
                ? "Đang nghe… nói lựa chọn của bạn"
                : isAISpeaking
                ? "AI đang nói…"
                : "Bấm micro rồi nói lựa chọn"}
            </p>
            {speech.error && <p className="text-sm text-red-600">{speech.error}</p>}
          </div>

          {metrics && (
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Độ trễ</p>
                <p className="font-semibold text-foreground">{metrics.onsetLatency}ms</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-3">
                <p className="text-muted-foreground">Thanh điệu</p>
                <p className="font-semibold text-foreground">{Math.round(metrics.toneAccuracy)}%</p>
              </div>
            </div>
          )}
        </>
      )}

      <div className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold text-foreground mb-2">Cách chơi</p>
        <ul className="text-muted-foreground space-y-1 list-disc pl-5">
          <li>Nghe NPC nói → chọn một lựa chọn (bấm nút hoặc nói micro)</li>
          <li>Mỗi lựa chọn dẫn đến nhánh chuyện khác nhau</li>
          <li>Có thể đến kết thúc thành công, thất bại, hoặc trung lập</li>
          <li>Chơi lại để khám phá tất cả nhánh</li>
          <li>Nói micro: bấm micro, nói rõ lựa chọn, AI sẽ nhận diện</li>
        </ul>
        <div className="mt-3 p-3 bg-primary/5 rounded-lg">
          <p className="text-xs text-primary font-medium">Từ vựng chính:</p>
          <div className="flex flex-wrap gap-2 mt-1 text-xs">
            {dialog.vocab.map((v) => (
              <span key={v.zh} className="px-2 py-0.5 bg-primary/10 text-primary rounded">
                {v.zh} ({v.pinyin}) — {v.vi}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}