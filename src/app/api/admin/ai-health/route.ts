import { NextResponse } from "next/server";
import { aiRouter } from "@/lib/ai/router";

export async function GET() {
  try {
    const health = aiRouter.getHealth();
    const cacheStats = aiRouter.getCacheStats();

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      providers: health,
      cache: cacheStats,
      overallHealthy: health.some(p => p.isHealthy),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}