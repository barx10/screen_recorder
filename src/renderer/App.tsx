import React from 'react';
import { useAppStore } from './store/appStore';
import Sidebar from './components/Sidebar';
import RecordingView from './views/RecordingView';
import EditorView from './views/EditorView';
import UploadView from './views/UploadView';
import ErrorBoundary from './components/ErrorBoundary';

const App: React.FC = () => {
  const currentView = useAppStore((state) => state.currentView);

  const renderView = () => {
    switch (currentView) {
      case 'recording':
        return <RecordingView />;
      case 'editor':
        return <EditorView />;
      case 'upload':
        return <UploadView />;
      default:
        return <RecordingView />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-900">
        <Sidebar />
        <main className="flex-1 overflow-hidden">
          {renderView()}
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default App;
