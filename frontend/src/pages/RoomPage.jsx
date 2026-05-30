import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ChatContainer from '../components/Chat/ChatContainer';
import ParticipantsList from '../components/Room/ParticipantsList';
import VideoCall from '../components/Video/VideoCall';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { getRoomDetails } from '../services/api';
import Whiteboard from '../components/Whiteboard/Whiteboard';
import { addRecentRoom } from '../utils/roomStorage';

const RoomPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [participants, setParticipants] = useState([]); // ensure initial array
  const [roomName, setRoomName] = useState('');
  const [loading, setLoading] = useState(true);
  const [whiteboardExpanded, setWhiteboardExpanded] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');
  const videoContainerRef = useRef(null);
  useEffect(() => {
    if (!user || !socket) return;

    const initRoom = async () => {
      try {
        setLoading(true);
        const response = await getRoomDetails(roomId);
        setRoomName(response.data.room.name);
        const participantsList = response.data.room.participants.map(p => ({
          userId: p.user._id,
          username: p.user.username,
          socketId: p.socketId
        }));

        setParticipants(participantsList);


        addRecentRoom(roomId, response.data.room.name);
        
        if (isConnected) {
          socket.joinRoom(roomId, user.id, user.username);
        }

        setLoading(false);
      } catch (error) {
        console.error('Failed to get room details:', error);
        navigate('/');
      }
    };

    initRoom();
  }, [roomId, user, socket, isConnected, navigate]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleRoomUsersUpdate = ({ participants: roomParticipants }) => {
      setParticipants(roomParticipants || []);
    };

    const handleUserLeft = ({ participants: updatedParticipants }) => {
      setParticipants(updatedParticipants || []);
    };

    socket.on('room-users-update', handleRoomUsersUpdate);
    socket.on('user-left', handleUserLeft);

    return () => {
      socket.off('room-users-update', handleRoomUsersUpdate);
      socket.off('user-left', handleUserLeft);
    };
  }, [socket, isConnected]);
  useEffect(() => {
    return () => {
      if (socket && isConnected) {
        socket.emit('leave-room', { roomId, userId: user?.id, username: user?.username });
        // Do NOT disconnect the socket – keep it alive for future rooms
      }
    };
  }, [socket, isConnected, roomId, user]);

  const toggleFullscreen = () => {
    if (!videoContainerRef.current) return;
    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };
  const handleLeaveRoom = () => {
    // 1. emit leave-room event
    socket.emit('leave-room', { roomId, userId: user.id, username: user.username });
    // 3. navigate to dashboard
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading workspace...</p>
        </div>
      </div>
    );
  }

  // Safe participants count
  const participantCount = participants?.length || 0;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 pt-20">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-4">

        {/* Top Bar Card */}
        <div className="bg-gray-800/80 backdrop-blur border border-gray-700 rounded-2xl shadow-lg p-4 flex justify-between items-center transition-all duration-300 hover:border-cyan-500/40">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              {roomName}
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">Room ID: {roomId}</p>
          </div>
          {/* Folded whiteboard message */}
          {!whiteboardExpanded && (
            <div className="rounded-2xl border border-gray-700 shadow-lg p-4 text-center text-gray-400 bg-gray-800/30 transition-all duration-300 hover:border-cyan-500/40">
              ✏️ Whiteboard is folded. Click "Unfold Whiteboard" to start drawing.
            </div>
          )}
          <button
            onClick={handleLeaveRoom}
            className="px-4 py-1.5 bg-red-600/80 hover:bg-red-600 rounded-xl text-sm font-medium transition"
          >
            Leave Room
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
            <span className="text-sm text-gray-300">{isConnected ? 'Connected' : 'Disconnected'}</span>
            <button
              onClick={() => setWhiteboardExpanded(!whiteboardExpanded)}
              className="px-4 py-1.5 bg-purple-600/80 hover:bg-purple-600 rounded-xl text-sm font-medium transition-all duration-200"
            >
              {whiteboardExpanded ? 'Fold Whiteboard' : 'Unfold Whiteboard'}
            </button>
            <button
              onClick={() => setShowRightPanel(!showRightPanel)}
              className="px-4 py-1.5 bg-gray-700/80 hover:bg-gray-700 rounded-xl text-sm font-medium transition-all duration-200"
            >
              {showRightPanel ? 'Hide Panel' : 'Show Panel'}
            </button>
          </div>
        </div>

        {/* Whiteboard Card (only when expanded) */}
        {whiteboardExpanded && (
          <div className="rounded-2xl border border-gray-700 shadow-lg overflow-hidden transition-all duration-300 hover:border-cyan-500/40">
            <Whiteboard roomId={roomId} userId={user.id} participants={participants} />
          </div>
        )}

        {/* Bottom Split */}
        <div className={`grid h-[70vh]  ${showRightPanel ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'} gap-4`}>
          {/* Video Card */}
          <div className={`${showRightPanel ? 'lg:col-span-2' : 'col-span-1'} rounded-2xl border border-gray-700 shadow-lg overflow-hidden transition-all duration-300 hover:border-cyan-500/40 bg-black`}>
            <div className="relative aspect-video md:aspect-auto" ref={videoContainerRef}>
              <VideoCall
                roomId={roomId}
                userId={user.id}
                username={user.username}
                participants={participants}
              />
              <button
                onClick={toggleFullscreen}
                className="absolute bottom-3 right-3 bg-black/60 hover:bg-black/80 backdrop-blur-sm px-3 py-1 rounded-xl text-xs font-medium transition-all duration-200"
              >
                ⛶ Fullscreen
              </button>
            </div>
          </div>

          {/* Right Panel Card */}
          {showRightPanel && (
            <div className="rounded-2xl border border-gray-700 shadow-lg overflow-hidden transition-all duration-300 hover:border-cyan-500/40 bg-gray-800/50 flex flex-col">
              <div className="flex border-b border-gray-700">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-3 text-center font-medium transition-all duration-200 ${activeTab === 'chat'
                    ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-400/5'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/30'
                    }`}
                >
                  💬 Chat
                </button>
                <button
                  onClick={() => setActiveTab('participants')}
                  className={`flex-1 py-3 text-center font-medium transition-all duration-200 ${activeTab === 'participants'
                    ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-400/5'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/30'
                    }`}
                >
                  👥 Participants ({participantCount})
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                {activeTab === 'chat' ? (
                  <ChatContainer
                    roomId={roomId}
                    userId={user.id}
                    username={user.username}
                    isConnected={isConnected}
                  />
                ) : (
                  <ParticipantsList participants={participants} currentUserId={user.id} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoomPage;