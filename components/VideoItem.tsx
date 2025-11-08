
import React from 'react';
import { Video } from '../types';
import { formatDuration } from '../utils/helpers';

interface VideoItemProps {
    video: Video;
    onDragStart: (video: Video) => void;
}

const VideoItem: React.FC<VideoItemProps> = ({ video, onDragStart }) => {
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        onDragStart(video);
        e.dataTransfer.effectAllowed = 'move';
    };

    return (
        <div
            draggable
            onDragStart={handleDragStart}
            className="bg-secondary p-3 rounded-md cursor-grab active:cursor-grabbing border border-transparent hover:border-primary transition-all duration-200"
        >
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="block">
                <p className="font-semibold text-sm text-text-primary leading-tight hover:underline">{video.title}</p>
                <span className="text-xs text-text-secondary">{formatDuration(video.durationSeconds)}</span>
            </a>
        </div>
    );
};

export default VideoItem;
