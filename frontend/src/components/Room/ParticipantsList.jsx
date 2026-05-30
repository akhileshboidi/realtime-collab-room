import React from 'react';

const ParticipantsList = ({ participants, currentUserId }) => (
  <div className="glass-card p-4">
    <h3 className="text-xl font-semibold mb-4 gradient-text">👥 Participants</h3>
    <div className="space-y-2">
      {participants.map(p => (
        <div key={p.userId} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition">
          <div className={`w-2 h-2 rounded-full ${p.socketId ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          <span className={`${p.userId === currentUserId ? 'text-cyan-400 font-semibold' : 'text-gray-300'}`}>
            {p.username} {p.userId === currentUserId && '(You)'}
          </span>
        </div>
      ))}
    </div>
  </div>
);

export default ParticipantsList;