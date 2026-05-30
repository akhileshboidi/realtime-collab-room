import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      <div className="container mx-auto px-4 py-16 flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-4">
          CollabRoom
        </h1>
        <p className="text-xl text-gray-300 max-w-2xl mb-12">
          Real‑time whiteboard, video calls, and chat – all in one place.
          Collaborate with your team instantly.
        </p>

        <div className="flex flex-wrap gap-4 justify-center mb-12">
          <Link
            to="/dashboard"
            className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-semibold transition"
          >
            Go to Dashboard
          </Link>
          <Link
            to="/login"
            className="px-8 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl font-semibold transition"
          >
            Login / Register
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl">
          <div className="glass-card p-6">
            <h3 className="text-2xl font-bold mb-2">✨ Create Room</h3>
            <p className="text-gray-300 mb-4">Start a new collaboration session instantly.</p>
            <Link to="/dashboard" className="text-cyan-400 hover:underline">Get started →</Link>
          </div>
          <div className="glass-card p-6">
            <h3 className="text-2xl font-bold mb-2">🎨 Real‑time Whiteboard</h3>
            <p className="text-gray-300 mb-4">Draw, sketch, and share ideas live.</p>
            <Link to="/dashboard" className="text-cyan-400 hover:underline">Try it →</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;