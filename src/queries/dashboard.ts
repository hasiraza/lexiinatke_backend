export const DASHBOARD_QUERIES = {
  activeClients: `
    SELECT COUNT(*) FROM users WHERE role = 'client'
  `,
  applicationStarted: `
    SELECT COUNT(*) FROM assistant_sessions
  `,
  applicationCompleted: `
    SELECT COUNT(DISTINCT user_id) FROM user_responses WHERE key_name = 'final_step'
  `,
  applicationPending: `
    SELECT COUNT(DISTINCT s.user_id)
    FROM assistant_sessions s
    LEFT JOIN (
      SELECT DISTINCT user_id FROM user_responses WHERE key_name = 'final_step'
    ) completed ON s.user_id = completed.user_id
    WHERE completed.user_id IS NULL
  `,
};
