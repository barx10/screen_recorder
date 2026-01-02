# Screen Recorder

A desktop screen recording and video editing application built with Electron, React, and TypeScript.

## Features

### Screen Recording
- Select any screen, window, or application to record
- 1920x1080 resolution recording with VP9 codec
- Real-time recording preview
- Pause/resume functionality
- Recording timer display
- Automatic save to Videos folder

### Video Editor
- Load and preview recorded videos
- Interactive timeline with zoom controls
- Visual trim functionality with draggable handles
- Preview trimmed sections before export
- Export to MP4 (H.264) or WebM (VP9)
- Multiple quality presets (high/medium/low)

### YouTube Upload
- Google OAuth 2.0 authentication
- Direct upload to YouTube
- Customizable video metadata:
  - Title and description
  - Tags
  - Privacy settings (public/private/unlisted)
  - Category selection
- Real-time upload progress tracking
- Resumable uploads for large files

## Tech Stack

- **Electron** - Desktop application framework
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **FFmpeg** - Video processing
- **googleapis** - YouTube Data API integration
- **electron-store** - Local settings persistence

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
```

### YouTube API Configuration

To enable YouTube upload functionality:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable the YouTube Data API v3
4. Create OAuth 2.0 credentials (Desktop application)
5. Add your credentials to `.env`:

```env
YOUTUBE_CLIENT_ID=your_client_id_here
YOUTUBE_CLIENT_SECRET=your_client_secret_here
YOUTUBE_REDIRECT_URI=http://localhost:8080/oauth2callback
```

### Development

```bash
# Run in development mode
npm run dev
```

This starts:
- Vite dev server for the renderer process (port 5173)
- Electron main process with hot reload

### Building

```bash
# Build for production
npm run build

# Package the application
npm run pack

# Create distributable
npm run dist
```

## Project Structure

```
screen_recorder/
├── src/
│   ├── main/              # Electron main process
│   │   ├── main.ts        # Main entry point
│   │   ├── preload.ts     # Preload script for IPC
│   │   ├── ffmpeg.ts      # FFmpeg handlers
│   │   └── youtube.ts     # YouTube API handlers
│   ├── renderer/          # React renderer process
│   │   ├── components/    # Reusable UI components
│   │   ├── views/         # Main view components
│   │   ├── store/         # Zustand state store
│   │   ├── hooks/         # Custom React hooks
│   │   └── styles/        # CSS styles
│   └── shared/            # Shared types and constants
├── dist/                  # Build output
└── release/               # Packaged applications
```

## Usage

### Recording

1. Launch the application
2. Select "Record" from the sidebar
3. Choose a screen or window to record
4. Click "Start Recording"
5. Use pause/resume as needed
6. Click "Stop Recording" when finished

### Editing

1. Open a recorded video in the Editor
2. Use the timeline to navigate
3. Drag the blue handles to set trim points
4. Click "Preview Trim" to preview the selection
5. Click "Export" to save the trimmed video

### Uploading

1. Go to the Upload section
2. Sign in with your Google account
3. Select a video file
4. Fill in the video details
5. Click "Upload to YouTube"

## License

MIT
