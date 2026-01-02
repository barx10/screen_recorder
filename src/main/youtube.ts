import { ipcMain, BrowserWindow, shell } from 'electron';
import { google, youtube_v3 } from 'googleapis';
import http from 'http';
import url from 'url';
import fs from 'fs';
import Store from 'electron-store';
import {
  IPC_CHANNELS,
  VideoUploadMetadata,
  YouTubeCredentials,
} from '../shared/types';

let mainWindow: BrowserWindow | null = null;
let store: Store | null = null;

// YouTube OAuth2 configuration
const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
];

// Get credentials from environment or store
function getOAuthClient() {
  const clientId = process.env.YOUTUBE_CLIENT_ID || '';
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET || '';
  const redirectUri =
    process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:8080/oauth2callback';

  if (!clientId || !clientSecret) {
    throw new Error(
      'YouTube API credentials not configured. Please set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET environment variables.'
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function setupYouTubeHandlers(
  window: BrowserWindow | null,
  appStore: Store
): void {
  mainWindow = window;
  store = appStore;

  // Check if user is authenticated
  ipcMain.handle(IPC_CHANNELS.CHECK_YOUTUBE_AUTH, async () => {
    try {
      const credentials = store?.get('youtubeCredentials') as
        | YouTubeCredentials
        | undefined;

      if (!credentials) {
        return { isAuthenticated: false };
      }

      // Check if token is expired
      if (Date.now() >= credentials.expiryDate) {
        // Try to refresh the token
        const oauth2Client = getOAuthClient();
        oauth2Client.setCredentials({
          refresh_token: credentials.refreshToken,
        });

        try {
          const { credentials: newCredentials } =
            await oauth2Client.refreshAccessToken();
          const updatedCredentials: YouTubeCredentials = {
            accessToken: newCredentials.access_token!,
            refreshToken: credentials.refreshToken,
            expiryDate: newCredentials.expiry_date!,
          };
          store?.set('youtubeCredentials', updatedCredentials);
          return { isAuthenticated: true, credentials: updatedCredentials };
        } catch {
          // Refresh failed, user needs to re-authenticate
          store?.delete('youtubeCredentials');
          return { isAuthenticated: false };
        }
      }

      return { isAuthenticated: true, credentials };
    } catch (error) {
      console.error('Error checking YouTube auth:', error);
      return { isAuthenticated: false };
    }
  });

  // Start OAuth flow
  ipcMain.handle(IPC_CHANNELS.YOUTUBE_AUTH, async () => {
    return new Promise((resolve) => {
      try {
        const oauth2Client = getOAuthClient();

        // Generate auth URL
        const authUrl = oauth2Client.generateAuthUrl({
          access_type: 'offline',
          scope: YOUTUBE_SCOPES,
          prompt: 'consent',
        });

        // Create local server to handle callback
        const server = http.createServer(async (req, res) => {
          try {
            const queryParams = url.parse(req.url!, true).query;
            const code = queryParams.code as string;

            if (code) {
              // Exchange code for tokens
              const { tokens } = await oauth2Client.getToken(code);

              const credentials: YouTubeCredentials = {
                accessToken: tokens.access_token!,
                refreshToken: tokens.refresh_token!,
                expiryDate: tokens.expiry_date!,
              };

              store?.set('youtubeCredentials', credentials);

              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(`
                <html>
                  <body style="font-family: system-ui; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #1e293b; color: white;">
                    <div style="text-align: center;">
                      <h1>✓ Authentication Successful</h1>
                      <p>You can close this window and return to the application.</p>
                    </div>
                  </body>
                </html>
              `);

              server.close();
              resolve({ success: true });
            } else {
              res.writeHead(400, { 'Content-Type': 'text/html' });
              res.end(`
                <html>
                  <body style="font-family: system-ui; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #1e293b; color: white;">
                    <div style="text-align: center;">
                      <h1>✗ Authentication Failed</h1>
                      <p>Please try again.</p>
                    </div>
                  </body>
                </html>
              `);
              server.close();
              resolve({ success: false, error: 'No authorization code received' });
            }
          } catch (error) {
            console.error('OAuth callback error:', error);
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Authentication failed');
            server.close();
            resolve({ success: false, error: String(error) });
          }
        });

        server.listen(8080, () => {
          // Open auth URL in browser
          shell.openExternal(authUrl);
        });

        // Timeout after 5 minutes
        setTimeout(() => {
          server.close();
          resolve({ success: false, error: 'Authentication timed out' });
        }, 5 * 60 * 1000);
      } catch (error) {
        console.error('YouTube auth error:', error);
        resolve({ success: false, error: String(error) });
      }
    });
  });

  // Logout
  ipcMain.handle(IPC_CHANNELS.YOUTUBE_LOGOUT, async () => {
    store?.delete('youtubeCredentials');
  });

  // Upload video
  ipcMain.handle(
    IPC_CHANNELS.YOUTUBE_UPLOAD,
    async (_event, filePath: string, metadata: VideoUploadMetadata) => {
      try {
        const credentials = store?.get('youtubeCredentials') as
          | YouTubeCredentials
          | undefined;

        if (!credentials) {
          return { success: false, error: 'Not authenticated' };
        }

        const oauth2Client = getOAuthClient();
        oauth2Client.setCredentials({
          access_token: credentials.accessToken,
          refresh_token: credentials.refreshToken,
        });

        const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

        const fileSize = fs.statSync(filePath).size;
        const fileStream = fs.createReadStream(filePath);

        // Track upload progress
        let bytesUploaded = 0;
        fileStream.on('data', (chunk) => {
          bytesUploaded += chunk.length;
          mainWindow?.webContents.send(IPC_CHANNELS.YOUTUBE_UPLOAD_PROGRESS, {
            bytesUploaded,
            totalBytes: fileSize,
          });
        });

        const response = await youtube.videos.insert({
          part: ['snippet', 'status'],
          requestBody: {
            snippet: {
              title: metadata.title,
              description: metadata.description,
              tags: metadata.tags,
              categoryId: metadata.categoryId,
            },
            status: {
              privacyStatus: metadata.privacyStatus,
              selfDeclaredMadeForKids: false,
            },
          },
          media: {
            body: fileStream,
          },
        });

        const videoId = response.data.id;
        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

        return {
          success: true,
          videoId,
          videoUrl,
        };
      } catch (error: unknown) {
        console.error('YouTube upload error:', error);
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        return { success: false, error: errorMessage };
      }
    }
  );
}
