"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, AlertCircle, CheckCircle, XCircle, Zap, Database, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProviderHealth {
  name: string;
  enabled: boolean;
  state: {
    state: "closed" | "open" | "half-open";
    failures: number;
    successes: number;
    lastFailure: number;
    nextAttempt: number;
  };
  quotaUsage: {
    requests: number;
    tokens: number;
    audioSeconds: number;
    date: string;
  };
  quotaPercent: {
    requests?: number;
    tokens?: number;
    audioSeconds?: number;
  };
  remaining: {
    requests?: number;
    tokens?: number;
    audioSeconds?: number;
  };
  isHealthy: boolean;
}

interface AiHealthResponse {
  timestamp: string;
  providers: ProviderHealth[];
  cache: {
    size: number;
    maxEntries: number;
    hitRate: number;
  };
  overallHealthy: boolean;
}

export default function AiHealthPage() {
  const [health, setHealth] = useState<AiHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState<string | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ai-health");
      const data = await res.json();
      setHealth(data);
    } catch (error) {
      console.error("Failed to fetch AI health:", error);
    } finally {
      setLoading(false);
    }
  };

  const testProvider = async (providerName: string) => {
    setTesting(providerName);
    try {
      const res = await fetch(`/api/admin/ai-health/test/${providerName}`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        await fetchHealth();
      }
    } catch (error) {
      console.error("Test failed:", error);
    } finally {
      setTesting(null);
    }
  };

  const resetProvider = async (providerName: string) => {
    try {
      await fetch(`/api/admin/ai-health/reset/${providerName}`, { method: "POST" });
      await fetchHealth();
    } catch (error) {
      console.error("Reset failed:", error);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStateColor = (state: string) => {
    switch (state) {
      case "closed": return "text-green-600 bg-green-100";
      case "half-open": return "text-yellow-600 bg-yellow-100";
      case "open": return "text-red-600 bg-red-100";
      default: return "text-gray-600 bg-gray-100";
    }
  };

  const getStateIcon = (state: string) => {
    switch (state) {
      case "closed": return <CheckCircle className="h-4 w-4" />;
      case "half-open": return <Clock className="h-4 w-4" />;
      case "open": return <XCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading && !health) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">AI Health Dashboard</h1>
          <p className="text-muted-foreground">Theo dõi trạng thái AI provider, quota, circuit breaker & cache</p>
        </div>
        <Button onClick={fetchHealth} disabled={loading}>
          <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
          Làm mới
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Tổng quan
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-muted-foreground">Trạng thái tổng thể</p>
            <p className="text-2xl font-bold text-green-600">{health?.overallHealthy ? "Khỏe" : "Đã suy giảm"}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-muted-foreground">Providers hoạt động</p>
            <p className="text-2xl font-bold text-blue-600">
              {health?.providers.filter(p => p.isHealthy).length} / {health?.providers.length}
            </p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <p className="text-sm text-muted-foreground">Cache hit rate</p>
            <p className="text-2xl font-bold text-purple-600">
              {((health?.cache.hitRate ?? 0) * 100).toFixed(1)}%
            </p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <p className="text-sm text-muted-foreground">Cache size</p>
            <p className="text-2xl font-bold text-orange-600">
              {health?.cache.size} / {health?.cache.maxEntries}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {health?.providers.map(provider => (
          <Card key={provider.name} className={cn(!provider.isHealthy && "border-red-200")}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg", provider.isHealthy ? "bg-green-100" : "bg-red-100")}>
                  <Zap className={cn("h-5 w-5", provider.isHealthy ? "text-green-600" : "text-red-600")} />
                </div>
                <div>
                  <h3 className="font-semibold capitalize">{provider.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {provider.enabled ? "Đã bật" : "Đã tắt"} • Circuit:{" "}
                    <span className={cn("px-2 py-0.5 rounded text-xs font-medium", getStateColor(provider.state.state))}>
                      {getStateIcon(provider.state.state)}
                      {provider.state.state}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => testProvider(provider.name)} disabled={testing === provider.name}>
                  {testing === provider.name ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin mr-1" /> Đang test...
                    </>
                  ) : (
                    "Test"
                  )}
                </Button>
                <Button variant="outline" size="sm" onClick={() => resetProvider(provider.name)}>
                  <RefreshCw className="h-4 w-4 mr-1" /> Reset
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">Quota Usage</p>
                  <div className="space-y-2 mt-2">
                    {provider.quotaPercent.requests !== undefined && (
                      <div>
                        <div className="flex justify-between text-sm">
                          <span>Requests</span>
                          <span>{provider.quotaUsage.requests} / {provider.quotaUsage.requests + (provider.remaining.requests || 0)} ({provider.quotaPercent.requests}%)</span>
                        </div>
                        <Progress value={provider.quotaPercent.requests} className="h-2" />
                      </div>
                    )}
                    {provider.quotaPercent.tokens !== undefined && (
                      <div>
                        <div className="flex justify-between text-sm">
                          <span>Tokens</span>
                          <span>{provider.quotaPercent.tokens}%</span>
                        </div>
                        <Progress value={provider.quotaPercent.tokens} className="h-2" />
                      </div>
                    )}
                    {provider.quotaPercent.audioSeconds !== undefined && (
                      <div>
                        <div className="flex justify-between text-sm">
                          <span>Audio (giây)</span>
                          <span>{provider.quotaPercent.audioSeconds}%</span>
                        </div>
                        <Progress value={provider.quotaPercent.audioSeconds} className="h-2" />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Circuit Breaker</p>
                  <div className="space-y-2 mt-2 text-sm">
                    <div className="flex justify-between">
                      <span>Failures</span>
                      <span className="font-medium">{provider.state.failures}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Successes (half-open)</span>
                      <span className="font-medium">{provider.state.successes}</span>
                    </div>
                    {provider.state.state === "open" && (
                      <div className="flex justify-between text-red-600">
                        <span>Mở lại lúc</span>
                        <span className="font-medium">{new Date(provider.state.nextAttempt).toLocaleTimeString()}</span>
                      </div>
                    )}
                    {provider.state.lastFailure && (
                      <div className="flex justify-between">
                        <span>Lỗi cuối</span>
                        <span className="font-medium">{new Date(provider.state.lastFailure).toLocaleTimeString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Remaining</p>
                  <div className="space-y-2 mt-2 text-sm">
                    {provider.remaining.requests !== undefined && (
                      <div className="flex justify-between">
                        <span>Requests</span>
                        <span className="font-medium">{provider.remaining.requests}</span>
                      </div>
                    )}
                    {provider.remaining.tokens !== undefined && (
                      <div className="flex justify-between">
                        <span>Tokens</span>
                        <span className="font-medium">{provider.remaining.tokens.toLocaleString()}</span>
                      </div>
                    )}
                    {provider.remaining.audioSeconds !== undefined && (
                      <div className="flex justify-between">
                        <span>Audio (giây)</span>
                        <span className="font-medium">{provider.remaining.audioSeconds}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Cache Statistics
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-3xl font-bold text-primary">{health?.cache.size}</p>
            <p className="text-sm text-muted-foreground">Entries / {health?.cache.maxEntries}</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-3xl font-bold text-primary">{((health?.cache.hitRate ?? 0) * 100).toFixed(1)}%</p>
            <p className="text-sm text-muted-foreground">Hit Rate</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <Button variant="outline" onClick={() => fetchHealth()}>
              <RefreshCw className="h-4 w-4 mr-1" /> Làm mới cache stats
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}