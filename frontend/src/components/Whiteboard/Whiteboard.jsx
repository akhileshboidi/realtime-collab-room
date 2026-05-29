import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../contexts/SocketContext';
import Toolbar from './Toolbar';
import CanvasBoard from './CanvasBoard';

const Whiteboard = ({ roomId, userId , participants}) => {
  const { socket } = useSocket();
  const [shapes, setShapes] = useState([]);
  const [selectedShapeId, setSelectedShapeId] = useState(null);
  const [currentTool, setCurrentTool] = useState('pencil');
  const [brushColor, setBrushColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(3);
  const [canvasSize] = useState({ width: 800, height: 500 });
  const [drawingUsers, setDrawingUsers] = useState([]); // array of user IDs currently drawing

  // Undo/Redo stacks
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const shapesRef = useRef(shapes);
  useEffect(() => { shapesRef.current = shapes; }, [shapes]);

  // Helper: push current shapes to past (for undo)
  const pushToUndo = (newShapes) => {
    setPast(prev => [...prev, shapesRef.current]);
    setFuture([]);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture(prev => [shapesRef.current, ...prev]);
    setPast(prev => prev.slice(0, -1));
    setShapes(previous);
    // Broadcast undo? Not necessary; just sync via shapes update
    socket.emit('sync-shapes', { roomId, shapes: previous });
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast(prev => [...prev, shapesRef.current]);
    setFuture(prev => prev.slice(1));
    setShapes(next);
    socket.emit('sync-shapes', { roomId, shapes: next });
  };

  // Wrap shape modifications with undo tracking
  const addShape = (shape) => {
    pushToUndo();
    setShapes(prev => [...prev, shape]);
    socket.emit('shape-created', { roomId, shape });
  };

  const updateShape = (shapeId, updates) => {
    pushToUndo();
    setShapes(prev =>
      prev.map(s => (s.id === shapeId ? { ...s, ...updates } : s))
    );
    socket.emit('shape-moved', { roomId, shapeId, updates });
  };

  const deleteShape = (shapeId) => {
    pushToUndo();
    setShapes(prev => prev.filter(s => s.id !== shapeId));
    if (selectedShapeId === shapeId) setSelectedShapeId(null);
    socket.emit('shape-deleted', { roomId, shapeId });
  };

  const clearBoard = () => {
    pushToUndo();
    setShapes([]);
    setSelectedShapeId(null);
    socket.emit('clear-board', { roomId });
  };
  const drawingUsernames = drawingUsers
    .map(id => participants.find(p => p.userId === id)?.username || id)
    .filter(Boolean);

  const drawingText = drawingUsernames.length === 1
    ? `${drawingUsernames[0]} is drawing...`
    : drawingUsernames.length > 1
    ? `${drawingUsernames.join(', ')} are drawing...`
    : '';

  // Sync shapes from other users (for undo/redo sync)
  useEffect(() => {
    if (!socket) return;
    const handleSyncShapes = ({ shapes: syncedShapes }) => {
      setShapes(syncedShapes);
    };
    socket.on('sync-shapes', handleSyncShapes);
    return () => socket.off('sync-shapes', handleSyncShapes);
  }, [socket]);

  // Remote shape events (existing)
  useEffect(() => {
    if (!socket) return;

    const handleShapeCreated = ({ shape }) => {
      setShapes(prev => [...prev, shape]);
    };
    const handleShapeMoved = ({ shapeId, updates }) => {
      setShapes(prev =>
        prev.map(s => (s.id === shapeId ? { ...s, ...updates } : s))
      );
    };
    const handleShapeDeleted = ({ shapeId }) => {
      setShapes(prev => prev.filter(s => s.id !== shapeId));
      if (selectedShapeId === shapeId) setSelectedShapeId(null);
    };
    const handleClearBoard = () => {
      setShapes([]);
      setSelectedShapeId(null);
    };

    // Drawing indicator events
    const handleUserDrawing = ({ userId: drawingUserId, isDrawing }) => {
      if (isDrawing) {
        setDrawingUsers(prev => prev.includes(drawingUserId) ? prev : [...prev, drawingUserId]);
      } else {
        setDrawingUsers(prev => prev.filter(id => id !== drawingUserId));
      }
    };

    socket.on('shape-created', handleShapeCreated);
    socket.on('shape-moved', handleShapeMoved);
    socket.on('shape-deleted', handleShapeDeleted);
    socket.on('clear-board', handleClearBoard);
    socket.on('user-drawing', handleUserDrawing);

    return () => {
      socket.off('shape-created', handleShapeCreated);
      socket.off('shape-moved', handleShapeMoved);
      socket.off('shape-deleted', handleShapeDeleted);
      socket.off('clear-board', handleClearBoard);
      socket.off('user-drawing', handleUserDrawing);
    };
  }, [socket, selectedShapeId]);

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 mb-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold">🎨 Collaborative Whiteboard</h3>
         {drawingText && (
          <div className="text-sm text-blue-600">
            ✏️ {drawingText}
          </div>
        )}
      </div>
      <Toolbar
  currentTool={currentTool}
  setCurrentTool={setCurrentTool}
  brushColor={brushColor}
  setBrushColor={setBrushColor}
  brushSize={brushSize}
  setBrushSize={setBrushSize}
  onClear={clearBoard}
  onDeleteSelected={() => { if (selectedShapeId) deleteShape(selectedShapeId); }}
  onUndo={undo}
  onRedo={redo}
  canUndo={past.length > 0}
  canRedo={future.length > 0}
/>
      <CanvasBoard
        width={canvasSize.width}
        height={canvasSize.height}
        shapes={shapes}
        setShapes={setShapes}
        addShape={addShape}
        updateShape={updateShape}
        selectedShapeId={selectedShapeId}
        setSelectedShapeId={setSelectedShapeId}
        currentTool={currentTool}
        brushColor={brushColor}
        brushSize={brushSize}
        roomId={roomId}
        userId={userId}
        socket={socket}
        onDeleteShape={deleteShape}
      />
    </div>
  );
};

export default Whiteboard;