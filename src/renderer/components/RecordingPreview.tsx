import React, { useEffect, useRef } from 'react';
import { DesktopSource } from '../../shared/types';

interface RecordingPreviewProps {
  source: DesktopSource | null;
  stream: MediaStream | null;
}

const RecordingPreview: React.FC<RecordingPreviewProps> = ({
  source,
  stream,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(console.error);
    }
  }, [stream]);

  if (!source) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-900 rounded-lg">
        <div className="text-center text-slate-400">
          <svg
            className="w-16 h-16 mx-auto mb-4"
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
          <p>No source selected</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 mb-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {source.appIcon && (
            <img src={source.appIcon} alt="" className="w-5 h-5" />
          )}
          <span className="text-sm font-medium text-slate-300">{source.name}</span>
        </div>
        {!stream && (
          <div className="flex items-center gap-2 text-blue-400 text-sm">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Ready to record
          </div>
        )}
      </div>
      <div className="flex-1 video-container min-h-0">
        {stream ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          <img
            src={source.thumbnail}
            alt={source.name}
            className="w-full h-full object-contain"
          />
        )}
      </div>
    </div>
  );
};

export default RecordingPreview;
