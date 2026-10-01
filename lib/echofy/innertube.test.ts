import { describe, expect, it } from "vitest";
import { parseListItem, parseTwoRowItem } from "./innertube";

/**
 * Fixtures mirror the InnerTube renderer shapes YouTube Music actually
 * returns (trimmed to the fields the parser reads).
 */

const songRenderer = {
  flexColumns: [
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "Blinding Lights" }] },
      },
    },
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: {
          runs: [
            {
              text: "The Weeknd",
              navigationEndpoint: {
                browseEndpoint: { browseId: "UC0C-w0YjGpqDXGB8IHbIZjg" },
              },
            },
            { text: " • " },
            { text: "After Hours" },
          ],
        },
      },
    },
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: {
          runs: [
            {
              text: "After Hours",
              navigationEndpoint: {
                browseEndpoint: { browseId: "MPREb_3vJ9d3tUuFO" },
              },
            },
          ],
        },
      },
    },
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "3:20" }] },
      },
    },
  ],
  fixedColumns: [
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "3:20" }] },
      },
    },
  ],
  playlistItemData: { videoId: "4NRXx6U8ABQ" },
  thumbnail: {
    musicThumbnailRenderer: {
      thumbnail: {
        thumbnails: [
          { url: "small.jpg", width: 120 },
          { url: "big.jpg", width: 544 },
        ],
      },
    },
  },
};

const albumRenderer = {
  flexColumns: [
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "After Hours" }] },
      },
    },
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: {
          runs: [
            {
              text: "Album • The Weeknd",
              navigationEndpoint: {
                browseEndpoint: { browseId: "MPREb_3vJ9d3tUuFO" },
              },
            },
          ],
        },
      },
    },
  ],
  navigationEndpoint: { browseEndpoint: { browseId: "MPREb_3vJ9d3tUuFO" } },
  thumbnail: {
    musicThumbnailRenderer: {
      thumbnail: { thumbnails: [{ url: "album.jpg", width: 544 }] },
    },
  },
};

const playlistRenderer = {
  flexColumns: [
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "Chill Mix" }] },
      },
    },
    {
      musicResponsiveListItemFlexColumnRenderer: {
        text: { runs: [{ text: "Playlist • YouTube Music" }] },
      },
    },
  ],
  navigationEndpoint: { browseEndpoint: { browseId: "VLPLrAXtmEhq8s" } },
  thumbnail: {
    musicThumbnailRenderer: {
      thumbnail: { thumbnails: [{ url: "playlist.jpg", width: 544 }] },
    },
  },
};

const homeSongRenderer = {
  title: { runs: [{ text: "Levitating" }] },
  subtitle: { runs: [{ text: "Dua Lipa" }] },
  navigationEndpoint: { watchEndpoint: { videoId: "TUVcZfQe-Kw" } },
  thumbnailRenderer: {
    musicThumbnailRenderer: {
      thumbnail: { thumbnails: [{ url: "home.jpg", width: 544 }] },
    },
  },
};

describe("parseListItem", () => {
  it("parses a song with artist, album, duration and largest thumbnail", () => {
    const track = parseListItem(songRenderer);
    expect(track).toBeDefined();
    if (!("videoId" in (track ?? {}))) throw new Error("expected a track");
    const t = track as Extract<typeof track, { videoId: string }>;
    expect(t.videoId).toBe("4NRXx6U8ABQ");
    expect(t.title).toBe("Blinding Lights");
    expect(t.artist).toBe("The Weeknd");
    expect(t.album).toBe("After Hours");
    expect(t.albumId).toBe("MPREb_3vJ9d3tUuFO");
    expect(t.artistId).toBe("UC0C-w0YjGpqDXGB8IHbIZjg");
    expect(t.duration).toBe("3:20");
    expect(t.kind).toBe("song");
    expect(t.thumbnail).toBe("big.jpg");
  });

  it("parses an album into a collection", () => {
    const item = parseListItem(albumRenderer);
    expect(item).toBeDefined();
    if ("videoId" in (item ?? {})) throw new Error("expected a collection");
    const c = item as Extract<typeof item, { browseId?: string }>;
    expect(c.browseId).toBe("MPREb_3vJ9d3tUuFO");
    expect(c.kind).toBe("album");
    expect(c.title).toBe("After Hours");
  });

  it("parses a playlist into a collection with a VL id", () => {
    const item = parseListItem(playlistRenderer);
    expect(item).toBeDefined();
    if ("videoId" in (item ?? {})) throw new Error("expected a collection");
    const c = item as Extract<typeof item, { browseId?: string }>;
    expect(c.browseId).toBe("VLPLrAXtmEhq8s");
    expect(c.kind).toBe("playlist");
    expect(c.playlistId).toBe("VLPLrAXtmEhq8s");
  });

  it("returns undefined for items without a title or destination", () => {
    expect(parseListItem({})).toBeUndefined();
    expect(parseListItem(undefined)).toBeUndefined();
  });
});

describe("parseTwoRowItem", () => {
  it("parses a home-feed song", () => {
    const track = parseTwoRowItem(homeSongRenderer);
    expect(track).toBeDefined();
    if (!("videoId" in (track ?? {}))) throw new Error("expected a track");
    const t = track as Extract<typeof track, { videoId: string }>;
    expect(t.videoId).toBe("TUVcZfQe-Kw");
    expect(t.title).toBe("Levitating");
    expect(t.artist).toBe("Dua Lipa");
    expect(t.kind).toBe("song");
  });

  it("parses a home-feed album", () => {
    const item = parseTwoRowItem({
      title: { runs: [{ text: "Hot Pink" }] },
      subtitle: { runs: [{ text: "Album • Slayyyter" }] },
      navigationEndpoint: { browseEndpoint: { browseId: "MPREb_abc123" } },
      thumbnailRenderer: {
        musicThumbnailRenderer: { thumbnail: { thumbnails: [{ url: "a.jpg" }] } },
      },
    });
    if ("videoId" in (item ?? {})) throw new Error("expected a collection");
    const c = item as Extract<typeof item, { browseId?: string }>;
    expect(c.kind).toBe("album");
    expect(c.browseId).toBe("MPREb_abc123");
  });

  it("treats a two-row watch item without a browse id as a video", () => {
    const track = parseTwoRowItem({
      title: { runs: [{ text: "Live set" }] },
      subtitle: { runs: [{ text: "Some Channel" }] },
      navigationEndpoint: {
        watchEndpoint: { videoId: "abc_def_-12" },
        watchPlaylistEndpoint: { playlistId: "RDabc_def_-12" },
      },
    });
    if (!("videoId" in (track ?? {}))) throw new Error("expected a track");
    const t = track as Extract<typeof track, { videoId: string }>;
    expect(t.kind).toBe("video");
    expect(t.playlistId).toBe("RDabc_def_-12");
  });
});
