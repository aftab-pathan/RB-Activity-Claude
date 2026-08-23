export type ContactMessage = {
  readonly name: string;
  readonly email: string;
  readonly subject: string;
  readonly message: string;
};

export type ContactChannel = {
  readonly kind: 'email' | 'phone' | 'address';
  readonly label: string;
  readonly value: string;
  /** Pre-built `mailto:` / `tel:` / maps URL, or undefined for display-only rows. */
  readonly url?: string;
};

export type ContactFieldError = Partial<Record<keyof ContactMessage, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validation runs client-side so the form is usable offline and gives instant feedback. */
export function validateContactMessage(draft: ContactMessage): ContactFieldError {
  const errors: ContactFieldError = {};
  if (draft.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (!EMAIL_PATTERN.test(draft.email.trim())) errors.email = 'Please enter a valid email address.';
  if (draft.subject.trim().length < 3) errors.subject = 'Please add a subject.';
  if (draft.message.trim().length < 10) errors.message = 'Please write at least a sentence.';
  return errors;
}

export function hasErrors(errors: ContactFieldError): boolean {
  return Object.keys(errors).length > 0;
}
