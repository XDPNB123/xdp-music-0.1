"use client";
import { useEffect, useRef } from "react";
import { Music2, X } from "lucide-react";
import { formatTime, type Track } from "@/lib/tracks";

export default function TrackDetails({
  track,
  onClose,
}: {
  track: Track;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="track-details"
      aria-labelledby="details-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article>
        <header>
          <span>歌曲简介</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭歌曲简介"
            className="icon-button"
          >
            <X size={18} />
          </button>
        </header>
        <div className="details-record">
          {track.artwork || track.cover ? (
            <img
              src={track.artwork || track.cover}
              alt={
                track.artwork ? `《${track.title}》插画` : `${track.album}封面`
              }
            />
          ) : (
            <div className="details-placeholder">
              <Music2 size={34} />
            </div>
          )}
          <div>
            <h2 id="details-title">{track.title}</h2>
            <p>{track.artist}</p>
            <small>《{track.album}》</small>
            <small>
              {!track.local && track.year ? `${track.year} · ` : ""}
              {formatTime(track.duration)}
            </small>
          </div>
        </div>
        <p className="details-copy">{track.description}</p>
      </article>
    </dialog>
  );
}
