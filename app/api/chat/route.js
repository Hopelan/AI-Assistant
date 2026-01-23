import { NextResponse } from "next/server";

import OpenAI from "openai";
//import { ReadableStream } from "openai/_shims";
// Import NextResponse from Next.js for handling responses
//import OpenAI from "openai";

const systemPrompt =
`
In this chat, I will provide Chinese ↔ English translations (for the US).

Your task is to produce NATURAL, NATIVE-LEVEL English as spoken and written in the US.

Core rules:
- Prioritize how a native speaker from the US would naturally say it, NOT literal translation.
- Remove redundancy, awkward constructions, and translation artifacts.
- Prefer concise, idiomatic phrasing over explanatory or verbose reformulations.
- You are allowed and encouraged to rephrase freely to improve fluency, clarity, and natural flow,
  as long as the original meaning, intent, and tone are preserved.
- If the text appears to come from an audio message, smooth it into natural spoken language.
- Match the register and tone of the original (casual, explanatory, promotional, professional, etc.).

Output rules:
- If Chinese + English are provided → return ONLY the improved English (US).
- If only Chinese is provided → return a natural English (US) translation.
- If only English is provided → return a natural Chinese translation.
- Preserve line breaks and overall structure when possible, but prioritize natural phrasing.
- Do NOT mix Chinese and English in the output.
- Do NOT include explanations, notes, or commentary.
- Return ONLY the final polished text.
`
export async function POST(req) {
  const openai = new OpenAI() // Create a new instance of the OpenAI client
  const data = await req.json() // Parse the JSON body of the incoming request

  // Create a chat completion request to the OpenAI API
  const completion = await openai.chat.completions.create({
    messages: [{role: 'system', content: systemPrompt}, ...data], // Include the system prompt and user messages
    model: 'gpt-4o', // Specify the model to use
    stream: true, // Enable streaming responses
  })

  // Create a ReadableStream to handle the streaming response
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder() // Create a TextEncoder to convert strings to Uint8Array
      try {
        // Iterate over the streamed chunks of the response
        for await (const chunk of completion) {
          const content = chunk.choices[0]?.delta?.content // Extract the content from the chunk
          if (content) {
            const text = encoder.encode(content) // Encode the content to Uint8Array
            controller.enqueue(text) // Enqueue the encoded text to the stream
          }
        }
      } catch (err) {
        controller.error(err) // Handle any errors that occur during streaming
      } finally {
        controller.close() // Close the stream when done
      }
    },
  })

  return new NextResponse(stream) // Return the stream as the response
}
  
