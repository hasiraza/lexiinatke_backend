import { Pool } from "pg";
import { database, host, password, user } from "../config/env";

const pool = new Pool({ 
  user, 
  host, 
  database, 
  password, 
  port: 5432,
  ssl: { rejectUnauthorized: false }
});

pool.connect((err, client, release) => {
  if (err) return console.error("Error acquiring client", err.stack);
  console.log("Connected to PostgreSQL database");
  release();
});

const createTable = async (tableName: string, columns: string) => {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
  await pool.query(`CREATE TABLE IF NOT EXISTS ${tableName} (${columns})`);
};

createTable(
  "users",
  `
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT NOT NULL,
    role TEXT CHECK (role IN ('lawyer', 'client')) NOT NULL DEFAULT 'client',
    form_type TEXT NOT NULL,
    profile_image TEXT DEFAULT '',
    otp VARCHAR(6),             
    otp_expires TIMESTAMP,  
    required_documents JSONB NOT NULL,
    is_application_created BOOLEAN DEFAULT FALSE,
    is_voice_bot_session_created BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "workflows",
  `
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT CHECK (language IN ('English', 'Spanish')) NOT NULL,
  visa_type TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `
);

createTable(
  "assistant_sessions",
  `
  session_id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  language TEXT CHECK (language IN ('English', 'Spanish')),
  form_type TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "document_uploads",
  `
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    file_paths JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "user_responses",
  `
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
    documents_id UUID REFERENCES document_uploads(id) ON DELETE SET NULL,
    key_name TEXT NOT NULL,
    key_value TEXT NOT NULL,
    language TEXT CHECK (language IN ('English', 'Spanish')) NOT NULL,
    is_completed_pdf BOOLEAN DEFAULT FALSE,
    is_completed_pdf_url TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "dummy_data",
  `
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key_name TEXT NOT NULL,
    key_value TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "deleted_applications",
  `
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_data JSONB NOT NULL,
    document_uploads_data JSONB,
    user_responses_data JSONB,
    deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "comments",
  `
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
    created_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
    type TEXT CHECK (type IN ('personal_information', 'documents')) NOT NULL,
    comment TEXT NOT NULL,
    role TEXT CHECK (role IN ('lawyer', 'client')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "call_info",
  `
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  recording_url TEXT NOT NULL,
  messages JSONB NOT NULL,
  call_id TEXT NOT NULL,
  messages_openai_formatted JSONB NOT NULL, 
  variable_values JSONB NOT NULL,
  workflow_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "application_notes",
  `
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lawyer_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  client_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

createTable(
  "application_status",
  `
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  lawyer_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  `
);

export default pool;
