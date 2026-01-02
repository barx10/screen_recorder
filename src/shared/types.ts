// Screen recording types
export interface DesktopSource {
  id: string;
  name: string;
  thumbnail: string;
  display_id: string;
  appIcon: string | null;
}

export interface RecordingOptions {
  sourceId: string;
  width: number;
  height: number;
  frameRate: number;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  filePath: string | null;
}

// Video editor types
export interface TrimRange {
  start: number;
  end: number;
}

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  format: string;
  size: number;
}

export interface ExportOptions {
  inputPath: string;
  outputPath: string;
  trimRange: TrimRange;
  format: 'mp4' | 'webm';
  quality: 'high' | 'medium' | 'low';
}

export interface ExportProgress {
  percent: number;
  currentTime: number;
  totalTime: number;
}

// YouTube upload types
export interface YouTubeCredentials {
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
}

export interface VideoUploadMetadata {
  title: string;
  description: string;
  tags: string[];
  privacyStatus: 'private' | 'public' | 'unlisted';
  categoryId: string;
}

export interface UploadProgress {
  bytesUploaded: number;
  totalBytes: number;
  percent: number;
}

export interface UploadResult {
  videoId: string;
  videoUrl: string;
  status: 'success' | 'error';
  error?: string;
}

// IPC channel names
export const IPC_CHANNELS = {
  // Desktop capturer
  GET_SOURCES: 'get-sources',

  // File operations
  SAVE_RECORDING: 'save-recording',
  GET_VIDEOS_PATH: 'get-videos-path',
  SELECT_VIDEO_FILE: 'select-video-file',
  GET_VIDEO_METADATA: 'get-video-metadata',

  // FFmpeg operations
  TRIM_VIDEO: 'trim-video',
  TRIM_PROGRESS: 'trim-progress',
  EXPORT_VIDEO: 'export-video',
  EXPORT_PROGRESS: 'export-progress',

  // YouTube operations
  YOUTUBE_AUTH: 'youtube-auth',
  YOUTUBE_AUTH_CALLBACK: 'youtube-auth-callback',
  YOUTUBE_UPLOAD: 'youtube-upload',
  YOUTUBE_UPLOAD_PROGRESS: 'youtube-upload-progress',
  YOUTUBE_LOGOUT: 'youtube-logout',
  CHECK_YOUTUBE_AUTH: 'check-youtube-auth',

  // App operations
  GET_APP_VERSION: 'get-app-version',
} as const;
