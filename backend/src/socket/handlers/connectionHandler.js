const roomHandler = require('./roomHandler');
const chatHandler = require('./chatHandler');
const webrtcHandler = require('./webrtcHandler');

const handleConnection = (io, socket) => {
  console.log('New client connected:', socket.id);
  
  socket.on('join-room', (data) => roomHandler.handleJoinRoom(io, socket, data));
  socket.on('leave-room', (data) => roomHandler.handleLeaveRoom(io, socket, data));
  socket.on('send-message', (data) => chatHandler.handleSendMessage(io, socket, data));
  socket.on('typing-start', (data) => chatHandler.handleTypingStart(io, socket, data));
  socket.on('typing-stop', (data) => chatHandler.handleTypingStop(io, socket, data));
  
  // WebRTC signaling
  socket.on('call-user', (data) => webrtcHandler.handleCallUser(io, socket, data));
  socket.on('answer-call', (data) => webrtcHandler.handleAnswerCall(io, socket, data));
  socket.on('ice-candidate', (data) => webrtcHandler.handleIceCandidate(io, socket, data));
  socket.on('end-call', (data) => webrtcHandler.handleEndCall(io, socket, data));
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    roomHandler.handleDisconnect(io, socket);
  });
  socket.on('draw-start', (data) => {
  socket.to(data.roomId).emit('draw-start', data);
});
socket.on('draw-move', (data) => {
  socket.to(data.roomId).emit('draw-move', data);
});
socket.on('draw-end', (data) => {
  socket.to(data.roomId).emit('draw-end', data);
});
socket.on('clear-board', (data) => {
  socket.to(data.roomId).emit('clear-board', data);
});
// ========== SHAPE-BASED WHITEBOARD EVENTS ==========
socket.on('shape-created', (data) => {
  socket.to(data.roomId).emit('shape-created', data);
});

socket.on('shape-moved', (data) => {
  socket.to(data.roomId).emit('shape-moved', data);
});

socket.on('shape-deleted', (data) => {
  socket.to(data.roomId).emit('shape-deleted', data);
});

socket.on('clear-board', (data) => {
  socket.to(data.roomId).emit('clear-board', data);
});

// Optional: if you want to sync whole state (useful for late join)
socket.on('request-shapes', (data) => {
  // The request will be handled by the frontend; you can also store shapes in backend if needed.
  // For simplicity, we'll rely on the user who already has the shapes.
});
socket.on('user-drawing', (data) => {
  socket.to(data.roomId).emit('user-drawing', { userId: data.userId, isDrawing: data.isDrawing });
});
socket.on('sync-shapes', (data) => {
  socket.to(data.roomId).emit('sync-shapes', { shapes: data.shapes });
});
};

module.exports = { handleConnection };