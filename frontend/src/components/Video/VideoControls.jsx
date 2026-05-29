import React from 'react';

const VideoControls = ({ callActive, videoEnabled, audioEnabled, onStartCall, onEndCall, onToggleVideo, onToggleAudio }) => {
  return (
    <div className="flex justify-center space-x-4 mt-4">
      {!callActive ? (
        <button
          onClick={onStartCall}
          className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition"
        >
          Start Call
        </button>
      ) : (
        <>
          <button
            onClick={onToggleVideo}
            className={`px-4 py-2 rounded-lg transition ${
              videoEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'
            } text-white`}
          >
            {videoEnabled ? '📹 Disable Video' : '📷 Enable Video'}
          </button>
          <button
            onClick={onToggleAudio}
            className={`px-4 py-2 rounded-lg transition ${
              audioEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'
            } text-white`}
          >
            {audioEnabled ? '🎤 Mute' : '🔇 Unmute'}
          </button>
          <button
            onClick={onEndCall}
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition"
          >
            End Call
          </button>
        </>
      )}
    </div>
  );
};

export default VideoControls;