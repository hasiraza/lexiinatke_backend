import fs from "fs";
import path from "path";
import pdftk from "node-pdftk";
import pool from "../db";

interface UserResponse {
  key_name: string;
  key_value: string;
  language: string;
}

interface PdfFillResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

const FIELD_MAPPING: Record<string, string> = {
  // ===== PETITIONER (PART 2) - PERSONAL INFORMATION =====
  // Basic Personal Info
  legal_name: "form1[0].#subform[0].Pt2Line4a_FamilyName[0]",
  first_name: "form1[0].#subform[0].Pt2Line4b_GivenName[0]",
  middle_name: "form1[0].#subform[0].Pt2Line4c_MiddleName[0]",
  dob: "form1[0].#subform[0].Pt2Line6_DateofBirth[0]",
  place_of_birth: "form1[0].#subform[0].Pt2Line7_PlaceofBirth[0]",
  country_of_birth: "form1[0].#subform[0].Pt2Line8_CountryofBirth[0]",
  marital_status: "form1[0].#subform[0].Pt2Line9_MaritalStatus[0]",

  // Identification Numbers
  ssn: "form1[0].#subform[0].Pt2Line11_SSN[0]",
  alien_number: "form1[0].#subform[0].Pt2Line12_AlienNumber[0]",
  uscis_online_number: "form1[0].#subform[0].Pt2Line13_USCISOnlineNumber[0]",
  certificate_number: "form1[0].#subform[0].Pt2Line14_CertificateNumber[0]",
  arrival_departure: "form1[0].#subform[0].Pt2Line15_ArrivalDeparture[0]",
  passport_number: "form1[0].#subform[0].Pt2Line16_PassportNumber[0]",
  travel_document: "form1[0].#subform[0].Pt2Line17_TravelDocument[0]",

  // Physical Characteristics
  height_feet: "form1[0].#subform[0].Pt2Line18a_HeightFeet[0]",
  height_inches: "form1[0].#subform[0].Pt2Line18b_HeightInches[0]",
  weight_pounds: "form1[0].#subform[0].Pt2Line19a_WeightPounds[0]",
  weight_ounces: "form1[0].#subform[0].Pt2Line19b_WeightOunces[0]",
  hair_color: "form1[0].#subform[0].Pt2Line20_HairColor[0]",
  eye_color: "form1[0].#subform[0].Pt2Line21_EyeColor[0]",

  // ===== PETITIONER ADDRESSES =====
  // Mailing Address
  current_address: "form1[0].#subform[1].Pt2Line10_StreetNumberName[0]",
  city: "form1[0].#subform[1].Pt2Line10_CityOrTown[0]",
  state: "form1[0].#subform[1].Pt2Line10_StateOrProvince[0]",
  zip_code: "form1[0].#subform[1].Pt2Line10_ZIPCode[0]",
  country: "form1[0].#subform[1].Pt2Line10_Country[0]",

  // Physical Address (if different from mailing)
  physical_address: "form1[0].#subform[1].Pt2Line14_StreetNumberName[0]",
  physical_city: "form1[0].#subform[1].Pt2Line14_CityOrTown[0]",
  physical_state: "form1[0].#subform[1].Pt2Line14_StateOrProvince[0]",
  physical_zip: "form1[0].#subform[1].Pt2Line14_ZIPCode[0]",
  physical_country: "form1[0].#subform[1].Pt2Line14_Country[0]",

  // Contact Information
  phone_number: "form1[0].#subform[1].Pt2Line15_TelephoneNumber[0]",
  email_address: "form1[0].#subform[1].Pt2Line16_EmailAddress[0]",

  // ===== PETITIONER OTHER NAMES =====
  other_family_name: "form1[0].#subform[1].Pt2Line5a_FamilyName[0]",
  other_given_name: "form1[0].#subform[1].Pt2Line5b_GivenName[0]",
  other_middle_name: "form1[0].#subform[1].Pt2Line5c_MiddleName[0]",

  // ===== PETITIONER SPOUSE INFORMATION =====
  spouse_family_name: "form1[0].#subform[2].Pt2Line20a_FamilyName[0]",
  spouse_given_name: "form1[0].#subform[2].Pt2Line20b_GivenName[0]",
  spouse_middle_name: "form1[0].#subform[2].Pt2Line20c_MiddleName[0]",
  spouse_birth_date: "form1[0].#subform[2].Pt2Line20d_DateofBirth[0]",
  spouse_marriage_date: "form1[0].#subform[2].Pt2Line21_DateofMarriage[0]",
  spouse_marriage_ended: "form1[0].#subform[2].Pt2Line22_DateMarriageEnded[0]",

  // ===== PETITIONER PARENTS INFORMATION =====
  // Father
  father_family_name: "form1[0].#subform[2].Pt2Line24a_FamilyName[0]",
  father_given_name: "form1[0].#subform[2].Pt2Line24b_GivenName[0]",
  father_middle_name: "form1[0].#subform[2].Pt2Line24c_MiddleName[0]",
  father_birth_date: "form1[0].#subform[2].Pt2Line24d_DateofBirth[0]",
  father_birth_place: "form1[0].#subform[2].Pt2Line24e_PlaceofBirth[0]",
  father_country: "form1[0].#subform[2].Pt2Line24f_CountryofBirth[0]",
  father_address: "form1[0].#subform[2].Pt2Line24g_Address[0]",

  // Mother
  mother_family_name: "form1[0].#subform[2].Pt2Line30a_FamilyName[0]",
  mother_given_name: "form1[0].#subform[2].Pt2Line30b_GivenName[0]",
  mother_middle_name: "form1[0].#subform[2].Pt2Line30c_MiddleName[0]",
  mother_birth_date: "form1[0].#subform[2].Pt2Line30d_DateofBirth[0]",
  mother_birth_place: "form1[0].#subform[2].Pt2Line30e_PlaceofBirth[0]",
  mother_country: "form1[0].#subform[2].Pt2Line30f_CountryofBirth[0]",
  mother_address: "form1[0].#subform[2].Pt2Line30g_Address[0]",

  // ===== PETITIONER EMPLOYMENT HISTORY =====
  // Employer 1
  employer1_name: "form1[0].#subform[3].Pt2Line40_EmployerOrCompName[0]",
  employer1_address: "form1[0].#subform[3].Pt2Line41_StreetNumberName[0]",
  employer1_city: "form1[0].#subform[3].Pt2Line41_CityOrTown[0]",
  employer1_state: "form1[0].#subform[3].Pt2Line41_StateOrProvince[0]",
  employer1_zip: "form1[0].#subform[3].Pt2Line41_ZIPCode[0]",
  employer1_country: "form1[0].#subform[3].Pt2Line41_Country[0]",
  employer1_occupation: "form1[0].#subform[3].Pt2Line42_Occupation[0]",
  employer1_from_date: "form1[0].#subform[3].Pt2Line43a_DateFrom[0]",
  employer1_to_date: "form1[0].#subform[3].Pt2Line43b_DateTo[0]",

  // Employer 2
  employer2_name: "form1[0].#subform[3].Pt2Line44_EmployerOrOrgName[0]",
  employer2_address: "form1[0].#subform[3].Pt2Line45_StreetNumberName[0]",
  employer2_city: "form1[0].#subform[3].Pt2Line45_CityOrTown[0]",
  employer2_state: "form1[0].#subform[3].Pt2Line45_StateOrProvince[0]",
  employer2_zip: "form1[0].#subform[3].Pt2Line45_ZIPCode[0]",
  employer2_country: "form1[0].#subform[3].Pt2Line45_Country[0]",
  employer2_occupation: "form1[0].#subform[3].Pt2Line46_Occupation[0]",
  employer2_from_date: "form1[0].#subform[3].Pt2Line47a_DateFrom[0]",
  employer2_to_date: "form1[0].#subform[3].Pt2Line47b_DateTo[0]",

  // ===== BENEFICIARY (PART 4) - PERSONAL INFORMATION =====
  // Basic Personal Info
  beneficiary_family_name: "form1[0].#subform[4].Pt4Line4a_FamilyName[0]",
  beneficiary_given_name: "form1[0].#subform[4].Pt4Line4b_GivenName[0]",
  beneficiary_middle_name: "form1[0].#subform[4].Pt4Line4c_MiddleName[0]",
  beneficiary_dob: "form1[0].#subform[4].Pt4Line6_DateofBirth[0]",
  beneficiary_birth_place: "form1[0].#subform[4].Pt4Line7_PlaceofBirth[0]",
  beneficiary_birth_country: "form1[0].#subform[4].Pt4Line8_CountryofBirth[0]",
  beneficiary_marital_status: "form1[0].#subform[4].Pt4Line9_MaritalStatus[0]",

  // Beneficiary Identification
  beneficiary_ssn: "form1[0].#subform[4].Pt4Line10_SSN[0]",
  beneficiary_alien_number: "form1[0].#subform[4].Pt4Line11_AlienNumber[0]",
  beneficiary_uscis_online:
    "form1[0].#subform[4].Pt4Line12_USCISOnlineNumber[0]",
  beneficiary_certificate_number:
    "form1[0].#subform[4].Pt4Line13_CertificateNumber[0]",
  beneficiary_arrival_departure:
    "form1[0].#subform[4].Pt4Line14_ArrivalDeparture[0]",
  beneficiary_passport_number:
    "form1[0].#subform[4].Pt4Line15_PassportNumber[0]",
  beneficiary_travel_document:
    "form1[0].#subform[4].Pt4Line16_TravelDocument[0]",

  // Beneficiary Physical Characteristics
  beneficiary_height_feet: "form1[0].#subform[4].Pt4Line17a_HeightFeet[0]",
  beneficiary_height_inches: "form1[0].#subform[4].Pt4Line17b_HeightInches[0]",
  beneficiary_weight_pounds: "form1[0].#subform[4].Pt4Line18a_WeightPounds[0]",
  beneficiary_weight_ounces: "form1[0].#subform[4].Pt4Line18b_WeightOunces[0]",
  beneficiary_hair_color: "form1[0].#subform[4].Pt4Line19_HairColor[0]",
  beneficiary_eye_color: "form1[0].#subform[4].Pt4Line20_EyeColor[0]",

  // Beneficiary Other Names
  beneficiary_other_family_name: "form1[0].#subform[4].P4Line5a_FamilyName[0]",
  beneficiary_other_given_name: "form1[0].#subform[4].Pt4Line5b_GivenName[0]",
  beneficiary_other_middle_name: "form1[0].#subform[4].Pt4Line5c_MiddleName[0]",

  // ===== BENEFICIARY ADDRESSES =====
  // Current Address
  beneficiary_address: "form1[0].#subform[4].Pt4Line11_StreetNumberName[0]",
  beneficiary_city: "form1[0].#subform[4].Pt4Line11_CityOrTown[0]",
  beneficiary_state: "form1[0].#subform[4].Pt4Line11_StateOrProvince[0]",
  beneficiary_zip: "form1[0].#subform[4].Pt4Line11_ZIPCode[0]",
  beneficiary_country: "form1[0].#subform[4].Pt4Line11_Country[0]",

  // US Address (if different)
  beneficiary_us_address: "form1[0].#subform[4].Pt4Line12a_StreetNumberName[0]",
  beneficiary_us_city: "form1[0].#subform[4].Pt4Line12a_CityOrTown[0]",
  beneficiary_us_state: "form1[0].#subform[4].Pt4Line12a_StateOrProvince[0]",
  beneficiary_us_zip: "form1[0].#subform[4].Pt4Line12a_ZIPCode[0]",

  // Foreign Address (if different)
  beneficiary_foreign_address:
    "form1[0].#subform[4].Pt4Line13_StreetNumberName[0]",
  beneficiary_foreign_city: "form1[0].#subform[4].Pt4Line13_CityOrTown[0]",
  beneficiary_foreign_state:
    "form1[0].#subform[4].Pt4Line13_StateOrProvince[0]",
  beneficiary_foreign_zip: "form1[0].#subform[4].Pt4Line13_ZIPCode[0]",
  beneficiary_foreign_country: "form1[0].#subform[4].Pt4Line13_Country[0]",

  // ===== BENEFICIARY SPOUSE INFORMATION =====
  // Spouse 1
  beneficiary_spouse1_family_name:
    "form1[0].#subform[5].Pt4Line16a_FamilyName[0]",
  beneficiary_spouse1_given_name:
    "form1[0].#subform[5].Pt4Line16b_GivenName[0]",
  beneficiary_spouse1_middle_name:
    "form1[0].#subform[5].Pt4Line16c_MiddleName[0]",
  beneficiary_spouse1_birth_date:
    "form1[0].#subform[5].Pt4Line16d_DateofBirth[0]",
  beneficiary_spouse1_marriage_date:
    "form1[0].#subform[5].Pt4Line17_DateofMarriage[0]",
  beneficiary_spouse1_marriage_ended:
    "form1[0].#subform[5].Pt4Line18_DateMarriageEnded[0]",

  // Spouse 2
  beneficiary_spouse2_family_name:
    "form1[0].#subform[5].Pt4Line18a_FamilyName[0]",
  beneficiary_spouse2_given_name:
    "form1[0].#subform[5].Pt4Line18b_GivenName[0]",
  beneficiary_spouse2_middle_name:
    "form1[0].#subform[5].Pt4Line18c_MiddleName[0]",
  beneficiary_spouse2_birth_date:
    "form1[0].#subform[5].Pt4Line18d_DateofBirth[0]",
  beneficiary_spouse2_marriage_date:
    "form1[0].#subform[5].Pt4Line19_DateofMarriage[0]",
  beneficiary_spouse2_marriage_ended:
    "form1[0].#subform[5].Pt4Line20_DateMarriageEnded[0]",

  // ===== BENEFICIARY CHILDREN INFORMATION =====
  // Child 1
  beneficiary_child1_family_name:
    "form1[0].#subform[5].Pt4Line30a_FamilyName[0]",
  beneficiary_child1_given_name: "form1[0].#subform[5].Pt4Line30b_GivenName[0]",
  beneficiary_child1_middle_name:
    "form1[0].#subform[5].Pt4Line30c_MiddleName[0]",
  beneficiary_child1_birth_date:
    "form1[0].#subform[5].Pt4Line30d_DateofBirth[0]",
  beneficiary_child1_birth_place:
    "form1[0].#subform[5].Pt4Line30e_PlaceofBirth[0]",
  beneficiary_child1_country:
    "form1[0].#subform[5].Pt4Line30f_CountryofBirth[0]",

  // Child 2
  beneficiary_child2_family_name:
    "form1[0].#subform[5].Pt4Line34a_FamilyName[0]",
  beneficiary_child2_given_name: "form1[0].#subform[5].Pt4Line34b_GivenName[0]",
  beneficiary_child2_middle_name:
    "form1[0].#subform[5].Pt4Line34c_MiddleName[0]",
  beneficiary_child2_birth_date:
    "form1[0].#subform[5].Pt4Line34d_DateofBirth[0]",
  beneficiary_child2_birth_place:
    "form1[0].#subform[5].Pt4Line34e_PlaceofBirth[0]",
  beneficiary_child2_country:
    "form1[0].#subform[5].Pt4Line34f_CountryofBirth[0]",

  // Child 3
  beneficiary_child3_family_name:
    "form1[0].#subform[5].Pt4Line38a_FamilyName[0]",
  beneficiary_child3_given_name: "form1[0].#subform[5].Pt4Line38b_GivenName[0]",
  beneficiary_child3_middle_name:
    "form1[0].#subform[5].Pt4Line38c_MiddleName[0]",
  beneficiary_child3_birth_date:
    "form1[0].#subform[5].Pt4Line38d_DateofBirth[0]",
  beneficiary_child3_birth_place:
    "form1[0].#subform[5].Pt4Line38e_PlaceofBirth[0]",
  beneficiary_child3_country:
    "form1[0].#subform[5].Pt4Line38f_CountryofBirth[0]",

  // ===== ADDITIONAL COMMON FIELDS =====
  // These might be used in different contexts
  last_name: "form1[0].#subform[0].Pt2Line4a_FamilyName[0]", // Alias for legal_name
  full_name: "form1[0].#subform[0].Pt2Line4a_FamilyName[0]", // Alias for legal_name
  name: "form1[0].#subform[0].Pt2Line4a_FamilyName[0]", // Alias for legal_name

  // Address variations
  street_address: "form1[0].#subform[1].Pt2Line10_StreetNumberName[0]",
  address: "form1[0].#subform[1].Pt2Line10_StreetNumberName[0]",

  // Phone variations
  phone: "form1[0].#subform[1].Pt2Line15_TelephoneNumber[0]",
  mobile: "form1[0].#subform[1].Pt2Line15_TelephoneNumber[0]",
  telephone: "form1[0].#subform[1].Pt2Line15_TelephoneNumber[0]",

  // Email variations
  email: "form1[0].#subform[1].Pt2Line16_EmailAddress[0]",

  // Date variations
  birth_date: "form1[0].#subform[0].Pt2Line6_DateofBirth[0]",
  date_of_birth: "form1[0].#subform[0].Pt2Line6_DateofBirth[0]",

  // Height and weight variations
  height: "form1[0].#subform[0].Pt2Line18a_HeightFeet[0]",
  weight: "form1[0].#subform[0].Pt2Line19a_WeightPounds[0]",

  // Beneficiary name variations
  beneficiary_name: "form1[0].#subform[4].Pt4Line4a_FamilyName[0]",
  beneficiary_last_name: "form1[0].#subform[4].Pt4Line4a_FamilyName[0]",
  beneficiary_first_name: "form1[0].#subform[4].Pt4Line4b_GivenName[0]",

  // ===== MISSING FIELD MAPPINGS =====
  // Passport related fields
  passportNumber: "form1[0].#subform[0].Pt2Line16_PassportNumber[0]",
  passportIssuingCountry: "form1[0].#subform[0].Pt2Line8_CountryofBirth[0]", // Using country of birth as fallback
  passportIssueDate: "form1[0].#subform[0].Pt2Line6_DateofBirth[0]", // Using DOB as fallback
  passportExpiryDate: "form1[0].#subform[0].Pt2Line6_DateofBirth[0]", // Using DOB as fallback

  // Father related fields
  father_name: "form1[0].#subform[2].Pt2Line24a_FamilyName[0]",
  father_dob: "form1[0].#subform[2].Pt2Line24d_DateofBirth[0]",
  father_city: "form1[0].#subform[2].Pt2Line24e_PlaceofBirth[0]",
  father_place_of_birth: "form1[0].#subform[2].Pt2Line24e_PlaceofBirth[0]",

  // Mother related fields
  mother_name: "form1[0].#subform[2].Pt2Line30a_FamilyName[0]",
  mother_dob: "form1[0].#subform[2].Pt2Line30d_DateofBirth[0]",
  mother_city: "form1[0].#subform[2].Pt2Line30e_PlaceofBirth[0]",
  mother_place_of_birth: "form1[0].#subform[2].Pt2Line30e_PlaceofBirth[0]",

  // Parent marriage
  parent_marriage_date: "form1[0].#subform[2].Pt2Line21_DateofMarriage[0]",
};

