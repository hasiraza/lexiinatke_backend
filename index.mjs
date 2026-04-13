import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pdftk from "node-pdftk";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USE_STATIC_VALUES = true;

const AUTO_SELECT_STRATEGY = process.env.AUTO_SELECT_STRATEGY || "first";

// Helpers
const isReadOnly = (flags) => {
  const n = Number(flags || 0);
  return (n & 1) === 1;
};

const clip = (val, maxLen) => {
  if (!val) return val;
  if (!maxLen || isNaN(maxLen)) return val;
  return String(val).slice(0, maxLen);
};

const parseFieldsTxt = (raw) => {
  const blocks = raw
    .split(/\n-{3,}\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks.map((block) => {
    const lines = block.split("\n");
    const entry = {
      FieldType: null,
      FieldName: null,
      FieldNameAlt: null,
      FieldFlags: null,
      FieldValue: undefined,
      FieldValueDefault: undefined,
      FieldMaxLength: undefined,
      FieldStateOption: [],
      FieldStateOptionDisplay: [],
    };
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();

      switch (key) {
        case "FieldType":
        case "FieldName":
        case "FieldNameAlt":
        case "FieldJustification":
          entry[key] = val;
          break;
        case "FieldFlags":
        case "FieldMaxLength":
          entry[key] = val ? Number(val) : null;
          break;
        case "FieldValue":
        case "FieldValueDefault":
          entry[key] = val;
          break;
        case "FieldStateOption":
          entry.FieldStateOption.push(val);
          break;
        case "FieldStateOptionDisplay":
          entry.FieldStateOptionDisplay.push(val);
          break;
        default:
          break;
      }
    }
    return entry;
  });
};

const norm = (s) => (s || "").replace(/\s+/g, "").toUpperCase();
const includes = (s, re) => re.test((s || "").toLowerCase());
const fieldText = (f) => `${f.FieldName || ""} ${f.FieldNameAlt || ""}`;

// Pick an exact option value from options list by desired labels (trim-insensitive)
const pickFromOptions = (opts, desiredList) => {
  const trimmed = (x) => (x || "").trim();
  for (const d of desiredList) {
    const want = norm(d);
    const match = (opts || []).find((o) => norm(o) === want);
    if (match) return trimmed(match);
  }
  return undefined;
};

// Static values for Text fields
const staticTextValue = (f) => {
  const s = fieldText(f);

  // Names
  if (includes(s, /familyname|last name/)) return clip("Doe", f.FieldMaxLength);
  if (includes(s, /givenname|first name/))
    return clip("John", f.FieldMaxLength);
  if (includes(s, /middlename/)) return clip("A", f.FieldMaxLength);
  if (includes(s, /incareofname/)) return clip("John Doe", f.FieldMaxLength);

  // Contact
  if (includes(s, /email/))
    return clip("john.doe@example.com", f.FieldMaxLength);
  if (includes(s, /(mobile|telephone|phone)/))
    return clip("5551234567", f.FieldMaxLength);

  // Identifiers
  if (includes(s, /ssn/)) return clip("123456789", f.FieldMaxLength);
  if (includes(s, /aliennumber/)) return clip("123456789", f.FieldMaxLength);
  if (includes(s, /uscisonline/)) return clip("123456789012", f.FieldMaxLength);
  if (includes(s, /certificatenumber/))
    return clip("123456789", f.FieldMaxLength);
  if (includes(s, /arrival.*departure|arrivaldeparture/))
    return clip("A1234567890", f.FieldMaxLength);
  if (includes(s, /passportnumber/)) return clip("A1234567", f.FieldMaxLength);
  if (includes(s, /traveldocnumber/))
    return clip("T123456789", f.FieldMaxLength);

  // Address
  if (includes(s, /streetnumbername/))
    return clip("123 Main Street", f.FieldMaxLength);
  if (includes(s, /aptsteflrnumber/)) return clip("4B", f.FieldMaxLength);
  if (includes(s, /city|town|village/))
    return clip("Karachi", f.FieldMaxLength);
  if (includes(s, /province/)) return clip("Sindh", f.FieldMaxLength);
  if (includes(s, /zipcode/)) return clip("12345", f.FieldMaxLength);
  if (includes(s, /postalcode/)) return clip("123456789", f.FieldMaxLength);
  if (includes(s, /country/)) return clip("Pakistan", f.FieldMaxLength);

  // Dates
  if (includes(s, /date|expdate|dateofbirth|datefrom|dateto|issuance/))
    return clip("01/01/2000", f.FieldMaxLength);

  // Physical attributes
  if (includes(s, /heightfeet/)) return clip("5", f.FieldMaxLength);
  if (includes(s, /heightinches/)) return clip("10", f.FieldMaxLength);
  if (includes(s, /pound1/)) return clip("1", f.FieldMaxLength);
  if (includes(s, /pound2/)) return clip("5", f.FieldMaxLength);
  if (includes(s, /pound3/)) return clip("0", f.FieldMaxLength);

  // Employment
  if (includes(s, /employer|company|orgname|nameofcompany/))
    return clip("ABC Corp", f.FieldMaxLength);
  if (includes(s, /occupation/))
    return clip("Software Engineer", f.FieldMaxLength);

  // Relationship
  if (includes(s, /relationship/)) return clip("Spouse", f.FieldMaxLength);

  // Place fields
  if (includes(s, /placeofissuance/)) return clip("Karachi", f.FieldMaxLength);

  // Fallback
  return clip("Sample", f.FieldMaxLength);
};

