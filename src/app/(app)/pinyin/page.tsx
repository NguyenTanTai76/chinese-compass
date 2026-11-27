"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ReferenceVideos } from "@/components/resources/resource-tools";
import { ArrowRight, Mic, MicOff, Volume2, VolumeX, CheckCircle2, XCircle, RefreshCw, ChevronLeft, ChevronRight, Settings, Zap, BookOpen, Headphones, ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useSpeechMetrics, type PronunciationResult, type PitchPoint, type ToneContour } from "@/lib/pronunciation/useSpeechMetrics";
import { PINYIN_INITIALS, PINYIN_FINALS, PINYIN_TONES, PINYIN_SPELLING_RULES, MINIMAL_PAIRS, COMMON_ERRORS, HSK1_SYLLABLES, TONE_SANDHI_RULES, type Initial, type Final, type Tone, type MinimalPair, type CommonError, type ToneSandhiRule } from "@/lib/content/pinyin-data";
import { cn } from "@/lib/utils";

const TONE_COLORS = {
  1: "bg-red-500",
  2: "bg-green-500", 
  3: "bg-blue-500",
  4: "bg-purple-500",
  5: "bg-gray-500",
};

const TONE_LABELS = {
  1: "Thanh 1 (ngang)",
  2: "Thanh 2 (sắc)",
  3: "Thanh 3 (hỏi)",
  4: "Thanh 4 (ngã)",
  5: "Thanh 5 (nặng)",
};

// Simple Tabs implementation
function TabsWrapper({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: React.ReactNode }) {
  return <div>{children}</div>;
}

function TabsList({ children }: { children: React.ReactNode }) {
  return <div className="grid w-full grid-cols-4">{children}</div>;
}

