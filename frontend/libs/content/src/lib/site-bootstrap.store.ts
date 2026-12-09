import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SiteApiService } from '@marseilia/data-access';
import { SiteBootstrap, SiteContentBlock, SiteMedia } from '@marseilia/models';
import { LanguageService, SiteLanguage } from './language.service';

/**
 * Loaded once before the first render (APP_INITIALIZER on the public site), so the
 * server-rendered HTML already carries the real phone number and the verification
 * flags. The dashboard never loads it.
 */
@Injectable({ providedIn: 'root' })
export class SiteBootstrapStore {
  private readonly api = inject(SiteApiService);
  private readonly language = inject(LanguageService);
  private readonly _site = signal<SiteBootstrap | null>(null);
  private readonly _error = signal<string | null>(null);

  readonly site = this._site.asReadonly();
  readonly error = this._error.asReadonly();

  /** The languages the API can actually serve. English appears here only once its rows exist. */
  readonly availableLocales = computed(() => this._site()?.availableLocales ?? ['ar']);
  readonly canSwitchLanguage = computed(() => this.availableLocales().includes('en'));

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
  /** The three figures the counters read. The owner edits the sentence; the number inside it is
   *  what counts up, so the figures can never drift away from the wording. */
  readonly groupExperience = computed(() => this._site()?.identity.groupExperienceAr ?? null);
  readonly groupFamilies = computed(() => this._site()?.identity.groupFamiliesAr ?? null);
  readonly groupProjectsCount = computed(() => this._site()?.identity.groupProjectsCountAr ?? null);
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

  /**
   * The shell asks for the data once, waits at most a moment for it, and then lets the page paint.
   * Retries continue in the background with a widening gap, so a host that was asleep for the first
   * request still ends up with the real phone number a second or two later. Any success clears the
   * error, so a page that recovered never claims it failed.
   */
  async load(): Promise<void> {
    if (this._site()) return;

    await Promise.race([this.attempt(), pause(2500)]);
    if (!this._site()) {
      void this.retryLoop();
    }
  }

  /** Switch language and refetch, so the page never mixes two languages from two responses. */
  async switchLanguage(lang: SiteLanguage): Promise<void> {
    if (lang === this.language.lang()) return;
    this.language.set(lang);
    this._site.set(null);
    this._error.set(null);
    await this.attempt();
  }

  private inFlight?: Promise<void>;

  private attempt(): Promise<void> {
    this.inFlight ??= (async () => {
      try {
        const site = await firstValueFrom(this.api.bootstrap(this.language.lang()));
        this._site.set(site);
        this._error.set(null);
      } catch {
        // Swallowed on purpose: the retry loop decides when to give up, and nothing is shown.
      } finally {
        this.inFlight = undefined;
      }
    })();
    return this.inFlight;
  }

  private async retryLoop(): Promise<void> {
    for (const wait of [900, 2400, 5000]) {
      await pause(wait);
      if (this._site()) return;
      await this.attempt();
      if (this._site()) return;
    }
    // Every attempt failed. The flag is for diagnostics only; the visitor sees nothing.
    this._error.set('site-bootstrap-unavailable');
  }
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
