import { RefreshCw, Share2, Pin, MoreVertical } from 'lucide-react';

export default function Topbar() {
  return (
    <div className="fixed top-0 left-64 right-0 h-12 bg-gray-900 text-white flex items-center justify-between px-4 z-10">
      <div className="flex items-center gap-4">
        <button className="px-3 py-1 text-sm hover:bg-gray-800 rounded">Dashboard</button>
        <button className="px-3 py-1 text-sm hover:bg-gray-800 rounded">Preview</button>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1 text-sm hover:bg-gray-800 rounded">Upload</button>
          <span className="text-gray-500">▼</span>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <RefreshCw className="w-4 h-4 text-gray-400" />
          <div className="w-4 h-4 border border-gray-400 rounded"></div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <MoreVertical className="w-4 h-4 text-gray-400 cursor-pointer" />
        <Pin className="w-4 h-4 text-gray-400 cursor-pointer" />
        <Share2 className="w-4 h-4 text-gray-400 cursor-pointer" />
        <div className="flex items-center gap-2 bg-red-600 px-3 py-1 rounded text-xs">
          <span>◆</span>
          <span>30% off</span>
        </div>
        <button className="bg-gray-800 hover:bg-gray-700 px-4 py-1 rounded text-sm">
          Publish
        </button>
      </div>
    </div>
  );
}
