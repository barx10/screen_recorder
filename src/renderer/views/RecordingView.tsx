import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import { DesktopSource } from '../../shared/types';
import SourcePicker from '../components/SourcePicker';
import RecordingControls from '../components/RecordingControls';
import RecordingPreview from '../components/RecordingPreview';

const RecordingView: React.FC = () => {
  const {
    recording,
    setSelectedSource,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    updateDuration,
    setRecordedFilePath,
    setCurrentView,
    setVideoPath,
  } = useAppStore();

  const [sources, setSources] = useState<DesktopSource[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSourcePicker, setShowSourcePicker] = useState(true);
  const [includeMicrophone, setIncludeMicrophone] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedDurationRef = useRef<number>(0);

  // Load available sources
  const loadSources = useCallback(async () => {
    setIsLoadingSources(true);
    setError(null);
    try {
      // Check if electronAPI is available
      if (!window.electronAPI) {
        throw new Error('Electron API is not available. Please restart the application.');
      }
      
      console.log('Fetching sources...');
      const availableSources = await window.electronAPI.getSources();
      console.log('Got sources:', availableSources.length);
      setSources(availableSources);
      
      if (availableSources.length === 0) {
        setError('No screens or windows found. Please grant screen recording permission in System Preferences > Privacy & Security > Screen Recording.');
      }
    } catch (err: any) {
      console.error('Failed to load sources:', err);
      setError(err.message || 'Failed to load screen sources');
    } finally {
      setIsLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    console.log('RecordingView mounted');
    loadSources();
  }, [loadSources]);

  // Start timer
  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now() - pausedDurationRef.current * 1000;
    timerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      updateDuration(elapsed);
    }, 100);
  }, [updateDuration]);

  // Stop timer
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Handle source selection
  const handleSourceSelect = (source: DesktopSource) => {
    setSelectedSource(source);
    setShowSourcePicker(false);
  };

  // Start recording
  const handleStartRecording = async () => {
    console.log('Start recording clicked');
    
    if (!recording.selectedSource) {
      console.error('No source selected');
      setError('No source selected. Please select a screen or window first.');
      return;
    }

    console.log('Selected source:', recording.selectedSource.id);
    setError(null);
    chunksRef.current = [];
    pausedDurationRef.current = 0;

    try {
      console.log('Requesting media stream...');

      // Get video stream from desktop
      const videoStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          // @ts-ignore - Electron-specific constraints using deprecated format
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: recording.selectedSource.id,
            minWidth: 1280,
            maxWidth: 1920,
            minHeight: 720,
            maxHeight: 1080,
            minFrameRate: 1,
            maxFrameRate: 30,
          },
        } as any,
      });

      console.log('Video stream obtained successfully');

      // Try to get microphone audio if enabled
      let combinedStream = videoStream;
      if (includeMicrophone) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
            },
            video: false,
          });
          console.log('Microphone stream obtained');
          audioStreamRef.current = audioStream;

          // Combine video and audio tracks
          combinedStream = new MediaStream([
            ...videoStream.getVideoTracks(),
            ...audioStream.getAudioTracks(),
          ]);
        } catch (audioErr) {
          console.warn('Could not get microphone access, recording without audio:', audioErr);
          // Continue without audio
        }
      }

      streamRef.current = combinedStream;

      // Create MediaRecorder with VP9 codec
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      
      console.log('Creating MediaRecorder with mimeType:', mimeType);

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 8000000, // 8 Mbps
      });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        console.log('Data available, size:', event.data.size);
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        setError('Recording error occurred');
      };

      mediaRecorder.onstop = async () => {
        console.log('MediaRecorder stopped, processing...');
        // Create blob from chunks
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const buffer = await blob.arrayBuffer();

        // Generate filename
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `recording_${timestamp}.webm`;

        // Save to file
        const result = await window.electronAPI.saveRecording(buffer, filename);

        if (result.success && result.filePath) {
          setRecordedFilePath(result.filePath);
          setVideoPath(result.filePath);
        } else {
          setError(result.error || 'Failed to save recording');
        }

        // Cleanup
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((track) => track.stop());
          audioStreamRef.current = null;
        }
      };

      // Start recording
      mediaRecorder.start(1000); // Collect data every second
      startRecording();
      startTimer();
      console.log('Recording started successfully');
    } catch (err: any) {
      console.error('Failed to start recording:', err);
      const errorMessage = err.message || 'Unknown error';
    }
  };

  // Stop recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    stopRecording();
    stopTimer();
  };

  // Pause recording
  const handlePauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      pausedDurationRef.current = recording.duration;
      pauseRecording();
      stopTimer();
    }
  };

  // Resume recording
  const handleResumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      resumeRecording();
      startTimer();
    }
  };

  // Open in editor
  const handleOpenInEditor = () => {
    if (recording.recordedFilePath) {
      setCurrentView('editor');
    }
  };

  // New recording
  const handleNewRecording = () => {
    setRecordedFilePath(null);
    setShowSourcePicker(true);
    loadSources();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stopTimer]);

  return (
    <div className="h-full flex flex-col p-6">
      {/* Header */}
      <header className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Screen Recording</h1>
          <p className="text-slate-400 mt-1">
            {showSourcePicker
              ? 'Select a screen, window, or application to record'
              : recording.isRecording
              ? 'Recording in progress...'
              : recording.selectedSource
              ? 'Click "Start Recording" to begin'
              : 'Select a source to begin'}
          </p>
        </div>
        {/* Microphone toggle */}
        {!recording.isRecording && (
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMicrophone}
              onChange={(e) => setIncludeMicrophone(e.target.checked)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-blue-500"
            />
            <span className="text-sm text-slate-300 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              Microphone
            </span>
          </label>
        )}
      </header>

      {/* Error message */}
      {error && (
        <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {showSourcePicker && !recording.isRecording && !recording.recordedFilePath ? (
          <SourcePicker
            sources={sources}
            selectedSource={recording.selectedSource}
            onSelect={handleSourceSelect}
            onRefresh={loadSources}
            isLoading={isLoadingSources}
          />
        ) : recording.recordedFilePath && !recording.isRecording ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="card max-w-lg w-full text-center">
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
              <h2 className="text-xl font-semibold text-white mb-2">
                Recording Saved!
              </h2>
              <p className="text-slate-400 mb-6 text-sm break-all">
                {recording.recordedFilePath}
              </p>
              <div className="flex gap-3 justify-center">
                <button onClick={handleNewRecording} className="btn btn-secondary">
                  New Recording
                </button>
                <button onClick={handleOpenInEditor} className="btn btn-primary">
                  Open in Editor
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <RecordingPreview
              source={recording.selectedSource}
              stream={streamRef.current}
            />
            <RecordingControls
              isRecording={recording.isRecording}
              isPaused={recording.isPaused}
              duration={recording.duration}
              onStart={handleStartRecording}
              onStop={handleStopRecording}
              onPause={handlePauseRecording}
              onResume={handleResumeRecording}
              onChangeSource={() => setShowSourcePicker(true)}
              disabled={!recording.selectedSource}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default RecordingView;
