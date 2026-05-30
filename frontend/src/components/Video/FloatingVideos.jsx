import React from 'react';

const FloatingVideos = ({ localStream, remoteStreams, currentUserId }) => (
  <div className="fixed bottom-20 right-4 flex flex-col gap-2 z-30">
    {localStream && (
      <div className="w-32 h-24 bg-black rounded-xl overflow-hidden shadow-lg border-2 border-cyan-400">
        <video autoPlay muted playsInline ref={r => r && (r.srcObject = localStream)} className="w-full h-full object-cover" />
        <div className="absolute bottom-1 left-1 text-xs bg-black/60 px-1 rounded">You</div>
      </div>
    )}
    {remoteStreams.map(({ peerId, stream }) => (
      <div key={peerId} className="w-32 h-24 bg-black rounded-xl overflow-hidden shadow-lg border border-white/30">
        <video autoPlay playsInline ref={r => r && (r.srcObject = stream)} className="w-full h-full object-cover" />
      </div>
    ))}
  </div>
);

export default FloatingVideos;