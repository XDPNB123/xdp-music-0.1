"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { songKey, type Track } from "@/lib/tracks";
export function usePlayer(
  initial: Track[],
  onPlayed: (id: string) => void,
  notify: (message: string) => void,
) {
  const audio = useRef<HTMLAudioElement>(null);
  const [current, setCurrent] = useState(initial[0]);
  const [queue, setQueue] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(initial[0].duration);
  const [volume, setVolume] = useState(0.75);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const play = useCallback(async () => {
    try {
      await audio.current?.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        notify("音频暂时无法播放，请重试或选择其他歌曲。");
    }
  }, [notify]);
  function select(track: Track, list?: Track[]) {
    if (list?.length) setQueue(list);
    const el = audio.current;
    if (!el) return;
    if (el.getAttribute("src") !== track.src) {
      el.src = track.src;
      setElapsed(0);
      setDuration(track.duration);
    }
    setCurrent(track);
    void play();
  }
  function toggle() {
    if (!audio.current?.paused) audio.current?.pause();
    else select(current);
  }
  function step(direction: number, ended = false) {
    const index = queue.findIndex((t) => t.id === current.id);
    if (ended && repeat) {
      if (audio.current) audio.current.currentTime = 0;
      void play();
      return;
    }
    const jump =
      shuffle && queue.length > 1
        ? 1 + Math.floor(Math.random() * (queue.length - 1))
        : direction;
    const next = queue[(index + jump + queue.length) % queue.length];
    if (next) {
      if (audio.current && next.id === current.id)
        audio.current.currentTime = 0;
      select(next);
    }
  }
  function seek(value: number) {
    if (audio.current && Number.isFinite(audio.current.duration)) {
      audio.current.currentTime = value;
      setElapsed(value);
    }
  }
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  const audioProps = {
    ref: audio,
    preload: "none",
    onPlaying: () => {
      setPlaying(true);
      onPlayed(songKey(current));
    },
    onPause: () => setPlaying(false),
    onTimeUpdate: () => setElapsed(audio.current?.currentTime || 0),
    onDurationChange: () => {
      const d = audio.current?.duration;
      if (d && Number.isFinite(d)) setDuration(d);
    },
    onEnded: () => step(1, true),
  };
  return {
    current,
    playing,
    queue,
    duration,
    elapsed,
    volume,
    setVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    toggle,
    select,
    step,
    seek,
    audioProps,
  };
}
