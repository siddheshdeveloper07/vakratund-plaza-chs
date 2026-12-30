"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AppLang } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Chapter {
  time: number;
  labelMr: string;
  labelEn: string;
  srcTimeLabel: string;
}

const CHAPTERS: Chapter[] = [
  {
    time: 0,
    labelMr: "विहंगम प्रवेश",
    labelEn: "Aerial Approach",
    srcTimeLabel: "00:55",
  },
  {
    time: 10.5,
    labelMr: "मुख्य दर्शनी भाग",
    labelEn: "Front Facade",
    srcTimeLabel: "01:05",
  },
  {
    time: 18.5,
    labelMr: "आंगण प्रवेश",
    labelEn: "Courtyard Fly-In",
    srcTimeLabel: "01:13",
  },
  {
    time: 23.5,
    labelMr: "काचेची लिफ्ट",
    labelEn: "Glass Lift Core",
    srcTimeLabel: "01:18",
  },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function DroneVideoPlayer({ lang }: { lang: AppLang }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(31.8);
  const [hasError, setHasError] = useState(false);

  // Autoplay muted when visible, pause when scrolled well out of view
  useEffect(() => {
    const el = containerRef.current;
    const video = videoRef.current;
    if (!el || !video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        } else {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleRestart = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {});
  };

  const handleJump = (targetSec: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(targetSec, Math.max(0, duration - 0.1));
    setCurrentTime(video.currentTime);
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {});
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = ratio * duration;
    setCurrentTime(video.currentTime);
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  const activeChapterIdx = CHAPTERS.reduce(
    (best, ch, idx) => (currentTime >= ch.time - 0.3 ? idx : best),
    0
  );
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-slate-950 shadow-[var(--shadow-elevated)] aspect-[16/7.3] sm:aspect-[2.15/1]"
      >
        {hasError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
            <Image
              src="/media/vakratund-panorama.jpg"
              alt="Vakratund Plaza aerial view"
              fill
              sizes="(max-width: 1400px) 100vw, 1400px"
              className="object-cover opacity-35"
            />
            <div className="relative z-10 max-w-md space-y-1.5">
              <p className="text-sm font-semibold">
                {lang === "mr"
                  ? "व्हिडिओ लोड होऊ शकला नाही"
                  : "Unable to load drone footage"}
              </p>
              <p className="text-xs text-slate-300">
                {lang === "mr"
                  ? "कृपया पृष्ठ रीफ्रेश करा किंवा नेटवर्क कनेक्शन तपासा."
                  : "Please refresh the page or check the video file availability."}
              </p>
            </div>
          </div>
        ) : (
          <video
            ref={videoRef}
            src="/media/vakratund-drone.mp4"
            poster="/media/vakratund-panorama.jpg"
            playsInline
            muted={isMuted}
            loop
            preload="metadata"
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={() => setHasError(true)}
            className="h-full w-full object-cover cursor-pointer"
          />
        )}

        {/* Top subtle edge scrim & clip source indicator */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/70 to-transparent" />
        <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="num-tabular">
            {lang === "mr"
              ? "ड्रोन क्लिप · ०:५५ ते १:२६"
              : "Drone Clip · 0:55 – 1:26"}
          </span>
        </div>

        {/* Center Play overlay when paused */}
        {!isPlaying && !hasError && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={lang === "mr" ? "व्हिडिओ सुरू करा" : "Play drone video"}
            className="absolute inset-0 m-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white shadow-2xl backdrop-blur-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Play className="h-7 w-7 sm:h-8 sm:w-8 fill-white translate-x-0.5" />
          </button>
        )}

        {/* Bottom Control Bar */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent px-3 pb-3 pt-10 sm:px-5 sm:pb-4">
          {/* Interactive Progress Scrubber */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeek}
            className="group/bar mb-2.5 flex h-4 cursor-pointer items-center"
          >
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover/bar:h-2">
              <div
                className="h-full rounded-full bg-blue-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px]" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Replay"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <span className="ml-1 text-xs font-mono text-white/90 num-tabular">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Chapter Jump Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeChapterIdx;
          return (
            <button
              key={ch.time}
              type="button"
              onClick={() => handleJump(ch.time)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                active
                  ? "border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="text-xs font-semibold truncate">
                {lang === "mr" ? ch.labelMr : ch.labelEn}
              </span>
              <span className="font-mono text-[11px] opacity-75 shrink-0 num-tabular">
                {ch.srcTimeLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
