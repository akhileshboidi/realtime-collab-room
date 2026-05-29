import React, { createContext, useContext, useEffect, useState } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let mounted = true;

    if (isAuthenticated && user && !socketService.socket) {
      console.log('Connecting socket for user:', user.username);
      const socket = socketService.connect(localStorage.getItem('token'));
      
      socket.on('connect', () => {
        console.log('Socket connected successfully');
        if (mounted) setIsConnected(true);
      });
      
      socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        if (mounted) setIsConnected(false);
      });
      
      socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        if (mounted) setIsConnected(false);
      });
    }

    return () => {
      mounted = false;
      // Don't disconnect on unmount - keep connection for the whole session
      // socketService.disconnect();
    };
  }, [isAuthenticated, user]);

  return (
    <SocketContext.Provider value={{ socket: socketService, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};