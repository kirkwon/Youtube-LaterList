
import React from 'react';
import { Video, SortDirection } from '../types';
import VideoItem from './VideoItem';
import SortIcon from './icons/SortIcon';
import TrashIcon from './icons/TrashIcon';

interface PlaylistProps {
    title: string;
    videos: Video[];
    sortDirection: SortDirection;
    onDrop: (playlistTitle: string) => void;
    onDragStart: (video: Video) => void;
    onSort: () => void;
    onDelete: () => void;
}

const Playlist: React.FC<PlaylistProps> = ({ title, videos, onDrop, onDragStart, onSort, sortDirection, onDelete }) => {
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        onDrop(title);
    };

    return (
        <div
            className="bg-card rounded-lg p-4 border border-border flex flex-col h-full"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
        >
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-border">
                <h3 className="text-xl font-bold truncate" title={title}>{title}</h3>
                <div className="flex items-center gap-2">
                    <button onClick={onSort} className="text-text-secondary hover:text-white transition-colors" title="Sort by duration">
                       <SortIcon direction={sortDirection} />
                    </button>
                    <button onClick={onDelete} className="text-text-secondary hover:text-primary transition-colors" title="Delete playlist">
                        <TrashIcon />
                    </button>
                </div>
            </div>
            <div className="flex-grow space-y-2 overflow-y-auto max-h-[60vh] pr-1">
                {videos.length > 0 ? (
                    videos.map(video => (
                        <VideoItem key={video.id} video={video} onDragStart={onDragStart} />
                    ))
                ) : (
                    <div className="text-center text-text-secondary py-10 border-2 border-dashed border-border rounded-md">
                        <p>Drop videos here</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Playlist;
