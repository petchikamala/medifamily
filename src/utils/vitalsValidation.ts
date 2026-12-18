export interface VitalsValidationErrors {
  age: string;
  height: string;
  weight: string;
  firstError: string;
  hasError: boolean;
}

const NUMERIC_PATTERN = /^\d+(\.\d+)?$/;

export function validateAge(raw: string): string {
  const cleaned = raw.trim().replace(/\s*(yrs?|years?)$/i, '');
  if (!cleaned) {
    return 'Age is required.';
  }
  if (!NUMERIC_PATTERN.test(cleaned)) {
    return 'Enter a valid numeric age.';
  }
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0 || num > 120) {
    return 'Age must be 1–120 yrs.';
  }
  return '';
}

export function validateHeight(raw: string): string {
  const cleaned = raw.trim().replace(/\s*cm$/i, '');
  if (!cleaned) {
    return 'Height is required.';
  }
  if (!NUMERIC_PATTERN.test(cleaned)) {
    return 'Enter a valid height (cm).';
  }
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num < 30 || num > 260) {
    return 'Height must be 30–260 cm.';
  }
  return '';
}

export function validateWeight(raw: string): string {
  const cleaned = raw.trim().replace(/\s*kg$/i, '');
  if (!cleaned) {
    return 'Weight is required.';
  }
  if (!NUMERIC_PATTERN.test(cleaned)) {
    return 'Enter a valid weight (kg).';
  }
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num < 2 || num > 350) {
    return 'Weight must be 2–350 kg.';
  }
  return '';
}

export function validateVitals(values: {
  age: string;
  height: string;
  weight: string;
}): VitalsValidationErrors {
  const age = validateAge(values.age);
  const height = validateHeight(values.height);
  const weight = validateWeight(values.weight);
  const firstError = age || height || weight;

  return {
    age,
    height,
    weight,
    firstError,
    hasError: Boolean(firstError),
  };
}