// Static values for Button fields (checkbox/radio)
const staticButtonValue = (f) => {
  const s = fieldText(f);
  const opts = f.FieldStateOption || [];

  // Common Yes/No
  if (includes(s, /\b(yes|no)\b|select (yes|no)/)) {
    // Prefer "N" if provided, else "Y"
    const n = pickFromOptions(opts, ["N", "No", "NO", "N"]);
    if (n) return n;
    const y = pickFromOptions(opts, ["Y", "Yes", "YES", "Y"]);
    if (y) return y;
  }

  // Gender
  if (includes(s, /male/)) {
    const y = pickFromOptions(opts, ["Y"]);
    if (y) return y;
  }
  if (includes(s, /female/)) {
    const off = pickFromOptions(opts, ["Off"]);
    if (off) return off;
  }

  // Marital status: Married
  if (includes(s, /maritalstatus/)) {
    const m = pickFromOptions(opts, ["M"]);
    if (m) return m;
  }

  // Ethnicity: Not Hispanic
  if (includes(s, /ethnicity/)) {
    const nh = pickFromOptions(opts, ["NH"]);
    if (nh) return nh;
  }

  // Race: White
  if (includes(s, /race/)) {
    const w = pickFromOptions(opts, ["W"]);
    if (w) return w;
  }

  // Hair color: Black
  if (includes(s, /haircolor/)) {
    const blk = pickFromOptions(opts, ["BLK"]);
    if (blk) return blk;
  }

  // Eye color: Brown
  if (includes(s, /eyecolor/)) {
    const brn = pickFromOptions(opts, ["BRN"]);
    if (brn) return brn;
  }

  // Unit (APT/STE/FLR)
  if (includes(s, /unit/)) {
    const apt = pickFromOptions(opts, ["APT", "APT ", " APT "]);
    if (apt) return apt;
  }

  // If nothing specific, follow strategy
  if (AUTO_SELECT_STRATEGY === "first") {
    const firstOn = opts.find((o) => o && norm(o) !== "OFF");
    if (firstOn) return firstOn.trim();
  }
  if (opts.some((o) => norm(o) === "OFF")) return "Off";
  return undefined;
};

// Static values for Choice fields (dropdown)
const staticChoiceValue = (f) => {
  const s = fieldText(f);
  const opts = f.FieldStateOption || [];
  const nonEmpty = opts.filter((o) => (o || "").trim() !== "");

  // State
  if (includes(s, /state/)) {
    const ca = pickFromOptions(opts, ["CA"]);
    if (ca) return ca;
  }

  // Height feet/inches as dropdowns
  if (includes(s, /heightfeet/)) {
    const five = pickFromOptions(opts, ["5"]);
    if (five) return five;
  }
  if (includes(s, /heightinches/)) {
    const ten = pickFromOptions(opts, ["10"]);
    if (ten) return ten;
  }

  // Class of Admission (pick F1 if available)
  if (includes(s, /classofadmission/)) {
    const f1 = pickFromOptions(opts, ["F1"]);
    if (f1) return f1;
  }

  // Fallback
  if (AUTO_SELECT_STRATEGY === "first" && nonEmpty.length > 0) {
    return nonEmpty[0].trim();
  }
  return "";
};

const decideValue = (f) => {
  // Skip read-only
  if (isReadOnly(f.FieldFlags)) return undefined;

  if (!USE_STATIC_VALUES) {
    // Prefer explicit values from the file when not forcing static
    if (f.FieldValue !== undefined && f.FieldValue !== "") return f.FieldValue;
    if (f.FieldValueDefault !== undefined && f.FieldValueDefault !== "")
      return f.FieldValueDefault;
  }

  // Force static placeholders
  if (f.FieldType === "Text") return staticTextValue(f);
  if (f.FieldType === "Button") return staticButtonValue(f);
  if (f.FieldType === "Choice") return staticChoiceValue(f);

  return undefined;
};

const buildFormDataFromFieldsTxt = (fieldsTxtPath) => {
  const raw = fs.readFileSync(fieldsTxtPath, "utf8");
  const fields = parseFieldsTxt(raw);

  const formData = {};
  let filled = 0;
  let skippedReadOnly = 0;

  for (const f of fields) {
    if (!f.FieldName) continue;
    if (isReadOnly(f.FieldFlags)) {
      skippedReadOnly++;
      continue;
    }
    const val = decideValue(f);
    if (val !== undefined) {
      formData[f.FieldName] = val;
      filled++;
    }
  }

  return { formData, filled, skippedReadOnly, total: fields.length };
};

async function fillPdf() {
  const pdfPath = path.join(__dirname, "i-130.pdf");
  const fieldsPath = path.join(__dirname, "fields.txt");
  const outPath = path.join(__dirname, "i-130-filled.pdf");

  const { formData, filled, skippedReadOnly, total } =
    buildFormDataFromFieldsTxt(fieldsPath);

  try {
    const pipeline = pdftk.input(pdfPath).fillForm(formData);

    // Keep editable by default; set FLATTEN=true to make read-only
    if (process.env.FLATTEN === "true") {
      pipeline.flatten();
    }

    // Optional: improve compatibility with some viewers
    if (process.env.DROP_XFA === "true") {
      pipeline.dropXfa();
    }

    const buffer = await pipeline.output();
    fs.writeFileSync(outPath, buffer);
    console.log(`✅ Filled PDF saved as ${path.basename(outPath)}`);
  } catch (err) {
    console.error("❌ Error filling PDF:", err);
  }
}

fillPdf();
