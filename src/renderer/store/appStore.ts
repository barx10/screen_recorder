import { create } from 'zustand';
import type { DesktopSource, TrimRange, VideoMetadata } from '../../shared/types';

export type ViewType = 'recording' | 'editor' | 'upload';

interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  selectedSource: DesktopSource | null;
  recordedFilePath: string | null;
}

interface EditorState {
  videoPath: string | null;
  videoMetadata: VideoMetadata | null;
  trimRange: TrimRange;
  isPlaying: boolean;
  currentTime: number;
  isExporting: boolean;
  exportProgress: number;
}

interface UploadState {
  isAuthenticated: boolean;
  isUploading: boolean;
  uploadProgress: number;
  lastUploadedUrl: string | null;
}

interface AppState {
  currentView: ViewType;
  recording: RecordingState;
  editor: EditorState;
  upload: UploadState;

  // View actions
  setCurrentView: (view: ViewType) => void;

  // Recording actions
  setRecordingState: (state: Partial<RecordingState>) => void;
  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  setSelectedSource: (source: DesktopSource | null) => void;
  setRecordedFilePath: (path: string | null) => void;
  updateDuration: (duration: number) => void;

  // Editor actions
  setEditorState: (state: Partial<EditorState>) => void;
  setVideoPath: (path: string | null) => void;
  setVideoMetadata: (metadata: VideoMetadata | null) => void;
  setTrimRange: (range: TrimRange) => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTime: (time: number) => void;
  setExportProgress: (progress: number) => void;
  setIsExporting: (exporting: boolean) => void;

  // Upload actions
  setUploadState: (state: Partial<UploadState>) => void;
  setIsAuthenticated: (authenticated: boolean) => void;
  setUploadProgress: (progress: number) => void;
  setIsUploading: (uploading: boolean) => void;
  setLastUploadedUrl: (url: string | null) => void;

  // Reset
  resetRecording: () => void;
  resetEditor: () => void;
  resetUpload: () => void;
}

const initialRecordingState: RecordingState = {
  isRecording: false,
  isPaused: false,
  duration: 0,
  selectedSource: null,
  recordedFilePath: null,
};

const initialEditorState: EditorState = {
  videoPath: null,
  videoMetadata: null,
  trimRange: { start: 0, end: 0 },
  isPlaying: false,
  currentTime: 0,
  isExporting: false,
  exportProgress: 0,
};

const initialUploadState: UploadState = {
  isAuthenticated: false,
  isUploading: false,
  uploadProgress: 0,
  lastUploadedUrl: null,
};

export const useAppStore = create<AppState>((set) => ({
  currentView: 'recording',
  recording: initialRecordingState,
  editor: initialEditorState,
  upload: initialUploadState,

  // View actions
  setCurrentView: (view) => set({ currentView: view }),

  // Recording actions
  setRecordingState: (state) =>
    set((prev) => ({ recording: { ...prev.recording, ...state } })),

  startRecording: () =>
    set((prev) => ({
      recording: { ...prev.recording, isRecording: true, isPaused: false, duration: 0 },
    })),

  stopRecording: () =>
    set((prev) => ({
      recording: { ...prev.recording, isRecording: false, isPaused: false },
    })),

  pauseRecording: () =>
    set((prev) => ({
      recording: { ...prev.recording, isPaused: true },
    })),

  resumeRecording: () =>
    set((prev) => ({
      recording: { ...prev.recording, isPaused: false },
    })),

  setSelectedSource: (source) =>
    set((prev) => ({
      recording: { ...prev.recording, selectedSource: source },
    })),

  setRecordedFilePath: (path) =>
    set((prev) => ({
      recording: { ...prev.recording, recordedFilePath: path },
    })),

  updateDuration: (duration) =>
    set((prev) => ({
      recording: { ...prev.recording, duration },
    })),

  // Editor actions
  setEditorState: (state) =>
    set((prev) => ({ editor: { ...prev.editor, ...state } })),

  setVideoPath: (path) =>
    set((prev) => ({
      editor: { ...prev.editor, videoPath: path },
    })),

  setVideoMetadata: (metadata) =>
    set((prev) => ({
      editor: {
        ...prev.editor,
        videoMetadata: metadata,
        trimRange: metadata ? { start: 0, end: metadata.duration } : { start: 0, end: 0 },
      },
    })),

  setTrimRange: (range) =>
    set((prev) => ({
      editor: { ...prev.editor, trimRange: range },
    })),

  setIsPlaying: (playing) =>
    set((prev) => ({
      editor: { ...prev.editor, isPlaying: playing },
    })),

  setCurrentTime: (time) =>
    set((prev) => ({
      editor: { ...prev.editor, currentTime: time },
    })),

  setExportProgress: (progress) =>
    set((prev) => ({
      editor: { ...prev.editor, exportProgress: progress },
    })),

  setIsExporting: (exporting) =>
    set((prev) => ({
      editor: { ...prev.editor, isExporting: exporting },
    })),

  // Upload actions
  setUploadState: (state) =>
    set((prev) => ({ upload: { ...prev.upload, ...state } })),

  setIsAuthenticated: (authenticated) =>
    set((prev) => ({
      upload: { ...prev.upload, isAuthenticated: authenticated },
    })),

  setUploadProgress: (progress) =>
    set((prev) => ({
      upload: { ...prev.upload, uploadProgress: progress },
    })),

  setIsUploading: (uploading) =>
    set((prev) => ({
      upload: { ...prev.upload, isUploading: uploading },
    })),

  setLastUploadedUrl: (url) =>
    set((prev) => ({
      upload: { ...prev.upload, lastUploadedUrl: url },
    })),

  // Reset actions
  resetRecording: () => set({ recording: initialRecordingState }),
  resetEditor: () => set({ editor: initialEditorState }),
  resetUpload: () =>
    set((prev) => ({
      upload: { ...initialUploadState, isAuthenticated: prev.upload.isAuthenticated },
    })),
}));
