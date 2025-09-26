'use server';
/**
 * @fileOverview An AI agent that matches a hummed tune to a song.
 *
 * - hummingToSongMatch - A function that handles the song matching process.
 * - HummingToSongMatchInput - The input type for the hummingToSongMatch function.
 * - HummingToSongMatchOutput - The return type for the hummingToSongMatch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HummingToSongMatchInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      'The audio data of the humming, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // Corrected typo here
    ),
});
export type HummingToSongMatchInput = z.infer<typeof HummingToSongMatchInputSchema>;

const HummingToSongMatchOutputSchema = z.object({
  songName: z.string().describe('The name of the identified song.'),
  artistName: z.string().describe('The name of the artist of the identified song.'),
  musicServiceLink: z.string().describe('A link to listen to the song on a music service.'),
});
export type HummingToSongMatchOutput = z.infer<typeof HummingToSongMatchOutputSchema>;

export async function hummingToSongMatch(input: HummingToSongMatchInput): Promise<HummingToSongMatchOutput> {
  return hummingToSongMatchFlow(input);
}

const prompt = ai.definePrompt({
  name: 'hummingToSongMatchPrompt',
  input: {schema: HummingToSongMatchInputSchema},
  output: {schema: HummingToSongMatchOutputSchema},
  prompt: `You are an AI that identifies songs from hummed audio. Analyze the hummed audio provided and identify the song and artist.  Provide a link to listen to the song on a music service.

Hummed Audio: {{media url=audioDataUri}}`,
});

const hummingToSongMatchFlow = ai.defineFlow(
  {
    name: 'hummingToSongMatchFlow',
    inputSchema: HummingToSongMatchInputSchema,
    outputSchema: HummingToSongMatchOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
