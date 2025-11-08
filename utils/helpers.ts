import { Video, PlaylistData } from '../types';

/**
 * Parses the ISO 8601 duration format from YouTube API into seconds.
 * e.g., "PT2M7S" -> 127
 */
export function parseYouTubeDuration(durationStr: string | undefined): number {
    const duration = durationStr || 'PT0S';
    const regex = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/;
    const matches = duration.match(regex);

    if (!matches) return 0;

    const hours = parseInt(matches[1] || '0', 10);
    const minutes = parseInt(matches[2] || '0', 10);
    const seconds = parseInt(matches[3] || '0', 10);

    return (hours * 3600) + (minutes * 60) + seconds;
}

/**
 * Formats seconds into a MM:SS or HH:MM:SS string.
 */
export function formatDuration(totalSeconds: number): string {
    if (isNaN(totalSeconds) || totalSeconds < 0) {
        return "00:00";
    }

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    const paddedMinutes = String(minutes).padStart(2, '0');
    const paddedSeconds = String(seconds).padStart(2, '0');
    
    if (hours > 0) {
        const paddedHours = String(hours).padStart(2, '0');
        return `${paddedHours}:${paddedMinutes}:${paddedSeconds}`;
    }
    
    return `${paddedMinutes}:${paddedSeconds}`;
}

/**
 * Generates and triggers a download for a CSV file from playlist data.
 */
export function exportToCSV(playlists: PlaylistData) {
    let csvContent = "data:text/csv;charset=utf-8,Playlist Name,Video Title,URL,Duration (HH:MM:SS)\n";

    Object.entries(playlists).forEach(([playlistName, data]) => {
        data.videos.forEach(video => {
            const row = [
                `"${playlistName.replace(/"/g, '""')}"`,
                `"${video.title.replace(/"/g, '""')}"`,
                video.url,
                formatDuration(video.durationSeconds)
            ].join(',');
            csvContent += row + "\n";
        });
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "youtube_playlists.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}