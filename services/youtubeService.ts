
import { Video } from '../types';
import { parseYouTubeDuration } from '../utils/helpers';

// These declarations tell TypeScript that 'gapi' and 'google' will be available globally
// from the scripts loaded in index.html.
declare const gapi: any;
declare const google: any;

const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

let tokenClient: any;

type ProgressCallback = (message: string, progress?: { current: number, total: number }) => void;


/**
 * Initializes the Google API client and the OAuth token client.
 */
export function initYouTubeClient(apiKey: string, clientId: string): Promise<void> {
    return new Promise(async (resolve, reject) => {
        try {
            await new Promise<void>((res) => gapi.load('client', res));

            await gapi.client.init({
                apiKey: apiKey,
                discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/youtube/v3/rest'],
            });

            tokenClient = google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: YOUTUBE_SCOPE,
                callback: () => {}, // Callback is handled by the promise's resolve
            });
            resolve();
        } catch(e) {
            reject(e);
        }
    });
}

/**
 * Initiates the Google Sign-In flow.
 */
export function signIn(): Promise<any> {
    return new Promise((resolve, reject) => {
        if (!tokenClient) {
            return reject(new Error("Google token client not initialized."));
        }
        tokenClient.callback = (resp: any) => {
            if (resp.error) {
                return reject(resp);
            }
            gapi.client.setToken(resp);
            resolve(resp);
        };

        if (gapi.client.getToken() === null) {
            tokenClient.requestAccessToken({ prompt: 'consent' });
        } else {
            tokenClient.requestAccessToken({ prompt: '' });
        }
    });
}

/**
 * Signs the user out and revokes the token.
 */
export function signOut() {
    const token = gapi.client.getToken();
    if (token !== null) {
        google.accounts.oauth2.revoke(token.access_token, () => {
            gapi.client.setToken(null);
        });
    }
}

/**
 * Fetches all items from a playlist, handling pagination and reporting progress.
 */
async function fetchAllPlaylistItems(playlistId: string, onProgress: ProgressCallback): Promise<any[]> {
    let items: any[] = [];
    let pageToken: string | undefined = undefined;
    let totalResults = 0;

    onProgress("Fetching playlist info...");

    do {
        const response: any = await gapi.client.youtube.playlistItems.list({
            part: ['snippet,contentDetails'],
            playlistId: playlistId,
            maxResults: 50,
            pageToken: pageToken,
        });

        if (response.result.pageInfo && totalResults === 0) {
            totalResults = response.result.pageInfo.totalResults;
        }

        if (response.result.items) {
            items = items.concat(response.result.items);
        }

        onProgress("Fetching playlist items...", { current: items.length, total: totalResults });
        
        pageToken = response.result.nextPageToken;
    } while (pageToken);

    return items;
}


/**
 * Fetches video details (like duration) for a list of video IDs, reporting progress.
 */
async function fetchVideoDetails(videoIds: string[], onProgress: ProgressCallback): Promise<Map<string, any>> {
    const videoDetails = new Map<string, any>();
    const total = videoIds.length;
    onProgress("Fetching video durations...", { current: 0, total });

    for (let i = 0; i < videoIds.length; i += 50) {
        const chunk = videoIds.slice(i, i + 50);
        const response: any = await gapi.client.youtube.videos.list({
            part: ['contentDetails'],
            id: chunk.join(','),
        });
        if (response.result.items) {
            response.result.items.forEach((video: any) => {
                if(video.id) {
                    videoDetails.set(video.id, video);
                }
            });
        }
        onProgress("Fetching video durations...", { current: Math.min(i + 50, total), total });
    }
    return videoDetails;
}


/**
 * Fetches all videos from the 'Watch Later' playlist and their details.
 */
export async function fetchWatchLaterVideos(onProgress: ProgressCallback): Promise<Video[]> {
    const playlistItems = await fetchAllPlaylistItems('WL', onProgress);
    const videoIds = playlistItems
        .map(item => item.contentDetails?.videoId)
        .filter((id): id is string => !!id);

    if (videoIds.length === 0) return [];
    
    const videoDetailsMap = await fetchVideoDetails(videoIds, onProgress);

    return playlistItems.map(item => {
        const videoId = item.contentDetails?.videoId;
        const videoDetails = videoId ? videoDetailsMap.get(videoId) : undefined;
        
        return {
            id: item.id!,
            title: item.snippet?.title || 'Untitled Video',
            url: `https://www.youtube.com/watch?v=${videoId}`,
            durationSeconds: parseYouTubeDuration(videoDetails?.contentDetails?.duration)
        };
    });
}
