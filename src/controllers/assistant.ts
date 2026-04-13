import { Request, Response } from "express";
import { getWorkflowByFilters } from "../models/assistant";
import pool from "../db";
import axios from "axios";
const allowedLanguages = ["English", "Spanish"];
const allowedVisaTypes = ["I130", "I485", "I601"];

export const getWorkflowIdForUser = async (req: Request, res: Response) => {
  try {
    const { language, visa_type } = req.query;

    // Validate query params
    if (!language || !visa_type) {
      return res
        .status(400)
        .json({ error: "Both 'language' and 'visa_type' are required." });
    }

    if (
      typeof language !== "string" ||
      typeof visa_type !== "string" ||
      !allowedLanguages.includes(language) ||
      !allowedVisaTypes.includes(visa_type)
    ) {
      return res.status(400).json({
        error: `Invalid values. Allowed languages: ${allowedLanguages.join(
          ", "
        )}, allowed visa types: ${allowedVisaTypes.join(", ")}`,
      });
    }

    const workflow = await getWorkflowByFilters(language, visa_type);
    if (!workflow) {
      return res.status(404).json({ error: "No matching workflow found." });
    }

    return res
      .status(200)
      .json({ workflow_id: workflow.id, name: workflow.name });
  } catch (err: any) {
    console.error("Error fetching workflow:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

export const saveUserFormResponses = async (req: Request, res: Response) => {
  try {
    const allowedFields: string[] = [
      "full_legal_name",
      "height",
      "weight",
      "eye_color",
      "father_dob",
      "hair_color",
      "legal_name",
      "mother_dob",
      "work_permit",
      "entry_to_usa",
      "phone_number",
      "children_info",
      "email_address",
      "user_feedback",
      "arrest_history",
      "marital_status",
      "address_history",
      "current_address",
      "last_entry_date",
      "last_port_entry",
      "father_residence",
      "has_lived_in_usa",
      "illegal_work_usa",
      "mother_residence",
      "current_residence",
      "previous_marriage",
      "employment_history",
      "number_of_children",
      "father_country_birth",
      "mother_country_birth",
      "immigration_application",
    ];

    const receivedKeys = Object.keys(req.body);
    const invalidKeys = receivedKeys.filter(
      (key) => !allowedFields.includes(key)
    );

    if (invalidKeys.length > 0) {
      console.log("invalidKeys", invalidKeys);
      return res.status(400).json({
        error: `Unexpected fields in request body: ${invalidKeys.join(", ")}`,
      });
    }

    const entries = allowedFields
      .filter((key) => req.body[key] !== undefined)
      .map((key) => ({ key_name: key, key_value: req.body[key] }));

    for (const { key_name, key_value } of entries) {
      await pool.query(
        `INSERT INTO dummy_data (key_name, key_value) VALUES ($1, $2)`,
        [key_name, key_value]
      );
    }

    res.status(200).json({ message: "Form responses saved successfully" });
  } catch (err) {
    console.error("Error saving user responses:", err);
    res.status(500).json({ error: "Failed to save responses" });
  }
};

export const getUserFormResponses = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const result = await pool.query(
      `SELECT variable_values FROM call_info WHERE user_id = $1`,
      [user_id]
    );

    const variableValues = result.rows[0]?.variable_values;
    res.status(200).json(variableValues);
  } catch (err) {
    console.error("Error fetching user responses:", err);
    res.status(500).json({ error: "Failed to load responses" });
  }
};

export const getFormResponses = async (req: Request, res: Response) => {
  try {
    const result = await pool.query("SELECT * FROM dummy_data");
    const mapped: Record<string, Record<string, string>> = {};

    result.rows.forEach(({ user_id, key_name, key_value }) => {
      if (!mapped[user_id]) {
        mapped[user_id] = {};
      }
      mapped[user_id][key_name] = key_value;
    });

    res.status(200).json({ data: mapped });
  } catch (error) {
    console.error("Error fetching dummy data:", error);
    res.status(500).json({ error: "Failed to load dummy data" });
  }
};

export const callInfo = async (req: Request, res: Response) => {
  try {
    const { call_id } = req.body;
    const { user_id } = req.params;

    if (!user_id || !call_id) {
      return res.status(400).json({ error: "Missing user_id or call_id" });
    }

    const response = await axios.get(`https://api.vapi.ai/call/${call_id}`, {
      headers: {
        Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}`,
      },
    });

    if (!response.data) {
      return res.status(400).json({ error: "No response data" });
    }

    const ended_reason = response.data.endedReason;

    let dbResponse = null;

    if (ended_reason === "assistant-ended-call") {
      try {
        const applicationStatus = await pool.query(
          `SELECT * FROM application_status WHERE user_id = $1`,
          [user_id]
        );

        if (applicationStatus.rows.length === 0) {
          await pool.query(
            `INSERT INTO application_status (user_id, status, message) VALUES ($1, $2, $3)`,
            [user_id, "Submitted", "In progress to Submitted"]
          );
        }
        const insertQuery = `
            INSERT INTO call_info (
              user_id, 
              call_id, 
              status, 
              recording_url, 
              messages, 
              messages_openai_formatted, 
              variable_values, 
              workflow_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
          `;

        const insertResult = await pool.query(insertQuery, [
          user_id,
          call_id,
          ended_reason,
          response.data.recordingUrl || null,
          JSON.stringify(response.data.messages || []),
          JSON.stringify(response.data.artifact?.messagesOpenAIFormatted || []),
          JSON.stringify(response.data.artifact?.variableValues || {}),
          response.data.workflowId || null,
        ]);

        dbResponse = insertResult.rows[0];

        if (dbResponse) {
          await pool.query(
            `UPDATE users SET is_voice_bot_session_created = TRUE WHERE user_id = $1`,
            [user_id]
          );
        }

        console.log("✅ Call info saved to database:", dbResponse);
      } catch (dbError: any) {
        console.error("❌ Database error:", dbError);
        return res.status(500).json({
          error: "Failed to save call info to database",
          details: dbError?.message || "Unknown database error",
        });
      }
    } else {
      return res.status(400).json({
        error: "Call not ended by assistant",
        ended_reason,
      });
    }

    res.status(200).json({
      message: "Call info processed successfully",
      data: dbResponse,
    });
  } catch (error: any) {
    console.error("❌ Error in callInfo:", error);
    res.status(500).json({
      error: "Failed to process call info",
      details: error?.message || "Unknown error",
    });
  }
};

export const getVapiCallLogs = async (req: Request, res: Response) => {
  try {
    const { user_id } = req.params;
    const result = await pool.query(
      "SELECT * FROM call_info WHERE user_id = $1",
      [user_id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: "No call logs found" });
    }
    const messages = result.rows[0].messages;

    const filteredMessages = messages.filter((message: any) => {
      if (
        message.role === "tool_calls" ||
        message.role === "tool_call_result"
      ) {
        return false;
      }

      if (message.toolCalls && message.toolCalls.length > 0) {
        return false;
      }

      if (message.toolCallId) {
        return false;
      }

      return true;
    });

    const audioUrl = result.rows[0].recording_url;
    res.status(200).json({ messages: filteredMessages, audioUrl, user_id });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch call logs" });
  }
};
