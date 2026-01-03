import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import { VideoUploadMetadata } from '../../shared/types';

const YOUTUBE_CATEGORIES = [
  { id: '1', name: 'Film & Animation' },
  { id: '2', name: 'Autos & Vehicles' },
  { id: '10', name: 'Music' },
  { id: '15', name: 'Pets & Animals' },
  { id: '17', name: 'Sports' },
  { id: '20', name: 'Gaming' },
  { id: '22', name: 'People & Blogs' },
  { id: '23', name: 'Comedy' },
  { id: '24', name: 'Entertainment' },
  { id: '25', name: 'News & Politics' },
  { id: '26', name: 'Howto & Style' },
  { id: '27', name: 'Education' },
  { id: '28', name: 'Science & Technology' },
  { id: '29', name: 'Nonprofits & Activism' },
];

const UploadView: React.FC = () => {
  const {
    upload,
    editor,
    setIsAuthenticated,
    setIsUploading,
    setUploadProgress,
    setLastUploadedUrl,
    setCurrentView,
  } = useAppStore();

  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [privacyStatus, setPrivacyStatus] = useState<'private' | 'public' | 'unlisted'>('private');
  const [categoryId, setCategoryId] = useState('28'); // Science & Technology default

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // Set video path from editor if available
  useEffect(() => {
    if (editor.videoPath) {
      setVideoPath(editor.videoPath);
      // Pre-fill title from filename
      const filename = editor.videoPath.split(/[/\\]/).pop() || '';
      const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
      setTitle(nameWithoutExt);
    }
  }, [editor.videoPath]);

  // Subscribe to upload progress
  useEffect(() => {
    const unsubscribe = window.electronAPI.onYoutubeUploadProgress((progress) => {
      const percent = (progress.bytesUploaded / progress.totalBytes) * 100;
      setUploadProgress(percent);
    });

    return unsubscribe;
  }, [setUploadProgress]);

  const checkAuth = async () => {
    setIsCheckingAuth(true);
    try {
      const result = await window.electronAPI.checkYoutubeAuth();
      setIsAuthenticated(result.isAuthenticated);
    } catch (err) {
      console.error('Failed to check auth:', err);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const handleAuthenticate = async () => {
    setIsAuthenticating(true);
    setError(null);

    try {
      const result = await window.electronAPI.youtubeAuth();
      if (result.success) {
        setIsAuthenticated(true);
      } else {
        setError(result.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Authentication failed');
      console.error(err);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    await window.electronAPI.youtubeLogout();
    setIsAuthenticated(false);
    setLastUploadedUrl(null);
  };

  const handleSelectVideo = async () => {
    try {
      const filePath = await window.electronAPI.selectVideoFile();
      if (filePath) {
        setVideoPath(filePath);
        const filename = filePath.split(/[/\\]/).pop() || '';
        const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
        setTitle(nameWithoutExt);
      }
    } catch (err) {
      console.error('Failed to select file:', err);
    }
  };

  const handleUpload = async () => {
    if (!videoPath || !title) return;

    setIsUploading(true);
    setUploadProgress(0);
    setError(null);
    setLastUploadedUrl(null);

    const metadata: VideoUploadMetadata = {
      title,
      description,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      privacyStatus,
      categoryId,
    };

    try {
      const result = await window.electronAPI.youtubeUpload(videoPath, metadata);

      if (result.success && result.videoUrl) {
        setLastUploadedUrl(result.videoUrl);
        setUploadProgress(100);
      } else {
        setError(result.error || 'Upload failed');
      }
    } catch (err) {
      setError('Upload failed');
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const isFormValid = videoPath && title.trim().length > 0;

  if (isCheckingAuth) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <svg
            className="w-12 h-12 mx-auto animate-spin text-blue-500"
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
          <p className="mt-4 text-slate-400">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 overflow-auto">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Upload to YouTube</h1>
          <p className="text-slate-400 mt-1">
            Share your recordings directly to YouTube
          </p>
        </div>
        {upload.isAuthenticated && (
          <button onClick={handleLogout} className="btn btn-secondary text-sm">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Sign Out
          </button>
        )}
      </header>

      {/* Error message */}
      {error && (
        <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {/* Success message */}
      {upload.lastUploadedUrl && (
        <div className="mb-4 p-4 bg-green-500/20 border border-green-500 rounded-lg">
          <div className="flex items-center gap-2 text-green-400 mb-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span className="font-medium">Upload successful!</span>
          </div>
          <a
            href={upload.lastUploadedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 underline break-all"
          >
            {upload.lastUploadedUrl}
          </a>
        </div>
      )}

      {!upload.isAuthenticated ? (
        // Authentication required
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
              <svg
                className="w-12 h-12 text-red-500"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 4-8 4z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Connect Your YouTube Account
            </h2>
            <p className="text-slate-400 mb-6">
              Sign in with Google to upload videos directly to your YouTube channel
            </p>
            <button
              onClick={handleAuthenticate}
              disabled={isAuthenticating}
              className="btn btn-danger px-8"
            >
              {isAuthenticating ? (
                <>
                  <svg
                    className="w-5 h-5 animate-spin"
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
                  Connecting...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 4-8 4z" />
                  </svg>
                  Sign in with Google
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        // Upload form
        <div className="flex-1 flex gap-6">
          {/* Video selection */}
          <div className="w-1/3">
            <div className="card h-full flex flex-col">
              <h3 className="text-lg font-semibold text-white mb-4">Video</h3>

              {videoPath ? (
                <div className="flex-1 flex flex-col">
                  <div className="aspect-video bg-slate-900 rounded-lg mb-4 flex items-center justify-center">
                    <video
                      src={`media://${encodeURIComponent(videoPath)}`}
                      className="max-w-full max-h-full rounded"
                      controls
                    />
                  </div>
                  <p className="text-sm text-slate-400 break-all mb-4">
                    {videoPath.split(/[/\\]/).pop()}
                  </p>
                  <button
                    onClick={handleSelectVideo}
                    className="btn btn-secondary w-full mt-auto"
                    disabled={upload.isUploading}
                  >
                    Change Video
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-700 flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                    </div>
                    <p className="text-slate-400 mb-4">No video selected</p>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={handleSelectVideo}
                        className="btn btn-primary"
                      >
                        Select Video
                      </button>
                      {editor.videoPath && (
                        <button
                          onClick={() => {
                            setVideoPath(editor.videoPath);
                            const filename = editor.videoPath!.split(/[/\\]/).pop() || '';
                            setTitle(filename.replace(/\.[^/.]+$/, ''));
                          }}
                          className="btn btn-secondary text-sm"
                        >
                          Use Current Editor Video
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Metadata form */}
          <div className="flex-1">
            <div className="card">
              <h3 className="text-lg font-semibold text-white mb-4">Details</h3>

              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label htmlFor="title" className="label">
                    Title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input"
                    placeholder="Enter video title"
                    disabled={upload.isUploading}
                    maxLength={100}
                  />
                  <p className="text-xs text-slate-500 mt-1">{title.length}/100</p>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="label">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="textarea"
                    placeholder="Tell viewers about your video"
                    rows={4}
                    disabled={upload.isUploading}
                    maxLength={5000}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    {description.length}/5000
                  </p>
                </div>

                {/* Tags */}
                <div>
                  <label htmlFor="tags" className="label">
                    Tags
                  </label>
                  <input
                    type="text"
                    id="tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="input"
                    placeholder="Separate tags with commas"
                    disabled={upload.isUploading}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Tags help viewers find your video
                  </p>
                </div>

                {/* Category */}
                <div>
                  <label htmlFor="category" className="label">
                    Category
                  </label>
                  <select
                    id="category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="select"
                    disabled={upload.isUploading}
                  >
                    {YOUTUBE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Privacy */}
                <div>
                  <label className="label">Privacy</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['private', 'unlisted', 'public'] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() => setPrivacyStatus(status)}
                        disabled={upload.isUploading}
                        className={`p-3 rounded-lg border-2 transition-colors ${
                          privacyStatus === status
                            ? 'border-blue-500 bg-blue-500/10'
                            : 'border-slate-600 hover:border-slate-500'
                        } disabled:opacity-50`}
                      >
                        <div className="text-sm font-medium text-white capitalize">
                          {status}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload progress */}
                {upload.isUploading && (
                  <div className="mt-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-400">Uploading...</span>
                      <span className="text-white">
                        {Math.round(upload.uploadProgress)}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${upload.uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Upload button */}
                <button
                  onClick={handleUpload}
                  disabled={!isFormValid || upload.isUploading}
                  className="btn btn-danger w-full mt-4"
                >
                  {upload.isUploading ? (
                    <>
                      <svg
                        className="w-5 h-5 animate-spin"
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
                      Uploading to YouTube...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 4-8 4z" />
                      </svg>
                      Upload to YouTube
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadView;