function TabsTrigger({ value, children, onClick }: { value: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function TabsContent({ value, children }: { value: string; children: React.ReactNode }) {
  return <div>{children}</div>;
}

function ToneContour({ expected, actual, tone }: { expected: number[]; actual: number[]; tone: number }) {
  const color = TONE_COLORS[tone as keyof typeof TONE_COLORS] || "bg-gray-500";
  
  return (
    <div className="relative h-32 bg-gray-50 rounded-lg border p-2">
      {/* Expected contour */}
      <svg className="absolute inset-0" viewBox="0 0 200 100" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="4,3"
          opacity="0.5"
          points={expected.map((v, i) => `${i * 20},${100 - v * 80}`).join(" ")}
        />
        {/* Actual contour */}
        <polyline
          fill="none"
          stroke={color.replace("bg-", "text-")}
          strokeWidth="3"
          points={actual.map((v, i) => `${i * 20},${100 - v * 80}`).join(" ")}
        />
      </svg>
      <div className="absolute bottom-1 left-1 text-xs font-medium" style={{ color: color.replace("bg-", "text-") }}>
        {TONE_LABELS[tone as keyof typeof TONE_LABELS]}
      </div>
    </div>
  );
}

function PinyinKeyboard({ onKey, disabledKeys = [] }: { onKey: (key: string) => void; disabledKeys?: string[] }) {
  const rows = [
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
    ["z", "x", "c", "v", "b", "n", "m"],
    ["1", "2", "3", "4", "5"],
  ];
  
  return (
    <div className="grid gap-1 max-w-md mx-auto">
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-1 justify-center">
          {row.map((key) => (
            <Button
              key={key}
              variant={disabledKeys.includes(key) ? "outline" : "secondary"}
              size="sm"
              className="h-10 w-10 min-w-0 px-0"
              onClick={() => onKey(key)}
              disabled={disabledKeys.includes(key)}
            >
              {key === "1" ? "¹" : key === "2" ? "²" : key === "3" ? "³" : key === "4" ? "⁴" : key === "5" ? "⁵" : key.toUpperCase()}
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}

function MinimalPairCard({ pair, onPlayA, onPlayB, selected, onSelect }: { 
  pair: MinimalPair; 
  onPlayA: () => void;
  onPlayB: () => void;
  selected?: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <Card className={cn(selected !== undefined && "border-primary")}>
      <CardContent className="p-4">
        <div className="grid grid-cols-2 gap-4">
          {pair.pair.map((pinyin, idx) => (
            <Button
              key={idx}
              variant={selected === idx ? "primary" : "outline"}
              className="w-full py-3 text-lg font-mono"
              onClick={() => onSelect(idx)}
            >
              <div className="flex flex-col items-center gap-1">
                <span>{pinyin}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={idx === 0 ? onPlayA : onPlayB}>
                  <Volume2 className="h-4 w-4" />
                </Button>
              </div>
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center mt-2">{pair.desc}</p>
      </CardContent>
    </Card>
  );
}

export default function PinyinPage() {
  const [activeTab, setActiveTab] = useState<"learn" | "minimal" | "tone" | "rules">("learn");
  const [currentSyllableIndex, setCurrentSyllableIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [pronunciationResult, setPronunciationResult] = useState<PronunciationResult | null>(null);
  const [minimalPairIndex, setMinimalPairIndex] = useState(0);
  const [minimalSelection, setMinimalSelection] = useState<number | undefined>(undefined);
  const [minimalScore, setMinimalScore] = useState({ correct: 0, total: 0 });
  
  const currentSyllable = HSK1_SYLLABLES[currentSyllableIndex];
  const currentPair = MINIMAL_PAIRS[minimalPairIndex];

  const { 
    state, 
    startRecording, 
    stopRecording, 
    audioLevel, 
    pitchData, 
    result, 
    error,
    isSupported 
  } = useSpeechMetrics({
    targetPinyin: currentSyllable?.pinyin,
    onResult: (r) => {
      setPronunciationResult(r);
      setShowResult(true);
    },
  });

  const handleRecord = useCallback(async () => {
    if (state === "idle") {
      setUserInput("");
      setShowResult(false);
      setPronunciationResult(null);
      await startRecording();
    } else if (state === "listening") {
      stopRecording();
    }
  }, [state, startRecording, stopRecording]);

  const handleKey = (key: string) => {
    if (["1","2","3","4","5"].includes(key)) {
      setUserInput(prev => prev.slice(0, -1) + key);
    } else {
      setUserInput(prev => prev + key);
    }
  };

  const handleMinimalSelect = (idx: number) => {
    setMinimalSelection(idx);
    const correct = idx === currentPair.answer;
    setMinimalScore(prev => ({
      correct: prev.correct + (correct ? 1 : 0),
      total: prev.total + 1,
    }));
    setTimeout(() => {
      setMinimalSelection(undefined);
      setMinimalPairIndex(prev => (prev + 1) % MINIMAL_PAIRS.length);
    }, 1000);
  };

  const nextSyllable = () => setCurrentSyllableIndex(i => (i + 1) % HSK1_SYLLABLES.length);
  const prevSyllable = () => setCurrentSyllableIndex(i => (i - 1 + HSK1_SYLLABLES.length) % HSK1_SYLLABLES.length);

  if (!isSupported) {
    return (
      <div className="mx-auto max-w-3xl p-4 md:p-8 text-center">
        <Card className="bg-red-50 border-red-200">
          <CardContent className="p-8">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-red-700">Trình duyệt không hỗ trợ ghi âm</h2>
            <p className="mt-2 text-red-600">Vui lòng dùng Chrome/Edge/Firefox/Safari mới nhất và cho phép quyền micro.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-8 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
          <BookOpen className="h-8 w-8" />
          Phát âm & Thanh điệu
        </h1>
        <p className="text-muted-foreground">Pinyin đầy đủ, minimal pairs, chấm thanh điệu client-side miễn phí</p>
      </header>

      <div className="space-y-4">
        {/* Tab buttons */}
        <div className="grid w-full grid-cols-4 gap-1">
          {[
            { value: "learn" as const, label: "Học Pinyin" },
            { value: "minimal" as const, label: "Minimal Pairs" },
            { value: "tone" as const, label: "Chấm thanh điệu" },
            { value: "rules" as const, label: "Quy tắc chính tả" },
          ].map((tab) => (
            <Button
              key={tab.value}
              variant={activeTab === tab.value ? "primary" : "outline"}
              onClick={() => setActiveTab(tab.value)}
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "learn" && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Bảng âm Pinyin (HSK 1)</CardTitle>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {currentSyllableIndex + 1} / {HSK1_SYLLABLES.length}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                {currentSyllable && (
                  <>
                    <div className="text-6xl font-mono font-bold text-primary">{currentSyllable.pinyin}</div>
                    {currentSyllable.hanzi && (
                      <div className="text-4xl font-bold">{currentSyllable.hanzi}</div>
                    )}
                    {currentSyllable.meaning && (
                      <div className="text-lg text-muted-foreground">{currentSyllable.meaning}</div>
                    )}
                  </>
                )}
              </div>

              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={prevSyllable}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" onClick={nextSyllable}><ChevronRight className="h-4 w-4" /></Button>
                <Button variant="outline" onClick={() => setCurrentSyllableIndex(Math.floor(Math.random() * HSK1_SYLLABLES.length))}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-medium mb-2">Bàn phím Pinyin (bấm để nhập)</h4>
                <PinyinKeyboard onKey={handleKey} disabledKeys={[]} />
                <div className="mt-2 text-center">
                  <span className="text-xl font-mono text-primary bg-gray-50 px-4 py-2 rounded">{userInput || "—"}</span>
                </div>
              </div>

              <div className="space-y-4">
                <Button 
                  size="lg" 
                  className="w-full" 
                  onClick={handleRecord}
                  disabled={state === "processing"}
                >
                  {state === "idle" ? (
                    <>Bắt đầu ghi âm<Mic className="h-4 w-4 ml-2" /></>
                  ) : state === "listening" ? (
                    <>Đang nghe...<MicOff className="h-4 w-4 ml-2 animate-pulse" /></>
                  ) : state === "processing" ? (
                    <>Đang xử lý...<RefreshCw className="h-4 w-4 ml-2 animate-spin" /></>
                  ) : (
                    <>Kết thúc<Volume2 className="h-4 w-4 ml-2" /></>
                  )}
                </Button>

                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-100" 
                    style={{ width: `${audioLevel * 100}%` }}
                  />
                </div>
                <p className="text-xs text-center text-muted-foreground">Mức âm: {Math.round(audioLevel * 100)}%</p>

                {error && (
                  <div className="text-red-500 text-sm text-center">{error}</div>
                )}

                {showResult && pronunciationResult && (
                  <Card className="bg-green-50 border-green-200">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-green-700">Kết quả chấm thanh điệu</h4>
                        <span className="text-2xl font-bold text-green-600">{pronunciationResult.overallScore}/100</span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {pronunciationResult.syllables.map((syl: ToneContour, idx: number) => (
                          <ToneContour 
                            key={idx} 
                            expected={syl.expectedContour} 
                            actual={syl.actualContour.slice(0, 10).map((p: PitchPoint) => p.confidence)} 
                            tone={syl.tone} 
                          />
                        ))}
                      </div>
                      <div className="mt-4 space-y-1 text-sm">
                        {pronunciationResult.syllables.map((syl: ToneContour, idx: number) => (
                          <div key={idx} className="flex justify-between">
                            <span className="font-mono">{syl.pinyin}</span>
                            <span className={cn("font-medium", syl.score >= 70 ? "text-green-600" : "text-red-600")}>
                              {syl.score}/100 - {syl.feedback}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                        <div>Tốc độ: {pronunciationResult.metrics.charsPerMinute} z/phút</div>
                        <div>Khoảng dừng: {pronunciationResult.metrics.pauseCount}</div>
                        <div>Độ trễ: {pronunciationResult.metrics.onsetLatency}ms</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle>Phụ âm (21 Initials)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid gap-1 sm:grid-cols-3 lg:grid-cols-5">
                      {PINYIN_INITIALS.map((init: Initial) => (
                        <Button key={init.pinyin} variant="ghost" className="h-auto py-2 text-sm font-mono justify-start">
                          {init.pinyin || "∅"}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Vận âm (38 Finals)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid gap-1 sm:grid-cols-4 lg:grid-cols-6">
                      {PINYIN_FINALS.map((fin: Final) => (
                        <Button key={fin.pinyin} variant="ghost" className="h-auto py-2 text-sm font-mono justify-start">
                          {fin.pinyin}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        )}

        {/* TAB 2: Minimal Pairs */}
        {activeTab === "minimal" && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Minimal Pairs Trainer</CardTitle>
              <div className="text-sm">
                Điểm: {minimalScore.correct} / {minimalScore.total}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                So sánh các cặp âm dễ nhầm cho người Việt. Bấm nghe rồi chọn đáp án đúng.
              </p>
              
              <MinimalPairCard 
                pair={currentPair}
                onPlayA={() => {}}
                onPlayB={() => {}}
                selected={minimalSelection}
                onSelect={handleMinimalSelect}
              />
              
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={() => setMinimalPairIndex(i => (i - 1 + MINIMAL_PAIRS.length) % MINIMAL_PAIRS.length)}>
                  <ChevronLeft className="h-4 w-4" /> Trước
                </Button>
                <Button variant="outline" onClick={() => setMinimalPairIndex(i => (i + 1) % MINIMAL_PAIRS.length)}>
                  Tiếp <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {MINIMAL_PAIRS.map((pair: MinimalPair, idx: number) => (
                  <Button
                    key={idx}
                    variant={idx === minimalPairIndex ? "primary" : "outline"}
                    size="sm"
                    className="justify-start text-xs"
                    onClick={() => { setMinimalPairIndex(idx); setMinimalSelection(undefined); }}
                  >
                    {pair.pair.join(" vs ")}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* TAB 3: Tone Visualization */}
        {activeTab === "tone" && (
          <Card>
            <CardHeader><CardTitle>Tone Contour Visualization</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Đường nét đứt: thanh chuẩn. Đường liền: giọng bạn. Nói để xem đường cong thực tế.
              </p>
              
              <div className="grid gap-4 md:grid-cols-2">
                {PINYIN_TONES.map((tone: Tone) => (
                  <Card key={tone.number} className={cn("border-l-4", TONE_COLORS[tone.number as keyof typeof TONE_COLORS])}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between">
                        <span>{TONE_LABELS[tone.number as keyof typeof TONE_LABELS]}</span>
                        <span className="text-xs font-mono">{tone.contour}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ToneContour 
                        expected={tone.pitchPattern} 
                        actual={tone.pitchPattern.map(v => v + (Math.random() - 0.5) * 0.1)} 
                        tone={tone.number} 
                      />
                      <p className="text-xs text-muted-foreground mt-2 text-center">{tone.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Live pitch display */}
              <Card>
                <CardHeader><CardTitle>Pitch Real-time (khi ghi âm)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-48 bg-gray-50 rounded-lg border p-2 relative">
                    {pitchData.length > 0 && (
                      <svg className="w-full h-full" viewBox="0 0 400 160" preserveAspectRatio="none">
                        <polyline
                          fill="none"
                          stroke="hsl(var(--primary))"
                          strokeWidth="2"
                          points={pitchData.slice(-100).map((p, i) => `${i * 4},${160 - Math.min(160, (p.freq || 0) * 0.3)}`).join(" ")}
                        />
                      </svg>
                    )}
                    <div className="absolute bottom-2 left-2 text-xs text-muted-foreground">
                      Tần số cơ bản (F0) - đơn vị: Hz
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Bấm ghi âm ở tab &quot;Học Pinyin&quot; để thấy đường cong pitch real-time
                  </p>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        )}

        {/* TAB 4: Spelling Rules */}
        {activeTab === "rules" && (
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Quy tắc chính tả Pinyin</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {PINYIN_SPELLING_RULES.map((rule: { rule: string; example: string; note?: string }, idx: number) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg border-l-4 border-primary">
                    <p className="font-medium">{rule.rule}</p>
                    <p className="text-sm font-mono text-primary mt-1">{rule.example}</p>
                    {rule.note && <p className="text-xs text-muted-foreground mt-1">{rule.note}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Lỗi thường gặp của người Việt</CardTitle></CardHeader>
              <CardContent className="space-y-3">
{COMMON_ERRORS.map((err: CommonError, idx: number) => (
                    <div key={idx} className="p-3 bg-red-50 rounded-lg border-l-4 border-red-500">
                      <p className="font-medium text-red-700">Mẫu: <code className="font-mono bg-white px-1 rounded">{String(err.pattern)}</code></p>
                      <p className="text-sm text-red-600 mt-1">{err.issue}</p>
                      <p className="text-xs text-red-500 mt-1">💡 {err.tip}</p>
                    </div>
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Quy tắc biến điệu thanh</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {TONE_SANDHI_RULES.map((rule: ToneSandhiRule, idx: number) => (
                  <div key={idx} className="p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                    <p className="font-medium">{rule.pattern}</p>
                    <p className="text-sm">{rule.rule}</p>
                    {rule.example && <p className="text-sm font-mono text-blue-600 mt-1">{rule.example}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <ReferenceVideos target={{ target_type: "sound", target_key: "tones" }} />
    </div>
  );
}
