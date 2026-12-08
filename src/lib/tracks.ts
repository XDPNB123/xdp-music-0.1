import catalog from "@/data/catalog.json";

export interface Track {
  id: string;
  songId?: string;
  artwork?: string;
  title: string;
  artist: string;
  album: string;
  year: number | string;
  cover: string;
  src: string;
  duration: number;
  fullDuration: number;
  description: string;
  alternateTitle?: string;
  sourceUrl?: string;
  local?: boolean;
}
export const songKey = (track: Track) => track.songId ?? track.id;

export function uniqueSongs(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter((track) => {
    const id = songKey(track);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export const formatTime = (seconds: number) => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
export const uploadFields = {
  id: true,
  title: true,
  artist: true,
  album: true,
  duration: true,
  createdAt: true,
  contentHash: true,
} as const;
function normaliseTag(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s*[-–]\s*single$/i, "")
    .replace(/许嵩|許嵩|vae xu/g, "许嵩")
    .replace(/[、,&，\s]/g, "");
}

function matchUpload(title: string, artist: string, album: string) {
  const names = catalog.filter(
    (t) =>
      [t.title, t.alternateTitle].some(
        (name) => name && normaliseTag(name) === normaliseTag(title),
      ) && normaliseTag(t.artist) === normaliseTag(artist),
  );
  const exact = names.filter(
    (t) => normaliseTag(t.album) === normaliseTag(album),
  );
  if (exact.length === 1) return exact[0];
  return album === "本地音乐" && uniqueSongs(names).length === 1
    ? names[0]
    : undefined;
}

export function uploadedTrack(row: {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  contentHash: string;
  createdAt: Date;
}): Track {
  const recording = catalog.find((t) => t.contentHash === row.contentHash);
  const match = recording ?? matchUpload(row.title, row.artist, row.album);
  return {
    id: row.id,
    songId: recording ? songKey(recording) : `upload-${row.contentHash}`,
    artwork: match?.artwork,
    title: recording?.title ?? row.title,
    artist: row.artist,
    album: row.album,
    duration: row.duration,
    year: row.createdAt.getFullYear(),
    fullDuration: row.duration,
    cover: match?.cover ?? "",
    description:
      match?.description ??
      `本地上传的《${row.title}》，录音时长 ${formatTime(row.duration)}。`,
    local: true,
    src: `/api/tracks/${row.id}/audio`,
  };
}
