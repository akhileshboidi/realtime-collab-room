const Room = require('../../models/Room');

// Store active rooms and users
const activeRooms = new Map(); // roomId -> Set of socketIds
const userSockets = new Map(); // userId -> socketId
const roomCalls = new Map(); // roomId -> boolean

const handleJoinRoom = async (io, socket, { roomId, userId, username }) => {
  try {
    socket.join(roomId);
    socket.userId = userId;
    userSockets.set(userId, socket.id);
    
    if (!activeRooms.has(roomId)) activeRooms.set(roomId, new Set());
    activeRooms.get(roomId).add(socket.id);
    
    let room = await Room.findOne({ roomId });
    if (room) {
      const participantIndex = room.participants.findIndex(p => p.user.toString() === userId);
      if (participantIndex === -1) {
        room.participants.push({ user: userId, socketId: socket.id, joinedAt: new Date() });
      } else {
        room.participants[participantIndex].socketId = socket.id;
      }
      await room.save();
    } else {
      return;
    }
    
    const updatedRoom = await Room.findOne({ roomId })
      .populate('participants.user', 'username email');
    
    const participantsList = updatedRoom.participants.map(p => ({
      userId: p.user._id,
      username: p.user.username,
      socketId: p.socketId
    }));
    
    io.to(roomId).emit('room-users-update', { participants: participantsList });
    
    // --- Late‑join call logic ---
    if (roomCalls.get(roomId)) {
      const otherParticipants = participantsList.filter(p => p.userId !== userId);
      socket.emit('call-already-active', { participants: otherParticipants });
    }
    
    console.log(`✅ User ${username} joined room ${roomId}. Participants:`, participantsList);
  } catch (error) {
    console.error('Join room error:', error);
    socket.emit('error', { message: error.message });
  }
};
const handleLeaveRoom = async (io, socket, { roomId, userId, username }) => {
  try {
    socket.leave(roomId);
    if (activeRooms.has(roomId)) {
      activeRooms.get(roomId).delete(socket.id);
      if (activeRooms.get(roomId).size === 0) activeRooms.delete(roomId);
    }
    userSockets.delete(userId);
    
    // Update database: clear socketId for this participant
    await Room.findOneAndUpdate(
      { roomId: roomId, 'participants.user': userId },
      { $set: { 'participants.$.socketId': null } }
    );
    
    // Fetch updated participants list
    const updatedRoom = await Room.findOne({ roomId })
      .populate('participants.user', 'username email');
    const participantsList = updatedRoom ? updatedRoom.participants.map(p => ({
      userId: p.user._id,
      username: p.user.username,
      socketId: p.socketId
    })) : [];
    
    // Notify others
    io.to(roomId).emit('user-left', { userId, username, participants: participantsList });
    
    console.log(`❌ User ${username} left room ${roomId}`);
  } catch (error) {
    console.error('Leave room error:', error);
  }
};

const handleDisconnect = async (io, socket) => {
  // Find which room this socket was in
  for (const [roomId, sockets] of activeRooms.entries()) {
    if (sockets.has(socket.id)) {
      sockets.delete(socket.id);
      if (sockets.size === 0) activeRooms.delete(roomId);
      
      // Find user info
      const room = await Room.findOne({ roomId });
      if (room) {
        const participant = room.participants.find(p => p.socketId === socket.id);
        if (participant) {
          io.to(roomId).emit('user-left', { userId: participant.user, username: 'User' });
        }
      }
      break;
    }
  }
  console.log(`🔌 Socket ${socket.id} disconnected`);
};

module.exports = {
  handleJoinRoom,
  handleLeaveRoom,
  handleDisconnect,
  activeRooms,
  userSockets,
  roomCalls
};