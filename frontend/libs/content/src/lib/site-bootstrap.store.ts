import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SiteApiService } from '@marseilia/data-access';
import { SiteBootstrap, SiteContentBlock, SiteMedia } from '@marseilia/models';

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
  readonly media = computed<SiteMedia | null>(() => this._site()?.media ?? null);
  readonly content = computed<SiteContentBlock[]>(() => this._site()?.content ?? []);
  readonly flags = computed(
    () => this._site()?.flags ?? { showPrices: false, showReviews: false, showProjects: false },
  );
  /** The brand, and the branch qualifier that may or may not follow it. Everything that
   *  renders a site name, a page title or a footer line reads these two, so switching the
   *  branding is one SiteSetting (identity.branchNameAr), not a search through templates. */
  readonly brandName = computed(() => this._site()?.identity.tradingNameAr ?? 'مرسيليا');
  readonly branchName = computed(() => this._site()?.identity.branchNameAr ?? '');
  readonly siteName = computed(() =>
    [this.brandName(), this.branchName()].filter((part) => !!part).join(' '),
  );
  readonly titleSuffix = computed(() => `| ${this.siteName()}`);
  readonly phone = computed(() => this._site()?.contact.phoneMobile ?? null);
  readonly landline = computed(() => this._site()?.contact.phoneLandline ?? null);
  readonly hotline = computed(() => this._site()?.contact.hotline ?? null);
  readonly email = computed(() => this._site()?.contact.email ?? null);
  readonly address = computed(() => this._site()?.contact.addressAr ?? null);
  readonly addressFull = computed(() => this._site()?.contact.addressFull ?? null);
  readonly hours = computed(() => this._site()?.contact.hours ?? null);
  readonly groupWebsite = computed(() => this._site()?.identity.groupWebsite ?? null);
  /** The host shown next to the group link. Read from the configured URL so it cannot go stale. */
  readonly groupWebsiteLabel = computed(() => {
    const url = this.groupWebsite();
    if (!url) {
      return null;
    }
    try {
      return new URL(url).host;
    } catch {
      return url;
    }
  });
  readonly relation = computed(() => this._site()?.identity.relationAr ?? null);
  readonly services = computed(() => this._site()?.identity.servicesAr ?? null);
  readonly linkedProject = computed(() => this._site()?.identity.linkedProjectAr ?? null);
  readonly heroImage = computed(() => this._site()?.media.heroImageUrl ?? null);
  readonly showPrices = computed(() => this.flags().showPrices);
  readonly showProjects = computed(() => this.flags().showProjects);
  readonly identityConfirmed = computed(() => this._site()?.identity.identityConfirmed ?? false);

  /** Owner-editable paragraph, by block key. Null when the block is absent or unpublished. */
  block(key: string): string | null {
    return this.content().find((b) => b.key === key)?.bodyHtml ?? null;
  }

  blockTitle(key: string): string | null {
    return this.content().find((b) => b.key === key)?.title ?? null;
  }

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
