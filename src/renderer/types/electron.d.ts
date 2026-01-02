import type {
  DesktopSource,
  VideoMetadata,
  ExportOptions,
  VideoUploadMetadata,
  YouTubeCredentials,
} from '../../shared/types';

export interface ElectronAPI {
  getSources: () => Promise<DesktopSource[]>;
  saveRecording: (
    buffer: ArrayBuffer,
    filename: string
  ) => Promise<{ success: boolean; filePath?: string; error?: string }>;
  getVideosPath: () => Promise<string>;
  selectVideoFile: () => Promise<string | null>;
  getVideoMetadata: (filePath: string) => Promise<VideoMetadata>;
  trimVideo: (
    options: ExportOptions
  ) => Promise<{ success: boolean; outputPath?: string; error?: string }>;
  onTrimProgress: (callback: (progress: number) => void) => () => void;
  exportVideo: (
    options: ExportOptions
  ) => Promise<{ success: boolean; outputPath?: string; error?: string }>;
  onExportProgress: (callback: (progress: number) => void) => () => void;
  youtubeAuth: () => Promise<{ success: boolean; error?: string }>;
  checkYoutubeAuth: () => Promise<{
    isAuthenticated: boolean;
    credentials?: YouTubeCredentials;
  }>;
  youtubeLogout: () => Promise<void>;
  youtubeUpload: (
    filePath: string,
    metadata: VideoUploadMetadata
  ) => Promise<{ success: boolean; videoId?: string; videoUrl?: string; error?: string }>;
  onYoutubeUploadProgress: (
    callback: (progress: { bytesUploaded: number; totalBytes: number }) => void
  ) => () => void;
  getAppVersion: () => Promise<string>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
