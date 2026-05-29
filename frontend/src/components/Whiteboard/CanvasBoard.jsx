import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../../contexts/SocketContext';

const CanvasBoard = ({
  width,
  height,
  shapes,
  setShapes,
  addShape,
  updateShape,
  selectedShapeId,
  setSelectedShapeId,
  currentTool,
  brushColor,
  brushSize,
  roomId,
  userId,           // <-- new: for drawing indicator
  onDeleteShape,    // <-- new: use parent's deleteShape (handles undo & sync)
}) => {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentShape, setCurrentShape] = useState(null);
  const [dragOffset, setDragOffset] = useState(null);
  const startPoint = useRef({ x: 0, y: 0 });
  const { socket } = useSocket();

  // Helper: get canvas coordinates
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let clientX, clientY;
    if (e.touches) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    return { x, y };
  };

  // Redraw all shapes from array
  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    shapes.forEach(shape => {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = shape.color;
      ctx.fillStyle = shape.color;
      ctx.lineWidth = shape.strokeWidth;

      // Normalize dimensions for drawing
      if (shape.type === 'rectangle') {
        const x = shape.width >= 0 ? shape.x : shape.x + shape.width;
        const y = shape.height >= 0 ? shape.y : shape.y + shape.height;
        const w = Math.abs(shape.width);
        const h = Math.abs(shape.height);
        ctx.strokeRect(x, y, w, h);
      } 
      else if (shape.type === 'circle') {
        const x = shape.width >= 0 ? shape.x : shape.x + shape.width;
        const y = shape.height >= 0 ? shape.y : shape.y + shape.height;
        const w = Math.abs(shape.width);
        const h = Math.abs(shape.height);
        ctx.ellipse(x + w/2, y + h/2, w/2, h/2, 0, 0, 2 * Math.PI);
        ctx.stroke();
      } 
      else if (shape.type === 'line') {
        ctx.beginPath();
        ctx.moveTo(shape.x, shape.y);
        ctx.lineTo(shape.x2, shape.y2);
        ctx.stroke();
      } 
      else if (shape.type === 'pencil') {
        if (shape.points && shape.points.length) {
          ctx.beginPath();
          ctx.moveTo(shape.points[0].x, shape.points[0].y);
          for (let i = 1; i < shape.points.length; i++) {
            ctx.lineTo(shape.points[i].x, shape.points[i].y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // Selection border
      if (shape.id === selectedShapeId) {
        ctx.save();
        ctx.strokeStyle = '#00aaff';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        if (shape.type === 'rectangle') {
          const x = shape.width >= 0 ? shape.x : shape.x + shape.width;
          const y = shape.height >= 0 ? shape.y : shape.y + shape.height;
          const w = Math.abs(shape.width);
          const h = Math.abs(shape.height);
          ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
        } 
        else if (shape.type === 'circle') {
          const x = shape.width >= 0 ? shape.x : shape.x + shape.width;
          const y = shape.height >= 0 ? shape.y : shape.y + shape.height;
          const w = Math.abs(shape.width);
          const h = Math.abs(shape.height);
          ctx.beginPath();
          ctx.ellipse(x + w/2, y + h/2, w/2 + 3, h/2 + 3, 0, 0, 2 * Math.PI);
          ctx.stroke();
        } 
        else if (shape.type === 'line') {
          ctx.beginPath();
          ctx.moveTo(shape.x - 3, shape.y - 3);
          ctx.lineTo(shape.x2 + 3, shape.y2 + 3);
          ctx.moveTo(shape.x + 3, shape.y + 3);
          ctx.lineTo(shape.x2 - 3, shape.y2 - 3);
          ctx.stroke();
        }
        ctx.restore();
      }
    });

    // Draw temporary shape
    if (currentShape) {
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.strokeStyle = currentShape.color;
      ctx.lineWidth = currentShape.strokeWidth;
      ctx.beginPath();
      if (currentShape.type === 'rectangle') {
        const x = currentShape.width >= 0 ? currentShape.x : currentShape.x + currentShape.width;
        const y = currentShape.height >= 0 ? currentShape.y : currentShape.y + currentShape.height;
        const w = Math.abs(currentShape.width);
        const h = Math.abs(currentShape.height);
        ctx.strokeRect(x, y, w, h);
      } 
      else if (currentShape.type === 'circle') {
        const x = currentShape.width >= 0 ? currentShape.x : currentShape.x + currentShape.width;
        const y = currentShape.height >= 0 ? currentShape.y : currentShape.y + currentShape.height;
        const w = Math.abs(currentShape.width);
        const h = Math.abs(currentShape.height);
        ctx.ellipse(x + w/2, y + h/2, w/2, h/2, 0, 0, 2 * Math.PI);
        ctx.stroke();
      } 
      else if (currentShape.type === 'line') {
        ctx.moveTo(currentShape.x, currentShape.y);
        ctx.lineTo(currentShape.x2, currentShape.y2);
        ctx.stroke();
      } 
      else if (currentShape.type === 'pencil') {
        if (currentShape.points && currentShape.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(currentShape.points[0].x, currentShape.points[0].y);
          for (let i = 1; i < currentShape.points.length; i++) {
            ctx.lineTo(currentShape.points[i].x, currentShape.points[i].y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  };

  // Hit detection
  const pointToSegmentDistance = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy);
    const tClamped = Math.max(0, Math.min(1, t));
    const projX = x1 + tClamped * dx;
    const projY = y1 + tClamped * dy;
    return Math.hypot(px - projX, py - projY);
  };

  const hitTest = (x, y) => {
    for (let i = shapes.length - 1; i >= 0; i--) {
      const shape = shapes[i];
      if (shape.type === 'rectangle') {
        const left = shape.width >= 0 ? shape.x : shape.x + shape.width;
        const right = left + Math.abs(shape.width);
        const top = shape.height >= 0 ? shape.y : shape.y + shape.height;
        const bottom = top + Math.abs(shape.height);
        if (x >= left && x <= right && y >= top && y <= bottom) return shape.id;
      } 
      else if (shape.type === 'circle') {
        const cx = shape.x + shape.width/2;
        const cy = shape.y + shape.height/2;
        const rx = Math.abs(shape.width/2);
        const ry = Math.abs(shape.height/2);
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx*dx + dy*dy <= 1) return shape.id;
      } 
      else if (shape.type === 'line') {
        const dist = pointToSegmentDistance(x, y, shape.x, shape.y, shape.x2, shape.y2);
        if (dist < 10) return shape.id;
      } 
      else if (shape.type === 'pencil') {
        if (shape.points && shape.points.length > 1) {
          for (let j = 0; j < shape.points.length - 1; j++) {
            const dist = pointToSegmentDistance(x, y, shape.points[j].x, shape.points[j].y, shape.points[j+1].x, shape.points[j+1].y);
            if (dist < 10) return shape.id;
          }
        }
      }
    }
    return null;
  };

  // Normalize shape dimensions (make width/height positive)
  const normalizeShape = (shape) => {
    const norm = { ...shape };
    if (norm.type === 'rectangle' || norm.type === 'circle') {
      if (norm.width < 0) {
        norm.x += norm.width;
        norm.width = -norm.width;
      }
      if (norm.height < 0) {
        norm.y += norm.height;
        norm.height = -norm.height;
      }
    }
    return norm;
  };

  // --- Drawing state broadcasting ---
  const emitDrawingStatus = (isDrawingActive) => {
    socket.emit('user-drawing', { roomId, userId, isDrawing: isDrawingActive });
  };

  // --- Mouse handlers ---
  const handleMouseDown = (e) => {
    e.preventDefault();
    const { x, y } = getCanvasCoords(e);
    startPoint.current = { x, y };

    if (currentTool === 'move') {
      const hitId = hitTest(x, y);
      if (hitId) {
        setSelectedShapeId(hitId);
        const shape = shapes.find(s => s.id === hitId);
        if (shape) {
          let offsetX, offsetY;
          if (shape.type === 'rectangle' || shape.type === 'circle') {
            offsetX = x - shape.x;
            offsetY = y - shape.y;
          } else if (shape.type === 'line') {
            offsetX = x - shape.x;
            offsetY = y - shape.y;
          } else if (shape.type === 'pencil') {
            offsetX = x - shape.points[0].x;
            offsetY = y - shape.points[0].y;
          }
          setDragOffset({ offsetX, offsetY, shapeId: hitId });
        }
        setIsDrawing(false);
      } else {
        setSelectedShapeId(null);
        setIsDrawing(false);
      }
      return;
    }

    if (currentTool === 'eraser') {
      const hitId = hitTest(x, y);
      if (hitId) {
        // Use parent's deleteShape (handles undo, sync)
        onDeleteShape(hitId);
      }
      return;
    }

    // Start drawing new shape
    setIsDrawing(true);
    emitDrawingStatus(true);
    const newId = Date.now() + Math.random();
    const newShape = {
      id: newId,
      type: currentTool,
      x, y,
      width: 0,
      height: 0,
      x2: x,
      y2: y,
      color: currentTool === 'eraser' ? '#ffffff' : brushColor,
      strokeWidth: brushSize,
      points: currentTool === 'pencil' ? [{ x, y }] : undefined,
    };
    setCurrentShape(newShape);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing && !dragOffset) return;
    const { x, y } = getCanvasCoords(e);

    if (dragOffset && currentTool === 'move') {
      const shapeId = dragOffset.shapeId;
      const shape = shapes.find(s => s.id === shapeId);
      if (shape) {
        let newX = x - dragOffset.offsetX;
        let newY = y - dragOffset.offsetY;
        let updates = {};
        if (shape.type === 'rectangle' || shape.type === 'circle') {
          updates = { x: newX, y: newY };
        } else if (shape.type === 'line') {
          const dx = newX - shape.x;
          const dy = newY - shape.y;
          updates = {
            x: shape.x + dx,
            y: shape.y + dy,
            x2: shape.x2 + dx,
            y2: shape.y2 + dy,
          };
        } else if (shape.type === 'pencil') {
          const dx = newX - shape.points[0].x;
          const dy = newY - shape.points[0].y;
          const newPoints = shape.points.map(p => ({ x: p.x + dx, y: p.y + dy }));
          updates = { points: newPoints };
        }
        updateShape(shapeId, updates);
        setDragOffset(prev => ({ ...prev, offsetX: x - shape.x, offsetY: y - shape.y }));
      }
      return;
    }

    if (currentShape) {
      const updated = { ...currentShape };
      if (currentShape.type === 'rectangle') {
        updated.width = x - currentShape.x;
        updated.height = y - currentShape.y;
      } else if (currentShape.type === 'circle') {
        updated.width = x - currentShape.x;
        updated.height = y - currentShape.y;
      } else if (currentShape.type === 'line') {
        updated.x2 = x;
        updated.y2 = y;
      } else if (currentShape.type === 'pencil') {
        updated.points.push({ x, y });
      }
      setCurrentShape(updated);
    }
  };

  const handleMouseUp = () => {
    if (dragOffset) {
      setDragOffset(null);
    }
    if (currentShape && isDrawing) {
      let finalShape = { ...currentShape };
      finalShape = normalizeShape(finalShape);
      if (finalShape.type === 'rectangle' && (finalShape.width === 0 || finalShape.height === 0)) {
        setCurrentShape(null);
        setIsDrawing(false);
        emitDrawingStatus(false);
        return;
      }
      if (finalShape.type === 'circle' && (finalShape.width === 0 || finalShape.height === 0)) {
        setCurrentShape(null);
        setIsDrawing(false);
        emitDrawingStatus(false);
        return;
      }
      if (finalShape.type === 'pencil' && finalShape.points.length < 2) {
        setCurrentShape(null);
        setIsDrawing(false);
        emitDrawingStatus(false);
        return;
      }
      addShape(finalShape);
      setCurrentShape(null);
    }
    if (isDrawing) emitDrawingStatus(false);
    setIsDrawing(false);
  };

  // Initialize canvas size
  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.width = width;
      canvasRef.current.height = height;
      ctxRef.current = canvasRef.current.getContext('2d');
      redrawCanvas();
    }
  }, [width, height]);

  // Redraw when shapes change
  useEffect(() => {
    redrawCanvas();
  }, [shapes, selectedShapeId, currentShape]);

  return (
    <div className="border rounded-lg overflow-hidden bg-white shadow-inner">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width: '100%', height: 'auto', cursor: 'crosshair' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
      />
    </div>
  );
};

export default CanvasBoard;