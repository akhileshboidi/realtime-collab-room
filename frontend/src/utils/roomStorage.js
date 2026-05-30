// frontend/src/utils/roomStorage.js

const STORAGE_KEY = 'recentRooms';
const MAX_ROOMS = 10;

export const getRecentRooms = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
};

export const addRecentRoom = (roomId, roomName) => {
  const rooms = getRecentRooms();
  const existingIndex = rooms.findIndex(room => room.roomId === roomId);
  if (existingIndex !== -1) rooms.splice(existingIndex, 1);
  rooms.unshift({ roomId, roomName, timestamp: Date.now() });
  while (rooms.length > MAX_ROOMS) rooms.pop();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  return rooms; // ← return the updated array
};

export const clearRecentRooms = () => {
  localStorage.removeItem(STORAGE_KEY);
};