export type Document = {
  label: string;
  type: string;
};

export type CreateUserInput = {
  full_name: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  role?: "lawyer" | "client";
  form_type: string;
  profile_image?: string;
  required_documents: Document[];
  created_by?: string;
};

export interface GetClientStatusFilters {
  lawyerId: string;
  status?: "Pending" | "Active" | "Completed";
  language?: "English" | "Spanish";
  form_type?: string;
  limit?: number;
  offset?: number;
}