export const fillPdfForUser = async (
  userId: string
): Promise<PdfFillResult> => {
  try {
    console.log(`🔍 Starting PDF generation for user: ${userId}`);

    const responsesResult = await pool.query(
      `SELECT key_name, key_value, language FROM user_responses WHERE user_id = $1`,
      [userId]
    );
    console.log("📋 User responses found:", responsesResult.rows.length);
    console.log("📋 Sample responses:", responsesResult.rows.slice(0, 5));

    if (responsesResult.rows.length === 0) {
      console.log("❌ No user responses found in database");
      return { success: false, error: "No user responses found" };
    }

    const userResponses: UserResponse[] = responsesResult.rows;

    const formData: Record<string, string> = {};
    let mappedFields = 0;
    let unmappedFields = 0;

    console.log(
      "🔍 Available field mappings:",
      Object.keys(FIELD_MAPPING).length
    );
    console.log(
      "🔍 Sample field mappings:",
      Object.entries(FIELD_MAPPING).slice(0, 5)
    );

    for (const response of userResponses) {
      console.log(
        `🔍 Processing response: ${response.key_name} = "${response.key_value}"`
      );

      const pdfFieldName = FIELD_MAPPING[response.key_name];
      if (pdfFieldName && response.key_value) {
        formData[pdfFieldName] = response.key_value;
        mappedFields++;
        console.log(
          `✅ Mapped: ${response.key_name} -> ${pdfFieldName} = "${response.key_value}"`
        );
      } else {
        unmappedFields++;
        if (!pdfFieldName) {
          console.log(`❌ No mapping found for: ${response.key_name}`);
          console.log(
            `   Available mappings: ${Object.keys(FIELD_MAPPING).join(", ")}`
          );
        } else if (!response.key_value) {
          console.log(`⚠️ Empty value for: ${response.key_name}`);
        }
      }
    }

    console.log(`📊 Field mapping summary:`);
    console.log(`   - Total responses: ${userResponses.length}`);
    console.log(`   - Successfully mapped: ${mappedFields}`);
    console.log(`   - Unmapped/empty: ${unmappedFields}`);
    console.log(`   - Form data keys: ${Object.keys(formData).length}`);
    console.log(`   - Form data values:`, formData);

    if (Object.keys(formData).length === 0) {
      console.log("❌ No fields were mapped successfully");
      console.log("❌ This means the PDF will be blank!");
      return { success: false, error: "No fields could be mapped to PDF form" };
    }

    console.log(
      `🔄 Preparing to fill PDF for user ${userId}: ${
        Object.keys(formData).length
      } fields mapped`
    );

    const pdfPath = path.join(__dirname, "../../i-130.pdf");
    const outputDir = path.join(__dirname, "../../public/uploads");
    const outputFileName = `filled-pdf-${userId}-${Date.now()}.pdf`;
    const outputPath = path.join(outputDir, outputFileName);

    // Check if PDF template exists
    if (!fs.existsSync(pdfPath)) {
      console.error(`❌ PDF template not found at: ${pdfPath}`);
      return { success: false, error: "PDF template file not found" };
    }

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    console.log(`📄 Using PDF template: ${pdfPath}`);
    console.log(`📁 Output directory: ${outputDir}`);
    console.log(`📄 Output filename: ${outputFileName}`);

    // Log the exact form data being sent to pdftk
    console.log("📝 Form data being sent to pdftk:");
    Object.entries(formData).forEach(([key, value]) => {
      console.log(`   ${key}: "${value}"`);
    });

    // ===== USING THE WORKING LOGIC FROM INDEX.MJS =====
    console.log("⏳ Generating PDF using proven index.mjs logic...");

    // Create pipeline using the same approach as index.mjs
    const pipeline = pdftk.input(pdfPath).fillForm(formData);

    // Keep editable by default; set FLATTEN=true to make read-only
    if (process.env.FLATTEN === "true") {
      pipeline.flatten();
      console.log("🔒 PDF will be flattened (read-only)");
    }

    // Optional: improve compatibility with some viewers
    if (process.env.DROP_XFA === "true") {
      pipeline.dropXfa();
      console.log("🗑️ XFA will be dropped for compatibility");
    }

    // Generate the PDF buffer
    const buffer = await pipeline.output();

    // Write the file using the same approach as index.mjs
    fs.writeFileSync(outputPath, buffer);

    console.log(`💾 PDF saved to: ${outputPath}`);
    console.log(`📏 PDF size: ${buffer.length} bytes`);

    // Check if file was created and has content (same as index.mjs)
    if (fs.existsSync(outputPath)) {
      const stats = fs.statSync(outputPath);
      console.log(`📁 File exists: ${stats.size} bytes`);

      if (stats.size > 0) {
        console.log("✅ PDF was created successfully!");
        console.log(`📂 Full path: ${outputPath}`);
      } else {
        console.log("❌ PDF file is empty!");
        return { success: false, error: "Generated PDF file is empty" };
      }
    } else {
      console.log("❌ PDF file was not created!");
      return { success: false, error: "PDF file was not created" };
    }

    // Update database
    await pool.query(
      `UPDATE user_responses 
       SET is_completed_pdf = true, is_completed_pdf_url = $1 
       WHERE user_id = $2`,
      [`/uploads/${outputFileName}`, userId]
    );

    console.log(
      `✅ PDF filled successfully for user ${userId}: ${outputFileName}`
    );

    return {
      success: true,
      filePath: `/uploads/${outputFileName}`,
    };
  } catch (err) {
    console.error("❌ Error filling PDF for user:", userId, err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error occurred",
    };
  }
};

export const getPdfStatus = async (userId: string) => {
  try {
    const result = await pool.query(
      `SELECT is_completed_pdf, is_completed_pdf_url FROM user_responses WHERE user_id = $1 LIMIT 1`,
      [userId]
    );

    if (result.rows.length > 0) {
      return {
        isCompleted: result.rows[0].is_completed_pdf || false,
        pdfUrl: result.rows[0].is_completed_pdf_url || "",
      };
    }

    return { isCompleted: false, pdfUrl: "" };
  } catch (err) {
    console.error("Error getting PDF status:", err);
    return { isCompleted: false, pdfUrl: "" };
  }
};
