import audio from "./study-audio.json";

type Clip = { text: string; voice: string };
const clips = audio as Record<string, Clip>;

export function getStudyClip(key: string, text: string) {
  const clip = clips[key];
  if (clip?.text !== text) return undefined;
  let version = 0;
  for (const unit of text + clip.voice) version = (Math.imul(version, 31) + (unit.codePointAt(0) ?? 0)) | 0;
  return { ...clip, url: `/p8/${key}.mp3?v=${(version >>> 0).toString(36)}` };
}
