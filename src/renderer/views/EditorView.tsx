import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import VideoPlayer from '../components/VideoPlayer';
import Timeline from '../components/Timeline';
import ExportModal from '../components/ExportModal';

const EditorView: React.FC = () => {
  const {
    editor,
    setVideoPath,
    setVideoMetadata,
    setTrimRange,
    setIsPlaying,
    setCurrentTime,
    setIsExporting,
    setExportProgress,
    setCurrentView,
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [zoom, setZoom] = useState(1);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Load video file
  const handleOpenFile = async () => {
    try {
      const filePath = await window.electronAPI.selectVideoFile();
      if (filePath) {
        await loadVideo(filePath);
      }
    } catch (err) {
      setError('Failed to open file');
      console.error(err);
    }
  };

  // Load video and get metadata
  const loadVideo = async (filePath: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Try to get metadata from ffprobe
      const metadata = await window.electronAPI.getVideoMetadata(filePath);
      setVideoPath(filePath);
      setVideoMetadata(metadata);
      setTrimRange({ start: 0, end: metadata.duration });
    } catch (err: any) {
      console.error('Failed to get metadata via ffprobe:', err);
      // Fallback: just set the path and get duration from video element
      setVideoPath(filePath);
      setError(null); // Clear error, we'll use video element fallback
    } finally {
      setIsLoading(false);
    }
  };
  
  // Fallback: Get duration from video element when metadata loads
  const handleVideoLoadedMetadata = useCallback(() => {
    console.log('Video metadata loaded from element');
    if (videoRef.current) {
      const video = videoRef.current;
      const duration = video.duration;
      console.log('Video duration from element:', duration, 'width:', video.videoWidth, 'height:', video.videoHeight);

      // Only update if we don't have valid metadata yet
      if (duration && !isNaN(duration) && isFinite(duration) &&
          (!editor.videoMetadata || isNaN(editor.videoMetadata.duration))) {
        const metadata = {
          duration,
          width: video.videoWidth || 1920,
          height: video.videoHeight || 1080,
          fps: 30,
          codec: 'unknown',
          format: 'unknown',
          size: 0,
        };
        console.log('Setting metadata from video element:', metadata);
        setVideoMetadata(metadata);
        setTrimRange({ start: 0, end: duration });
      }
    }
  }, [setVideoMetadata, setTrimRange, editor.videoMetadata]);

  // Load video from recording if exists
  useEffect(() => {
    if (editor.videoPath && !editor.videoMetadata) {
      loadVideo(editor.videoPath);
    }
  }, [editor.videoPath]);

  // Handle play/pause
  const togglePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (editor.isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!editor.isPlaying);
    }
  }, [editor.isPlaying, setIsPlaying]);

  // Handle time update
  const handleTimeUpdate = useCallback(
    (time: number) => {
      setCurrentTime(time);
    },
    [setCurrentTime]
  );

  // Handle seek
  const handleSeek = useCallback((time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, [setCurrentTime]);

  // Handle trim range change
  const handleTrimRangeChange = useCallback(
    (start: number, end: number) => {
      setTrimRange({ start, end });
      // Seek to start if current time is outside range
      if (videoRef.current) {
        if (editor.currentTime < start) {
          videoRef.current.currentTime = start;
        } else if (editor.currentTime > end) {
          videoRef.current.currentTime = end;
        }
      }
    },
    [editor.currentTime, setTrimRange]
  );

  // Preview trimmed section
  const handlePreviewTrim = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = editor.trimRange.start;
      videoRef.current.play();
      setIsPlaying(true);
    }
  }, [editor.trimRange.start, setIsPlaying]);

  // Check if current time is past trim end
  useEffect(() => {
    if (
      editor.isPlaying &&
      editor.currentTime >= editor.trimRange.end &&
      videoRef.current
    ) {
      videoRef.current.pause();
      videoRef.current.currentTime = editor.trimRange.start;
      setIsPlaying(false);
    }
  }, [editor.currentTime, editor.isPlaying, editor.trimRange, setIsPlaying]);

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  // Calculate trimmed duration
  const trimmedDuration = editor.trimRange.end - editor.trimRange.start;

  return (
    <div className="h-full flex flex-col p-6">
      {/* Header */}
      <header className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Video Editor</h1>
          <p className="text-slate-400 mt-1">
            Trim and export your recorded videos
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleOpenFile} className="btn btn-secondary">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z"
              />
            </svg>
            Open Video
          </button>
          {editor.videoPath && (
            <button
              onClick={() => setShowExportModal(true)}
              className="btn btn-primary"
              disabled={editor.isExporting}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              Export
            </button>
          )}
        </div>
      </header>

      {/* Error message */}
      {error && (
        <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {/* Main content */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <svg
              className="w-12 h-12 mx-auto animate-spin text-blue-500"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="mt-4 text-slate-400">Loading video...</p>
          </div>
        </div>
      ) : !editor.videoPath ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-800 flex items-center justify-center">
              <svg
                className="w-12 h-12 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              No video loaded
            </h2>
            <p className="text-slate-400 mb-6">
              Open a video file or record a new one
            </p>
            <div className="flex gap-3 justify-center">
              <button onClick={handleOpenFile} className="btn btn-primary">
                Open Video
              </button>
              <button
                onClick={() => setCurrentView('recording')}
                className="btn btn-secondary"
              >
                Record New
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Video player */}
          <div className="flex-1 min-h-0 mb-4">
            <VideoPlayer
              ref={videoRef}
              src={editor.videoPath}
              isPlaying={editor.isPlaying}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setIsPlaying(false)}
              onPlayPause={togglePlayPause}
              onLoadedMetadata={handleVideoLoadedMetadata}
            />
          </div>

          {/* Video info and trim info */}
          <div className="flex items-center justify-between mb-2 text-sm">
            <div className="flex items-center gap-4 text-slate-400">
              <span>
                Current: <span className="text-white font-mono">{formatTime(editor.currentTime)}</span>
              </span>
              <span>
                Duration: <span className="text-white font-mono">{formatTime(editor.videoMetadata?.duration || 0)}</span>
              </span>
            </div>
            <div className="flex items-center gap-4 text-slate-400">
              <span>
                Trim: <span className="text-blue-400 font-mono">{formatTime(editor.trimRange.start)}</span>
                {' - '}
                <span className="text-blue-400 font-mono">{formatTime(editor.trimRange.end)}</span>
              </span>
              <span>
                Output: <span className="text-green-400 font-mono">{formatTime(trimmedDuration)}</span>
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePreviewTrim}
                  className="btn btn-secondary text-sm py-1"
                >
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Preview Trim
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">Zoom:</span>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm text-white w-8">{zoom}x</span>
              </div>
            </div>

            <Timeline
              duration={editor.videoMetadata?.duration || 0}
              currentTime={editor.currentTime}
              trimStart={editor.trimRange.start}
              trimEnd={editor.trimRange.end}
              zoom={zoom}
              onSeek={handleSeek}
              onTrimChange={handleTrimRangeChange}
            />
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && editor.videoPath && (
        <ExportModal
          videoPath={editor.videoPath}
          trimRange={editor.trimRange}
          onClose={() => setShowExportModal(false)}
          onExportComplete={(outputPath) => {
            setShowExportModal(false);
            // Could open in editor or show success message
          }}
        />
      )}
    </div>
  );
};

export default EditorView;
