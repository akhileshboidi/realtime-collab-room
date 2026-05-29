const handleSendMessage = (io, socket, { roomId, message, userId, username, timestamp }) => {
  const messageData = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    userId: userId,
    username: username, // Make sure username is included
    message: message,
    timestamp: timestamp || new Date().toISOString()
  };
  
  console.log(`📨 Message from ${username} (${userId}) in room ${roomId}: ${message}`);
  
  // Broadcast to ALL users in the room including sender
  io.to(roomId).emit('new-message', messageData);
};

const handleTypingStart = (io, socket, { roomId, userId, username }) => {
  socket.to(roomId).emit('user-typing', { userId, username, isTyping: true });
};

const handleTypingStop = (io, socket, { roomId, userId }) => {
  socket.to(roomId).emit('user-typing', { userId, isTyping: false });
};

module.exports = {
  handleSendMessage,
  handleTypingStart,
  handleTypingStop
};