import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

export interface VapiSession {
  id: string;
  orgId: string;
  status: string;
  assistantId: string;
  messages: any[];
  createdAt: string;
  updatedAt: string;
}

export interface VapiSessionsResponse {
  results: VapiSession[];
  metadata: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
  };
}

export const getLatestVapiSession = async (): Promise<VapiSession | null> => {
  try {
    const response = await axios.get<VapiSessionsResponse>(
      `https://api.vapi.ai/session`,
      {
        headers: {
          Authorization: `Bearer ${process.env.VAPI_PRIVATE_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const sessions = response.data.results || [];

    if (sessions.length === 0) {
      console.log("No  sessions found");
      return null;
    }

    const sortedSessions = sessions.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });

    const latestSession = sortedSessions[0];
    console.log("latestSession", latestSession);

    console.log(
      `Latest  session found: ${latestSession.id} created at ${latestSession.createdAt}`
    );

    return latestSession;
  } catch (error: any) {
    console.error("Error fetching latest  session:", error);
    throw new Error(`Failed to fetch  sessions: ${error.message}`);
  }
};
