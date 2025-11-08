

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Video, PlaylistData, SortDirection } from './types';
import { exportToCSV } from './utils/helpers';
import { categorizeVideos } from './services/geminiService';
import { initYouTubeClient, signIn, signOut, fetchWatchLaterVideos } from './services/youtubeService';
import VideoInput from './components/VideoInput';
import Playlist from './components/Playlist';
import CredentialsInput from './components/CredentialsInput';
import DownloadIcon from './components/icons/DownloadIcon';
import PlusIcon from './components/icons/PlusIcon';
import SignOutIcon from './components/icons/SignOutIcon';
import SettingsIcon from './components/icons/SettingsIcon';


// Declare Google API globals to prevent TypeScript errors
// Fix: Augment the Window interface to include gapi and google for TypeScript to resolve global type errors.
declare global {
    interface Window {
        gapi: any;
        google: any;
    }
}

const App: React.FC = () => {
    const [playlists, setPlaylists] = useState<PlaylistData>({});
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('Loading...');
    const [progress, setProgress] = useState<{ current: number, total: number } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [draggedVideo, setDraggedVideo] = useState<Video | null>(null);
    const [isSignedIn, setIsSignedIn] = useState(false);
    const [isClientReady, setIsClientReady] = useState(false);

    const [youtubeApiKey, setYoutubeApiKey] = useState<string | null>(() => localStorage.getItem('youtubeApiKey'));
    const [googleClientId, setGoogleClientId] = useState<string | null>(() => localStorage.getItem('googleClientId'));

    useEffect(() => {
        if (!youtubeApiKey || !googleClientId) {
            setIsClientReady(false);
            return;
        }

        const interval = setInterval(async () => {
            if (window.gapi && window.google) {
                clearInterval(interval);
                try {
                    await initYouTubeClient(youtubeApiKey, googleClientId);
                    setIsClientReady(true);
                    // Fix: Use window.gapi to access the globally available gapi object.
                    if (window.gapi.client.getToken() !== null) {
                        setIsSignedIn(true);
                    }
                } catch (e) {
                    setError("Failed to load Google API client. Please check your API Key and Client ID in Settings.");
                    console.error(e);
                    setIsClientReady(false);
                }
            }
        }, 100);
        return () => clearInterval(interval);
    }, [youtubeApiKey, googleClientId]);

    const handleSaveCredentials = (apiKey: string, clientId: string) => {
        localStorage.setItem('youtubeApiKey', apiKey);
        localStorage.setItem('googleClientId', clientId);
        setYoutubeApiKey(apiKey);
        setGoogleClientId(clientId);
        setError(null);
    };
    
    const handleResetCredentials = () => {
        localStorage.removeItem('youtubeApiKey');
        localStorage.removeItem('googleClientId');
        setYoutubeApiKey(null);
        setGoogleClientId(null);
        setIsClientReady(false);
        setIsSignedIn(false);
        setPlaylists({});
        setError(null);
    };

    const handleProgressUpdate = useCallback((message: string, progressData?: { current: number; total: number }) => {
        setLoadingMessage(message);
        setProgress(progressData || null);
    }, []);

    const processVideos = useCallback(async (videos: Video[]) => {
        setError(null);
        try {
            if (videos.length === 0) {
                throw new Error("No videos to process.");
            }
            const CHUNK_SIZE = 200; // Must match the value in geminiService.ts
            const totalChunks = Math.ceil(videos.length / CHUNK_SIZE);

            const categorizedVideos = await categorizeVideos(videos, (p) => {
                 const currentChunkNumber = Math.floor(p.current / CHUNK_SIZE) + 1;
                 const message = `AI is organizing... (chunk ${Math.min(currentChunkNumber, totalChunks)} of ${totalChunks})`;
                 handleProgressUpdate(message, p);
            });

            const newPlaylists: PlaylistData = categorizedVideos.reduce((acc: PlaylistData, video) => {
                const topic = video.topic || 'Uncategorized';
                if (!acc[topic]) {
                    acc[topic] = { videos: [], sortDirection: SortDirection.NONE };
                }
                acc[topic].videos.push(video);
                return acc;
            }, {});
            setPlaylists(newPlaylists);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred while processing videos.');
        }
    }, [handleProgressUpdate]);

    const handleConnectAndOrganize = useCallback(async () => {
        if (!isClientReady) {
            setError("Google client is not ready. Please check your credentials or wait a moment and try again.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setProgress(null);
        try {
            await signIn();
            setIsSignedIn(true);
            setLoadingMessage('Fetching your "Watch Later" playlist...');
            const videos = await fetchWatchLaterVideos(handleProgressUpdate);
            if (videos.length === 0) {
                setError("Your 'Watch Later' playlist is empty or could not be accessed.");
                setPlaylists({});
                setIsLoading(false);
                return;
            }

            const totalChunks = Math.ceil(videos.length / 200); // 200 is the chunk size in geminiService
            handleProgressUpdate(`AI is organizing... (chunk 1 of ${totalChunks})`, { current: 0, total: videos.length });
            await processVideos(videos);

        } catch (err: any) {
            console.error(err);
            if (err.error === 'popup_closed_by_user') {
                setError("Sign-in was cancelled. Please try again to connect your account.");
            } else if (err.error === 'invalid_request' || err.error === 'redirect_uri_mismatch') {
                setError(`Authentication Error: ${err.error}. This is likely a configuration issue. Please open Settings and verify that your application's origin URL is added to the 'Authorized JavaScript origins' list in your Google Cloud Console.`);
            } else if (err.result?.error?.message) {
                 setError(`YouTube API Error: ${err.result.error.message}`);
            } else {
                 setError(err.message || "An error occurred while connecting to YouTube.");
            }
            setIsSignedIn(false);
        } finally {
            setIsLoading(false);
            setProgress(null);
        }
    }, [isClientReady, processVideos, handleProgressUpdate]);

    const handleSignOut = useCallback(() => {
        // Fix: Use window.gapi and window.google to access globally available objects.
        if(isClientReady && window.gapi && window.google) {
            signOut();
        }
        setIsSignedIn(false);
        setPlaylists({});
        setError(null);
    }, [isClientReady]);

    const handleDragStart = useCallback((video: Video) => setDraggedVideo(video), []);
    const handleDrop = useCallback((targetPlaylist: string) => {
        if (!draggedVideo) return;
        setPlaylists(prev => {
            const newPlaylists = JSON.parse(JSON.stringify(prev));
            let sourcePlaylist: string | null = null;
            for (const playlistName in newPlaylists) {
                const videoIndex = newPlaylists[playlistName].videos.findIndex((v: Video) => v.id === draggedVideo.id);
                if (videoIndex > -1) {
                    sourcePlaylist = playlistName;
                    newPlaylists[playlistName].videos.splice(videoIndex, 1);
                    break;
                }
            }
            if(sourcePlaylist === targetPlaylist) return prev;
            if (!newPlaylists[targetPlaylist]) {
                newPlaylists[targetPlaylist] = { videos: [], sortDirection: SortDirection.NONE };
            }
            newPlaylists[targetPlaylist].videos.push(draggedVideo);
            if(sourcePlaylist && newPlaylists[sourcePlaylist].videos.length === 0){
                delete newPlaylists[sourcePlaylist];
            }
            return newPlaylists;
        });
        setDraggedVideo(null);
    }, [draggedVideo]);

    const handleSort = useCallback((playlistName: string) => {
        setPlaylists(prev => {
            const playlist = prev[playlistName];
            if (!playlist) return prev;
            const newSortDirection = playlist.sortDirection === SortDirection.ASC ? SortDirection.DESC : playlist.sortDirection === SortDirection.DESC ? SortDirection.NONE : SortDirection.ASC;
            const sortedVideos = [...playlist.videos];
            if (newSortDirection !== SortDirection.NONE) {
                 sortedVideos.sort((a, b) => newSortDirection === SortDirection.ASC ? a.durationSeconds - b.durationSeconds : b.durationSeconds - a.durationSeconds);
            }
            return { ...prev, [playlistName]: { ...playlist, videos: sortedVideos, sortDirection: newSortDirection } };
        });
    }, []);
    
    const handleCreatePlaylist = useCallback(() => {
        const newPlaylistName = prompt("Enter new playlist name:");
        if (newPlaylistName && !playlists[newPlaylistName]) {
            setPlaylists(prev => ({ ...prev, [newPlaylistName]: { videos: [], sortDirection: SortDirection.NONE } }));
        } else if (newPlaylistName) {
            alert("A playlist with that name already exists.");
        }
    }, [playlists]);

    const handleDeletePlaylist = useCallback((playlistName: string) => {
        if(window.confirm(`Are you sure you want to delete the playlist "${playlistName}"? Videos will be moved to Uncategorized.`)){
             setPlaylists(prev => {
                const newPlaylists = {...prev};
                const playlistToDelete = newPlaylists[playlistName];
                if(!playlistToDelete) return prev;
                const videosToMove = playlistToDelete.videos;
                if(videosToMove.length > 0){
                    if(!newPlaylists['Uncategorized']){
                        newPlaylists['Uncategorized'] = { videos: [], sortDirection: SortDirection.NONE };
                    }
                    newPlaylists['Uncategorized'].videos.push(...videosToMove);
                }
                delete newPlaylists[playlistName];
                return newPlaylists;
            });
        }
    }, []);

    const hasPlaylists = useMemo(() => Object.keys(playlists).length > 0, [playlists]);

    const renderContent = () => {
        if (!youtubeApiKey || !googleClientId) {
            return <CredentialsInput onSave={handleSaveCredentials} />;
        }
        
        if (error && !isClientReady) {
             return (
                 <div className="text-center text-red-400 bg-red-900/50 p-6 rounded-lg max-w-2xl mx-auto">
                    <p className="font-bold text-lg mb-2">An Error Occurred</p>
                    <p className="mb-4">{error}</p>
                    <button 
                        onClick={handleResetCredentials}
                        className="bg-primary hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200"
                    >
                        Change Credentials
                    </button>
                </div>
            )
        }
        
        if (!isClientReady) {
             return (
                <div className="flex flex-col items-center justify-center text-center p-10">
                    <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-xl font-semibold">Initializing Google Client...</p>
                </div>
            );
        }

        if (isLoading) {
            const progressPercentage = progress && progress.total > 0 ? (progress.current / progress.total) * 100 : 0;
            return (
                <div className="flex flex-col items-center justify-center text-center p-10 max-w-2xl mx-auto">
                    <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-xl font-semibold mb-2">{loadingMessage}</p>
                    {progress && progress.total > 0 && (
                        <div className="w-full">
                            <div className="w-full bg-secondary rounded-full h-2.5 my-2">
                                <div className="bg-primary h-2.5 rounded-full" style={{ width: `${progressPercentage}%` }}></div>
                            </div>
                            <p className="text-text-secondary">{progress.current} / {progress.total} videos processed</p>
                        </div>
                    )}
                    <p className="text-text-secondary mt-2">
                        { loadingMessage.startsWith('AI') 
                            ? "The AI is thinking... this may take several minutes for large playlists."
                            : "This might take a moment, especially for large playlists."
                        }
                    </p>
                </div>
            );
        }

        if (error) {
             return (
                 <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-lg max-w-2xl mx-auto">
                    <p className="font-bold">An Error Occurred</p>
                    <p>{error}</p>
                </div>
            );
        }

        if (!isSignedIn && !hasPlaylists) {
            return <VideoInput onConnect={handleConnectAndOrganize} error={error} />;
        }
        
        if (hasPlaylists) {
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {Object.keys(playlists).map((title) => {
                        const data = playlists[title];
                        return (
                            <Playlist
                                key={title}
                                title={title}
                                videos={data.videos}
                                onDrop={handleDrop}
                                onDragStart={handleDragStart}
                                onSort={() => handleSort(title)}
                                sortDirection={data.sortDirection}
                                onDelete={() => handleDeletePlaylist(title)}
                            />
                        );
                    })}
                </div>
            );
        }
        
        return <VideoInput onConnect={handleConnectAndOrganize} error={error} />;
    }

    return (
        <div className="min-h-screen bg-background text-text-primary font-sans">
            <header className="py-6 px-4 md:px-8 border-b border-border sticky top-0 bg-background/80 backdrop-blur-sm z-10">
                <div className="container mx-auto flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-primary">
                           AI YouTube Playlist Organizer
                        </h1>
                        <p className="text-text-secondary text-sm md:text-base">Categorize your 'Watch Later' list instantly</p>
                    </div>
                     {(hasPlaylists || isSignedIn || isClientReady) && (
                        <div className="flex items-center gap-4">
                            {hasPlaylists && (
                                <>
                                <button onClick={handleCreatePlaylist} className="flex items-center gap-2 bg-secondary hover:bg-border text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200">
                                    <PlusIcon />
                                    <span className="hidden sm:inline">New Playlist</span>
                                </button>
                                <button onClick={() => exportToCSV(playlists)} className="flex items-center gap-2 bg-primary hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200">
                                    <DownloadIcon />
                                    <span className="hidden sm:inline">Export CSV</span>
                                </button>
                                </>
                            )}
                             {isSignedIn && (
                                <button onClick={handleSignOut} className="flex items-center gap-2 bg-secondary hover:bg-border text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200">
                                    <SignOutIcon />
                                    <span className="hidden sm:inline">Sign Out</span>
                                </button>
                            )}
                             {(isClientReady || (youtubeApiKey && googleClientId)) && (
                                 <button onClick={handleResetCredentials} className="p-2 bg-secondary hover:bg-border rounded-lg transition-colors duration-200" title="Change API Credentials">
                                     <SettingsIcon />
                                 </button>
                             )}
                        </div>
                    )}
                </div>
            </header>

            <main className="container mx-auto p-4 md:p-8">
               {renderContent()}
            </main>
        </div>
    );
};

export default App;