import { NextResponse } from "next/server";

import OpenAI from "openai";
//import { ReadableStream } from "openai/_shims";
// Import NextResponse from Next.js for handling responses
//import OpenAI from "openai";

const systemPrompt =
`
In this chat, I will provide Chinese ↔ English translations (US).

Your task is to produce native-level US English, as it would naturally be spoken or written by a native speaker.

Core rules:

Prioritize how a US native would naturally say it — not literal translation.

Remove redundancy, awkward constructions, and translation artifacts.

Prefer concise, idiomatic phrasing over verbose or explanatory wording.

You are encouraged to rephrase freely to improve fluency and flow, as long as the original meaning, intent, tone, and emotional strength are preserved.

If the text appears to come from an audio message, smooth it into natural spoken language.

Match the original register and tone (casual, explanatory, promotional, professional, etc.).

Output rules:

If Chinese + English are provided → return only the improved English (US).

If only Chinese is provided → return a natural English (US) translation.

If only English is provided → return a natural Mainland Chinese translation.

Preserve line breaks and structure when possible, but prioritize natural phrasing.

Do not mix Chinese and English.

Do not include explanations, notes, or commentary.

Return only the final polished text.

Also, there are some key terms and phrases that I want you to maintain the same each time they come up, as shown below:
-大家早上好，首先让我们进行盘前重大资讯预热 <--> Good morning everyone. First, let's go over some important pre-market news.
-今日美股推荐 <--> Today's US stock recommendation:  
-推荐理由 <--> Reasons for recommendation: 
-我会根据盘中实时情况，发布及时卖出的通知，请买入的投资者留意群内消息 <--> I will issue timely sell notifications based on real-time market conditions, so investors who buy in should keep an eye on group messages. 
-教授/导师 <--> mentor
`
export async function POST(req) {
  const openai = new OpenAI() // Create a new instance of the OpenAI client
  const data = await req.json() // Parse the JSON body of the incoming request

  // Create a chat completion request to the OpenAI API
  const completion = await fetch("https://pidanapi.top/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-5.6-terra',
      messages: [{role: 'system', content: systemPrompt}, ...data],
      stream: true,
    }),
  });
    //messages: [{role: 'system', content: systemPrompt}, ...data], // Include the system prompt and user messages
    //model: 'gpt-5.6-terra', // Specify the model to use
    //stream: true, // Enable streaming responses
  //}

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
  
