import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../contexts/SocketContext';

const VideoCall = ({ roomId, userId, username, participants }) => {
  const { socket, isConnected } = useSocket();
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [callActive, setCallActive] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef({});
  const peerConnections = useRef({});
  const callInitiated = useRef(false);
  const pendingOffers = useRef(new Set());
  const mounted = useRef(true);
  const originalVideoTrack = useRef(null);

  const configuration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  };

  const startLocalStream = async () => {
    if (localStream) return localStream;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (mounted.current) setLocalStream(stream);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      originalVideoTrack.current = stream.getVideoTracks()[0];
      return stream;
    } catch (err) {
      console.error('Error accessing media devices:', err);
      alert('Could not access camera/microphone. Please check permissions.');
    }
  };

  const startScreenShare = async () => {
    if (!localStream) await startLocalStream();
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      const oldVideoTrack = localStream.getVideoTracks()[0];
      localStream.removeTrack(oldVideoTrack);
      localStream.addTrack(screenTrack);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      for (const [peerId, pc] of Object.entries(peerConnections.current)) {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) await sender.replaceTrack(screenTrack);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call-user', { toUserId: peerId, offer, roomId });
      }
      setScreenSharing(true);
      screenTrack.onended = () => stopScreenShare();
    } catch (err) { console.error('Screen share error:', err); }
  };

  const stopScreenShare = async () => {
    if (!screenSharing) return;
    if (originalVideoTrack.current) {
      const oldScreenTrack = localStream.getVideoTracks()[0];
      localStream.removeTrack(oldScreenTrack);
      localStream.addTrack(originalVideoTrack.current);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      for (const [peerId, pc] of Object.entries(peerConnections.current)) {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) await sender.replaceTrack(originalVideoTrack.current);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call-user', { toUserId: peerId, offer, roomId });
      }
    }
    setScreenSharing(false);
  };

  const stopLocalStream = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      if (mounted.current) setLocalStream(null);
    }
  };

  const createPeerConnection = (peerId, targetSocketId, isInitiator, stream) => {
    if (peerConnections.current[peerId]) return peerConnections.current[peerId];
    const pc = new RTCPeerConnection(configuration);
    peerConnections.current[peerId] = pc;
    if (stream) {
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
    }
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', { toUserId: peerId, candidate: event.candidate, roomId });
      }
    };
    pc.ontrack = (event) => {
      console.log(`Received remote stream from ${peerId}`);
      if (mounted.current) {
        setRemoteStreams(prev => ({ ...prev, [peerId]: event.streams[0] }));
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        if (mounted.current) {
          setRemoteStreams(prev => {
            const newStreams = { ...prev };
            delete newStreams[peerId];
            return newStreams;
          });
        }
        delete peerConnections.current[peerId];
      }
    };
    return pc;
  };

  const startCall = async () => {
    if (callInitiated.current) return;
    callInitiated.current = true;
    const stream = await startLocalStream();
    if (!stream) return;
    const otherParticipants = participants.filter(p => p.userId !== userId);
    for (const p of otherParticipants) {
      if (pendingOffers.current.has(p.userId)) continue;
      pendingOffers.current.add(p.userId);
      const pc = createPeerConnection(p.userId, p.socketId, true, stream);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call-user', { toUserId: p.userId, offer, roomId });
    }
    if (mounted.current) setCallActive(true);
  };

  const endCall = () => {
    Object.values(peerConnections.current).forEach(pc => pc.close());
    peerConnections.current = {};
    if (mounted.current) setRemoteStreams({});
    stopLocalStream();
    if (mounted.current) setCallActive(false);
    callInitiated.current = false;
    pendingOffers.current.clear();
    setScreenSharing(false);
    socket.emit('end-call', { roomId, userId });
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) videoTrack.enabled = !videoEnabled;
      if (mounted.current) setVideoEnabled(!videoEnabled);
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) audioTrack.enabled = !audioEnabled;
      if (mounted.current) setAudioEnabled(!audioEnabled);
    }
  };

  const toggleVideoFullscreen = (videoElement) => {
    if (!videoElement) return;
    if (!document.fullscreenElement) {
      videoElement.requestFullscreen().catch(err => console.error(err));
    } else {
      document.exitFullscreen();
    }
  };

  // Effect to attach remote streams to video elements
  useEffect(() => {
    Object.entries(remoteStreams).forEach(([peerId, stream]) => {
      const videoEl = remoteVideoRefs.current[peerId];
      if (videoEl && videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
    });
  }, [remoteStreams]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!socket || !isConnected) return;
    const handleIncomingCall = async ({ fromUserId, offer }) => {
      if (peerConnections.current[fromUserId]) return;
      const caller = participants.find(p => p.userId === fromUserId);
      if (!caller) return;
      const stream = await startLocalStream();
      if (!stream) return;
      const pc = createPeerConnection(caller.userId, caller.socketId, false, stream);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer-call', { toUserId: caller.userId, answer, roomId });
      if (mounted.current) setCallActive(true);
    };
    const handleCallAnswered = async ({ fromUserId, answer }) => {
      const pc = peerConnections.current[fromUserId];
      if (!pc) return;
      if (pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        pendingOffers.current.delete(fromUserId);
      }
    };
    const handleIceCandidate = async ({ fromUserId, candidate }) => {
      const pc = peerConnections.current[fromUserId];
      if (pc && candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (err) { }
      }
    };
    const handleCallEnded = ({ userId: endedByUserId }) => {
      if (endedByUserId !== userId) {
        const pc = peerConnections.current[endedByUserId];
        if (pc) pc.close();
        delete peerConnections.current[endedByUserId];
        if (mounted.current) {
          setRemoteStreams(prev => {
            const newStreams = { ...prev };
            delete newStreams[endedByUserId];
            return newStreams;
          });
        }
      } else {
        endCall();
      }
    };
    socket.on('incoming-call', handleIncomingCall);
    socket.on('call-answered', handleCallAnswered);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('call-ended', handleCallEnded);
    return () => {
      socket.off('incoming-call', handleIncomingCall);
      socket.off('call-answered', handleCallAnswered);
      socket.off('ice-candidate', handleIceCandidate);
      socket.off('call-ended', handleCallEnded);
    };
  }, [socket, isConnected, participants, roomId, userId]);

  return (
    <div className="w-full h-full bg-gray-900 flex flex-col p-3 gap-3">

      {/* VIDEO GRID */}
      <div className="flex flex-wrap gap-4 justify-center items-center flex-1 overflow-auto">

        {/* LOCAL VIDEO */}
        <div className="relative group rounded-2xl overflow-hidden shadow-xl border border-gray-700 hover:border-cyan-500/40 transition-all duration-300 w-72 h-52 bg-gray-800 p-2">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover rounded-xl bg-black border border-gray-800"
          />
          <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur px-3 py-1 rounded-lg text-xs text-white font-medium">
            You
          </div>
          <button
            onClick={() => toggleVideoFullscreen(localVideoRef.current)}
            className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white rounded-lg px-2 py-1 text-sm opacity-0 group-hover:opacity-100 transition-all duration-200"
            title="Fullscreen"
          >
            ⛶
          </button>
        </div>

        {/* REMOTE VIDEOS */}
        {Object.entries(remoteStreams).map(([peerId, stream]) => {
          // Find participant by userId (peerId)
          const participant = participants.find(p => p.userId === peerId);
          const displayName = participant?.username || 'Participant';
          return (
            <div
              key={peerId}
              className="relative group rounded-2xl overflow-hidden shadow-xl border border-gray-700 hover:border-cyan-500/40 transition-all duration-300 w-72 h-52 bg-gray-800 p-2"
            >
              <video
                ref={(el) => {
                  if (el) remoteVideoRefs.current[peerId] = el;
                }}
                autoPlay
                playsInline
                className="w-full h-full object-cover rounded-xl bg-black border border-gray-800"
              />
              {/* PARTICIPANT LABEL (DYNAMIC) */}
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur px-3 py-1 rounded-lg text-xs text-white font-medium">
                {displayName}
              </div>
              <button
                onClick={() => toggleVideoFullscreen(remoteVideoRefs.current[peerId])}
                className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white rounded-lg px-2 py-1 text-sm opacity-0 group-hover:opacity-100 transition-all duration-200"
                title="Fullscreen"
              >
                ⛶
              </button>
            </div>
          );
        })}
      </div>

      {/* CONTROLS */}
      <div className="flex flex-wrap justify-center gap-3 p-3 border-t border-gray-700 bg-gray-800/50 rounded-2xl">
        {!callActive ? (
          <button onClick={startCall} className="bg-green-600 hover:bg-green-700 px-5 py-2 rounded-xl transition font-medium">
            Start Call
          </button>
        ) : (
          <>
            <button onClick={toggleVideo} className={`px-4 py-2 rounded-xl transition font-medium ${videoEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {videoEnabled ? '📹 Disable' : '📷 Enable'}
            </button>
            <button onClick={toggleAudio} className={`px-4 py-2 rounded-xl transition font-medium ${audioEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {audioEnabled ? '🎤 Mute' : '🔇 Unmute'}
            </button>
            <button onClick={screenSharing ? stopScreenShare : startScreenShare} className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-xl transition font-medium">
              {screenSharing ? '🖥️ Stop Share' : '🖥️ Share Screen'}
            </button>
            <button onClick={endCall} className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-xl transition font-medium">
              End Call
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoCall;