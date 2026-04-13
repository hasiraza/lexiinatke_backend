import { Request, Response } from "express";
import { extractDocumentFields, DocumentType } from "../services/parse";

export const parseDocument = async (req: Request, res: Response) => {
  const { type } = req.params;

  if (!req.body || !req.body.length || !req.headers["content-type"]) {
    return res.status(400).json({
      success: false,
      message: "No file buffer received",
      statusCode: 400,
    });
  }

  try {
    const mimeType = req.headers["content-type"] as string;
    const fileBuffer = req.body as Buffer;

    const extractedData = await extractDocumentFields(
      type as DocumentType,
      fileBuffer,
      mimeType
    );

    console.log("Extracted Data:", extractedData);

    return res.status(200).json({
      success: true,
      message: "Document Uploaded successfully",
      data: extractedData,
      statusCode: 200,
    });
  } catch (error: any) {
    console.error("Error parsing document:", error);

    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to parse document",
      statusCode: 500,
    });
  }
};
