"use client";

/**
 * ECHOFY — the music home page. Streams from YouTube Music through the
 * site's own key-free InnerTube routes. Playback itself runs through the
 * global EchofyPlayerProvider, so music keeps playing site-wide even after
 * navigating away (the floating mini-player takes over).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Heart,
  History,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import type {
  EchofyBrowseResult,
  EchofyCollection,
  EchofySearchResults,
  EchofyShelf,
  EchofyTrack,
} from "@/lib/echofy/types";
import { useEchofyPlayer } from "./EchofyPlayerProvider";

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "Something went wrong. Please try again.");
  }
  return (await res.json()) as T;
}

type View =
  | { type: "home" }
  | { type: "search" }
  | { type: "collection"; data: EchofyBrowseResult };

/* ── small pieces ───────────────────────────────────────────────── */

function ShelfRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
        {title}
      </h2>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
        {children}
      </div>
    </section>
  );
}

function TrackCard({
  track,
  onPlay,
  playing,
}: {
  track: EchofyTrack;
  onPlay: () => void;
  playing: boolean;
}) {
  return (
    <button
      onClick={onPlay}
      className="group w-36 shrink-0 overflow-hidden rounded-xl border border-brdr bg-card text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.12)] sm:w-40"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-cream">
        {track.thumbnail ? (
          <img src={track.thumbnail} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sage">
            <Music2 size={28} />
          </div>
        )}
        <span className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-sage text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
          {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
        </span>
      </div>
      <div className="p-2.5">
        <p className="truncate text-[13px] font-bold text-charcoal" title={track.title}>
          {track.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-text-s">{track.artist}</p>
      </div>
    </button>
  );
}

function CollectionCard({
  item,
  onOpen,
}: {
  item: EchofyCollection;
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      className="group w-36 shrink-0 overflow-hidden rounded-xl border border-brdr bg-card text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.12)] sm:w-40"
    >
      <div className="aspect-square w-full overflow-hidden bg-cream">
        {item.thumbnail ? (
          <img src={item.thumbnail} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sage">
            <ListMusic size={28} />
          </div>
        )}
      </div>
      <div className="p-2.5">
        <p className="truncate text-[13px] font-bold text-charcoal" title={item.title}>
          {item.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] capitalize text-text-s">
          {item.kind} · {item.subtitle || "YouTube Music"}
        </p>
      </div>
    </button>
  );
}

function TrackRow({
  track,
  position,
  onPlay,
  playing,
}: {
  track: EchofyTrack;
  position?: number;
  onPlay: () => void;
  playing: boolean;
}) {
  const { isLiked, toggleLike } = useEchofyPlayer();
  const liked = isLiked(track.videoId);
  return (
    <div
      className={`group flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
        playing ? "border-sage bg-cream" : "border-transparent hover:border-brdr hover:bg-cream"
      }`}
    >
      <button
        onClick={onPlay}
        aria-label={`Play ${track.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        {position !== undefined && (
          <span className="w-5 shrink-0 text-center text-xs tabular-nums text-text-s">
            {playing ? <Pause size={13} className="ml-1" /> : position}
          </span>
        )}
        <img
          src={track.thumbnail}
          alt=""
          className="h-10 w-10 shrink-0 rounded-md object-cover"
          loading="lazy"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-charcoal">
            {track.title}
          </span>
          <span className="block truncate text-[11px] text-text-s">
            {track.artist}
            {track.album ? ` · ${track.album}` : ""}
          </span>
        </span>
      </button>
      <button
        onClick={() => toggleLike(track)}
        aria-label={liked ? "Unlike" : "Like"}
        className={`shrink-0 rounded-full p-1.5 transition-colors hover:bg-surf2 ${
          liked ? "text-saffron" : "text-disabled"
        }`}
      >
        <Heart size={15} fill={liked ? "currentColor" : "none"} />
      </button>
      {track.duration && (
        <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-text-s">
          {track.duration}
        </span>
      )}
    </div>
  );
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-text-s">
      <Loader2 size={18} className="animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-brdr bg-card p-6 text-center">
      <p className="text-sm font-semibold text-charcoal">{message}</p>
      <button onClick={onRetry} className="btn-secondary mt-4">
        Try again
      </button>
    </div>
  );
}

function EmptyCard({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-dashed border-brdr bg-card p-6 text-center">
      <Music2 size={22} className="mx-auto text-sage" />
      <p className="mt-2 text-sm text-text-s">{message}</p>
    </div>
  );
}

/* ── main app ───────────────────────────────────────────────────── */

export default function EchofyApp() {
  const player = useEchofyPlayer();
  const [view, setView] = useState<View>({ type: "home" });
  const [query, setQuery] = useState("");
  const [shelves, setShelves] = useState<EchofyShelf[] | null>(null);
  const [results, setResults] = useState<EchofySearchResults | null>(null);
  const [collection, setCollection] = useState<EchofyBrowseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQueue, setShowQueue] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);
  const requestId = useRef(0);

  /* home feed */
  const loadHome = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setShelves(null);
    try {
      const data = await postJson<{ shelves: EchofyShelf[] }>("/api/echofy/home", {});
      if (id === requestId.current) setShelves(data.shelves);
    } catch (err) {
      if (id === requestId.current) setError((err as Error).message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view.type === "home") void loadHome();
  }, [view.type, loadHome]);

  /* search (debounced) */
  useEffect(() => {
    if (view.type !== "search") return;
    const q = query.trim();
    if (!q) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const data = await postJson<EchofySearchResults>("/api/echofy/search", { query: q });
        if (id === requestId.current) setResults(data);
      } catch (err) {
        if (id === requestId.current) {
          setError((err as Error).message);
          setResults(null);
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [query, view.type, searchNonce]);

  /* open an album / playlist */
  const openCollection = useCallback(async (item: EchofyCollection) => {
    if (!item.browseId || item.kind === "artist") return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setCollection(null);
    setView({ type: "collection", data: { title: item.title, subtitle: item.subtitle, thumbnail: item.thumbnail, kind: item.kind, tracks: [] } });
    try {
      const data = await postJson<EchofyBrowseResult>("/api/echofy/browse", {
        browseId: item.browseId,
      });
      if (id === requestId.current) {
        setCollection(data);
        setView({ type: "collection", data });
      }
    } catch (err) {
      if (id === requestId.current) {
        setError((err as Error).message);
        setView({ type: "home" });
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  const playShelf = (tracks: EchofyTrack[], start: number) => {
    if (tracks[start]) player.playTrack(tracks[start], tracks);
  };

  const playCollection = (data: EchofyBrowseResult) => {
    if (data.tracks.length) player.playTrack(data.tracks[0], data.tracks);
  };

  /* queue from the autoplay radio */
  const loadRadio = useCallback(async () => {
    if (!player.current) return;
    try {
      const data = await postJson<{ queue: EchofyTrack[] }>("/api/echofy/browse", {
        videoId: player.current.videoId,
      });
      if (data.queue.length) {
        // replace the tail after the current track
        const rest = data.queue.filter((t) => t.videoId !== player.current?.videoId);
        player.playTrack(player.current, [player.current, ...rest]);
      }
    } catch {
      /* best effort */
    }
  }, [player]);

  const inShelf = (tracks: EchofyTrack[]) =>
    player.current ? tracks.some((t) => t.videoId === player.current?.videoId) : false;

  const hasPlayer = !!player.current;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-44 pt-8 sm:px-6">
      {/* header */}
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-hl-sage text-charcoal">
            <Music2 size={22} />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-charcoal">ECHOFY</h1>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
              VIDYA · Audio Intelligence
            </p>
          </div>
        </div>

        {view.type === "collection" ? (
          <button
            onClick={() => setView({ type: "home" })}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal hover:text-sage"
          >
            <ChevronLeft size={16} /> Back to home
          </button>
        ) : (
          <div className="relative mt-4">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-s" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (view.type !== "search") setView({ type: "search" });
              }}
              onFocus={() => view.type === "home" && setView({ type: "search" })}
              onKeyDown={(e) => e.key === "Escape" && (setQuery(""), setView({ type: "home" }))}
              placeholder="Search songs, artists, albums…"
              aria-label="Search YouTube Music"
              className="h-11 w-full rounded-full border border-brdr bg-card pl-10 pr-10 text-sm text-charcoal placeholder:text-disabled focus:border-sage focus:outline-none"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery("");
                  setView({ type: "home" });
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-lg leading-none text-text-s hover:bg-surf2"
              >
                ×
              </button>
            )}
          </div>
        )}
      </header>

      {error && (
        <div className="mb-6">
          <ErrorCard
            message={error}
            onRetry={() =>
              view.type === "search" ? setSearchNonce((n) => n + 1) : void loadHome()
            }
          />
        </div>
      )}

      {/* HOME */}
      {view.type === "home" && (
        <div className="space-y-8">
          {loading && <Spinner label="Tuning in…" />}

          {!loading && shelves && shelves.length === 0 && (
            <EmptyCard message="YouTube Music returned nothing — try again in a moment." />
          )}

          {!loading &&
            shelves?.map((shelf) => (
              <ShelfRow key={shelf.title + shelf.tracks[0]?.videoId} title={shelf.title}>
                {shelf.tracks.map((track) => (
                  <TrackCard
                    key={track.videoId}
                    track={track}
                    playing={player.current?.videoId === track.videoId && player.isPlaying}
                    onPlay={() => playShelf(shelf.tracks, shelf.tracks.indexOf(track))}
                  />
                ))}
                {shelf.collections.map((item) => (
                  <CollectionCard
                    key={item.browseId ?? item.playlistId ?? item.title}
                    item={item}
                    onOpen={() => void openCollection(item)}
                  />
                ))}
              </ShelfRow>
            ))}

          {/* personal shelves — kept on-device */}
          {player.liked.length > 0 && (
            <ShelfRow title="Liked">
              {player.liked.map((track) => (
                <TrackCard
                  key={track.videoId}
                  track={track}
                  playing={player.current?.videoId === track.videoId && player.isPlaying}
                  onPlay={() => playShelf(player.liked, player.liked.indexOf(track))}
                />
              ))}
            </ShelfRow>
          )}
          {player.history.length > 0 && (
            <ShelfRow title="Recently played">
              {player.history.map((track) => (
                <TrackCard
                  key={track.videoId}
                  track={track}
                  playing={player.current?.videoId === track.videoId && player.isPlaying}
                  onPlay={() => playShelf(player.history, player.history.indexOf(track))}
                />
              ))}
            </ShelfRow>
          )}
        </div>
      )}

      {/* SEARCH */}
      {view.type === "search" && (
        <div className="space-y-8">
          {!query.trim() && (
            <EmptyCard message="Type something above — Echofy searches YouTube Music live." />
          )}
          {loading && query.trim() && <Spinner label="Searching…" />}
          {!loading && results && (
            <>
              {results.tracks.length > 0 && (
                <section>
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">Songs &amp; videos</h2>
                  <div className="space-y-1">
                    {results.tracks.slice(0, 25).map((track, i) => (
                      <TrackRow
                        key={track.videoId}
                        track={track}
                        position={i + 1}
                        playing={player.current?.videoId === track.videoId}
                        onPlay={() => playShelf(results.tracks, i)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {results.albums.length > 0 && (
                <ShelfRow title="Albums & singles">
                  {results.albums.map((item) => (
                    <CollectionCard
                      key={item.browseId ?? item.title}
                      item={item}
                      onOpen={() => void openCollection(item)}
                    />
                  ))}
                </ShelfRow>
              )}
              {results.artists.length > 0 && (
                <ShelfRow title="Artists">
                  {results.artists.map((item) => (
                    <CollectionCard
                      key={item.browseId ?? item.title}
                      item={item}
                      onOpen={() => void openCollection(item)}
                    />
                  ))}
                </ShelfRow>
              )}
              {results.playlists.length > 0 && (
                <ShelfRow title="Playlists">
                  {results.playlists.map((item) => (
                    <CollectionCard
                      key={item.browseId ?? item.title}
                      item={item}
                      onOpen={() => void openCollection(item)}
                    />
                  ))}
                </ShelfRow>
              )}
              {!results.tracks.length &&
                !results.albums.length &&
                !results.artists.length &&
                !results.playlists.length && (
                  <EmptyCard message="Nothing found — try different words." />
                )}
            </>
          )}
        </div>
      )}

      {/* COLLECTION (album / playlist) */}
      {view.type === "collection" && (
        <div className="space-y-6">
          {loading && !collection && <Spinner label="Opening…" />}
          {collection && (
            <>
              <div className="flex items-end gap-4">
                {collection.thumbnail && (
                  <img
                    src={collection.thumbnail}
                    alt=""
                    className="h-28 w-28 rounded-xl object-cover shadow sm:h-36 sm:w-36"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage">
                    {collection.kind}
                  </p>
                  <h2 className="truncate text-xl font-bold text-charcoal sm:text-2xl">
                    {collection.title}
                  </h2>
                  <p className="truncate text-[13px] text-text-s">
                    {collection.subtitle || "YouTube Music"}
                    {collection.tracks.length ? ` · ${collection.tracks.length} tracks` : ""}
                  </p>
                  {collection.tracks.length > 0 && (
                    <button onClick={() => playCollection(collection)} className="btn-primary mt-3">
                      <Play size={15} className="mr-1.5" /> Play all
                    </button>
                  )}
                </div>
              </div>
              {collection.tracks.length > 0 ? (
                <div className="space-y-1">
                  {collection.tracks.map((track, i) => (
                    <TrackRow
                      key={track.videoId}
                      track={track}
                      position={i + 1}
                      playing={player.current?.videoId === track.videoId}
                      onPlay={() => playShelf(collection.tracks, i)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyCard message="No playable tracks found in this collection." />
              )}
            </>
          )}
        </div>
      )}

      {/* FULL PLAYER BAR — pinned at the bottom of the Echofy page */}
      {hasPlayer && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-brdr bg-card/95 backdrop-blur md:pl-[200px] lg:pl-[220px]">
          {player.lastError && (
            <p className="bg-err-bg px-4 py-1 text-center text-[11px] font-semibold" style={{ color: "var(--err-text)" }}>
              {player.lastError}
            </p>
          )}
          {showQueue && (
            <div className="max-h-56 overflow-y-auto border-b border-brdr px-4 py-2">
              <div className="mb-1 flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-s">
                  Up next
                </p>
                <button
                  onClick={() => void loadRadio()}
                  className="rounded-full border border-brdr px-2.5 py-1 text-[11px] font-semibold text-charcoal hover:bg-surf2"
                >
                  Start radio
                </button>
              </div>
              {player.queue.map((track, i) => (
                <TrackRow
                  key={track.videoId + i}
                  track={track}
                  position={i + 1}
                  playing={player.queue[player.index]?.videoId === track.videoId && player.index === i}
                  onPlay={() => player.playTrack(track, player.queue)}
                />
              ))}
            </div>
          )}
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <img
              src={player.current?.thumbnail}
              alt=""
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-charcoal">{player.current?.title}</p>
              <p className="truncate text-xs text-text-s">{player.current?.artist}</p>
            </div>

            <div className="hidden flex-1 items-center gap-2 sm:flex">
              <span className="w-9 text-right text-[10px] tabular-nums text-text-s">{fmt(player.position)}</span>
              <input
                type="range"
                min={0}
                max={Math.floor(player.duration) || 0}
                value={Math.floor(player.position)}
                onChange={(e) => player.seek(Number(e.target.value))}
                aria-label="Seek"
                className="h-1.5 w-full cursor-pointer accent-[var(--sage)]"
              />
              <span className="w-9 text-[10px] tabular-nums text-text-s">{fmt(player.duration)}</span>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                onClick={() => player.setShuffle(!player.shuffle)}
                aria-label="Shuffle"
                className={`rounded-full p-2 transition-colors hover:bg-surf2 ${player.shuffle ? "text-sage" : "text-charcoal"}`}
              >
                <Shuffle size={16} />
              </button>
              <button onClick={player.prev} aria-label="Previous" className="rounded-full p-2 text-charcoal hover:bg-surf2">
                <SkipBack size={18} />
              </button>
              <button
                onClick={player.toggle}
                aria-label={player.isPlaying ? "Pause" : "Play"}
                className="mx-1 rounded-full bg-sage p-3 text-white transition-colors hover:bg-sage-dk"
              >
                {player.isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
              </button>
              <button onClick={player.next} aria-label="Next" className="rounded-full p-2 text-charcoal hover:bg-surf2">
                <SkipForward size={18} />
              </button>
              <button
                onClick={player.cycleRepeat}
                aria-label={`Repeat: ${player.repeat}`}
                className={`rounded-full p-2 transition-colors hover:bg-surf2 ${player.repeat !== "off" ? "text-sage" : "text-charcoal"}`}
              >
                {player.repeat === "one" ? <Repeat1 size={16} /> : <Repeat size={16} />}
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              {player.current && (
                <button
                  onClick={() => player.toggleLike(player.current!)}
                  aria-label="Like"
                  className={`rounded-full p-2 hover:bg-surf2 ${
                    player.isLiked(player.current.videoId) ? "text-saffron" : "text-charcoal"
                  }`}
                >
                  <Heart size={16} fill={player.isLiked(player.current.videoId) ? "currentColor" : "none"} />
                </button>
              )}
              <button
                onClick={() => setShowQueue((v) => !v)}
                aria-label="Queue"
                className={`rounded-full p-2 hover:bg-surf2 ${showQueue ? "text-sage" : "text-charcoal"}`}
              >
                <ListMusic size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
