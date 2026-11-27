"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Key, Eye, EyeOff, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BYOKProps {
  onSave?: (provider: string, key: string) => Promise<void>;
  onTest?: (provider: string, key: string) => Promise<boolean>;
  providers?: string[];
  defaultProvider?: string;
}

export function BYOKManager({
  onSave,
  onTest,
  providers = ["gemini", "groq", "openrouter"],
  defaultProvider = "gemini",
}: BYOKProps) {
  const [activeProvider, setActiveProvider] = useState(defaultProvider);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, { type: "success" | "error"; text: string } | undefined>>({});

  const handleSave = async (provider: string) => {
    const key = keys[provider];
    if (!key.trim()) return;

    setSaving(provider);
    setMessages(prev => ({ ...prev, [provider]: undefined }));

    try {
      await onSave?.(provider, key);
      setMessages(prev => ({ ...prev, [provider]: { type: "success", text: "Đã lưu khóa API" } }));
    } catch (error) {
      setMessages(prev => ({ ...prev, [provider]: { type: "error", text: error instanceof Error ? error.message : "Lưu thất bại" } }));
    } finally {
      setSaving(null);
    }
  };

  const handleTest = async (provider: string) => {
    const key = keys[provider];
    if (!key.trim()) return;

    setTesting(provider);
    setMessages(prev => ({ ...prev, [provider]: undefined }));

    try {
      const success = await onTest?.(provider, key) ?? false;
      if (success) {
        setMessages(prev => ({ ...prev, [provider]: { type: "success", text: "Khóa API hợp lệ" } }));
      } else {
        setMessages(prev => ({ ...prev, [provider]: { type: "error", text: "Khóa API không hợp lệ" } }));
      }
    } catch (error) {
      setMessages(prev => ({ ...prev, [provider]: { type: "error", text: error instanceof Error ? error.message : "Test thất bại" } }));
    } finally {
      setTesting(null);
    }
  };

  const toggleShow = (provider: string) => {
    setShowKey(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          Bring Your Own Key (BYOK)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Nhập khóa API riêng để ưu tiên quota của bạn. Khóa được mã hoá và chỉ lưu trên máy bạn (localStorage).
        </p>

        <Tabs value={activeProvider} onValueChange={setActiveProvider}>
          <TabsList className="grid w-full grid-cols-3">
            {providers.map(p => (
              <TabsTrigger key={p} value={p}>{p.toUpperCase()}</TabsTrigger>
            ))}
          </TabsList>

          {providers.map(provider => (
            <TabsContent key={provider} value={provider} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`api-key-${provider}`}>API Key</Label>
                <div className="relative">
                  <Input
                    id={`api-key-${provider}`}
                    type={showKey[provider] ? "text" : "password"}
                    value={keys[provider] || ""}
                    onChange={e => setKeys(prev => ({ ...prev, [provider]: e.target.value }))}
                    placeholder={`Nhập ${provider.toUpperCase()} API key`}
                    autoComplete="off"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => toggleShow(provider)}
                  >
                    {showKey[provider] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {messages[provider] && (
                  <p className={cn("text-sm", messages[provider].type === "success" ? "text-green-600" : "text-red-600")}>
                    {messages[provider].type === "success" ? (
                      <>
                        <CheckCircle className="h-4 w-4 inline mr-1" />
                        {messages[provider].text}
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 inline mr-1" />
                        {messages[provider].text}
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => handleSave(provider)}
                  disabled={saving === provider || !keys[provider]?.trim()}
                >
                  {saving === provider ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Đang lưu...
                    </>
                  ) : (
                    "Lưu khóa"
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleTest(provider)}
                  disabled={testing === provider || !keys[provider]?.trim()}
                >
                  {testing === provider ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Đang test...
                    </>
                  ) : (
                    "Test khóa"
                  )}
                </Button>
              </div>

              <div className="text-xs text-muted-foreground space-y-1">
                <p>• Khóa được lưu cục bộ trong trình duyệt (localStorage)</p>
                <p>• Không gửi lên server trừ khi bạn bật tùy chọn đồng bộ</p>
                <p>• Có thể xóa bất cứ lúc nào bằng cách để trống và bấm Lưu</p>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}