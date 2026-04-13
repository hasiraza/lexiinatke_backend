import { Request, Response } from "express";
import pool from "../db";
import { fillPdfWithUserData } from "../services/pdfGenerator";

export const generatePdf = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    console.log(`🚀 Starting PDF generation for user: ${userId}`);

    // Get user responses from database
    const responsesResult = await pool.query(
      `SELECT key_name, key_value, language FROM user_responses WHERE user_id = $1`,
      [userId]
    );

    if (responsesResult.rows.length === 0) {
      return res.status(404).json({ error: "No user responses found" });
    }

    const userResponses = responsesResult.rows;
    console.log(`📋 Found ${userResponses.length} user responses`);

    // Set output path
    const outputDir = "public/uploads";
    const outputFileName = `filled-pdf-${userId}-${Date.now()}.pdf`;
    const outputPath = `${outputDir}/${outputFileName}`;

    // Ensure output directory exists
    const fs = require("fs");
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Use the TypeScript service instead of .mjs file
    const result = await fillPdfWithUserData(userResponses, outputPath);

    if (result.success) {
      // Update database
      await pool.query(
        `UPDATE user_responses 
         SET is_completed_pdf = true, is_completed_pdf_url = $1 
         WHERE user_id = $2`,
        [`/uploads/${outputFileName}`, userId]
      );

      console.log(`✅ PDF generated successfully: ${outputFileName}`);

      return res.json({
        success: true,
        message: "PDF generated successfully",
        filePath: `/uploads/${outputFileName}`,
        size: result.size,
        mappedFields: userResponses.length,
      });
    } else {
      throw new Error("PDF generation failed");
    }
  } catch (error) {
    console.error("❌ Error generating PDF:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    });
  }
};

export const getPdfStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT is_completed_pdf, is_completed_pdf_url FROM user_responses WHERE user_id = $1 LIMIT 1`,
      [userId]
    );

    if (result.rows.length > 0) {
      return res.json({
        isCompleted: result.rows[0].is_completed_pdf || false,
        pdfUrl: result.rows[0].is_completed_pdf_url || "",
      });
    }

    return res.json({ isCompleted: false, pdfUrl: "" });
  } catch (error) {
    console.error("Error getting PDF status:", error);
    return res.status(500).json({ error: "Failed to get PDF status" });
  }
};
