import React, { createContext, useContext, useEffect, useState } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      // If socket already exists but disconnected, reconnect
      if (socketService.socket && !socketService.socket.connected) {
        socketService.connect(localStorage.getItem('token'));
      } else if (!socketService.socket) {
        socketService.connect(localStorage.getItem('token'));
      }
      
      const handleConnect = () => setIsConnected(true);
      const handleDisconnect = () => setIsConnected(false);
      
      socketService.on('connect', handleConnect);
      socketService.on('disconnect', handleDisconnect);
      
      return () => {
        socketService.off('connect', handleConnect);
        socketService.off('disconnect', handleDisconnect);
        // Do NOT disconnect here – keep socket alive across rooms
      };
    } else if (!isAuthenticated && socketService.socket) {
      // User logged out, disconnect completely
      socketService.disconnect();
    }
  }, [isAuthenticated, user]);

  return (
    <SocketContext.Provider value={{ socket: socketService, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};