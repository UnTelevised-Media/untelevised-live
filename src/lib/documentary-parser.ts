export interface DocumentaryMetadata {
  title: string;
  director?: string;
  year?: number;
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)$/i;

// Parses filenames in the format:  Title [Director] (YYYY).mp4
export function parseDocumentaryFilename(filename: string): DocumentaryMetadata {
  const base = (filename.split("/").pop() ?? filename).replace(VIDEO_EXT, "");
  let name = base;
  let director: string | undefined;
  let year: number | undefined;

  // [Director] — square brackets; if 4-digit number treat as year instead
  name = name.replace(/\[([^\]]+)\]/g, (_, inner) => {
    const t = inner.trim();
    if (/^\d{4}$/.test(t)) { year = parseInt(t, 10); }
    else { director = t; }
    return "";
  });

  // (YYYY) — parentheses year
  name = name.replace(/\((\d{4})\)/g, (_, yr) => {
    year = parseInt(yr, 10);
    return "";
  });

  return {
    title: name.replace(/\s+/g, " ").trim() || base,
    ...(director ? { director } : {}),
    ...(year ? { year } : {}),
  };
}

export function isSupportedDocumentaryFile(key: string): boolean {
  return VIDEO_EXT.test(key);
}
