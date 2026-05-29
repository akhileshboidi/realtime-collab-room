import React from 'react';

const Toolbar = ({
  currentTool,
  setCurrentTool,
  brushColor,
  setBrushColor,
  brushSize,
  setBrushSize,
  onClear,
  onDeleteSelected,
  onUndo,        // <-- new
  onRedo,        // <-- new
  canUndo,       // <-- new
  canRedo,       // <-- new
}) => {
  const tools = [
    { id: 'pencil', label: '✏️ Pencil' },
    { id: 'rectangle', label: '⬜ Rectangle' },
    { id: 'circle', label: '⚪ Circle' },
    { id: 'line', label: '➖ Line' },
    { id: 'move', label: '🖱️ Move' },
    { id: 'eraser', label: '🧽 Eraser' },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4 items-center">
      {tools.map(tool => (
        <button
          key={tool.id}
          onClick={() => setCurrentTool(tool.id)}
          className={`px-3 py-1 rounded text-sm ${
            currentTool === tool.id
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          {tool.label}
        </button>
      ))}
      <div className="h-6 w-px bg-gray-300 mx-2" />
      <input
        type="color"
        value={brushColor}
        onChange={(e) => setBrushColor(e.target.value)}
        className="w-8 h-8 rounded cursor-pointer"
        disabled={currentTool === 'eraser'}
      />
      <div className="flex items-center gap-2">
        <span className="text-sm">Size:</span>
        <input
          type="range"
          min="1"
          max="20"
          value={brushSize}
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
          className="w-24"
        />
        <span className="text-sm w-8">{brushSize}px</span>
      </div>
      <button
        onClick={onDeleteSelected}
        className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
      >
        🗑️ Delete Selected
      </button>
      <button
        onClick={onClear}
        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
      >
        🧹 Clear All
      </button>
      {/* Undo / Redo buttons */}
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 disabled:opacity-50 text-sm"
      >
        ↩️ Undo
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 disabled:opacity-50 text-sm"
      >
        ↪️ Redo
      </button>
    </div>
  );
};

export default Toolbar;