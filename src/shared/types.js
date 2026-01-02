"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IPC_CHANNELS = void 0;
// IPC channel names
exports.IPC_CHANNELS = {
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
};
//# sourceMappingURL=types.js.map