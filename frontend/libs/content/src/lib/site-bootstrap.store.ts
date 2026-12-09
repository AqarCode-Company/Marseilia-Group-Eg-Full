import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SiteApiService } from '@dre/data-access';
import { SiteBootstrap } from '@dre/models';

/**
 * Loaded once before the first render (APP_INITIALIZER on the public site), so the
 * server-rendered HTML already carries the real phone number and the verification
 * flags. The dashboard never loads it.
 */
@Injectable({ providedIn: 'root' })
export class SiteBootstrapStore {
  private readonly api = inject(SiteApiService);
  private readonly _site = signal<SiteBootstrap | null>(null);
  private readonly _error = signal<string | null>(null);

  readonly site = this._site.asReadonly();
  readonly error = this._error.asReadonly();

  readonly identity = computed(() => this._site()?.identity ?? null);
  readonly contact = computed(() => this._site()?.contact ?? null);
  readonly flags = computed(
    () => this._site()?.flags ?? { showPrices: false, showReviews: false, showProjects: false },
  );
  readonly siteName = computed(() => this._site()?.seo.siteName ?? 'دلتا العقارية المحلة الكبرى');
  readonly titleSuffix = computed(() => this._site()?.seo.defaultTitleSuffix ?? '| دلتا العقارية المحلة الكبرى');
  readonly phone = computed(() => this._site()?.contact.phoneMobile ?? null);
  readonly landline = computed(() => this._site()?.contact.phoneLandline ?? null);
  readonly address = computed(() => this._site()?.contact.addressAr ?? null);
  readonly showPrices = computed(() => this.flags().showPrices);
  readonly showProjects = computed(() => this.flags().showProjects);
  readonly identityConfirmed = computed(() => this.identity()?.identityConfirmed ?? false);

  async load(): Promise<void> {
    if (this._site()) return;
    try {
      const site = await firstValueFrom(this.api.bootstrap());
      this._site.set(site);
    } catch {
      // A dead API must not break the shell: the page renders with the phone hidden
      // and a retry affordance, instead of hanging the SSR request.
      this._error.set('تعذر تحميل بيانات الموقع.');
    }
  }
}
