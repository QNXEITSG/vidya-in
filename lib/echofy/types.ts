/**
 * Echofy — shared types for the web music player.
 * Client-safe (no server-only imports here).
 */

/** A playable track (song or video) resolved from YouTube Music. */
export type EchofyTrack = {
  videoId: string;
  title: string;
  artist: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  playlistId?: string;
  thumbnail: string;
  /** e.g. "3:45" — display only */
  duration?: string;
  kind: "song" | "video";
};

/** A non-track entity: album, single, playlist or artist. */
export type EchofyCollection = {
  /** browseId — "MPREb…" for albums, "VL…" for playlists, "UC…" for artists */
  browseId?: string;
  /** auto-watch playlist id — play the collection as a radio */
  playlistId?: string;
  title: string;
  subtitle: string;
  thumbnail: string;
  kind: "album" | "single" | "playlist" | "artist";
};

/** A horizontal section of the home feed. */
export type EchofyShelf = {
  title: string;
  tracks: EchofyTrack[];
  collections: EchofyCollection[];
};

export type EchofySearchResults = {
  tracks: EchofyTrack[];
  albums: EchofyCollection[];
  artists: EchofyCollection[];
  playlists: EchofyCollection[];
};

export type EchofyBrowseResult = {
  title: string;
  subtitle: string;
  thumbnail: string;
  kind: EchofyCollection["kind"];
  tracks: EchofyTrack[];
};
