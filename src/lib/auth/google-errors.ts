export function getGoogleAuthErrorMessage(code: string | null) {
  if (!code?.startsWith('google_')) return '';

  switch (code) {
    case 'google_cancelled':
      return 'Google sign-in was cancelled. You can try again or use email.';
    case 'google_not_configured':
      return 'Google sign-in is not configured yet. Try email sign-in or contact support.';
    default:
      return 'Google sign-in could not be completed. Try again or use email.';
  }
}
