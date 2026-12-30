export const ENQUIRY_STATUSES = ['new', 'contacted', 'closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const STATUS_LABELS: Record<EnquiryStatus, string> = { new: 'New', contacted: 'Contacted', closed: 'Closed' };

export type EnquiryInput = { firstName: string; lastName: string; email: string; message: string; page: string };

const MAX_NAME = 80;
const MAX_EMAIL = 200;
const MAX_MESSAGE = 2000;
const MAX_PAGE = 200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEnquiry(body: unknown): { ok: true; value: EnquiryInput } | { ok: false; error: string } {
  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const text = (key: string): string => {
    const v = fields[key];
    return typeof v === 'string' ? v.trim() : '';
  };

  const value: EnquiryInput = {
    firstName: text('firstName'),
    lastName: text('lastName'),
    email: text('email'),
    message: text('message'),
    page: text('page'),
  };

  if (!value.firstName) return { ok: false, error: 'Please enter your first name.' };
  if (value.firstName.length > MAX_NAME) return { ok: false, error: `First name is too long (max ${MAX_NAME} characters).` };
  if (value.lastName.length > MAX_NAME) return { ok: false, error: `Last name is too long (max ${MAX_NAME} characters).` };
  if (!value.email || value.email.length > MAX_EMAIL || !EMAIL_PATTERN.test(value.email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!value.message) return { ok: false, error: 'Please write a message.' };
  if (value.message.length > MAX_MESSAGE) return { ok: false, error: `Message is too long (max ${MAX_MESSAGE} characters).` };

  const page = value.page.startsWith('/') && value.page.length <= MAX_PAGE ? value.page : '/';
  return { ok: true, value: { ...value, page } };
}
