import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ChatContainer from '../components/Chat/ChatContainer';
import ParticipantsList from '../components/Room/ParticipantsList';
import VideoCall from '../components/Video/VideoCall';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { getRoomDetails } from '../services/api';
import Whiteboard from '../components/Whiteboard/Whiteboard';


const RoomPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [participants, setParticipants] = useState([]);
  const [roomName, setRoomName] = useState('');
  const [loading, setLoading] = useState(true);

  // Initialize room: fetch details and join via socket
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
        console.log('RoomPage participants after set:', participantsList);

        if (isConnected) {
          console.log('Joining room:', roomId);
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

  // Listen for real‑time participant updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleRoomUsersUpdate = ({ participants: roomParticipants }) => {
      console.log('Room users update:', roomParticipants);
      setParticipants(roomParticipants);
    };

    const handleUserLeft = ({ userId, username, participants: updatedParticipants }) => {
      console.log('User left:', username);
      setParticipants(updatedParticipants);
    };

    socket.on('room-users-update', handleRoomUsersUpdate);
    socket.on('user-left', handleUserLeft);

    return () => {
      socket.off('room-users-update', handleRoomUsersUpdate);
      socket.off('user-left', handleUserLeft);
    };
  }, [socket, isConnected]);

  // Debug: log participants changes
  useEffect(() => {
    console.log('RoomPage participants updated:', participants);
  }, [participants]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl text-gray-600 mb-2">Loading room...</div>
          <div className="text-sm text-gray-400">Please wait</div>
        </div>
      </div>
    );
  }

  // Manual refresh button (optional, for debugging)
  const refreshParticipants = async () => {
    const res = await getRoomDetails(roomId);
    const list = res.data.room.participants.map(p => ({
      userId: p.user._id,
      username: p.user.username,
      socketId: p.socketId
    }));
    console.log('Manually fetched participants:', list);
    setParticipants(list);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">{roomName}</h1>
          <p className="text-gray-600">Room ID: {roomId}</p>
          <p className="text-sm text-green-600 mt-1">
            {isConnected ? '🟢 Socket Connected' : '🔴 Socket Disconnected'}
          </p>
          <button
            onClick={refreshParticipants}
            className="mt-2 bg-gray-500 text-white px-3 py-1 text-sm rounded hover:bg-gray-600"
          >
            Refresh Participants
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <VideoCall
              roomId={roomId}
              userId={user?.id}
              username={user?.username}
              participants={participants}
            />
            <Whiteboard roomId={roomId} userId={user?.id} participants={participants} />
            <div className="h-[500px] mt-4">
              <ChatContainer
                roomId={roomId}
                userId={user?.id}
                username={user?.username}
                isConnected={isConnected}
              />
            </div>
            
          </div>
          <div className="lg:col-span-1">
            <ParticipantsList participants={participants} currentUserId={user?.id} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomPage;