import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect(token) {
    if (this.socket && this.socket.connected) {
      console.log('Socket already connected');
      return this.socket;
    }

    console.log('Creating new socket connection...');
    this.socket = io(import.meta.env.VITE_API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      autoConnect: true
    });

    this.socket.on('connect', () => {
      console.log('Socket connected with id:', this.socket.id);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      console.log('Disconnecting socket');
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinRoom(roomId, userId, username) {
    if (this.socket && this.socket.connected) {
      console.log(`Emitting join-room: roomId=${roomId}, userId=${userId}, username=${username}`);
      this.socket.emit('join-room', { roomId, userId, username });
    } else {
      console.error('Socket not connected, cannot join room. Connected:', this.socket?.connected);
    }
  }

  leaveRoom(roomId, userId, username) {
    if (this.socket && this.socket.connected) {
      console.log(`Emitting leave-room: roomId=${roomId}, userId=${userId}`);
      this.socket.emit('leave-room', { roomId, userId, username });
    }
  }

  sendMessage(roomId, message, userId, username) {
    if (this.socket && this.socket.connected) {
      console.log(`Emitting send-message to room ${roomId}:`, message);
      this.socket.emit('send-message', { 
        roomId, 
        message, 
        userId, 
        username, 
        timestamp: new Date().toISOString() 
      });
    } else {
      console.error('Socket not connected, cannot send message');
    }
  }

  startTyping(roomId, userId, username) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('typing-start', { roomId, userId, username });
    }
  }

  stopTyping(roomId, userId) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('typing-stop', { roomId, userId });
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
    emit(event, data) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, data);
      console.log(`Emitting ${event}:`, data);
    } else {
      console.error(`Socket not connected, cannot emit ${event}`);
    }
  }

  get id() {
    return this.socket ? this.socket.id : null;
  }
}

export default new SocketService();