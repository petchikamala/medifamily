const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

export function validateFullName(value: string): string {
  const clean = value.trim();
  if (!clean) {
    return 'Full name is required.';
  }
  if (clean.length < 2) {
    return 'Please enter at least 2 characters.';
  }
  return '';
}

export function validateEmail(value: string): string {
  const clean = value.trim();
  if (!clean) {
    return 'Email address is required.';
  }
  if (/\s/.test(clean)) {
    return 'Email address cannot contain spaces.';
  }
  if (clean.includes('..') || !EMAIL_REGEX.test(clean)) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  return '';
}

export function validatePassword(value: string): string {
  if (!value) {
    return 'Password is required.';
  }
  if (value.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include both letters and numbers.';
  }
  return '';
}
