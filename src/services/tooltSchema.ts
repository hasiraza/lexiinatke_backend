import { DocumentType } from "./parse";

export const toolSchemas: Record<any, any> = {
  passport: {
    functionDeclarations: [
      {
        name: "extract_passport_info",
        description: "Extracts fields from a passport or green card.",
        parameters: {
          type: "object",
          properties: {
            full_name: { type: "string" },
            passport_number: { type: "string" },
            green_card_number: { type: "string" },
            country_of_origin: { type: "string" },
            issue_date: { type: "string" },
            expiry_date: { type: "string" },
          },
          required: [
            "full_name",
            "passport_number",
            "issue_date",
            "expiry_date",
          ],
        },
      },
    ],
  },

  birth_certificate: {
    functionDeclarations: [
      {
        name: "extract_birth_certificate",
        description: "Extracts fields from a birth certificate.",
        parameters: {
          type: "object",
          properties: {
            full_name: { type: "string" },
            date_of_birth: { type: "string" },
            place_of_birth: { type: "string" },
            father_name: { type: "string" },
            mother_name: { type: "string" },
            certificate_number: { type: "string" },
          },
          required: ["full_name", "date_of_birth", "certificate_number"],
        },
      },
    ],
  },

  marriage_certificate: {
    functionDeclarations: [
      {
        name: "extract_marriage_certificate",
        description: "Extracts fields from a marriage certificate.",
        parameters: {
          type: "object",
          properties: {
            spouse1_name: { type: "string" },
            spouse2_name: { type: "string" },
            date_of_marriage: { type: "string" },
            place_of_marriage: { type: "string" },
            certificate_number: { type: "string" },
          },
          required: ["spouse1_name", "spouse2_name", "date_of_marriage"],
        },
      },
    ],
  },

  previous_visa: {
    functionDeclarations: [
      {
        name: "extract_previous_visa",
        description: "Extracts fields from a previous visa application.",
        parameters: {
          type: "object",
          properties: {
            full_name: { type: "string" },
            visa_type: { type: "string" },
            application_id: { type: "string" },
            submission_date: { type: "string" },
            result: { type: "string" },
          },
          required: ["full_name", "visa_type", "application_id"],
        },
      },
    ],
  },

  tax_returns: {
    functionDeclarations: [
      {
        name: "extract_tax_return",
        description: "Extracts fields from a tax return.",
        parameters: {
          type: "object",
          properties: {
            full_name: { type: "string" },
            tax_year: { type: "string" },
            ssn: { type: "string" },
            filing_status: { type: "string" },
            total_income: { type: "string" },
          },
          required: ["full_name", "tax_year", "total_income"],
        },
      },
    ],
  },

  employment_letter: {
    functionDeclarations: [
      {
        name: "extract_employment_letter",
        description: "Extracts fields from an employment letter.",
        parameters: {
          type: "object",
          properties: {
            full_name: { type: "string" },
            position: { type: "string" },
            employer: { type: "string" },
            start_date: { type: "string" },
            salary: { type: "string" },
          },
          required: ["full_name", "position", "employer"],
        },
      },
    ],
  },

  bank_statement: {
    functionDeclarations: [
      {
        name: "extract_bank_statement",
        description: "Extracts fields from a bank statement.",
        parameters: {
          type: "object",
          properties: {
            account_holder: { type: "string" },
            bank_name: { type: "string" },
            account_number: { type: "string" },
            statement_period: { type: "string" },
            ending_balance: { type: "string" },
          },
          required: [
            "account_holder",
            "bank_name",
            "statement_period",
            "ending_balance",
          ],
        },
      },
    ],
  },

  utility_bill: {
    functionDeclarations: [
      {
        name: "extract_utility_bill",
        description: "Extracts fields from a utility bill.",
        parameters: {
          type: "object",
          properties: {
            account_holder: { type: "string" },
            utility_company: { type: "string" },
            bill_date: { type: "string" },
            due_date: { type: "string" },
            amount_due: { type: "string" },
            service_address: { type: "string" },
          },
          required: [
            "account_holder",
            "utility_company",
            "bill_date",
            "amount_due",
          ],
        },
      },
    ],
  },
};
