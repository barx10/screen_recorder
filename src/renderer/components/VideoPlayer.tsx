import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface VideoPlayerProps {
  src: string;
  isPlaying: boolean;
  onTimeUpdate: (time: number) => void;
  onEnded: () => void;
  onPlayPause: () => void;
  onLoadedMetadata?: () => void;
}

const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
  ({ src, isPlaying, onTimeUpdate, onEnded, onPlayPause, onLoadedMetadata }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    // Forward the ref
    useImperativeHandle(ref, () => videoRef.current!);

    // Handle time update
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;

      const handleTimeUpdate = () => {
        onTimeUpdate(video.currentTime);
      };

      video.addEventListener('timeupdate', handleTimeUpdate);
      return () => video.removeEventListener('timeupdate', handleTimeUpdate);
    }, [onTimeUpdate]);

    // Handle ended
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;

      video.addEventListener('ended', onEnded);
      return () => video.removeEventListener('ended', onEnded);
    }, [onEnded]);

    // Convert file path to custom media protocol
    // Encode the path to handle special characters and Windows backslashes
    const videoUrl = src.startsWith('/') || src.includes(':\\')
      ? `media://${encodeURIComponent(src)}`
      : src;

    console.log('VideoPlayer loading:', videoUrl);

    return (
      <div className="relative h-full bg-black rounded-lg overflow-hidden group">
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full object-contain"
          onClick={onPlayPause}
          onLoadedMetadata={() => {
            console.log('Video loadedmetadata event fired');
            onLoadedMetadata?.();
          }}
          onLoadedData={() => console.log('Video loadeddata event fired')}
          onError={(e) => {
            const video = e.target as HTMLVideoElement;
            console.error('Video load error:', video.error?.message || 'Unknown error', 'Code:', video.error?.code, 'URL:', videoUrl);
          }}
          onCanPlay={() => console.log('Video can play')}
          preload="metadata"
        />

        {/* Play/Pause overlay */}
        <div
          className={`absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity ${
            isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
          }`}
        >
          <button
            onClick={onPlayPause}
            className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            {isPlaying ? (
              <svg
                className="w-10 h-10 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg
                className="w-10 h-10 text-white ml-1"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
