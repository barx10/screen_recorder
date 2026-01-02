import React, { useState, useEffect } from 'react';
import { TrimRange } from '../../shared/types';

interface ExportModalProps {
  videoPath: string;
  trimRange: TrimRange;
  onClose: () => void;
  onExportComplete: (outputPath: string) => void;
}

type ExportFormat = 'mp4' | 'webm';
type ExportQuality = 'high' | 'medium' | 'low';

const ExportModal: React.FC<ExportModalProps> = ({
  videoPath,
  trimRange,
  onClose,
  onExportComplete,
}) => {
  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [quality, setQuality] = useState<ExportQuality>('medium');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outputPath, setOutputPath] = useState<string | null>(null);

  // Subscribe to progress updates
  useEffect(() => {
    const unsubscribe = window.electronAPI.onExportProgress((percent) => {
      setProgress(percent);
    });

    return unsubscribe;
  }, []);

  // Generate output filename
  const getOutputFilename = (): string => {
    const baseName = videoPath.replace(/\.[^/.]+$/, '');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `${baseName}_trimmed_${timestamp}.${format}`;
  };

  // Handle export
  const handleExport = async () => {
    // Validate trimRange before export
    if (isNaN(trimRange.start) || isNaN(trimRange.end) || trimRange.end <= trimRange.start) {
      setError('Invalid trim range. Please set valid start and end times.');
      return;
    }
    
    setIsExporting(true);
    setError(null);
    setProgress(0);

    const output = getOutputFilename();

    try {
      const result = await window.electronAPI.exportVideo({
        inputPath: videoPath,
        outputPath: output,
        trimRange,
        format,
        quality,
      });

      if (result.success && result.outputPath) {
        setOutputPath(result.outputPath);
        onExportComplete(result.outputPath);
      } else {
        setError(result.error || 'Export failed');
      }
    } catch (err) {
      setError('Export failed');
      console.error(err);
    } finally {
      setIsExporting(false);
    }
  };

  // Format duration
  const formatDuration = (seconds: number): string => {
    if (isNaN(seconds) || !isFinite(seconds)) {
      return 'NaN';
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Check if values are valid
  const isValidRange = !isNaN(trimRange.start) && !isNaN(trimRange.end) && trimRange.end > trimRange.start;

  const trimmedDuration = trimRange.end - trimRange.start;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md border border-slate-700 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Export Video</h2>
          <button
            onClick={onClose}
            disabled={isExporting}
            className="text-slate-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {outputPath ? (
          // Success state
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Export Complete!</h3>
            <p className="text-slate-400 text-sm break-all mb-6">{outputPath}</p>
            <button onClick={onClose} className="btn btn-primary w-full">
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Trim info */}
            <div className="bg-slate-700/50 rounded-lg p-4 mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Trim Range</span>
                <span className="text-white">
                  {formatDuration(trimRange.start)} - {formatDuration(trimRange.end)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Output Duration</span>
                <span className="text-green-400">{formatDuration(trimmedDuration)}</span>
              </div>
            </div>

            {/* Format selection */}
            <div className="mb-4">
              <label className="label">Format</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setFormat('mp4')}
                  disabled={isExporting}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    format === 'mp4'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-600 hover:border-slate-500'
                  } disabled:opacity-50`}
                >
                  <div className="text-lg font-semibold text-white">MP4</div>
                  <div className="text-xs text-slate-400">H.264 codec</div>
                </button>
                <button
                  onClick={() => setFormat('webm')}
                  disabled={isExporting}
                  className={`p-3 rounded-lg border-2 transition-colors ${
                    format === 'webm'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-600 hover:border-slate-500'
                  } disabled:opacity-50`}
                >
                  <div className="text-lg font-semibold text-white">WebM</div>
                  <div className="text-xs text-slate-400">VP9 codec</div>
                </button>
              </div>
            </div>

            {/* Quality selection */}
            <div className="mb-6">
              <label className="label">Quality</label>
              <div className="grid grid-cols-3 gap-3">
                {(['high', 'medium', 'low'] as ExportQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    disabled={isExporting}
                    className={`p-2 rounded-lg border-2 transition-colors ${
                      quality === q
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-slate-600 hover:border-slate-500'
                    } disabled:opacity-50`}
                  >
                    <div className="text-sm font-medium text-white capitalize">{q}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Progress bar */}
            {isExporting && (
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400">Exporting...</span>
                  <span className="text-white">{Math.round(progress)}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                disabled={isExporting}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="btn btn-primary flex-1"
              >
                {isExporting ? (
                  <>
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Exporting...
                  </>
                ) : (
                  'Export'
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ExportModal;
