import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { joinRoom } from '../services/api';

const JoinRoomPage = () => {
  const [roomId, setRoomId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await joinRoom(roomId);
      navigate(`/room/${roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join room');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="glass-card p-8">
          <h1 className="text-4xl font-bold gradient-text text-center mb-8">Join a Room</h1>
          {error && <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200">{error}</div>}
          <form onSubmit={handleSubmit}>
            <input type="text" value={roomId} onChange={(e) => setRoomId(e.target.value.toUpperCase())} placeholder="Room ID" className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-400 mb-6" />
            <button type="submit" disabled={loading} className="w-full btn-primary py-3 bg-gradient-to-r from-green-500 to-emerald-500">{loading ? 'Joining...' : 'Join Room'}</button>
          </form>
          <Link to="/" className="block text-center mt-4 text-cyan-400 hover:underline">Or create new room</Link>
        </div>
      </div>
    </div>
  );
};

export default JoinRoomPage;