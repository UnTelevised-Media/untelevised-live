import type { MusicVideoMetadata } from "@/types";

const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v)$/i;

export function parseMusicVideoFilename(filename: string): MusicVideoMetadata {
  // Strip directory prefix and extension
  const basename = filename.split("/").pop() ?? filename;
  let name = basename.replace(VIDEO_EXTENSIONS, "");

  // Extract release year from [YYYY] brackets
  let releaseYear: number | undefined;
  name = name.replace(/\[(\d{4})\]/g, (_, yr) => {
    releaseYear = parseInt(yr, 10);
    return "";
  });

  // Extract remix from (... Remix) or (... Mix) parentheticals
  let remix: string | undefined;
  name = name.replace(/\(([^)]*(?:remix|mix|version|edit|dub)[^)]*)\)/gi, (_, inner) => {
    remix = inner.trim();
    return "";
  });

  // Extract album from remaining parentheticals (anything left in parens after remix removed)
  let album: string | undefined;
  name = name.replace(/\(([^)]+)\)/g, (_, inner) => {
    const candidate = inner.trim();
    if (candidate) { album = candidate; }
    return "";
  });

  // Split artist from title on first " - " (space-hyphen-space)
  const dashIdx = name.indexOf(" - ");
  let artist: string;
  let titleRest: string;

  if (dashIdx !== -1) {
    artist = name.slice(0, dashIdx).trim();
    titleRest = name.slice(dashIdx + 3).trim();
  } else {
    artist = name.trim();
    titleRest = "";
  }

  // Extract featuring from title portion: "ft." / "feat." / "ft " / "feat "
  let featuring: string | undefined;
  const featPattern = /\s+(?:ft\.?|feat\.?)\s+(.+)$/i;
  titleRest = titleRest.replace(featPattern, (_, feat) => {
    featuring = feat.trim();
    return "";
  });
  // Also check artist field for featuring notation
  artist = artist.replace(featPattern, (_, feat) => {
    if (!featuring) { featuring = feat.trim(); }
    return "";
  });

  const title = titleRest.trim() || artist;
  const cleanArtist = dashIdx !== -1 ? artist : artist;

  return {
    artist: cleanArtist.trim(),
    title: title.trim(),
    ...(featuring ? { featuring: featuring.trim() } : {}),
    ...(remix ? { remix: remix.trim() } : {}),
    ...(album ? { album: album.trim() } : {}),
    ...(releaseYear ? { releaseYear } : {}),
  };
}

export function isSupportedVideoFile(key: string): boolean {
  return VIDEO_EXTENSIONS.test(key);
}
