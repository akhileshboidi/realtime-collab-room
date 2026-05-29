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

    // Listen for new messages - ONLY from socket, don't add locally
    const handleNewMessage = (message) => {
      console.log('New message received from socket:', message);
      setMessages(prev => {
        // Check if message already exists to prevent duplicates
        const exists = prev.some(m => m.id === message.id);
        if (!exists) {
          return [...prev, message];
        }
        return prev;
      });
    };

    // Listen for typing indicators
    const handleUserTyping = ({ userId: typingUserId, username: typingUsername, isTyping }) => {
      if (isTyping) {
        setTypingUsers(prev => {
          if (!prev.find(u => u.userId === typingUserId)) {
            return [...prev, { userId: typingUserId, username: typingUsername }];
          }
          return prev;
        });
      } else {
        setTypingUsers(prev => prev.filter(u => u.userId !== typingUserId));
      }
    };

    socket.on('new-message', handleNewMessage);
    socket.on('user-typing', handleUserTyping);

    return () => {
      socket.off('new-message', handleNewMessage);
      socket.off('user-typing', handleUserTyping);
    };
  }, [socket]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (message) => {
    if (message.trim() && socket && isConnected) {
      // Send message through socket - don't add locally
      socket.sendMessage(roomId, message, userId, username);
    } else {
      console.log('Cannot send message - connected:', isConnected);
    }
  };

  const handleTyping = (isTyping) => {
    if (socket && isConnected) {
      if (isTyping) {
        socket.startTyping(roomId, userId, username);
      } else {
        socket.stopTyping(roomId, userId);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
      <div className="bg-blue-600 text-white p-4 rounded-t-lg">
        <h3 className="text-lg font-semibold">💬 Chat Room</h3>
        <p className="text-sm opacity-90">Room ID: {roomId}</p>
        <p className="text-xs opacity-75">
          {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
        </p>
      </div>
      
      <MessageList messages={messages} currentUserId={userId} />
      
      {typingUsers.length > 0 && <TypingIndicator typingUsers={typingUsers} />}
      
      <MessageInput 
        onSendMessage={handleSendMessage}
        onTyping={handleTyping}
        isConnected={isConnected}
      />
      
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatContainer;