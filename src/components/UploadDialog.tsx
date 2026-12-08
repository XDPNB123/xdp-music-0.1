"use client";
import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  X,
  LoaderCircle,
  Check,
  FileAudio,
  AlertCircle,
} from "lucide-react";
import type { Track } from "@/lib/tracks";
export default function UploadDialog({
  onClose,
  onUpload,
}: {
  onClose: () => void;
  onUpload: (track: Track) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{ name: string; error?: string }[]>(
    [],
  );
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function upload(files: FileList | null) {
    if (!files || busy) return;
    const batch = Array.from(files);
    setBusy(true);
    setResults([]);
    for (const file of batch) {
      try {
        if (file.size > 32 * 1024 * 1024) throw new Error("文件超过 32 MB");
        const body = new FormData();
        body.set("file", file);
        const res = await fetch("/api/upload", { method: "POST", body });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "上传失败");
        onUpload(data);
        setResults((prev) => [...prev, { name: data.title }]);
      } catch (error) {
        setResults((prev) => [
          ...prev,
          {
            name: file.name,
            error: error instanceof Error ? error.message : "上传失败，请重试",
          },
        ]);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }
  return (
    <dialog
      ref={dialog}
      className="upload-dialog"
      aria-labelledby="upload-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="flex items-center justify-between mb-2">
          <h2 id="upload-title">上传音乐</h2>
          <button
            className="icon-button"
            aria-label="关闭上传"
            disabled={busy}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <p className="muted mb-5">将音频文件添加到你的本地曲库。</p>
        <input
          type="file"
          multiple
          accept=".mp3,.m4a,.wav,.flac,.ogg,.aac"
          ref={input}
          hidden
          onChange={(e) => void upload(e.target.files)}
        />
        <button
          disabled={busy}
          className={"drop-zone " + (drag ? "drag" : "")}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void upload(e.dataTransfer.files);
          }}
        >
          {busy ? (
            <LoaderCircle className="spin" size={34} />
          ) : (
            <UploadCloud size={34} />
          )}
          <strong>{busy ? "正在保存音乐…" : "选择文件或拖到这里"}</strong>
          <small>MP3、M4A、WAV、FLAC、OGG、AAC · 单首最大 32 MB</small>
        </button>
        <ul aria-live="polite" className="upload-results">
          {results.map((r, i) => (
            <li key={i}>
              <FileAudio size={16} />
              <span>{r.name}</span>
              {r.error ? (
                <small className="error">
                  <AlertCircle size={14} />
                  {r.error}
                </small>
              ) : (
                <small>
                  <Check size={15} />
                  已保存
                </small>
              )}
            </li>
          ))}
        </ul>
        {results.length > 0 && !busy && (
          <button className="primary mt-4" onClick={onClose}>
            完成
          </button>
        )}
      </div>
    </dialog>
  );
}
