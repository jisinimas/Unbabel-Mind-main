'use client';

import { useEffect, useState } from 'react';
import { SkipBack, SkipForward, Play, Pause, Waves } from 'lucide-react';
import { generateAudioDuration } from '@/utils/listening';
import { ui } from '@/utils/uiTheme';

type Props = {
  title: string;
  id: string;
  type: string;
  className?: string;
};

export default function ListeningTranscript({ title, id, type, className = '' }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const duration = generateAudioDuration(id, type);
  const [progress, setProgress] = useState(0);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentTime(prev => {
        if (prev >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  useEffect(() => {
    setProgress((currentTime / duration) * 100);
  }, [currentTime, duration]);

  return (
    <div className={`${ui.panel} p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className={`${ui.headingEyebrow} flex items-center gap-2`}>
            <Waves className="h-4 w-4 text-sky-600" />
            Listening passage
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-950">{title}</h3>
          <p className="text-sm text-slate-600">
            Session {type} · Stream {id}
          </p>
        </div>
        <div className={ui.statChip}>
          <p className={ui.statLabel}>Duration</p>
          <p className={ui.statValue}>{formatTime(duration)}</p>
        </div>
      </div>

      <div className={`${ui.muted} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{isPlaying ? 'Live playback' : 'Paused'}</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCurrentTime(Math.max(0, currentTime - 5))} className={ui.iconBtn} aria-label="Previous 5 seconds">
              <SkipBack className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setIsPlaying(!isPlaying)} className={ui.btnPrimary}>
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button type="button" onClick={() => setCurrentTime(Math.min(duration, currentTime + 5))} className={ui.iconBtn} aria-label="Next 5 seconds">
              <SkipForward className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <div className={ui.progressTrack}>
            <div className={ui.progressFill} style={{ width: `${progress}%` }} />
          </div>
          <div className="flex items-center justify-between font-mono text-xs text-slate-500">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
