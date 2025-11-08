import React from 'react';
import YouTubeIcon from './icons/YouTubeIcon';

interface VideoInputProps {
    onConnect: () => void;
    error: string | null;
}

const VideoInput: React.FC<VideoInputProps> = ({ onConnect, error }) => {
    return (
        <div className="max-w-2xl mx-auto text-center p-8 bg-card rounded-xl shadow-lg border border-border">
            <h2 className="text-3xl font-bold mb-3">Organize Your YouTube 'Watch Later'</h2>
            <p className="text-text-secondary mb-6">
                Connect your YouTube account to automatically fetch your 'Watch Later' playlist. We'll use AI to group your videos into topics, making it easy to decide what to watch next.
            </p>
            <button
                onClick={onConnect}
                className="w-full max-w-sm mx-auto bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-red-700 disabled:bg-gray-600 transition-colors duration-200 text-lg flex items-center justify-center gap-3"
            >
                <YouTubeIcon />
                Connect with YouTube
            </button>
            <p className="text-xs text-text-secondary mt-6">
                By connecting your account, you agree to grant this application read-only access to your YouTube playlists. We do not store your data.
            </p>
        </div>
    );
};

export default VideoInput;