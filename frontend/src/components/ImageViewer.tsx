import React, { useState, useRef, useEffect } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  Eye, 
  EyeOff, 
  Download
} from 'lucide-react';

interface ImageViewerProps {
  currentSrc: string;
  originalSrc: string;
  annotatedSrc: string;
  altText: string;
  filename: string;
  isAnnotatedActive: boolean;
  onToggleAnnotated: () => void;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  currentSrc,
  originalSrc,
  annotatedSrc,
  altText,
  filename,
  isAnnotatedActive,
  onToggleAnnotated,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 4));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && zoom > 1) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleDownloadActiveImage = () => {
    const a = document.createElement('a');
    a.href = isAnnotatedActive ? annotatedSrc : currentSrc;
    a.download = `${filename.split('.')[0]}_view.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Determine which image to render
  const displaySrc = isAnnotatedActive ? annotatedSrc : (currentSrc || originalSrc);

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col rounded-xl border border-[#E2E8E3] bg-[#202923] overflow-hidden select-none ${
        isFullscreen ? 'h-screen w-screen p-4' : 'h-[540px]'
      }`}
    >
      {/* Top Floating Control Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        {/* Toggle Original vs Annotated View */}
        <div className="pointer-events-auto flex items-center rounded-lg bg-white border border-[#E2E8E3] p-1 shadow-md">
          <button
            onClick={onToggleAnnotated}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              isAnnotatedActive
                ? 'bg-[#E5F2EB] text-[#26735B] border border-[#CFE2D7] shadow-sm'
                : 'text-[#64736A] hover:text-[#202923]'
            }`}
          >
            {isAnnotatedActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{isAnnotatedActive ? 'Showing Detections' : 'Detections Off (Original)'}</span>
          </button>
        </div>

        {/* Zoom & Pan HUD Controls */}
        <div className="pointer-events-auto flex items-center rounded-lg bg-white border border-[#E2E8E3] p-1 shadow-md gap-1">
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded hover:bg-[#F8FAF8] text-[#64736A] hover:text-[#202923]"
            title="Zoom Out (-)"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-12 px-1.5 text-center font-mono text-[11px] text-[#202923]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="rounded p-1.5 text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]"
            title="Zoom In (+)"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <div className="mx-0.5 h-4 w-[1px] bg-[#E2E8E3]" />
          <button
            onClick={handleReset}
            className="rounded p-1.5 text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]"
            title="Reset View"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="rounded p-1.5 text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            onClick={handleDownloadActiveImage}
            className="rounded p-1.5 text-[#64736A] hover:bg-[#F8FAF8] hover:text-[#202923]"
            title="Download Active View Image"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div
        className={`relative flex-1 flex items-center justify-center overflow-hidden cursor-${
          zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <img
          src={displaySrc}
          alt={altText}
          className="max-h-full max-w-full object-contain transition-transform duration-75 select-none pointer-events-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
          draggable={false}
        />
      </div>

      {/* Bottom Info Status Tag */}
      <div className="absolute bottom-3 left-3 z-10 pointer-events-none">
        <span className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8E3] text-[10px] text-[#64736A]">
          {filename} | Scaled: {Math.round(zoom * 100)}% {zoom > 1 ? '(Click & Drag to pan)' : ''}
        </span>
      </div>
    </div>
  );
};
