import React from 'react';

const MessageList = ({ messages, currentUserId }) => (
  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-800/30">
    {messages.map((msg, idx) => {
      const isMe = msg.userId === currentUserId;
      return (
        <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[70%] rounded-2xl p-3 ${isMe ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white' : 'glass-card text-gray-200'}`}>
            {!isMe && <p className="text-xs font-semibold mb-1 text-cyan-300">{msg.username}</p>}
            <p className="text-sm">{msg.message}</p>
            <p className="text-xs opacity-70 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
          </div>
        </div>
      );
    })}
  </div>
);

export default MessageList;