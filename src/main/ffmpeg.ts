import { ipcMain, BrowserWindow, app } from 'electron';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';
import path from 'path';
import fs from 'fs';
import { IPC_CHANNELS, ExportOptions, VideoMetadata } from '../shared/types';

// Set FFmpeg and FFprobe paths
console.log('FFmpeg path:', ffmpegInstaller.path);
console.log('FFprobe path:', ffprobeInstaller.path);
ffmpeg.setFfmpegPath(ffmpegInstaller.path);
ffmpeg.setFfprobePath(ffprobeInstaller.path);

let mainWindow: BrowserWindow | null = null;

export function setupFFmpegHandlers(window: BrowserWindow | null): void {
  mainWindow = window;

  // Get video metadata
  ipcMain.handle(
    IPC_CHANNELS.GET_VIDEO_METADATA,
    async (_event, filePath: string): Promise<VideoMetadata> => {
      return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
          if (err) {
            reject(err);
            return;
          }

          const videoStream = metadata.streams.find(
            (s) => s.codec_type === 'video'
          );

          if (!videoStream) {
            reject(new Error('No video stream found'));
            return;
          }

          const stats = fs.statSync(filePath);

          resolve({
            duration: metadata.format.duration || 0,
            width: videoStream.width || 0,
            height: videoStream.height || 0,
            fps: eval(videoStream.r_frame_rate || '0') || 0,
            codec: videoStream.codec_name || 'unknown',
            format: metadata.format.format_name || 'unknown',
            size: stats.size,
          });
        });
      });
    }
  );

  // Trim video
  ipcMain.handle(
    IPC_CHANNELS.TRIM_VIDEO,
    async (
      _event,
      options: ExportOptions
    ): Promise<{ success: boolean; outputPath?: string; error?: string }> => {
      const { inputPath, outputPath, trimRange } = options;

      return new Promise((resolve) => {
        const duration = trimRange.end - trimRange.start;

        ffmpeg(inputPath)
          .setStartTime(trimRange.start)
          .setDuration(duration)
          .outputOptions([
            '-c:v libx264',
            '-preset medium',
            '-crf 23',
            '-c:a aac',
            '-b:a 128k',
          ])
          .output(outputPath)
          .on('progress', (progress) => {
            const percent = progress.percent || 0;
            mainWindow?.webContents.send(IPC_CHANNELS.TRIM_PROGRESS, percent);
          })
          .on('end', () => {
            resolve({ success: true, outputPath });
          })
          .on('error', (err) => {
            console.error('FFmpeg trim error:', err);
            resolve({ success: false, error: err.message });
          })
          .run();
      });
    }
  );

  // Export video with more options
  ipcMain.handle(
    IPC_CHANNELS.EXPORT_VIDEO,
    async (
      _event,
      options: ExportOptions
    ): Promise<{ success: boolean; outputPath?: string; error?: string }> => {
      const { inputPath, outputPath, trimRange, format, quality } = options;

      return new Promise((resolve) => {
        const duration = trimRange.end - trimRange.start;

        // Quality presets
        const qualityPresets = {
          high: { crf: 18, preset: 'slow', audioBitrate: '192k' },
          medium: { crf: 23, preset: 'medium', audioBitrate: '128k' },
          low: { crf: 28, preset: 'fast', audioBitrate: '96k' },
        };

        const preset = qualityPresets[quality];

        let command = ffmpeg(inputPath)
          .setStartTime(trimRange.start)
          .setDuration(duration);

        if (format === 'mp4') {
          command = command.outputOptions([
            '-c:v libx264',
            `-preset ${preset.preset}`,
            `-crf ${preset.crf}`,
            '-c:a aac',
            `-b:a ${preset.audioBitrate}`,
            '-movflags +faststart',
          ]);
        } else {
          // WebM format
          command = command.outputOptions([
            '-c:v libvpx-vp9',
            `-crf ${preset.crf}`,
            '-b:v 0',
            '-c:a libopus',
            `-b:a ${preset.audioBitrate}`,
          ]);
        }

        command
          .output(outputPath)
          .on('progress', (progress) => {
            const percent = progress.percent || 0;
            mainWindow?.webContents.send(IPC_CHANNELS.EXPORT_PROGRESS, percent);
          })
          .on('end', () => {
            resolve({ success: true, outputPath });
          })
          .on('error', (err) => {
            console.error('FFmpeg export error:', err);
            resolve({ success: false, error: err.message });
          })
          .run();
      });
    }
  );
}

// Helper function to generate output filename
export function generateOutputFilename(
  inputPath: string,
  suffix: string,
  format: string
): string {
  const dir = path.dirname(inputPath);
  const basename = path.basename(inputPath, path.extname(inputPath));
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(dir, `${basename}_${suffix}_${timestamp}.${format}`);
}
