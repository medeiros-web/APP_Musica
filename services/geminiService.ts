import { GoogleGenAI } from "@google/genai";
import { Difficulty, Song, ChatMessage, SearchResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to extract JSON from markdown code blocks or raw text
const extractJSON = (text: string): any => {
  try {
    // Try direct parse first
    return JSON.parse(text);
  } catch (e) {
    // Look for ```json ... ``` or similar
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch (e2) {
        console.error("Failed to parse extracted JSON block");
      }
    }
    // Attempt to find start and end of object or array
    const startObj = text.indexOf('{');
    const startArr = text.indexOf('[');
    const start = (startObj > -1 && startArr > -1) ? Math.min(startObj, startArr) : Math.max(startObj, startArr);
    
    const endObj = text.lastIndexOf('}');
    const endArr = text.lastIndexOf(']');
    const end = Math.max(endObj, endArr);

    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(text.substring(start, end + 1));
      } catch (e3) {
        console.error("Failed to parse partial JSON");
      }
    }
    throw new Error("Could not parse AI response as JSON");
  }
};

export const searchForSongs = async (query: string): Promise<SearchResult[]> => {
  const prompt = `
  TASK: Search for songs matching the user's query: "${query}".
  
  INSTRUCTIONS:
  1. Use Google Search to find real songs.
  2. Identify the Song Title and Artist Name.
  3. Return a JSON ARRAY of up to 5 distinct matches.
  
  OUTPUT FORMAT (Strict JSON Array):
  [
    { "title": "Song Title", "artist": "Artist Name", "snippet": "Short excerpt or info" },
    { "title": "Another Song", "artist": "Another Artist", "snippet": "..." }
  ]
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      }
    });

    return extractJSON(response.text || "[]");
  } catch (error) {
    console.error("Search Error:", error);
    // Fallback: return the query itself as a single result if search fails
    return [{ title: query, artist: "Desconhecido" }];
  }
};

export const generateSong = async (
  title: string,
  artist: string,
  difficulty: Difficulty, 
  knownChords: string[]
): Promise<{ title: string; artist: string; content: string; originalKey: string; strummingPattern: string; rhythmName: string }> => {
  
  // Prompt engineered to prioritize factual accuracy and use Search
  let prompt = `
  TASK: You are a professional music transcriber.
  TARGET SONG: "${title}" by "${artist}".
  
  INSTRUCTIONS:
  1. USE GOOGLE SEARCH to find the REAL, ACCURATE lyrics and chords for this specific song/artist.
  2. PREFERRED SOURCE: www.letras.mus.br or similar reliable tabs.
  3. DETERMINE THE STRUMMING PATTERN (Batida) for guitar.
  
  OUTPUT FORMAT (Strict JSON):
  {
    "title": "${title}",
    "artist": "${artist}",
    "content": "Full chord sheet text...",
    "originalKey": "Key (e.g. G)",
    "strummingPattern": "Visual pattern using arrows (e.g. ⬇️ ⬇️⬆️)",
    "rhythmName": "Name of the rhythm (e.g. Pop Rock, Valsa, Reggae)"
  }
  
  CONTENT GUIDELINES:
  - 'content': Full lyric with chords placed exactly above the syllables.
  - 'strummingPattern': Use ONLY the emojis ⬇️ (down) and ⬆️ (up). Add spaces for pauses. Make it simple for beginners.
     Example Pop: "⬇️   ⬇️⬆️   -   ⬆️⬇️"
     Example Valsa: "⬇️   ⬇️⬆️   ⬇️⬆️"
  `;
  
  if (difficulty === Difficulty.SIMPLIFIED) {
    prompt += `\nSTYLE: SIMPLIFIED. Use only 3 or 4 basic open chords if possible. Simplify harmonies.`;
  } else if (difficulty === Difficulty.ADAPTED) {
    prompt += `\nSTYLE: ADAPTED. The user ONLY knows these chords: ${knownChords.join(', ')}. 
    TRANSPOSE OR ADAPT strictly to this list. If impossible, use the closest simple alternative.`;
  } else {
    prompt += `\nSTYLE: ORIGINAL. Provide accurate chords from the recording.`;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], 
        temperature: 0.2,
      }
    });

    return extractJSON(response.text || "{}");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Não foi possível gerar a cifra. Tente novamente ou verifique sua conexão.");
  }
};

export const sendChatMessage = async (
  history: ChatMessage[], 
  newMessage: string, 
  currentSongContext?: Song | null,
  knownChords: string[] = []
): Promise<{ text: string; suggestedSong?: any }> => {
  
  // Construct context
  let contextPrompt = `You are "Violão Toca Fácil Assistant".
  
  CRITICAL INSTRUCTION FOR ADAPTATION:
  The user ONLY knows the following chords: [${knownChords.join(', ')}].
  
  If the user asks to "Adapt", "Simplify", "Make it easier", or "Fit my chords":
  1. You MUST TRANSPOSE or MODIFY the song so it uses **ONLY** the chords listed above.
  2. Do NOT include any chord outside this list. 
  3. If a chord is impossible to match perfectly, substitute it with the closest available chord from the list.
  4. STRICT ADHERENCE to this list is required for "ADAPTED" versions.
  
  CAPABILITIES:
  - You can chat normally.
  - You can adjust existing songs (transpose, simplify).
  - You can format raw text pasted by the user into a chord sheet.
  
  If the user asks to CHANGE the song (e.g., "transpose to G", "simplify", "fix lyrics") OR pastes a new song:
  1. Perform the adjustment.
  2. RETURN A JSON object representing the new song state in your response code block.
  
  JSON Format for song updates:
  \`\`\`json
  {
    "title": "...",
    "artist": "...",
    "content": "...",
    "difficulty": "adapted",
    "originalKey": "...",
    "strummingPattern": "⬇️ ...",
    "rhythmName": "..."
  }
  \`\`\`
  
  If it's just a conversation, just reply with text.
  `;

  if (currentSongContext) {
    contextPrompt += `\nCURRENT SONG CONTEXT:
    Title: ${currentSongContext.title}
    Artist: ${currentSongContext.artist}
    Content:
    ${currentSongContext.content}
    `;
  }

  const chatContent = [
    { role: 'user', parts: [{ text: contextPrompt }] },
    ...history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    })),
    { role: 'user', parts: [{ text: newMessage }] }
  ];

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: chatContent.map(c => ({ role: c.role, parts: c.parts })), 
      config: {
         temperature: 0.7 
      }
    });

    const text = response.text || "Desculpe, não entendi.";
    
    // Check for JSON song update
    let suggestedSong = null;
    try {
      const extracted = extractJSON(text);
      if (extracted && extracted.title && extracted.content) {
        suggestedSong = extracted;
      }
    } catch (e) {
      // No valid JSON found, just normal chat
    }

    return { text, suggestedSong };

  } catch (error) {
    console.error("Chat Error:", error);
    return { text: "Erro ao processar mensagem." };
  }
};