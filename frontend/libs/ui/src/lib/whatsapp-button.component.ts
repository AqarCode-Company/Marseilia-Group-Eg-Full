import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '@marseilia/content';
import { whatsappUrl } from '@marseilia/util';

/**
 * Most people in Mahalla will pick WhatsApp over a form. It sits next to the submit
 * button on every form, and on the listing it carries the reference code so the
 * conversation starts with the listing already identified.
 */
@Component({
  selector: 'marseilia-whatsapp-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (href()) {
      <a [href]="href()" target="_blank" rel="noopener" class="btn-whatsapp">
        <svg viewBox="0 0 24 24" class="size-5" aria-hidden="true" fill="currentColor">
          <path
            d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.09c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.94-1.16-4.8-4.19-4.95-4.39-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39.002.56.01.18.007.42-.068.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.58.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.26.1 1.66.78 1.94.92.29.15.48.22.55.34.07.13.07.75-.17 1.44Z"
          />
        </svg>
        <span>{{ i18n.t(label()) }}</span>
      </a>
    }
  `,
})
export class WhatsAppButtonComponent {
  readonly i18n = inject(I18nService);

  readonly phone = input<string | null>(null);
  readonly message = input('السلام عليكم، مهتم بعقار من الموقع.');
  readonly label = input('تواصل واتساب');
  readonly href = computed(() => whatsappUrl(this.phone(), this.message()));
}
