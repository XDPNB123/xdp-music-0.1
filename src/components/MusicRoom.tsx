"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AudioLines,
  Waves,
  Disc3,
  Music2,
  Heart,
  History,
  FolderOpen,
  Upload,
  Search,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat1,
  Volume2,
  VolumeX,
  ListMusic,
  X,
  Clock3,
  ExternalLink,
  MoreHorizontal,
  BookOpen,
  ArrowLeft,
} from "lucide-react";
import catalog from "@/data/catalog.json";
import { formatTime, songKey, uniqueSongs, type Track } from "@/lib/tracks";
import UploadDialog from "./UploadDialog";
import TrackDetails from "./TrackDetails";
import { usePlayer } from "./usePlayer";
const releases: Track[] = catalog;
const releasesById = new Map(releases.map((t) => [t.id, t]));
const catalogTracks = uniqueSongs(
  releases.map((t) => releasesById.get(songKey(t)) ?? t),
);
const albums = releases.filter(
  (track, i, all) => all.findIndex((t) => t.album === track.album) === i,
);
const nav = [
  { id: "albums", name: "专辑库", icon: Disc3 },
  { id: "songs", name: "全部单曲", icon: Music2 },
  { id: "likes", name: "我喜欢的", icon: Heart },
  { id: "recent", name: "最近播放", icon: History },
  { id: "local", name: "本地音乐", icon: FolderOpen },
] as const;
type View = (typeof nav)[number]["id"] | "album" | "discover" | "collection";
function Cover({
  track,
  className = "",
  album = false,
}: {
  album?: boolean;
  track: Track;
  className?: string;
}) {
  const src = album ? track.cover : track.artwork || track.cover;
  return src ? (
    <img
      className={"cover " + className}
      src={src}
      alt={
        album || !track.artwork
          ? `${track.album}封面`
          : `《${track.title}》插画`
      }
    />
  ) : (
    <span className={"cover placeholder " + className}>
      <Music2 size={21} />
    </span>
  );
}
function Tool({
  label,
  children,
  active = false,
  onClick,
  className = "",
}: {
  label: string;
  children: ReactNode;
  active?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`icon-button ${active ? "active" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
function useSavedList(key: string, aliases: Map<string, string>) {
  const [items, setItems] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(value))
        setItems(value.filter((x) => typeof x === "string"));
    } catch {}
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch {}
  }, [items, key, loaded]);
  const canonical = useCallback(
    (ids: string[]) =>
      Array.from(new Set(ids.map((id) => aliases.get(id) ?? id))),
    [aliases],
  );
  const update = useCallback(
    (change: (list: string[]) => string[]) => {
      setItems((previous) => change(canonical(previous)));
    },
    [canonical],
  );
  return [canonical(items), update] as const;
}
function SectionTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-head flex items-center justify-between gap-3">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export default function MusicRoom() {
  const [view, setView] = useState<View>("discover");
  const [selectedAlbum, setSelectedAlbum] = useState("");
  const [search, setSearch] = useState("");
  const [local, setLocal] = useState<Track[]>([]);
  const [libraryError, setLibraryError] = useState(false);
  const aliases = useMemo(
    () => new Map([...releases, ...local].map((t) => [t.id, songKey(t)])),
    [local],
  );
  const [likes, setLikes] = useSavedList("soundisle-likes-v1", aliases);
  const [history, setHistory] = useSavedList("soundisle-history-v1", aliases);
  const [upload, setUpload] = useState(false);
  const [details, setDetails] = useState<Track | null>(null);
  const [waterPaused, setWaterPaused] = useState<boolean | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const waterStill = waterPaused ?? reduceMotion;
  const [showQueue, setShowQueue] = useState(false);
  const [menuId, setMenuId] = useState("");
  const [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((s: string) => {
    setToast(s);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setToast(""), 3400);
  }, []);
  const remember = useCallback(
    (id: string) =>
      setHistory((h) => [id, ...h.filter((x) => x !== id)].slice(0, 100)),
    [setHistory],
  );
  const player = usePlayer(catalogTracks, remember, notify);
  const { current, playing } = player;
  const all = uniqueSongs([...catalogTracks, ...local]);
  const localSongs = uniqueSongs(local);
  const query = search.trim().toLowerCase();
  const actualView = query ? "search" : view;
  const label =
    actualView === "album"
      ? selectedAlbum
      : actualView === "search"
        ? "搜索结果"
        : actualView === "collection"
          ? "许嵩作品选"
          : nav.find((n) => n.id === actualView)?.name || "听景";
  const listening = actualView === "discover";
  const collectionLiked = catalogTracks.every((t) =>
    likes.includes(songKey(t)),
  );
  function toggleCollection() {
    const ids = catalogTracks.map((t) => t.id);
    setLikes((previous) =>
      collectionLiked
        ? previous.filter((id) => !ids.includes(id))
        : Array.from(new Set([...previous, ...ids])),
    );
  }
  const position =
    player.queue.findIndex((track) => track.id === current.id) + 1;
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const muteLevel = useRef(0.75);
  const fetchLocal = useCallback(async () => {
    try {
      const res = await fetch("/api/library", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setLocal(await res.json());
      setLibraryError(false);
    } catch {
      setLibraryError(true);
    }
  }, []);
  useEffect(() => {
    void fetchLocal();
  }, [fetchLocal]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (document.querySelector("dialog[open]")) return;
        setView("songs");
        requestAnimationFrame(() => searchRef.current?.focus());
      }
      if (e.key === "Escape") {
        if (document.querySelector("dialog[open]")) return;
        setView("discover");
        setSearch("");
        setShowQueue(false);
        setMenuId("");
        searchRef.current?.blur();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId("");
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuId]);
  function go(v: View) {
    setView(v);
    setSearch("");
    setMenuId("");
    setShowQueue(false);
    scrollRef.current?.scrollTo({ top: 0 });
  }
  function like(t: Track) {
    setLikes((list) =>
      list.includes(songKey(t))
        ? list.filter((id) => id !== songKey(t))
        : [songKey(t), ...list],
    );
  }
  function openAlbum(t: Track) {
    setSelectedAlbum(t.album);
    go("album");
  }
  function playTrack(t: Track, list: Track[]) {
    if (playing && current.id === t.id) player.toggle();
    else player.select(t, list);
  }
  const tracks =
    actualView === "search"
      ? uniqueSongs(
          [...catalogTracks, ...releases, ...local].filter((t) =>
            [t.title, t.alternateTitle ?? "", t.album, t.artist].some((v) =>
              v.toLowerCase().includes(query),
            ),
          ),
        )
      : actualView === "local"
        ? localSongs
        : actualView === "album"
          ? uniqueSongs(releases.filter((t) => t.album === selectedAlbum))
          : actualView === "likes"
            ? all.filter((t) => likes.includes(songKey(t)))
            : actualView === "recent"
              ? history
                  .map((id) => all.find((t) => songKey(t) === id))
                  .filter((t): t is Track => Boolean(t))
              : actualView === "collection"
                ? catalogTracks
                : all;
  function albumCard(t: Track) {
    return (
      <button
        key={t.album}
        className="album-card text-left min-w-0"
        onClick={() => openAlbum(t)}
      >
        <div className="art-frame">
          <Cover track={t} album />
          <span className="album-open">
            <Disc3 size={19} />
          </span>
        </div>
        <strong>{t.album}</strong>
        <small>
          {t.artist}
          {t.year && (
            <>
              {" "}
              <i /> {t.year}
            </>
          )}
        </small>
      </button>
    );
  }
  function showNav(items: (typeof nav)[number][]) {
    return items.map((n) => (
      <button
        key={n.id}
        onClick={() => go(n.id)}
        className={
          "nav-item " +
          (actualView === n.id || (actualView === "album" && n.id === "albums")
            ? "selected"
            : "")
        }
      >
        <n.icon size={19} />
        <span>{n.name}</span>
        {n.id === "local" && localSongs.length > 0 && (
          <small>{localSongs.length}</small>
        )}
      </button>
    ));
  }
  function trackTable(list: Track[]) {
    return (
      <div className="track-list">
        <div className="track-grid table-head">
          <span>#</span>
          <span>歌曲</span>
          <span className="album-column">专辑</span>
          <span className="table-like" />
          <span className="time-column">
            <Clock3 size={14} />
          </span>
          <span />
        </div>
        {list.map((t, i) => (
          <div
            className={
              "track-grid song-row " +
              (playing && current.id === t.id ? "now-playing" : "")
            }
            key={t.id}
          >
            <button
              className="index-button"
              aria-label={`播放${t.title}`}
              onClick={() => playTrack(t, list)}
            >
              <span>
                {playing && current.id === t.id ? (
                  <AudioLines size={16} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <Play className="row-play" size={13} fill="currentColor" />
            </button>
            <button className="track-info" onClick={() => playTrack(t, list)}>
              <Cover track={t} />
              <span>
                <strong>{t.title}</strong>
                <small>{t.artist}</small>
              </span>
            </button>
            <span className="album-column truncate">{t.album}</span>
            <Tool
              label={
                likes.includes(songKey(t))
                  ? `取消喜欢${t.title}`
                  : `喜欢${t.title}`
              }
              onClick={() => like(t)}
              active={likes.includes(songKey(t))}
              className="table-like"
            >
              <Heart
                size={16}
                fill={likes.includes(songKey(t)) ? "currentColor" : "none"}
              />
            </Tool>
            <span className="time-column">{formatTime(t.fullDuration)}</span>
            <div className="relative">
              <button
                className="icon-button"
                aria-label={`${t.title}的选项`}
                aria-expanded={menuId === t.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuId(menuId === t.id ? "" : t.id);
                }}
              >
                <MoreHorizontal size={18} />
              </button>
              {menuId === t.id && (
                <div className="track-menu">
                  <button onClick={() => setDetails(t)}>
                    <BookOpen size={15} />
                    歌曲简介
                  </button>
                  <button onClick={() => player.select(t, list)}>
                    <Play size={15} />
                    播放歌曲
                  </button>
                  <button onClick={() => like(t)}>
                    <Heart size={15} />
                    {likes.includes(songKey(t)) ? "取消喜欢" : "添加到喜欢"}
                  </button>
                  {t.sourceUrl && (
                    <a href={t.sourceUrl} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} />
                      查看音源文件
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="shell">
      <audio {...player.audioProps} />
      <div className="landscape" aria-hidden="true">
        <div className="painted-scroll">
          <div
            className="river-current"
            data-still={waterStill}
            data-manual-flow={waterPaused === false}
          />
        </div>
      </div>
      <header className="scene-header">
        <button
          className="scene-brand"
          aria-label="声屿首页"
          onClick={() => go("discover")}
        >
          <img src="/icon.svg" width="36" height="36" alt="" />
          <span>声屿</span>
          <small>SOUNDISLE</small>
        </button>
        <nav className="scene-tabs" aria-label="主导航">
          <button
            aria-current={listening ? "page" : undefined}
            onClick={() => go("discover")}
          >
            听景
          </button>
          <button
            aria-current={!listening && view !== "likes" ? "page" : undefined}
            onClick={() => go("songs")}
          >
            曲库
          </button>
          <button
            aria-current={view === "likes" && !query ? "page" : undefined}
            onClick={() => go("likes")}
          >
            收藏
          </button>
        </nav>
        <div className="scene-tools">
          <button
            className="scene-search"
            aria-label="搜索音乐"
            title="搜索音乐"
            onClick={() => {
              go("songs");
              requestAnimationFrame(() => searchRef.current?.focus());
            }}
          >
            <Search size={18} />
          </button>
          <button
            className="scene-upload"
            aria-label="上传音乐"
            onClick={() => setUpload(true)}
          >
            <Upload size={16} />
            <span>上传音乐</span>
          </button>
        </div>
      </header>
      {listening ? (
        <main className="listening-room">
          <section className="song-inscription" aria-label="当前曲目">
            <div className="inscription-heading">
              <button
                className="inscription-art"
                onClick={() => setDetails(current)}
                aria-label={`查看《${current.title}》歌曲插画与简介`}
              >
                <Cover track={current} />
              </button>
              <div className="song-edition">
                <button
                  onClick={() => go(current.local ? "local" : "collection")}
                >
                  {current.local ? "本地曲库" : "许嵩作品选"}
                </button>
                <i aria-hidden="true" />
                <span>
                  {String(position).padStart(2, "0")} /{" "}
                  {String(player.queue.length).padStart(2, "0")}
                </span>
              </div>
            </div>
            <h1 className={current.title.length > 7 ? "long-title" : ""}>
              {current.title}
            </h1>
            <p className="song-byline">
              <b>{current.artist}</b>
              <span />《{current.album}》
            </p>
            <button
              className="song-note"
              title="查看完整歌曲简介"
              onClick={() => setDetails(current)}
            >
              {current.description}
            </button>
            <div className="scene-actions">
              <button className="listen-button" onClick={player.toggle}>
                <span className="listen-disc" aria-hidden="true">
                  {playing ? (
                    <Pause size={13} fill="currentColor" />
                  ) : (
                    <Play size={13} fill="currentColor" />
                  )}
                </span>
                {playing ? "暂停播放" : "聆听此曲"}
              </button>
              <button
                className="collect-button"
                aria-pressed={likes.includes(songKey(current))}
                onClick={() => like(current)}
              >
                <Heart
                  size={16}
                  fill={
                    likes.includes(songKey(current)) ? "currentColor" : "none"
                  }
                />
                {likes.includes(songKey(current)) ? "已收藏" : "收藏"}
              </button>
            </div>
          </section>
          <button
            className="water-switch"
            onClick={() => setWaterPaused(!waterStill)}
            aria-label={waterStill ? "开启流水动效" : "暂停流水动效"}
            aria-pressed={!waterStill}
          >
            <Waves size={16} />
            <span>流水</span>
            <i />
          </button>
        </main>
      ) : (
        <main className="library-sheet" ref={scrollRef}>
          <div className="sheet-header">
            <h1>音乐曲库</h1>
            <Tool label="返回听景" onClick={() => go("discover")}>
              <X size={19} />
            </Tool>
          </div>
          <div className="sheet-search searchbox flex items-center gap-2">
            <Search size={16} />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索歌曲、专辑或艺人"
              aria-label="搜索歌曲、专辑或艺人"
            />
            {query && (
              <button aria-label="清空搜索" onClick={() => setSearch("")}>
                <X size={14} />
              </button>
            )}
          </div>
          <nav className="sheet-nav" aria-label="曲库分类">
            {showNav(nav.slice())}
          </nav>
          {actualView === "albums" ? (
            <section className="library-page">
              <SectionTitle title="专辑库" />
              <p className="library-count">许嵩 · {albums.length} 张专辑</p>
              <div className="album-grid full-shelf">
                {albums.map(albumCard)}
              </div>
            </section>
          ) : (
            <section className="library-page">
              {actualView === "album" && (
                <button
                  className="text-button mb-5"
                  onClick={() => go("albums")}
                >
                  <ArrowLeft size={15} />
                  专辑库
                </button>
              )}
              <div className="library-heading">
                {actualView === "album" && tracks[0] && (
                  <Cover track={tracks[0]} className="detail-cover" album />
                )}
                <div>
                  <SectionTitle title={label} />
                  <p className="library-count">
                    {actualView === "search"
                      ? `“${search}” · `
                      : actualView === "album"
                        ? `${[tracks[0]?.artist, tracks[0]?.year].filter(Boolean).join(" · ")} · `
                        : ""}
                    {tracks.length} 首歌曲
                  </p>
                </div>
              </div>
              <div className="library-actions flex gap-3">
                {tracks.length > 0 && (
                  <button
                    className="primary"
                    onClick={() => player.select(tracks[0], tracks)}
                  >
                    <Play size={14} fill="currentColor" />
                    播放全部
                  </button>
                )}
                {actualView === "collection" && (
                  <button
                    className="upload-shortcut"
                    onClick={toggleCollection}
                    aria-pressed={collectionLiked}
                  >
                    <Heart
                      size={15}
                      fill={collectionLiked ? "currentColor" : "none"}
                    />
                    {collectionLiked ? "已收藏歌单" : "收藏歌单"}
                  </button>
                )}
                {actualView === "local" && (
                  <button
                    className="upload-shortcut"
                    onClick={() => setUpload(true)}
                  >
                    <Upload size={16} />
                    上传音乐
                  </button>
                )}
              </div>
              {libraryError && actualView === "local" ? (
                <div className="empty">
                  <FolderOpen />
                  <p>暂时无法读取本地曲库</p>
                  <button className="text-button" onClick={fetchLocal}>
                    重新加载
                  </button>
                </div>
              ) : tracks.length ? (
                trackTable(tracks)
              ) : (
                <div className="empty">
                  {actualView === "likes" ? (
                    <Heart />
                  ) : actualView === "search" ? (
                    <Search />
                  ) : actualView === "recent" ? (
                    <History />
                  ) : (
                    <FolderOpen />
                  )}
                  <p>
                    {actualView === "likes"
                      ? "还没有喜欢的歌曲"
                      : actualView === "search"
                        ? "没有找到相关歌曲"
                        : actualView === "recent"
                          ? "还没有播放记录"
                          : "本地曲库还是空的"}
                  </p>
                  <small>
                    {actualView === "likes"
                      ? "点击歌曲旁的爱心即可收藏。"
                      : actualView === "search"
                        ? "试试其他歌名、专辑或艺人。"
                        : actualView === "recent"
                          ? "播放一首歌曲后，就能在这里找到它。"
                          : "上传第一首歌，即可加入曲库。"}
                  </small>
                </div>
              )}
            </section>
          )}
        </main>
      )}
      <footer className="player">
        <div className="player-song flex items-center min-w-0">
          <button
            className="player-art"
            aria-label={`查看${current.title}的封面与简介`}
            onClick={() => setDetails(current)}
          >
            <Cover track={current} />
          </button>
          <div className="min-w-0">
            <strong className="truncate">{current.title}</strong>
            <div className="playing-meta">
              <small>{current.artist}</small>
            </div>
          </div>
          <Tool
            label={
              likes.includes(songKey(current))
                ? "取消喜欢当前歌曲"
                : "喜欢当前歌曲"
            }
            active={likes.includes(songKey(current))}
            onClick={() => like(current)}
          >
            <Heart
              size={16}
              fill={likes.includes(songKey(current)) ? "currentColor" : "none"}
            />
          </Tool>
        </div>
        <div className="transport">
          <div className="transport-controls flex items-center justify-center">
            <Tool
              label={player.shuffle ? "关闭随机播放" : "开启随机播放"}
              active={player.shuffle}
              onClick={() => player.setShuffle(!player.shuffle)}
            >
              <Shuffle size={16} />
            </Tool>
            <Tool label="上一首" onClick={() => player.step(-1)}>
              <SkipBack size={18} fill="currentColor" />
            </Tool>
            <button
              className="play-main"
              aria-label={playing ? "暂停" : "播放"}
              onClick={player.toggle}
            >
              {playing ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
            </button>
            <Tool label="下一首" onClick={() => player.step(1)}>
              <SkipForward size={18} fill="currentColor" />
            </Tool>
            <Tool
              label={player.repeat ? "关闭单曲循环" : "开启单曲循环"}
              active={player.repeat}
              onClick={() => player.setRepeat(!player.repeat)}
            >
              <Repeat1 size={16} />
            </Tool>
          </div>
          <div className="progress-line flex items-center gap-3">
            <span>{formatTime(player.elapsed)}</span>
            <input
              aria-label="播放进度"
              type="range"
              min="0"
              max={player.duration}
              step="0.1"
              value={player.elapsed}
              style={
                {
                  "--fill": `${(player.elapsed / player.duration) * 100}%`,
                } as CSSProperties
              }
              onChange={(e) => player.seek(+e.target.value)}
            />
            <span>{formatTime(player.duration)}</span>
          </div>
        </div>
        <div className="player-extras flex items-center justify-end">
          <Tool
            label={player.volume ? "静音" : "恢复音量"}
            onClick={() => {
              if (player.volume) {
                muteLevel.current = player.volume;
                player.setVolume(0);
              } else player.setVolume(muteLevel.current);
            }}
          >
            {player.volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </Tool>
          <input
            type="range"
            aria-label="音量"
            min="0"
            max="1"
            step="0.01"
            value={player.volume}
            style={{ "--fill": `${player.volume * 100}%` } as CSSProperties}
            onChange={(e) => player.setVolume(+e.target.value)}
          />
          <span className="divider" />
          <Tool
            label="播放队列"
            active={showQueue}
            onClick={() => setShowQueue(!showQueue)}
          >
            <ListMusic size={20} />
          </Tool>
        </div>
      </footer>
      {showQueue && (
        <div className="queue-panel">
          <SectionTitle title="播放队列">
            <Tool label="关闭队列" onClick={() => setShowQueue(false)}>
              <X size={18} />
            </Tool>
          </SectionTitle>
          <small>{player.queue.length} 首歌曲</small>
          <div className="queue-list">
            {player.queue.map((t, i) => (
              <button
                key={t.id}
                className={t.id === current.id ? "current" : ""}
                onClick={() => playTrack(t, player.queue)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                <Cover track={t} />
                <b>{t.title}</b>
                <small>{t.artist}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {details && (
        <TrackDetails track={details} onClose={() => setDetails(null)} />
      )}
      {upload && (
        <UploadDialog
          onClose={() => setUpload(false)}
          onUpload={(t) => {
            setLocal((prev) => [t, ...prev.filter((x) => x.id !== t.id)]);
            setLibraryError(false);
            go("local");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
