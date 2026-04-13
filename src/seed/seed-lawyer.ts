import "dotenv/config";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import pool from "../db";

const documentTypes = [
  { label: "Passport & Green Card", type: "passport" },
  { label: "Birth Certificate", type: "birth_certificate" },
  { label: "Marriage Certificate", type: "marriage_certificate" },
  { label: "Divorce Decree", type: "divorce_decree" },
  { label: "Green Card", type: "green_card" },
  { label: "Drivers License", type: "drivers_license" },
  { label: "Social Security Card", type: "social_security_card" },
  { label: "Tax Return", type: "tax_return" },
  { label: "Medical Exam", type: "medical_exam" },
  { label: "Police Clearance", type: "police_clearance" },
];

(async () => {
  const email = "lawyer@example.com";

  // ── look for existing record
  const existing = await pool.query(
    "SELECT user_id, full_name, username, email, role FROM users WHERE email=$1 LIMIT 1",
    [email]
  );

  if (existing.rowCount) {
    const l = existing.rows[0];
    console.log("🔸 Lawyer already seeded:");
    console.log(`   ID       : ${l.user_id}`);
    console.log(`   Name     : ${l.full_name}`);
    console.log(`   Username : ${l.username}`);
    console.log(`   Email    : ${l.email}`);
    console.log(`   Role     : ${l.role}`);
    process.exit(0);
  }

  // ── insert new lawyer
  const hashed = await bcrypt.hash("SuperSecure123", 10);
  const id = uuidv4();

  const { rows } = await pool.query(
    `INSERT INTO users  
       (user_id, full_name, username, email, password, phone, role, form_type, required_documents)
     VALUES
       ($1,$2,$3,$4,$5,$6,'lawyer','N/A',$7)
     RETURNING user_id, full_name, username, email, role`,
    [
      id,
      "Seed Lawyer",
      "seedlawyer",
      email,
      hashed,
      "+10000000000",
      JSON.stringify(documentTypes), // Pass JSON array to Postgres
    ]
  );

  const l = rows[0];
  console.log("✅ Seed lawyer created:");
  console.log(`   ID       : ${l.user_id}`);
  console.log(`   Name     : ${l.full_name}`);
  console.log(`   Username : ${l.username}`);
  console.log(`   Email    : ${l.email}`);
  console.log(`   Role     : ${l.role}`);
  console.log("   Password : SuperSecure123");
  process.exit(0);
})();
