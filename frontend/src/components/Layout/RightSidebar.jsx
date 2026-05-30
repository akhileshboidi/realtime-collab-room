import React, { useState } from 'react';
import ChatContainer from '../Chat/ChatContainer';
import ParticipantsList from '../Room/ParticipantsList';

const RightSidebar = ({ roomId, userId, username, isConnected, participants, currentUserId }) => {
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="w-80 bg-gray-800/90 border-l border-gray-700 flex flex-col">
      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 text-center transition ${activeTab === 'chat' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-gray-200'}`}
        >
          💬 Chat
        </button>
        <button
          onClick={() => setActiveTab('participants')}
          className={`flex-1 py-3 text-center transition ${activeTab === 'participants' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-gray-200'}`}
        >
          👥 Participants ({participants.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'chat' ? (
          <ChatContainer roomId={roomId} userId={userId} username={username} isConnected={isConnected} />
        ) : (
          <ParticipantsList participants={participants} currentUserId={currentUserId} />
        )}
      </div>
    </div>
  );
};

export default RightSidebar;