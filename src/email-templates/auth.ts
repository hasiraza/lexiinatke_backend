export const clientCreatedTemplate = ({
  clientName,
  clientEmail,
  lawyerName,
  password,
}: {
  clientName: string;
  clientEmail: string;
  lawyerName: string;
  password: string;
}) => `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Welcome – Client Portal</title>
</head>
<body style="margin:0; background:#f4f6f9; font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:40px 0">
        <!-- Card -->
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,0.08);overflow:hidden">
          <!-- Header bar -->
          <tr>
            <td style="background:#15407d;height:8px"></td>
          </tr>

          <!-- Logo / title -->
          <tr>
            <td align="center" style="padding:32px 40px 20px">
              <img src="https://dummyimage.com/120x40/15407d/ffffff&text=Client+Portal" alt="Client Portal" style="display:block">
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding:0 40px">
              <h2 style="margin:0;color:#15407d">Welcome, ${clientName}!</h2>
              <p style="color:#444;font-size:15px;line-height:1.5;margin:16px 0 24px">
                You’ve been registered as a client by <strong>${lawyerName}</strong>.
                Below are your temporary login details. Please sign in and change your
                password right away for security.
              </p>
            </td>
          </tr>

          <!-- Credentials -->
          <tr>
            <td style="padding:0 40px">
              <table cellpadding="0" cellspacing="0" style="width:100%;font-size:15px">
                <tr>
                  <td style="padding:8px 0;color:#888">Email</td>
                  <td style="padding:8px 0;color:#333"><strong>${clientEmail}</strong></td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#888">Password</td>
                  <td style="padding:8px 0;color:#333"><strong>${password}</strong></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA button -->
          <tr>
            <td align="center" style="padding:32px 40px">
              <a href="${process.env.FRONTEND_URL}/auth/client-login"
                 style="background:#15407d;color:#fff;text-decoration:none;padding:14px 32px;border-radius:6px;font-size:16px;display:inline-block">
                 Open Client Portal
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f4f6f9;padding:24px 40px;font-size:13px;color:#999">
              If you have any questions, reply to this email or contact your lawyer directly.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
