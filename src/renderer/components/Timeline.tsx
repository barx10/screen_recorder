import React, { useRef, useState, useCallback, useEffect } from 'react';

interface TimelineProps {
  duration: number;
  currentTime: number;
  trimStart: number;
  trimEnd: number;
  zoom: number;
  onSeek: (time: number) => void;
  onTrimChange: (start: number, end: number) => void;
}

const Timeline: React.FC<TimelineProps> = ({
  duration,
  currentTime,
  trimStart,
  trimEnd,
  zoom,
  onSeek,
  onTrimChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<'playhead' | 'start' | 'end' | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  // Calculate positions
  const getPositionFromTime = (time: number): number => {
    if (duration === 0) return 0;
    return (time / duration) * 100;
  };

  const getTimeFromPosition = (clientX: number): number => {
    if (!containerRef.current || duration === 0) return 0;
    const rect = containerRef.current.getBoundingClientRect();
    const scrollLeft = containerRef.current.scrollLeft;
    const x = clientX - rect.left + scrollLeft;
    const width = containerRef.current.scrollWidth;
    const time = (x / width) * duration;
    return Math.max(0, Math.min(duration, time));
  };

  // Handle mouse down on different elements
  const handleMouseDown = (
    e: React.MouseEvent,
    type: 'playhead' | 'start' | 'end'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(type);
  };

  // Handle timeline click (seek)
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (isDragging) return;
    const time = getTimeFromPosition(e.clientX);
    onSeek(time);
  };

  // Handle mouse move
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;

      const time = getTimeFromPosition(e.clientX);

      switch (isDragging) {
        case 'playhead':
          onSeek(time);
          break;
        case 'start':
          if (time < trimEnd - 0.1) {
            onTrimChange(time, trimEnd);
          }
          break;
        case 'end':
          if (time > trimStart + 0.1) {
            onTrimChange(trimStart, time);
          }
          break;
      }
    },
    [isDragging, trimStart, trimEnd, onSeek, onTrimChange]
  );

  // Handle mouse up
  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
  }, []);

  // Add/remove global mouse listeners
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Generate time markers
  const generateTimeMarkers = () => {
    const markers = [];
    const interval = duration > 60 ? 10 : duration > 30 ? 5 : 1;
    const count = Math.ceil(duration / interval);

    for (let i = 0; i <= count; i++) {
      const time = i * interval;
      if (time > duration) break;

      const position = getPositionFromTime(time);
      const mins = Math.floor(time / 60);
      const secs = Math.floor(time % 60);
      const label = `${mins}:${secs.toString().padStart(2, '0')}`;

      markers.push(
        <div
          key={time}
          className="absolute flex flex-col items-center"
          style={{ left: `${position}%` }}
        >
          <div className="h-2 w-px bg-slate-500" />
          <span className="text-xs text-slate-500 mt-1">{label}</span>
        </div>
      );
    }

    return markers;
  };

  const playheadPosition = getPositionFromTime(currentTime);
  const trimStartPosition = getPositionFromTime(trimStart);
  const trimEndPosition = getPositionFromTime(trimEnd);

  return (
    <div className="select-none">
      {/* Time markers */}
      <div className="relative h-6 mb-2">
        {generateTimeMarkers()}
      </div>

      {/* Timeline track */}
      <div
        ref={containerRef}
        className="relative h-16 bg-slate-700 rounded-lg overflow-x-auto cursor-pointer"
        style={{ width: `${100 * zoom}%` }}
        onClick={handleTimelineClick}
      >
        {/* Waveform placeholder / video strip */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-600 via-slate-500 to-slate-600" />

        {/* Trim overlay - left (excluded) */}
        <div
          className="absolute top-0 bottom-0 left-0 bg-black/60"
          style={{ width: `${trimStartPosition}%` }}
        />

        {/* Trim overlay - right (excluded) */}
        <div
          className="absolute top-0 bottom-0 right-0 bg-black/60"
          style={{ width: `${100 - trimEndPosition}%` }}
        />

        {/* Trim region highlight */}
        <div
          className="absolute top-0 bottom-0 border-2 border-blue-500 bg-blue-500/10"
          style={{
            left: `${trimStartPosition}%`,
            width: `${trimEndPosition - trimStartPosition}%`,
          }}
        />

        {/* Trim start handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize group z-10"
          style={{ left: `calc(${trimStartPosition}% - 8px)` }}
          onMouseDown={(e) => handleMouseDown(e, 'start')}
        >
          <div className="absolute top-0 bottom-0 left-1/2 w-1 bg-blue-500 group-hover:bg-blue-400 transition-colors">
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-8 bg-blue-500 group-hover:bg-blue-400 rounded-sm flex items-center justify-center">
              <div className="w-0.5 h-4 bg-white/50" />
            </div>
          </div>
        </div>

        {/* Trim end handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize group z-10"
          style={{ left: `calc(${trimEndPosition}% - 8px)` }}
          onMouseDown={(e) => handleMouseDown(e, 'end')}
        >
          <div className="absolute top-0 bottom-0 left-1/2 w-1 bg-blue-500 group-hover:bg-blue-400 transition-colors">
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-8 bg-blue-500 group-hover:bg-blue-400 rounded-sm flex items-center justify-center">
              <div className="w-0.5 h-4 bg-white/50" />
            </div>
          </div>
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500 cursor-ew-resize z-20"
          style={{ left: `${playheadPosition}%` }}
          onMouseDown={(e) => handleMouseDown(e, 'playhead')}
        >
          <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-3 text-xs text-slate-500 flex items-center justify-center gap-4">
        <span>Click to seek</span>
        <span>|</span>
        <span>Drag blue handles to trim</span>
        <span>|</span>
        <span>Drag red playhead to scrub</span>
      </div>
    </div>
  );
};

export default Timeline;
