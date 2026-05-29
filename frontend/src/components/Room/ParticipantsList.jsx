import React from 'react';

const ParticipantsList = ({ participants, currentUserId }) => {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      <h3 className="text-lg font-semibold mb-3">👥 Participants ({participants.length})</h3>
      <div className="space-y-2 max-h-[500px] overflow-y-auto">
        {participants.map((participant) => (
          <div key={participant.userId} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
            <div className={`w-2 h-2 rounded-full ${participant.socketId ? 'bg-green-500' : 'bg-gray-400'}`} />
            <span className={`text-sm ${participant.userId === currentUserId ? 'font-semibold text-blue-600' : 'text-gray-700'}`}>
              {participant.username}
              {participant.userId === currentUserId && ' (You)'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ParticipantsList;