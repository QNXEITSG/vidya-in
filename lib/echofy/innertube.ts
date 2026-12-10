/**
 * Echofy — server-only YouTube Music InnerTube client.
 *
 * Talks to the same unofficial InnerTube API the Echofy Android app uses
 * (WEB_REMIX client), so no API keys are needed anywhere. Every call goes
 * through the server-side API routes in app/api/echofy/* — never ship this
 * module into client code.
 */

import type {
  EchofyBrowseResult,
  EchofyCollection,
  EchofySearchResults,
  EchofyShelf,
  EchofyTrack,
} from "./types";

const INNERTUBE_KEY =
  process.env.YOUTUBE_INNERTUBE_KEY?.trim() ||
  "AIzaSyC9XL3ZjWddXya6X74dJoCTL-WEYFDNX30";
const BASE = "https://music.youtube.com/youtubei/v1";
const CLIENT = {
  clientName: "WEB_REMIX",
  clientVersion: "1.20240403.01.00",
  hl: "en",
  gl: "IN",
};

async function call(method: string, body: Record<string, unknown>): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(`${BASE}/${method}?key=${INNERTUBE_KEY}&prettyPrint=false`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // InnerTube expects a YouTube Music origin; a static value works server-side.
        Origin: "https://music.youtube.com",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      body: JSON.stringify({ context: { client: CLIENT }, ...body }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`InnerTube ${method} failed: ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/* ── parsing helpers ─────────────────────────────────────────────── */

const runs = (text: any): string =>
  text?.runs?.map((r: any) => r?.text ?? "").join("") ?? "";

/** Largest thumbnail variant from a musicThumbnailRenderer-shaped object. */
function thumb(of: any): string {
  const list =
    of?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ??
    of?.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails ??
    of?.thumbnail?.thumbnails ??
    [];
  const best = [...list].pop();
  return best?.url ?? "";
}

/** videoId behind a play endpoint, if this item is directly playable. */
function videoIdOf(renderer: any): string | undefined {
  return (
    renderer?.playlistItemData?.videoId ??
    renderer?.overlay?.musicItemThumbnailOverlayRenderer?.content
      ?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId ??
    renderer?.navigationEndpoint?.watchEndpoint?.videoId ??
    renderer?.buttons?.[0]?.buttonRenderer?.navigationEndpoint?.watchEndpoint?.videoId
  );
}

/** Parse a MusicResponsiveListItemRenderer into a track or collection. */
export function parseListItem(r: any): EchofyTrack | EchofyCollection | undefined {
  if (!r) return undefined;
  const flex: any[] = r?.flexColumns?.map((c: any) => c?.musicResponsiveListItemFlexColumnRenderer) ?? [];
  const title = runs(flex[0]?.text) || r?.title?.simpleText;
  if (!title) return undefined;

  const videoId = videoIdOf(r);
  const second = flex[1]?.text;
  const pageType: string =
    second?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseIdContextSupportedTypes ??
    second?.runs?.[0]?.navigationEndpoint?.watchEndpoint?.videoId ??
    "";
  const artistRun = second?.runs?.[0];
  const artistId: string | undefined =
    artistRun?.navigationEndpoint?.browseEndpoint?.browseId;
  const isArtist =
    artistRun?.navigationEndpoint?.browseEndpoint?.browseId?.startsWith("UC") &&
    flex.length === 2;
  const isVideo =
    !!second?.runs?.[0]?.navigationEndpoint?.watchEndpoint?.videoId &&
    !artistRun?.navigationEndpoint?.browseEndpoint;

  if (videoId && !isArtist) {
    // column 2 mixes a type label ("Song"), separators, the artist and the
    // duration — pick the artist and duration out by shape, not position
    const labelRe = /^(Song|Video|Single|EP|Album|Playlist)$/i;
    const sepRe = /^[•·|-]$/;
    const durationRe = /^\d+:\d\d(:\d\d)?$/;
    const noiseRe = /(\d+(\.\d+)?[KMB]?\s+(plays|views))|^\d+ songs$|^\d{4}$/i;

    const col2Runs: any[] = second?.runs ?? [];
    let artistText: string | undefined;
    for (const r of col2Runs) {
      if (r?.navigationEndpoint?.browseEndpoint?.browseId?.startsWith("UC")) {
        artistText = r.text;
        break;
      }
    }
    if (!artistText) {
      for (const r of col2Runs) {
        const t = (r?.text ?? "").trim();
        if (!t || sepRe.test(t) || labelRe.test(t) || durationRe.test(t) || noiseRe.test(t)) continue;
        artistText = t;
        break;
      }
    }

    let duration: string | undefined =
      runs(r?.fixedColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text) || undefined;
    if (!durationRe.test(duration ?? "")) {
      const lastColRuns: any[] = flex[flex.length - 1]?.text?.runs ?? [];
      duration = [...col2Runs, ...lastColRuns]
        .map((run: any) => run?.text)
        .find((t): t is string => !!t && durationRe.test(t));
    }

    const albumRun: any = flex[2]?.text?.runs?.[0];
    const albumText: string | undefined = albumRun?.text;
    const albumId = albumRun?.navigationEndpoint?.browseEndpoint?.browseId;
    const albumOk =
      albumId?.startsWith("MPREb") ||
      (!!albumText && !durationRe.test(albumText) && !noiseRe.test(albumText) && !labelRe.test(albumText));
    return {
      videoId,
      title,
      artist: artistText ?? "Unknown artist",
      artistId: artistId?.startsWith("UC") ? artistId : undefined,
      album: albumOk ? albumText : undefined,
      albumId: albumId?.startsWith("MPREb") ? albumId : undefined,
      playlistId: r?.playlistItemData?.playlistId,
      thumbnail: thumb(r),
      duration: durationRe.test(duration ?? "") ? duration : undefined,
      kind: isVideo ? "video" : "song",
    };
  }

  const browseId = r?.navigationEndpoint?.browseEndpoint?.browseId;
  if (!browseId) return undefined;
  const playlistId = r?.navigationEndpoint?.watchPlaylistEndpoint?.playlistId;
  const subtitle = runs(second);
  const kind: EchofyCollection["kind"] = browseId.startsWith("MPREb")
    ? flex.length >= 3
      ? "single"
      : "album"
    : browseId.startsWith("VL") || playlistId
      ? "playlist"
      : "artist";
  return {
    browseId,
    playlistId: playlistId ?? (browseId.startsWith("VL") ? browseId : undefined),
    title,
    subtitle,
    thumbnail: thumb(r),
    kind,
  };
}

/** Parse a MusicTwoRowItemRenderer (home carousels) into track or collection. */
export function parseTwoRowItem(r: any): EchofyTrack | EchofyCollection | undefined {
  if (!r) return undefined;
  const title = runs(r?.title) || r?.title?.simpleText;
  if (!title) return undefined;
  const subtitle = runs(r?.subtitle);
  const watch = r?.navigationEndpoint?.watchEndpoint;
  const watchPlaylist = r?.navigationEndpoint?.watchPlaylistEndpoint;
  const browse = r?.navigationEndpoint?.browseEndpoint?.browseId;

  if (watch?.videoId) {
    const isVideo = browse === undefined && !!watchPlaylist;
    return {
      videoId: watch.videoId,
      title,
      artist: subtitle || "YouTube Music",
      playlistId: watch.playlistId ?? watchPlaylist?.playlistId,
      thumbnail: thumb(r),
      kind: isVideo ? "video" : "song",
    };
  }
  if (browse) {
    const kind: EchofyCollection["kind"] = browse.startsWith("MPREb")
      ? subtitle.toLowerCase().includes("single")
        ? "single"
        : "album"
      : browse.startsWith("VL")
        ? "playlist"
        : "artist";
    return {
      browseId: browse,
      playlistId: watchPlaylist?.playlistId ?? (browse.startsWith("VL") ? browse : undefined),
      title,
      subtitle,
      thumbnail: thumb(r),
      kind,
    };
  }
  return undefined;
}

function defined<T>(value: T | undefined): value is T {
  return !!value;
}

function partition(items: (EchofyTrack | EchofyCollection | undefined)[]) {
  const tracks: EchofyTrack[] = [];
  const collections: EchofyCollection[] = [];
  for (const it of items) {
    if (!it) continue;
    if ("videoId" in it) tracks.push(it);
    else collections.push(it);
  }
  return { tracks, collections };
}

/* ── public API ──────────────────────────────────────────────────── */

/** Home feed: the shelves YouTube Music shows when you open the app. */
export async function fetchHome(): Promise<EchofyShelf[]> {
  const data = await call("browse", { browseId: "FEmusic_home" });
  const sections: any[] =
    data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content
      ?.sectionListRenderer?.contents ?? [];

  const shelves: EchofyShelf[] = [];
  for (const section of sections) {
    const carousel = section?.musicCarouselShelfRenderer;
    const shelf = section?.musicShelfRenderer;
    const title =
      runs(carousel?.header?.musicCarouselShelfBasicHeaderRenderer?.title) ||
      runs(shelf?.title) ||
      "";
    const rawItems = carousel?.contents ?? shelf?.contents ?? [];
    const parsed = rawItems
      .map((it: any) =>
        it?.musicTwoRowItemRenderer
          ? parseTwoRowItem(it.musicTwoRowItemRenderer)
          : it?.musicResponsiveListItemRenderer
            ? parseListItem(it.musicResponsiveListItemRenderer)
            : undefined,
      )
      .filter(defined);
    const { tracks, collections } = partition(parsed);
    if (tracks.length || collections.length) {
      shelves.push({ title: title || "For you", tracks, collections });
    }
  }
  return shelves;
}

/** Search YouTube Music; results grouped by type. */
export async function searchMusic(query: string): Promise<EchofySearchResults> {
  const data = await call("search", { query });
  const sections: any[] =
    data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content
      ?.sectionListRenderer?.contents ?? [];

  const results: EchofySearchResults = { tracks: [], albums: [], artists: [], playlists: [] };
  const pushItem = (item: EchofyTrack | EchofyCollection | undefined) => {
    if (!item) return;
    if ("videoId" in item) results.tracks.push(item);
    else if (item.kind === "album" || item.kind === "single") results.albums.push(item);
    else if (item.kind === "artist") results.artists.push(item);
    else results.playlists.push(item);
  };

  for (const section of sections) {
    // "Top result" card shelf
    if (section?.musicCardShelfRenderer) {
      for (const raw of section.musicCardShelfRenderer.contents ?? []) {
        if (raw?.musicResponsiveListItemRenderer) {
          pushItem(parseListItem(raw.musicResponsiveListItemRenderer));
        }
      }
      continue;
    }
    // ranked result list: one bare renderer per itemSectionRenderer
    for (const raw of section?.itemSectionRenderer?.contents ?? []) {
      if (raw?.musicResponsiveListItemRenderer) {
        pushItem(parseListItem(raw.musicResponsiveListItemRenderer));
      } else if (raw?.musicTwoRowItemRenderer) {
        pushItem(parseTwoRowItem(raw.musicTwoRowItemRenderer));
      }
    }
  }
  return results;
}

/** Album / playlist page: metadata + its tracks. */
export async function browseCollection(
  browseId: string,
): Promise<EchofyBrowseResult> {
  const data = await call("browse", { browseId });
  const header =
    data?.header?.musicDetailHeaderRenderer ??
    data?.header?.musicImmersiveHeaderRenderer ??
    data?.header?.musicEditablePlaylistDetailHeaderRenderer?.header?.musicDetailHeaderRenderer;
  const sections: any[] =
    data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content
      ?.sectionListRenderer?.contents ??
    data?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents?.sectionListRenderer
      ?.contents ??
    [];
  let tracks: EchofyTrack[] = [];
  for (const section of sections) {
    const shelf = section?.musicShelfRenderer ?? section?.musicPlaylistShelfRenderer;
    const rawItems = shelf?.contents ?? [];
    const parsed = rawItems
      .map((it: any) =>
        it?.musicResponsiveListItemRenderer
          ? parseListItem(it.musicResponsiveListItemRenderer)
          : undefined,
      )
      .filter((t: any): t is EchofyTrack => !!t && "videoId" in t);
    tracks = tracks.concat(parsed);
  }
  const kind: EchofyBrowseResult["kind"] = browseId.startsWith("MPREb")
    ? "album"
    : browseId.startsWith("VL")
      ? "playlist"
      : "artist";
  return {
    title: runs(header?.title) || "Collection",
    subtitle: runs(header?.subtitle),
    thumbnail: thumb(header?.thumbnail ?? header),
    kind,
    tracks,
  };
}

/** Autoplay queue for a track: what plays next (radio continuation). */
export async function fetchQueue(videoId: string): Promise<EchofyTrack[]> {
  const data = await call("next", { videoId, isAudioOnly: true });
  const tracks: EchofyTrack[] = [];

  const push = (r: any) => {
    const vid = r?.videoId ?? r?.navigationEndpoint?.watchEndpoint?.videoId;
    const title = runs(r?.title) || r?.title?.simpleText;
    if (!vid || !title) return;
    if (tracks.some((t) => t.videoId === vid)) return;
    tracks.push({
      videoId: vid,
      title,
      artist: runs(r?.shortBylineText) || "YouTube Music",
      thumbnail: thumb(r),
      duration: runs(r?.lengthText) || undefined,
      kind: "song",
    });
  };

  // WEB_REMIX shape: single-column watch-next with tabs → musicQueueRenderer
  const tabs: any[] =
    data?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer
      ?.watchNextTabbedResultsRenderer?.tabs ?? [];
  for (const tab of tabs) {
    const panel =
      tab?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer;
    for (const item of panel?.contents ?? []) {
      if (item?.playlistPanelVideoRenderer) push(item.playlistPanelVideoRenderer);
      // the automix block holds the "infinite radio" continuation
      const automix: any[] =
        item?.automixPreviewVideoRenderer?.content?.automixPlaylistVideoRenderer
          ?.contents ?? [];
      for (const a of automix) if (a?.playlistPanelVideoRenderer) push(a.playlistPanelVideoRenderer);
    }
  }

  // legacy two-column shape, kept as a fallback
  const playlist = data?.contents?.twoColumnWatchNextResults?.playlist?.playlist;
  for (const item of playlist?.contents ?? []) {
    if (item?.playlistPanelVideoRenderer) push(item.playlistPanelVideoRenderer);
  }

  // a bare "next" answer only holds the current song — ask for the radio
  if (tracks.length <= 1) {
    const radio = await call("next", {
      videoId,
      playlistId: `RDAMVM${videoId}`,
      isAudioOnly: true,
    });
    const radioTabs: any[] =
      radio?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer
        ?.watchNextTabbedResultsRenderer?.tabs ?? [];
    for (const tab of radioTabs) {
      const panel =
        tab?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer;
      for (const item of panel?.contents ?? []) {
        if (item?.playlistPanelVideoRenderer) push(item.playlistPanelVideoRenderer);
        const automix: any[] =
          item?.automixPreviewVideoRenderer?.content?.automixPlaylistVideoRenderer
            ?.contents ?? [];
        for (const a of automix) if (a?.playlistPanelVideoRenderer) push(a.playlistPanelVideoRenderer);
      }
    }
  }

  return tracks;
}
