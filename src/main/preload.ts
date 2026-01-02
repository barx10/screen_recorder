import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/types';
import type {
  DesktopSource,
  VideoMetadata,
  ExportOptions,
  VideoUploadMetadata,
  YouTubeCredentials,
} from '../shared/types';

console.log('Preload script is loading...');

// Expose Electron APIs to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Desktop capturer
  getSources: (): Promise<DesktopSource[]> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_SOURCES),

  // File operations
  saveRecording: (
    buffer: ArrayBuffer,
    filename: string
  ): Promise<{ success: boolean; filePath?: string; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.SAVE_RECORDING, buffer, filename),

  getVideosPath: (): Promise<string> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_VIDEOS_PATH),

  selectVideoFile: (): Promise<string | null> =>
    ipcRenderer.invoke(IPC_CHANNELS.SELECT_VIDEO_FILE),

  getVideoMetadata: (filePath: string): Promise<VideoMetadata> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_VIDEO_METADATA, filePath),

  // FFmpeg operations
  trimVideo: (
    options: ExportOptions
  ): Promise<{ success: boolean; outputPath?: string; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.TRIM_VIDEO, options),

  onTrimProgress: (callback: (progress: number) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: number) =>
      callback(progress);
    ipcRenderer.on(IPC_CHANNELS.TRIM_PROGRESS, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.TRIM_PROGRESS, listener);
  },

  exportVideo: (
    options: ExportOptions
  ): Promise<{ success: boolean; outputPath?: string; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.EXPORT_VIDEO, options),

  onExportProgress: (callback: (progress: number) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: number) =>
      callback(progress);
    ipcRenderer.on(IPC_CHANNELS.EXPORT_PROGRESS, listener);
    return () =>
      ipcRenderer.removeListener(IPC_CHANNELS.EXPORT_PROGRESS, listener);
  },

  // YouTube operations
  youtubeAuth: (): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.YOUTUBE_AUTH),

  checkYoutubeAuth: (): Promise<{
    isAuthenticated: boolean;
    credentials?: YouTubeCredentials;
  }> => ipcRenderer.invoke(IPC_CHANNELS.CHECK_YOUTUBE_AUTH),

  youtubeLogout: (): Promise<void> =>
    ipcRenderer.invoke(IPC_CHANNELS.YOUTUBE_LOGOUT),

  youtubeUpload: (
    filePath: string,
    metadata: VideoUploadMetadata
  ): Promise<{ success: boolean; videoId?: string; videoUrl?: string; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.YOUTUBE_UPLOAD, filePath, metadata),

  onYoutubeUploadProgress: (
    callback: (progress: { bytesUploaded: number; totalBytes: number }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      progress: { bytesUploaded: number; totalBytes: number }
    ) => callback(progress);
    ipcRenderer.on(IPC_CHANNELS.YOUTUBE_UPLOAD_PROGRESS, listener);
    return () =>
      ipcRenderer.removeListener(IPC_CHANNELS.YOUTUBE_UPLOAD_PROGRESS, listener);
  },

  // App operations
  getAppVersion: (): Promise<string> =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_APP_VERSION),
});

console.log('Preload script loaded successfully. electronAPI is now available.');

// Type definitions for window.electronAPI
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
