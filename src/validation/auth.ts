export const validateUserInput = (data: any): string | null => {
  const required = [
    "full_name",
    "username",
    "email",
    "password",
    "phone",
    "form_type",
    "required_documents",
  ];
  for (const field of required) {
    if (!data[field]) return `${field} is required`;
  }

  if (!/\S+@\S+\.\S+/.test(data.email)) return "Invalid email";
  if (data.password.length < 6) return "Password must be at least 6 characters";

  return null;
};

export const validateLoginInput = (data: any) => {
  if (!data.email || !data.password) return "Email and password are required";
  return null;
};

export const validateLawyerInput = (data: any): string | null => {
  const required = ["full_name", "username", "email", "password", "phone"];
  for (const field of required) {
    if (!data[field]) return `${field} is required`;
  }

  if (!/\S+@\S+\.\S+/.test(data.email)) return "Invalid email";
  if (data.password.length < 6) return "Password must be at least 6 characters";

  return null;
};
