

import { GoogleGenAI, Type } from "@google/genai";
import { Video, CategorizedVideo } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const categorizationSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            id: {
                type: Type.STRING,
                description: 'The original video ID provided in the input.',
            },
            topic: {
                type: Type.STRING,
                description: 'A concise, relevant topic for the video. Use title case, e.g., "Software Development".',
            },
        },
        required: ['id', 'topic'],
    },
};

type GeminiProgressCallback = (progress: { current: number, total: number }) => void;
const CHUNK_SIZE = 200; // Process 200 videos per API call

export async function categorizeVideos(videos: Video[], onProgress: GeminiProgressCallback): Promise<Video[]> {
    if (videos.length === 0) return [];
    
    const model = 'gemini-2.5-flash';
    const totalVideos = videos.length;
    let allCategorizedData: CategorizedVideo[] = [];

    for (let i = 0; i < totalVideos; i += CHUNK_SIZE) {
        const chunk = videos.slice(i, i + CHUNK_SIZE);

        const prompt = `
            Analyze the following list of YouTube video titles and categorize each into a relevant topic.
            - Topics should be concise (2-3 words max).
            - Group similar videos under the same topic.
            - If a video doesn't fit a clear category, assign it to "Miscellaneous".

            Video list (JSON format):
            ${JSON.stringify(chunk.map(v => ({ id: v.id, title: v.title })))}
        `;

        try {
            const response = await ai.models.generateContent({
                model: model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: categorizationSchema,
                },
            });

            const resultText = response.text.trim();
            const categorizedChunk = JSON.parse(resultText) as CategorizedVideo[];
            allCategorizedData.push(...categorizedChunk);

        } catch (error) {
            console.error(`Error processing chunk starting at index ${i}:`, error);
            // If a chunk fails, categorize its videos as 'Uncategorized' and continue
            const uncategorizedChunk = chunk.map(video => ({ id: video.id, topic: 'Uncategorized' }));
            allCategorizedData.push(...uncategorizedChunk);
        }
        
        onProgress({ current: Math.min(i + CHUNK_SIZE, totalVideos), total: totalVideos });
    }

    const categorizedMap = new Map(allCategorizedData.map(item => [item.id, item.topic]));

    return videos.map(video => ({
        ...video,
        topic: categorizedMap.get(video.id) || 'Uncategorized',
    }));
}