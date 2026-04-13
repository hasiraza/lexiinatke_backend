export const prompts: Record<string, { fields: string[]; prompt: string }> = {
  passport: {
    fields: [
      "name",
      "passport_number",
      "country_of_issue",
      "date_of_birth",
      "place_of_birth",
      "gender",
      "issue_date",
      "expiration_date",
      "nationality",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided passport biographical page image:
- name: Full name as written
- passport_number: Unique passport identifier
- country_of_issue: Issuing country
- date_of_birth: Format as YYYY-MM-DD
- place_of_birth: City and/or country
- gender: Male, Female, or Other
- issue_date: Format as YYYY-MM-DD
- expiration_date: Format as YYYY-MM-DD
- nationality: Nationality of the passport holder
The image is provided as a base64-encoded JPEG in the API request. Return the result as a valid JSON object enclosed in curly braces {} with double quotes for keys and string values. If a field is not present or unreadable, return it as null. Do not include any text outside the JSON object.
Example:
{
  "name": "John Doe",
  "passport_number": "A12345678",
  "country_of_issue": "USA",
  "date_of_birth": "1990-01-01",
  "place_of_birth": "New York, USA",
  "gender": "Male",
  "issue_date": "2020-05-10",
  "expiration_date": "2030-05-10",
  "nationality": "American"
}
`,
  },

  birth_certificate: {
    fields: [
      "full_name",
      "date_of_birth",
      "place_of_birth",
      "father_name",
      "mother_name",
      "certificate_number",
      "issuing_authority",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided birth certificate image:
- full_name: Full name of the individual
- date_of_birth: Format as YYYY-MM-DD
- place_of_birth: City and/or country
- father_name: Full name of the father
- mother_name: Full name, including maiden name if available
- certificate_number: Unique identifier
- issuing_authority: Authority that issued the certificate
The image is provided as a base64-encoded JPEG in the API request. Return the result as a valid JSON object enclosed in curly braces {} with double quotes for keys and string values. If a field is not present or unreadable, return it as null. Do not include any text outside the JSON object.
Example:
{
  "full_name": "Jane Smith",
  "date_of_birth": "1995-02-15",
  "place_of_birth": "London, UK",
  "father_name": "John Smith",
  "mother_name": "Mary Johnson",
  "certificate_number": "BC123456",
  "issuing_authority": "UK Registry Office"
}
`,
  },

  marriage_certificate: {
    fields: [
      "spouse_1_name",
      "spouse_2_name",
      "marriage_date",
      "marriage_location",
      "certificate_number",
      "officiant_name",
      "issuing_authority",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided marriage certificate image:
- spouse_1_name: Full name of first spouse
- spouse_2_name: Full name of second spouse
- marriage_date: Format as YYYY-MM-DD
- marriage_location: City and/or country
- certificate_number: Unique identifier
- officiant_name: Name of the officiant
- issuing_authority: Authority that issued the certificate
The image is provided as a base64-encoded JPEG in the API request. Return the result as a valid JSON object...
Example:
{
  "spouse_1_name": "John Doe",
  "spouse_2_name": "Jane Smith",
  "marriage_date": "2020-06-15",
  "marriage_location": "New York, USA",
  "certificate_number": "MC789012",
  "officiant_name": "Rev. Michael Brown",
  "issuing_authority": "New York State"
}
`,
  },

  divorce_decree: {
    fields: [
      "party_1_name",
      "party_2_name",
      "divorce_date",
      "court_name",
      "case_number",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided divorce decree image:
- party_1_name: Full name of first party
- party_2_name: Full name of second party
- divorce_date: Format as YYYY-MM-DD
- court_name: Name of the issuing court
- case_number: Unique case identifier
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "party_1_name": "John Doe",
  "party_2_name": "Jane Smith",
  "divorce_date": "2023-08-20",
  "court_name": "New York Supreme Court",
  "case_number": "DD345678"
}
`,
  },

  green_card: {
    fields: [
      "name",
      "uscis_a_number",
      "card_number",
      "date_of_birth",
      "issue_date",
      "expiration_date",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided green card image:
- name: Full name
- uscis_a_number: Alien number
- card_number: Unique card identifier
- date_of_birth: Format as YYYY-MM-DD
- issue_date: Format as YYYY-MM-DD
- expiration_date: Format as YYYY-MM-DD
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "uscis_a_number": "A123456789",
  "card_number": "GC1234567890",
  "date_of_birth": "1990-01-01",
  "issue_date": "2021-03-15",
  "expiration_date": "2031-03-15"
}
`,
  },

  drivers_license: {
    fields: [
      "name",
      "license_number",
      "date_of_birth",
      "address",
      "issue_date",
      "expiration_date",
      "state",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided driver's license image:
- name: Full name
- license_number: Unique identifier
- date_of_birth: Format as YYYY-MM-DD
- address: Full address
- issue_date: Format as YYYY-MM-DD
- expiration_date: Format as YYYY-MM-DD
- state: Issuing state
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "license_number": "D1234567",
  "date_of_birth": "1990-01-01",
  "address": "123 Main St, New York, NY",
  "issue_date": "2020-01-10",
  "expiration_date": "2028-01-10",
  "state": "New York"
}
`,
  },

  social_security_card: {
    fields: ["name", "social_security_number"],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided social security card image:
- name: Full name
- social_security_number: Unique identifier
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "social_security_number": "123-45-6789"
}
`,
  },

  tax_return: {
    fields: [
      "name",
      "ssn",
      "tax_year",
      "income_amount",
      "filing_status",
      "employer_name",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided tax return image:
- name: Full name
- ssn: Social Security Number
- tax_year: Year of the tax return
- income_amount: Total income amount
- filing_status: e.g., Single, Married Filing Jointly
- employer_name: Employer name (for W-2)
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "ssn": "123-45-6789",
  "tax_year": "2023",
  "income_amount": "75000",
  "filing_status": "Single",
  "employer_name": "ABC Corp"
}
`,
  },

  medical_exam: {
    fields: [
      "name",
      "date_of_birth",
      "exam_date",
      "civil_surgeon_name",
      "vaccination_status",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided medical exam image:
- name: Full name
- date_of_birth: Format as YYYY-MM-DD
- exam_date: Format as YYYY-MM-DD
- civil_surgeon_name: Name of the civil surgeon
- vaccination_status: Status of vaccinations
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "date_of_birth": "1990-01-01",
  "exam_date": "2023-07-20",
  "civil_surgeon_name": "Dr. Emily White",
  "vaccination_status": "Complete"
}
`,
  },

  police_clearance: {
    fields: [
      "name",
      "date_of_birth",
      "country_or_jurisdiction",
      "certificate_number",
      "issue_date",
      "criminal_record_status",
    ],
    prompt: `
You are an expert OCR system. Extract the following fields from the provided police clearance image:
- name: Full name
- date_of_birth: Format as YYYY-MM-DD
- country_or_jurisdiction: Issuing country or jurisdiction
- certificate_number: Unique identifier
- issue_date: Format as YYYY-MM-DD
- criminal_record_status: Status of criminal record
The image is provided as a base64-encoded JPEG in the API request...
Example:
{
  "name": "John Doe",
  "date_of_birth": "1990-01-01",
  "country_or_jurisdiction": "USA",
  "certificate_number": "PC123456",
  "issue_date": "2023-09-10",
  "criminal_record_status": "No Record"
}
`,
  },
};
