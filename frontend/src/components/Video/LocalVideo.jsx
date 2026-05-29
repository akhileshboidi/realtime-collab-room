import React from 'react';

const LocalVideo = ({ videoRef, stream }) => {
  return (
    <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover"
      />
      {stream && (
        <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
          You
        </div>
      )}
    </div>
  );
};

export default LocalVideo;