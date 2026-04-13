const createUserQuery = `
    INSERT INTO users
  (full_name, username, email, password, phone, role, form_type, profile_image, required_documents, created_by)
VALUES
  ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
RETURNING *`;

export { createUserQuery };
