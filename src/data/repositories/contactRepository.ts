import type { ContactChannel, ContactMessage } from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';
import { env } from '@/config/env';
import { AppError, type Result, err, ok } from '@/lib/result';

export class ContactRepository {
  constructor(private readonly source: ContentDataSource) {}

  /** Contact details are configuration, not content, so they work offline. */
  listChannels(): ContactChannel[] {
    return [
      {
        kind: 'email',
        label: 'Email',
        value: env.supportEmail,
        url: `mailto:${env.supportEmail}`,
      },
      {
        kind: 'phone',
        label: 'Phone',
        value: env.supportPhone,
        url: `tel:${env.supportPhone.replace(/\s+/g, '')}`,
      },
      {
        kind: 'address',
        label: 'Markaz',
        value: 'Masjid-e-Rabbani, Surat, Gujarat',
        url: 'https://maps.google.com/?q=Masjid-e-Rabbani,+Surat',
      },
    ];
  }

  /**
   * Returns a `Result` rather than throwing: the Contact screen offers a mail-client
   * fallback on failure, so a rejection here is an expected branch, not an error.
   */
  async submit(message: ContactMessage, signal?: AbortSignal): Promise<Result<void>> {
    try {
      await this.source.submitContactMessage(message, signal);
      return ok(undefined);
    } catch (error) {
      return err(AppError.from(error, 'Your message could not be sent.'));
    }
  }

  /** Pre-filled `mailto:` used when submission fails or no backend is configured. */
  buildMailtoUrl(message: ContactMessage): string {
    const body = `${message.message}\n\n— ${message.name} (${message.email})`;
    return `mailto:${env.supportEmail}?subject=${encodeURIComponent(
      message.subject,
    )}&body=${encodeURIComponent(body)}`;
  }
}
