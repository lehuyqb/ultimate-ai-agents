import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GripVertical } from 'lucide-react';

interface ResizablePanelsProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  initialLeftWidth?: number; // Percentage (0-100)
  minLeftWidth?: number; // Percentage
  maxLeftWidth?: number; // Percentage
}

export const ResizablePanels: React.FC<ResizablePanelsProps> = ({
  leftPanel,
  rightPanel,
  initialLeftWidth = 33.33, // Default to 1/3 width
  minLeftWidth = 20,
  maxLeftWidth = 60,
}) => {
  const [leftWidth, setLeftWidth] = useState(initialLeftWidth);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startWidth: number } | null>(null);

  // Handle mouse down on divider
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startWidth: leftWidth,
    };
  }, [leftWidth]);

  // Handle mouse move during drag
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !dragStartRef.current || !containerRef.current) return;

    const containerWidth = containerRef.current.offsetWidth;
    const deltaX = e.clientX - dragStartRef.current.startX;
    const deltaWidth = (deltaX / containerWidth) * 100;
    
    const newWidth = Math.max(
      minLeftWidth,
      Math.min(maxLeftWidth, dragStartRef.current.startWidth + deltaWidth)
    );
    
    setLeftWidth(newWidth);
  }, [isDragging, minLeftWidth, maxLeftWidth]);

  // Handle mouse up to stop dragging
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  // Add global event listeners when dragging
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Handle keyboard accessibility
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = e.shiftKey ? 5 : 1; // Larger steps with Shift
      const direction = e.key === 'ArrowLeft' ? -step : step;
      const newWidth = Math.max(
        minLeftWidth,
        Math.min(maxLeftWidth, leftWidth + direction)
      );
      setLeftWidth(newWidth);
    }
  }, [leftWidth, minLeftWidth, maxLeftWidth]);

  return (
    <div 
      ref={containerRef}
      className="flex h-full bg-gray-50"
    >
      {/* Left Panel */}
      <div 
        className="bg-white border-r border-gray-200 flex flex-col"
        style={{ width: `${leftWidth}%` }}
      >
        {leftPanel}
      </div>

      {/* Resizable Divider */}
      <div
        className={`
          relative flex items-center justify-center w-1 bg-gray-200 hover:bg-gray-300 
          cursor-col-resize transition-colors group
          ${isDragging ? 'bg-blue-400' : ''}
        `}
        onMouseDown={handleMouseDown}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="separator"
        aria-label="Resize panels"
        aria-valuenow={leftWidth}
        aria-valuemin={minLeftWidth}
        aria-valuemax={maxLeftWidth}
        title="Drag to resize panels (or use arrow keys)"
      >
        {/* Drag Handle */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`
            w-1 h-8 bg-gray-400 rounded-full transition-all duration-200
            group-hover:bg-gray-500 group-hover:h-12
            ${isDragging ? 'bg-blue-500 h-12' : ''}
          `} />
        </div>
        
        {/* Grip Icon */}
        <div className={`
          absolute inset-0 flex items-center justify-center opacity-0 
          group-hover:opacity-100 transition-opacity duration-200
          ${isDragging ? 'opacity-100' : ''}
        `}>
          <GripVertical className="h-4 w-4 text-gray-600" />
        </div>
      </div>

      {/* Right Panel */}
      <div 
        className="flex-1 flex flex-col overflow-hidden"
        style={{ width: `${100 - leftWidth}%` }}
      >
        {rightPanel}
      </div>
    </div>
  );
};
