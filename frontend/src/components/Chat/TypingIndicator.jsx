import React from 'react';

const TypingIndicator = ({ typingUsers }) => {
  if (!typingUsers.length) return null;
  const text = typingUsers.length === 1 ? `${typingUsers[0].username} is typing...` : `${typingUsers.length} people are typing...`;
  return (
    <div className="px-4 py-2 flex items-center gap-2 text-sm text-gray-400 border-t border-gray-700">
      <div className="flex gap-1">
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></span>
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-300"></span>
      </div>
      <span>{text}</span>
    </div>
  );
};

export default TypingIndicator;