import {
  app,
  BrowserWindow,
  ipcMain,
  desktopCapturer,
  dialog,
  shell,
  protocol,
  net,
} from 'electron';
import path from 'path';
import fs from 'fs';
import { IPC_CHANNELS } from '../shared/types';
import { setupFFmpegHandlers } from './ffmpeg';
import { setupYouTubeHandlers } from './youtube';
import Store from 'electron-store';

const store = new Store();

// Register custom protocol as privileged (must be before app.ready)
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

async function createWindow(): Promise<void> {
  const preloadPath = path.join(__dirname, 'preload.bundle.js');
  console.log('Loading preload script from:', preloadPath);
  console.log('Preload script exists:', fs.existsSync(preloadPath));
  
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: preloadPath,
      webSecurity: false, // Allow loading local files via media:// protocol
    },
    // Only use hiddenInset on macOS - it causes issues on Windows
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' } : {}),
    show: false,
  });

  if (isDev) {
    // Load from Vite dev server on port 5173
    try {
      await mainWindow.loadURL('http://localhost:5173');
      console.log('Loaded from port 5173');
    } catch (e) {
      console.log('Port 5173 failed, trying 5174...');
      try {
        await mainWindow.loadURL('http://localhost:5174');
        console.log('Loaded from port 5174');
      } catch (e2) {
        console.log('Loading from file...');
        await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
      }
    }
    mainWindow.webContents.openDevTools();
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.show();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Desktop capturer handler
ipcMain.handle(IPC_CHANNELS.GET_SOURCES, async () => {
  try {
    console.log('Getting desktop sources...');
    const sources = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: true,
    });
    
    console.log(`Found ${sources.length} sources`);

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail.toDataURL(),
      display_id: source.display_id,
      appIcon: source.appIcon?.toDataURL() || null,
    }));
  } catch (error) {
    console.error('Failed to get sources:', error);
    return []; // Return empty array instead of throwing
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
app.whenReady().then(async () => {
  // Register custom protocol to serve local video files
  protocol.handle('media', (request) => {
    const url = request.url.replace('media://', '');
    const decodedPath = decodeURIComponent(url);
    console.log('Loading media file:', decodedPath);
    // Convert Windows backslashes to forward slashes for file:// URL
    // and ensure proper file:// URL format (file:///C:/path on Windows)
    const normalizedPath = decodedPath.replace(/\\/g, '/');
    const fileUrl = normalizedPath.match(/^[A-Za-z]:/)
      ? `file:///${normalizedPath}` // Windows absolute path
      : `file://${normalizedPath}`;  // Unix absolute path
    console.log('Fetching:', fileUrl);
    return net.fetch(fileUrl);
  });

  await createWindow();
  setupFFmpegHandlers(mainWindow);
  setupYouTubeHandlers(mainWindow, store);

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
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

    // Allow navigation to OAuth URLs and local dev servers
    if (
      parsedUrl.hostname === 'accounts.google.com' ||
      parsedUrl.hostname === 'localhost'
    ) {
      return;
    }

    // Prevent navigation to other URLs
    event.preventDefault();
  });

  contents.setWindowOpenHandler(({ url }) => {
    // Open external links in browser
    if (url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
});
