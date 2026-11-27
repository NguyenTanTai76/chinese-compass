import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (["./graded-reading", "./p9-reading"].includes(specifier) && context.parentURL?.endsWith("/content/reading.ts")) {
      return next(`${specifier}.ts`, context);
    }
    if (specifier === "./hsk-mock" && context.parentURL?.endsWith("/content/assessment.ts")) {
      return next("./hsk-mock.ts", context);
    }
    return next(specifier, context);
  },
});
const { READING_PASSAGES } = await import("../src/lib/content/reading.ts");
const { DICTATION_ITEMS } = await import("../src/lib/content/dictation.ts");
const { grammarCards } = await import("../src/lib/content/grammar-wiki.ts");
const { anchorPaper, legacyPapers, modernPapers, tocflPaper } = await import("../src/lib/content/assessment.ts");
const clips = {};
for (const passage of READING_PASSAGES) {
  passage.sentences.forEach((text, index) => {
    clips[`reading-${passage.id}-${index}`] = { text, voice: "zh-CN-XiaoxiaoNeural" };
  });
}
for (const [index, item] of DICTATION_ITEMS.entries()) {
  const voice = ["zh-CN-XiaoxiaoNeural", "zh-CN-YunxiNeural", "zh-TW-HsiaoChenNeural"][index % 3];
  clips[`dictation-${item.id}`] = { text: item.hanzi, voice };
}
for (const card of grammarCards) {
  [card.example, ...card.extra].forEach((example, index) => {
    clips[`grammar-${card.id}-${index}`] = { text: example.zh, voice: "zh-CN-XiaoxiaoNeural" };
  });
}
for (const paper of [anchorPaper, ...legacyPapers, ...modernPapers, tocflPaper]) {
  for (const question of paper.questions.filter(item => item.part === "listening")) {
    clips[`assessment-${question.id}`] = {
      text: question.text, voice: paper === tocflPaper ? "zh-TW-HsiaoChenNeural" : "zh-CN-XiaoxiaoNeural",
    };
  }
}
process.stdout.write(JSON.stringify(clips));
