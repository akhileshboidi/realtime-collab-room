import React from 'react';

const Toolbar = ({ currentTool, setCurrentTool, brushColor, setBrushColor, brushSize, setBrushSize, onClear, onDeleteSelected, onUndo, onRedo, canUndo, canRedo }) => {
  const tools = [
    { id: 'pencil', label: '✏️ Pencil' }, { id: 'rectangle', label: '⬜ Rect' }, { id: 'circle', label: '⚪ Circle' },
    { id: 'line', label: '➖ Line' }, { id: 'move', label: '🖱️ Move' }, { id: 'eraser', label: '🧽 Eraser' }
  ];
  return (
    <div className="flex flex-wrap gap-2 mb-4 items-center bg-gray-800/50 p-3 rounded-xl">
      {tools.map(tool => (
        <button key={tool.id} onClick={() => setCurrentTool(tool.id)} className={`px-3 py-1.5 rounded-lg text-sm transition ${currentTool === tool.id ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-lg' : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600'}`}>{tool.label}</button>
      ))}
      <div className="h-6 w-px bg-gray-600" />
      <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" disabled={currentTool === 'eraser'} />
      <div className="flex items-center gap-2 text-sm"><span>Size</span><input type="range" min="1" max="20" value={brushSize} onChange={(e) => setBrushSize(parseInt(e.target.value))} className="w-24" /><span>{brushSize}px</span></div>
      <button onClick={onDeleteSelected} className="px-3 py-1.5 bg-yellow-600/80 hover:bg-yellow-700 rounded-lg">Delete Selected</button>
      <button onClick={onClear} className="px-3 py-1.5 bg-red-600/80 hover:bg-red-700 rounded-lg">Clear All</button>
      <button onClick={onUndo} disabled={!canUndo} className="px-3 py-1.5 bg-gray-600/80 rounded-lg disabled:opacity-50">Undo</button>
      <button onClick={onRedo} disabled={!canRedo} className="px-3 py-1.5 bg-gray-600/80 rounded-lg disabled:opacity-50">Redo</button>
    </div>
  );
};

export default Toolbar;