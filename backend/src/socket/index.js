const { Server } = require('socket.io');
const { handleConnection } = require('./handlers/connectionHandler');

let io;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: ["http://localhost:5173", "http://localhost:3000" , "https://realtime-collab-room-frontend.onrender.com"],
      credentials: true,
      methods: ["GET", "POST"]
    },
    transports: ['websocket', 'polling']
  });

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    handleConnection(io, socket);
  });

  return io;
};

const getIo = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

module.exports = { initializeSocket, getIo };