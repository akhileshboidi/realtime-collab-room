const { userSockets, roomCalls } = require('./roomHandler');
const Room = require('../../models/Room');

const handleCallUser = async (io, socket, { toUserId, offer, roomId }) => {
  let toSocketId = userSockets.get(toUserId);
  if (!toSocketId) {
    const room = await Room.findOne({ roomId });
    if (room) {
      const participant = room.participants.find(p => p.user.toString() === toUserId);
      if (participant && participant.socketId) {
        toSocketId = participant.socketId;
        userSockets.set(toUserId, toSocketId);
      }
    }
  }
  if (!toSocketId) {
    console.error(`❌ Target user ${toUserId} not connected.`);
    return;
  }
  roomCalls.set(roomId, true);   // mark call active
  console.log(`📞 Forwarding call to socket ${toSocketId}`);
  io.to(toSocketId).emit('incoming-call', {
    fromUserId: socket.userId,
    offer,
    roomId
  });
};

const handleAnswerCall = async (io, socket, { toUserId, answer, roomId }) => {
  let toSocketId = userSockets.get(toUserId);
  if (!toSocketId) {
    const room = await Room.findOne({ roomId });
    if (room) {
      const participant = room.participants.find(p => p.user.toString() === toUserId);
      if (participant && participant.socketId) toSocketId = participant.socketId;
    }
  }
  if (!toSocketId) return;
  io.to(toSocketId).emit('call-answered', {
    fromUserId: socket.userId,
    answer
  });
};

const handleIceCandidate = async (io, socket, { toUserId, candidate, roomId }) => {
  let toSocketId = userSockets.get(toUserId);
  if (!toSocketId) {
    const room = await Room.findOne({ roomId });
    if (room) {
      const participant = room.participants.find(p => p.user.toString() === toUserId);
      if (participant && participant.socketId) toSocketId = participant.socketId;
    }
  }
  if (!toSocketId) return;
  io.to(toSocketId).emit('ice-candidate', {
    fromUserId: socket.userId,
    candidate
  });
};

const handleEndCall = (io, socket, { roomId, userId }) => {
  roomCalls.set(roomId, false);   // mark call ended
  socket.to(roomId).emit('call-ended', { userId });
};

module.exports = {
  handleCallUser,
  handleAnswerCall,
  handleIceCandidate,
  handleEndCall
};