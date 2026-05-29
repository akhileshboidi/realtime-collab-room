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
  const localVideoRef = useRef();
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
      // Store original video track for later restoration
      originalVideoTrack.current = stream.getVideoTracks()[0];
      return stream;
    } catch (err) {
      console.error('Error accessing media devices:', err);
      alert('Could not access camera/microphone. Please check permissions.');
    }
  };

  const startScreenShare = async () => {
    if (!localStream) {
      await startLocalStream(); // ensure camera stream exists first
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      
      // Replace video track in all peer connections
      const oldVideoTrack = localStream.getVideoTracks()[0];
      localStream.removeTrack(oldVideoTrack);
      localStream.addTrack(screenTrack);
      
      // Update local video element
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      
      // Renegotiate all peer connections
      for (const [peerId, pc] of Object.entries(peerConnections.current)) {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
          await sender.replaceTrack(screenTrack);
        }
        // Recreate offer/answer for this peer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call-user', {
          toUserId: peerId,
          offer: offer,
          roomId
        });
      }
      
      setScreenSharing(true);
      
      // When screen sharing stops (user clicks stop in browser UI)
      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      console.error('Screen share error:', err);
    }
  };

  const stopScreenShare = async () => {
    if (!screenSharing) return;
    // Restore original camera video track
    if (originalVideoTrack.current) {
      const oldScreenTrack = localStream.getVideoTracks()[0];
      localStream.removeTrack(oldScreenTrack);
      localStream.addTrack(originalVideoTrack.current);
      
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      
      // Renegotiate all peer connections
      for (const [peerId, pc] of Object.entries(peerConnections.current)) {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
          await sender.replaceTrack(originalVideoTrack.current);
        }
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call-user', {
          toUserId: peerId,
          offer: offer,
          roomId
        });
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
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) { /* ignore */ }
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

  const remoteVideoElements = Object.entries(remoteStreams).map(([peerId, stream]) => (
    <div key={peerId} className="relative bg-black rounded-lg overflow-hidden w-64 h-48">
      <video autoPlay playsInline ref={ref => { if (ref && ref.srcObject !== stream) ref.srcObject = stream; }} className="w-full h-full object-cover" />
      <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">Participant</div>
    </div>
  ));

  return (
    <div className="bg-gray-900 rounded-lg p-4 mb-4">
      <div className="flex flex-wrap gap-4 justify-center">
        <div className="relative bg-black rounded-lg overflow-hidden w-64 h-48">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">You</div>
        </div>
        {remoteVideoElements}
      </div>
      <div className="flex justify-center space-x-4 mt-4">
        {!callActive ? (
          <button onClick={startCall} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition">
            Start Call
          </button>
        ) : (
          <>
            <button onClick={toggleVideo} className={`px-4 py-2 rounded-lg transition ${videoEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'} text-white`}>
              {videoEnabled ? '📹 Disable Video' : '📷 Enable Video'}
            </button>
            <button onClick={toggleAudio} className={`px-4 py-2 rounded-lg transition ${audioEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'} text-white`}>
              {audioEnabled ? '🎤 Mute' : '🔇 Unmute'}
            </button>
            <button
              onClick={screenSharing ? stopScreenShare : startScreenShare}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition"
            >
              {screenSharing ? '🖥️ Stop Sharing' : '🖥️ Share Screen'}
            </button>
            <button onClick={endCall} className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition">
              End Call
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoCall;