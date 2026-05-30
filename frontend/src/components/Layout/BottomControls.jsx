import React from 'react';

const BottomControls = ({ callActive, videoEnabled, audioEnabled, screenSharing, onToggleVideo, onToggleAudio, onToggleScreenShare, onEndCall, onToggleWhiteboardMode, whiteboardMode }) => (
  <div className="h-16 bg-gray-800/80 backdrop-blur-md border-t border-gray-700 flex items-center justify-center gap-4 px-4">
    <button onClick={onToggleVideo} className={`p-2 rounded-xl ${videoEnabled ? 'bg-cyan-500/30' : 'bg-red-500/50'}`}>
      {videoEnabled ? '📹' : '📷'}
    </button>
    <button onClick={onToggleAudio} className={`p-2 rounded-xl ${audioEnabled ? 'bg-cyan-500/30' : 'bg-red-500/50'}`}>
      {audioEnabled ? '🎤' : '🔇'}
    </button>
    <button onClick={onToggleScreenShare} className={`p-2 rounded-xl ${screenSharing ? 'bg-green-500/50' : 'bg-gray-700'}`}>
      🖥️
    </button>
    <button onClick={onToggleWhiteboardMode} className={`p-2 rounded-xl ${whiteboardMode ? 'bg-purple-500/50' : 'bg-gray-700'}`}>
      🎨
    </button>
    <button onClick={onEndCall} className="p-2 rounded-xl bg-red-500/80 hover:bg-red-600">
      📞 End
    </button>
  </div>
);
export default BottomControls;