// Platform admin emails — only these accounts get the platform-wide view
// (all users' blogs & connected websites). Everyone else stays in their own company scope.
// NOTE: soniajaiswal2222@gmail.com is the developer/QA allow-list account
// (see dev-access.ts, workspace "AINOS QA - Testing"). That list already grants
// every suite and tool with no payment, so it does NOT need this wider view:
// listing it here would expose every client's content to one extra password.
export const ADMIN_EMAILS = [
  'yurekhsolutions@gmail.com',
];

export function isAdmin(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
}
