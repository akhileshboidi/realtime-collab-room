import React, { useState, useEffect, useRef } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import { useSocket } from '../../contexts/SocketContext';

const ChatContainer = ({ roomId, userId, username, isConnected }) => {
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const { socket } = useSocket();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!socket) return;
    socket.on('new-message', (msg) => setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]));
    socket.on('user-typing', ({ userId: tid, username: tun, isTyping }) => {
      setTypingUsers(prev => isTyping ? [...prev.filter(u => u.userId !== tid), { userId: tid, username: tun }] : prev.filter(u => u.userId !== tid));
    });
    return () => { socket.off('new-message'); socket.off('user-typing'); };
  }, [socket]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = (text) => {
    if (!text.trim() || !socket || !isConnected) return;
    socket.sendMessage(roomId, text, userId, username);
  };
  const startTyping = () => socket.startTyping(roomId, userId, username);
  const stopTyping = () => socket.stopTyping(roomId, userId);

  return (
    <div className="flex flex-col h-full">
      <div className="bg-gradient-to-r from-cyan-500 to-purple-500 p-4 rounded-t-2xl">
        <h3 className="text-lg font-semibold">💬 Live Chat</h3>
        <p className="text-sm opacity-90">Room {roomId}</p>
      </div>
      <MessageList messages={messages} currentUserId={userId} />
      {typingUsers.length > 0 && <TypingIndicator typingUsers={typingUsers} />}
      <MessageInput onSend={sendMessage} onTypingStart={startTyping} onTypingStop={stopTyping} isConnected={isConnected} />
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatContainer;