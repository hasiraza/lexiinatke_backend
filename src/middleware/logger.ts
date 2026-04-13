import { Request, Response, NextFunction } from "express";

export const requestLogger = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.originalUrl;
  const body = req.body;

  console.log(`[${timestamp}] ${method} ${url}`);
  if (method !== "GET") {
    console.log("Request Body:", JSON.stringify(body, null, 2));
  }

  next();
};
