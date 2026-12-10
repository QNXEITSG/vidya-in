import { NextResponse } from "next/server";
import { getGiniBackendStatus } from "@/lib/llm";

export const dynamic = "force-dynamic";

export async function GET() {
  let giniStatus: {
    status: string;
    backend: string;
    localDocsCount: number;
  } = {
    status: "offline",
    backend: "none",
    localDocsCount: 0,
  };

  try {
    const probed = await getGiniBackendStatus();
    giniStatus = {
      status: probed.status,
      backend: probed.backend,
      localDocsCount: probed.localDocsCount,
    };
  } catch {
    // Keep health endpoint non-failing even if optional local GINI backend is unreachable.
  }

  return NextResponse.json(
    {
      ok: true,
      service: "vidya-frontend",
      version: "1.0.0",
      release: process.env.NEXT_PUBLIC_BUILD_SHA || "local",
      timestamp: new Date().toISOString(),
      gini: giniStatus,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
