export interface Video {
    id: string;
    title: string;
    url: string;
    durationSeconds: number;
    topic?: string;
}

export enum SortDirection {
    NONE = 'NONE',
    ASC = 'ASC',
    DESC = 'DESC',
}

export interface Playlist {
    videos: Video[];
    sortDirection: SortDirection;
}

export type PlaylistData = Record<string, Playlist>;

export interface CategorizedVideo {
    id: string;
    topic: string;
}
