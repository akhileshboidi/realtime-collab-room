import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { createRoom, joinRoom } from '../services/api';
import { getRecentRooms, clearRecentRooms, addRecentRoom } from '../utils/roomStorage';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [roomName, setRoomName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [recentRooms, setRecentRooms] = useState([]);

  useEffect(() => {
    setRecentRooms(getRecentRooms());
  }, []);

  const refreshRecentRooms = () => {
    setRecentRooms(getRecentRooms());
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await createRoom({ name: roomName });
      const { roomId, name } = res.data.room;
      addRecentRoom(roomId, name);
      refreshRecentRooms();
      navigate(`/room/${roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Creation failed');
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await joinRoom(roomId);
      addRecentRoom(roomId, `Room ${roomId}`);
      refreshRecentRooms();
      navigate(`/room/${roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Room not found');
      setLoading(false);
    }
  };

  const handleClearRecent = () => {
    clearRecentRooms();
    setRecentRooms([]);
  };

  const handleJoinRecent = (roomId) => {
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-200">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Create Room Card */}
          <div className="glass-card p-6">
            <h2 className="text-2xl font-semibold mb-4">🚀 Create a Room</h2>
            <form onSubmit={handleCreateRoom}>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name"
                className="w-full mb-4 px-4 py-2 bg-gray-800 border border-gray-600 rounded-xl focus:ring-2 focus:ring-cyan-400"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-medium transition"
              >
                {loading ? 'Creating...' : 'Create Room'}
              </button>
            </form>
          </div>

          {/* Join Room Card */}
          <div className="glass-card p-6">
            <h2 className="text-2xl font-semibold mb-4">🔗 Join a Room</h2>
            <form onSubmit={handleJoinRoom}>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                placeholder="Room ID"
                className="w-full mb-4 px-4 py-2 bg-gray-800 border border-gray-600 rounded-xl focus:ring-2 focus:ring-cyan-400"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 bg-purple-600 hover:bg-purple-500 rounded-xl font-medium transition"
              >
                {loading ? 'Joining...' : 'Join Room'}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Rooms Section */}
        {recentRooms.length > 0 && (
          <div className="glass-card p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">📁 Recent Rooms</h2>
              <button
                onClick={handleClearRecent}
                className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition"
              >
                Clear History
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentRooms.map((room) => (
                <button
                  key={room.roomId}
                  onClick={() => handleJoinRecent(room.roomId)}
                  className="flex justify-between items-center p-3 bg-gray-800/50 hover:bg-gray-700 rounded-xl transition border border-gray-700 hover:border-cyan-500/40"
                >
                  <span className="truncate">{room.roomName}</span>
                  <span className="text-xs text-gray-400 font-mono">{room.roomId}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;