import {
  app,
  BrowserWindow,
  ipcMain,
  desktopCapturer,
  dialog,
  shell,
} from 'electron';
import path from 'path';
import fs from 'fs';
import { IPC_CHANNELS } from '../shared/types';
import { setupFFmpegHandlers } from './ffmpeg';
import { setupYouTubeHandlers } from './youtube';
import Store from 'electron-store';

const store = new Store();

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Desktop capturer handler
ipcMain.handle(IPC_CHANNELS.GET_SOURCES, async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: true,
    });

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail.toDataURL(),
      display_id: source.display_id,
      appIcon: source.appIcon?.toDataURL() || null,
    }));
  } catch (error) {
    console.error('Failed to get sources:', error);
    throw error;
  }
});

// Get videos folder path
ipcMain.handle(IPC_CHANNELS.GET_VIDEOS_PATH, () => {
  return app.getPath('videos');
});

// Save recording to file
ipcMain.handle(
  IPC_CHANNELS.SAVE_RECORDING,
  async (_event, buffer: ArrayBuffer, filename: string) => {
    try {
      const videosPath = app.getPath('videos');
      const recordingsPath = path.join(videosPath, 'Screen Recordings');

      // Create directory if it doesn't exist
      if (!fs.existsSync(recordingsPath)) {
        fs.mkdirSync(recordingsPath, { recursive: true });
      }

      const filePath = path.join(recordingsPath, filename);
      fs.writeFileSync(filePath, Buffer.from(buffer));

      return { success: true, filePath };
    } catch (error) {
      console.error('Failed to save recording:', error);
      return { success: false, error: String(error) };
    }
  }
);

// Select video file dialog
ipcMain.handle(IPC_CHANNELS.SELECT_VIDEO_FILE, async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: [
      { name: 'Videos', extensions: ['mp4', 'webm', 'mkv', 'avi', 'mov'] },
    ],
  });

  if (result.canceled) {
    return null;
  }

  return result.filePaths[0];
});

// Get app version
ipcMain.handle(IPC_CHANNELS.GET_APP_VERSION, () => {
  return app.getVersion();
});

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  setupFFmpegHandlers(mainWindow);
  setupYouTubeHandlers(mainWindow, store);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security headers
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);

    // Allow navigation to OAuth URLs
    if (
      parsedUrl.hostname === 'accounts.google.com' ||
      parsedUrl.hostname === 'localhost'
    ) {
      return;
    }

    // Prevent navigation to other URLs
    if (parsedUrl.origin !== 'http://localhost:5173') {
      event.preventDefault();
    }
  });

  contents.setWindowOpenHandler(({ url }) => {
    // Open external links in browser
    if (url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
});
