import React, { useState } from 'react';

const MessageInput = ({ onSend, onTypingStart, onTypingStop, isConnected }) => {
  const [msg, setMsg] = useState('');
  let timeout;
  const handleTyping = () => {
    onTypingStart();
    clearTimeout(timeout);
    timeout = setTimeout(() => onTypingStop(), 1000);
  };
  const submit = (e) => {
    e.preventDefault();
    if (!msg.trim()) return;
    onSend(msg);
    setMsg('');
    onTypingStop();
  };
  return (
    <form onSubmit={submit} className="p-4 bg-gray-800/50 border-t border-gray-700 rounded-b-2xl">
      <div className="flex gap-2">
        <input type="text" value={msg} onChange={(e) => { setMsg(e.target.value); handleTyping(); }} placeholder={isConnected ? "Type a message..." : "Connecting..."} disabled={!isConnected} className="flex-1 px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-50" />
        <button type="submit" disabled={!isConnected || !msg.trim()} className="px-5 py-2 btn-primary">Send</button>
      </div>
    </form>
  );
};

export default MessageInput;