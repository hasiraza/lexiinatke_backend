import pool from "../db";

const workflows = [
  {
    id: "ebad49f0-7e7c-40c7-babd-1336f16d8a9d",
    name: "Lexi - Spanish - I485 Visa Assistant",
    language: "Spanish",
    visa_type: "I485",
  },
  {
    id: "0261cee8-8d91-4d1c-865e-5e152e1b4fa9",
    name: "Lexi - Spanish - I130 Visa Assistant",
    language: "Spanish",
    visa_type: "I130",
  },
  {
    id: "773dd9c5-9f85-4f88-84bd-29708704176d",
    name: "Lexi - English - I485 Visa Assistant",
    language: "English",
    visa_type: "I485",
  },
  {
    id: "07589682-26bb-42fc-9876-ebb75bd4c7be",
    name: "Lexi - English - I130 Visa Assistant",
    language: "English",
    visa_type: "I130",
  },
  {
    id: "1460199a-32a2-45fc-b086-889c55d87b59",
    name: "Lexi - English - I601 Visa Assistant",
    language: "English",
    visa_type: "I601",
  },
];

(async () => {
  for (const w of workflows) {
    const exists = await pool.query("SELECT id FROM workflows WHERE id = $1", [
      w.id,
    ]);
    if (exists.rowCount === 0) {
      await pool.query(
        "INSERT INTO workflows (id, name, language, visa_type) VALUES ($1, $2, $3, $4)",
        [w.id, w.name, w.language, w.visa_type]
      );
      console.log(`Inserted: ${w.name}`);
    } else {
      console.log(`Already exists: ${w.name}`);
    }
  }

  process.exit(0);
})();
