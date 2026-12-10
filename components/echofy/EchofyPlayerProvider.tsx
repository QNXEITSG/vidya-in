"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  type EchofyPlayerContextValue,
  EMPTY_ECHOFY_CONTEXT,
  PlayerContext,
  useEchofyPlayer,
} from "./EchofyPlayerContext";
import type { EchofyTrack } from "@/lib/echofy/types";

export {
  useEchofyPlayer,
  type JamConnectionState,
  type JamRole,
  type RepeatMode,
} from "./EchofyPlayerContext";

const EchofyEngineSync = dynamic(() => import("./EchofyEngineSync"), {
  ssr: false,
});

export default function EchofyPlayerProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [activated, setActivated] = useState(false);
  const [boundApi, setBoundApi] = useState<EchofyPlayerContextValue | null>(null);
  const pendingRef = useRef<Array<(engine: EchofyPlayerContextValue) => void>>([]);

  useEffect(() => {
    if (
      !activated &&
      (pathname.startsWith("/sangeet") || pathname.startsWith("/echofy"))
    ) {
      setActivated(true);
    }
  }, [activated, pathname]);

  useEffect(() => {
    if (!boundApi || pendingRef.current.length === 0) return;
    const queued = pendingRef.current.splice(0, pendingRef.current.length);
    for (const run of queued) {
      run(boundApi);
    }
  }, [boundApi]);

  const contextValue = useMemo<EchofyPlayerContextValue>(() => {
    if (boundApi) return boundApi;
    return {
      ...EMPTY_ECHOFY_CONTEXT,
      playTrack: (track: EchofyTrack, queue?: EchofyTrack[]) => {
        setActivated(true);
        pendingRef.current.push((engine) => engine.playTrack(track, queue));
      },
      startJam: async (hostName?: string) => {
        setActivated(true);
        return new Promise((resolve) => {
          pendingRef.current.push((engine) => {
            void engine.startJam(hostName).then(resolve);
          });
        });
      },
      joinJam: async (code: string, name?: string) => {
        setActivated(true);
        return new Promise((resolve) => {
          pendingRef.current.push((engine) => {
            void engine.joinJam(code, name).then(resolve);
          });
        });
      },
    };
  }, [boundApi]);

  return (
    <PlayerContext.Provider value={contextValue}>
      {children}
      {activated && <EchofyEngineSync onBind={setBoundApi} />}
    </PlayerContext.Provider>
  );
}
