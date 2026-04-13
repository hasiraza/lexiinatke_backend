import * as dotenv from "dotenv";
import OpenAI from "openai";
import { prompts } from "./prompt";
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type DocumentType =
  | "passport"
  | "birth_certificate"
  | "marriage_certificate"
  | "divorce_decree"
  | "green_card"
  | "drivers_license"
  | "social_security_card"
  | "tax_return"
  | "medical_exam"
  | "police_clearance";

export async function extractDocumentFields(
  type: DocumentType,
  fileBuffer: Buffer,
  mimeType: string
): Promise<Record<string, any>> {
  if (!prompts[type]) {
    throw new Error(`No prompt defined for type "${type}"`);
  }

  const base64Image = fileBuffer.toString("base64");
  const dataUrl = `data:${mimeType};base64,${base64Image}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              `You are an expert OCR assistant. Your task is to extract structured data from the provided document.` +
              `\n\nPlease strictly follow this JSON structure:\n\n` +
              prompts[type].prompt +
              `\n\nReturn ONLY valid JSON, no markdown, no explanation.`,
          },
          {
            type: "image_url",
            image_url: {
              url: dataUrl,
            },
          },
        ],
      },
    ],
    max_tokens: 1000,
  });

  const text = response.choices[0]?.message?.content || "";
  console.log("Raw response text:", text);

  try {
    const cleanText = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/, "")
      .trim();
    const json = JSON.parse(cleanText);
    return json;
  } catch (err) {
    console.warn("Failed to parse JSON. Raw output returned.");
    return { raw: text };
  }
}