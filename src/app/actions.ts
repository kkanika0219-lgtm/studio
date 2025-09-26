
'use server';

import { hummingToSongMatch, type HummingToSongMatchOutput } from '@/ai/flows/humming-to-song-match';

export async function getSongFromHumming(
  audioDataUri: string
): Promise<{ data: HummingToSongMatchOutput | null; error: string | null }> {
  if (!audioDataUri) {
    return { data: null, error: 'No audio data provided.' };
  }

  try {
    const result = await hummingToSongMatch({ audioDataUri });
    if (!result.songName || !result.artistName) {
      console.error('AI did not return a valid song match:', result);
      return { data: null, error: "We couldn't quite catch that. Please try humming again." };
    }
    return { data: result, error: null };
  } catch (error) {
    console.error('Error in getSongFromHumming action:', error);
    return { data: null, error: 'An unexpected error occurred while identifying the song.' };
  }
}
