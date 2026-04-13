import fs from "fs";
import path from "path";
import pdftk from "node-pdftk";

interface UserResponse {
  key_name: string;
  key_value: string;
  language?: string;
}

interface PdfResult {
  success: boolean;
  filePath?: string;
  size?: number;
  error?: string;
}

// --- Helpers ---
const isReadOnly = (flags?: number) => {
  const n = Number(flags || 0);
  return (n & 1) === 1;
};

const clip = (val: string, maxLen?: number | null) => {
  if (!val) return val;
  if (!maxLen || isNaN(maxLen)) return val;
  return String(val).slice(0, maxLen);
};

const norm = (s: string) => (s || "").replace(/[\s_\-]/g, "").toLowerCase();
const fieldText = (f: any) => `${f.FieldName || ""} ${f.FieldNameAlt || ""}`;

// --- Parse fields.txt ---
function parseFieldsTxt(raw: string) {
  const blocks = raw
    .split(/\n-{3,}\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks.map((block) => {
    const entry: any = { FieldStateOption: [] };
    block.split("\n").forEach((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();
      if (key === "FieldStateOption") entry.FieldStateOption.push(val);
      else if (["FieldFlags", "FieldMaxLength"].includes(key))
        entry[key] = val ? Number(val) : null;
      else entry[key] = val;
    });
    return entry;
  });
}

// --- Extract names from legal_name ---
const extractNames = (legalName: string) => {
  if (!legalName) return { firstName: "", lastName: "" };

  const nameParts = legalName.trim().split(/\s+/);
  if (nameParts.length === 1) {
    return { firstName: nameParts[0], lastName: "" };
  }

  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  return { firstName, lastName };
};

// --- Enhanced field matching with better logic ---
function matchUserValue(
  f: any,
  userResponses: UserResponse[],
  extractedNames?: { firstName: string; lastName: string }
): string | undefined {
  const fieldName = norm(f.FieldName || "");
  const alt = norm(f.FieldNameAlt || "");
  const combined = `${fieldName}${alt}`;

  // First, try to find exact matches in user responses
  for (const resp of userResponses) {
    const key = norm(resp.key_name);

    // Exact match
    if (fieldName === key || alt === key) {
      return resp.key_value;
    }

    // Contains match
    if (
      combined.includes(key) ||
      key.includes(fieldName) ||
      key.includes(alt)
    ) {
      return resp.key_value;
    }
  }

  // If we have extracted names, try to match common name patterns
  if (extractedNames) {
    const { firstName, lastName } = extractedNames;

    // Match first name patterns
    if (
      fieldName.includes("first") ||
      fieldName.includes("given") ||
      alt.includes("first") ||
      alt.includes("given")
    ) {
      return firstName;
    }

    // Match last name patterns
    if (
      fieldName.includes("last") ||
      fieldName.includes("family") ||
      alt.includes("last") ||
      alt.includes("family")
    ) {
      return lastName;
    }
  }

  return undefined;
}

// --- Enhanced value decision logic ---
function decideValue(
  f: any,
  userResponses: UserResponse[],
  extractedNames?: { firstName: string; lastName: string }
): string | undefined {
  if (isReadOnly(f.FieldFlags)) return undefined;

  const userVal = matchUserValue(f, userResponses, extractedNames);
  if (userVal) return clip(userVal, f.FieldMaxLength);

  // Only use fallback for text fields if no user value found
  if (f.FieldType === "Text") {
    // Try to use extracted names as fallback for name fields
    if (extractedNames) {
      const { firstName, lastName } = extractedNames;

      if (
        fieldText(f).toLowerCase().includes("first") ||
        fieldText(f).toLowerCase().includes("given")
      ) {
        return clip(firstName, f.FieldMaxLength);
      }

      if (
        fieldText(f).toLowerCase().includes("last") ||
        fieldText(f).toLowerCase().includes("family")
      ) {
        return clip(lastName, f.FieldMaxLength);
      }
    }

    // Use more specific fallbacks based on field content
    const fieldTextLower = fieldText(f).toLowerCase();

    if (fieldTextLower.includes("email")) {
      return clip("user@example.com", f.FieldMaxLength);
    }
    if (fieldTextLower.includes("phone") || fieldTextLower.includes("number")) {
      return clip("+1234567890", f.FieldMaxLength);
    }
    if (fieldTextLower.includes("date") || fieldTextLower.includes("dob")) {
      return clip("01/01/2000", f.FieldMaxLength);
    }
    if (fieldTextLower.includes("city")) {
      return clip("City", f.FieldMaxLength);
    }
    if (fieldTextLower.includes("country")) {
      return clip("Country", f.FieldMaxLength);
    }
    if (fieldTextLower.includes("address")) {
      return clip("Address", f.FieldMaxLength);
    }

    return clip("Sample", f.FieldMaxLength);
  }

  return undefined;
}

// --- Main function ---
export async function fillPdfWithUserData(
  userResponses: UserResponse[],
  outputPath: string
): Promise<PdfResult> {
  try {
    const pdfPath = path.join(process.cwd(), "i-130.pdf");
    const fieldsPath = path.join(process.cwd(), "fields.txt");

    if (!fs.existsSync(pdfPath)) throw new Error("PDF template not found");
    if (!fs.existsSync(fieldsPath)) throw new Error("fields.txt not found");

    const raw = fs.readFileSync(fieldsPath, "utf8");
    const fields = parseFieldsTxt(raw);

    // Extract names from legal_name if available
    const legalNameResponse = userResponses.find(
      (r) =>
        norm(r.key_name).includes("legal") || norm(r.key_name).includes("name")
    );
    const extractedNames = legalNameResponse
      ? extractNames(legalNameResponse.key_value)
      : undefined;

    const formData: Record<string, string> = {};
    let mapped = 0,
      fallback = 0,
      nameExtracted = 0;

    for (const f of fields) {
      if (!f.FieldName) continue;

      const val = decideValue(f, userResponses, extractedNames);
      if (val !== undefined) {
        formData[f.FieldName] = val;

        if (matchUserValue(f, userResponses, extractedNames)) {
          mapped++;
        } else if (
          extractedNames &&
          (fieldText(f).toLowerCase().includes("first") ||
            fieldText(f).toLowerCase().includes("last") ||
            fieldText(f).toLowerCase().includes("given") ||
            fieldText(f).toLowerCase().includes("family"))
        ) {
          nameExtracted++;
        } else {
          fallback++;
        }
      }
    }

    console.log(
      `📊 Filled: ${mapped} from userResponses, ${nameExtracted} from extracted names, ${fallback} from fallback`
    );

    // ⚠️ DO NOT FLATTEN → keeps fields editable
    const pipeline = pdftk.input(pdfPath).fillForm(formData);
    const buffer = await pipeline.output();
    fs.writeFileSync(outputPath, buffer);

    const size = fs.statSync(outputPath).size;
    console.log(`✅ PDF saved: ${outputPath} (${size} bytes)`);
    return { success: true, filePath: outputPath, size };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
