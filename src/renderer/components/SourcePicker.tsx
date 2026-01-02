import React from 'react';
import { DesktopSource } from '../../shared/types';

interface SourcePickerProps {
  sources: DesktopSource[];
  selectedSource: DesktopSource | null;
  onSelect: (source: DesktopSource) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

const SourcePicker: React.FC<SourcePickerProps> = ({
  sources,
  selectedSource,
  onSelect,
  onRefresh,
  isLoading,
}) => {
  // Separate screens from windows
  const screens = sources.filter((s) => s.id.startsWith('screen:'));
  const windows = sources.filter((s) => s.id.startsWith('window:'));

  return (
    <div className="flex-1 overflow-auto">
      {/* Refresh button */}
      <div className="flex justify-end mb-4">
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="btn btn-secondary text-sm"
        >
          {isLoading ? (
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
              Loading...
            </>
          ) : (
            <>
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
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Refresh
            </>
          )}
        </button>
      </div>

      {/* Screens section */}
      {screens.length > 0 && (
        <section className="mb-6">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            Entire Screen
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {screens.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                isSelected={selectedSource?.id === source.id}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      )}

      {/* Windows section */}
      {windows.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <svg
              className="w-5 h-5 text-purple-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
              />
            </svg>
            Application Windows
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {windows.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                isSelected={selectedSource?.id === source.id}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      )}

      {sources.length === 0 && !isLoading && (
        <div className="flex flex-col items-center justify-center h-64 text-slate-400">
          <svg
            className="w-16 h-16 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
          <p>No sources found</p>
          <button onClick={onRefresh} className="btn btn-primary mt-4">
            Refresh Sources
          </button>
        </div>
      )}
    </div>
  );
};

interface SourceCardProps {
  source: DesktopSource;
  isSelected: boolean;
  onSelect: (source: DesktopSource) => void;
}

const SourceCard: React.FC<SourceCardProps> = ({
  source,
  isSelected,
  onSelect,
}) => {
  return (
    <button
      onClick={() => onSelect(source)}
      className={`source-card ${isSelected ? 'selected' : ''}`}
    >
      <div className="aspect-video bg-slate-900 rounded overflow-hidden mb-2">
        <img
          src={source.thumbnail}
          alt={source.name}
          className="w-full h-full object-contain"
        />
      </div>
      <div className="flex items-center gap-2">
        {source.appIcon && (
          <img
            src={source.appIcon}
            alt=""
            className="w-4 h-4 object-contain"
          />
        )}
        <span className="text-sm text-white truncate flex-1 text-left">
          {source.name}
        </span>
      </div>
    </button>
  );
};

export default SourcePicker;
