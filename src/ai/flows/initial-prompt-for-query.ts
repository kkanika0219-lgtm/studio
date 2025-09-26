'use server';

/**
 * @fileOverview This file defines a Genkit flow that prompts the user for a text description
 *               of their hummed song if the initial audio processing fails to identify it.
 *
 * @exports initialPromptForQuery - The main function to initiate the prompt flow.
 * @exports InitialPromptForQueryInput - The input type for the initialPromptForQuery function.
 * @exports InitialPromptForQueryOutput - The output type for the initialPromptForQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InitialPromptForQueryInputSchema = z.object({
  audioIdentificationResult: z
    .string()
    .describe(
      'The result of the initial audio identification attempt.  Include details about the error if the initial attempt failed.'
    ),
});
export type InitialPromptForQueryInput = z.infer<typeof InitialPromptForQueryInputSchema>;

const InitialPromptForQueryOutputSchema = z.object({
  textDescription: z
    .string()
    .describe('A text description of the hummed song provided by the user.'),
});
export type InitialPromptForQueryOutput = z.infer<typeof InitialPromptForQueryOutputSchema>;

export async function initialPromptForQuery(input: InitialPromptForQueryInput): Promise<InitialPromptForQueryOutput> {
  return initialPromptForQueryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'initialPromptForQueryPrompt',
  input: {schema: InitialPromptForQueryInputSchema},
  output: {schema: InitialPromptForQueryOutputSchema},
  prompt: `The audio identification attempt resulted in: {{{audioIdentificationResult}}}. Please describe the song you were humming. Be as detailed as possible, including any lyrics you remember, the genre, and any other identifying information.`,    
});

const initialPromptForQueryFlow = ai.defineFlow(
  {
    name: 'initialPromptForQueryFlow',
    inputSchema: InitialPromptForQueryInputSchema,
    outputSchema: InitialPromptForQueryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
