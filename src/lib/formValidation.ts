export const CONTACT_BUDGET_OPTIONS = ['<$500', '$500-$1000', '$1000-$2500', '$2500+'] as const;

export const CONSULTATION_SERVICE_OPTIONS = [
  'Business Websites',
  'Web Apps & SaaS Development',
  'AI Automation & LLM Solutions',
  'API Integration',
  'Other',
] as const;

export const CONSULTATION_BUDGET_OPTIONS = [
  '<$500',
  '$500-$1000',
  '$1000-$2500',
  '$2500+',
  'Not sure yet',
] as const;

export const CONSULTATION_TIMELINE_OPTIONS = [
  'ASAP (within 2 weeks)',
  '1 month',
  '2-3 months',
  '3+ months',
  'Flexible',
] as const;

const EMAIL_LOCAL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const NAME_PATTERN = /^[\p{L}][\p{L}\p{M} .'-]*$/u;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function getNameError(value: string, label = 'name') {
  const name = value.trim().replace(/\s+/g, ' ');

  if (!name) {
    return `Please enter your ${label}.`;
  }

  if (name.length < 2) {
    return 'Please enter your full name.';
  }

  if (name.length > 80) {
    return `${label === 'name' ? 'Name' : 'Full name'} must be 80 characters or fewer.`;
  }

  if (!NAME_PATTERN.test(name)) {
    return 'Please use letters, spaces, hyphens, or apostrophes only.';
  }

  return null;
}

export function getEmailError(value: string) {
  const email = normalizeEmail(value);

  if (!email) {
    return 'Please enter your email address.';
  }

  if (email.length > 254) {
    return 'Email address is too long.';
  }

  if (/\s/.test(email)) {
    return 'Email address cannot contain spaces.';
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return 'Please enter a valid email address.';
  }

  const [local, domain] = parts;

  if (!local || !domain) {
    return 'Please enter a valid email address.';
  }

  if (local.length > 64) {
    return 'Email address is too long.';
  }

  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return 'Please enter a valid email address.';
  }

  if (!EMAIL_LOCAL_PATTERN.test(local)) {
    return 'Please enter a valid email address.';
  }

  const labels = domain.split('.');
  if (labels.length < 2) {
    return 'Please enter an email address with a domain, such as name@example.com.';
  }

  if (labels.some((label) => !DOMAIN_LABEL_PATTERN.test(label))) {
    return 'Please enter a valid email domain.';
  }

  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,}$/i.test(tld)) {
    return 'Please enter a valid email domain.';
  }

  return null;
}

export function getOptionalTextError(value: string, label: string, maxLength: number) {
  const text = value.trim();

  if (!text) {
    return null;
  }

  if (text.length > maxLength) {
    return `${label} must be ${maxLength} characters or fewer.`;
  }

  return null;
}

export function getMessageError(value: string, minLength: number, maxLength: number) {
  const message = value.trim();

  if (!message) {
    return 'Please enter a message.';
  }

  if (message.length < minLength) {
    return `Please write at least ${minLength} characters.`;
  }

  if (message.length > maxLength) {
    return `Message must be ${maxLength} characters or fewer.`;
  }

  return null;
}

export function getChoiceError(
  value: string,
  options: readonly string[],
  emptyMessage: string
) {
  if (!value) {
    return emptyMessage;
  }

  if (!options.includes(value)) {
    return 'Please choose one of the listed options.';
  }

  return null;
}

export function getOptionalChoiceError(value: string, options: readonly string[]) {
  if (!value) {
    return null;
  }

  if (!options.includes(value)) {
    return 'Please choose one of the listed options.';
  }

  return null;
}

export function firstErrorField<T extends string>(
  errors: Partial<Record<T, string>>,
  order: T[]
) {
  return order.find((field) => errors[field]) ?? null;
}
