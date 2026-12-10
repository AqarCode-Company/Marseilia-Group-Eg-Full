import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@marseilia/ui';
import { SiteBootstrapStore, I18nService, LanguageService } from '@marseilia/content';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { SeoService } from '../../shared/seo.service';

/**
 * The group page. Every paragraph comes from a published content block through the
 * bootstrap API, so the owner edits the group's own wording in the database and the
 * page follows. The Mahalla office is a branch of the group, not one of the branches
 * the group lists, and the page says so plainly.
 */
@Component({
  selector: 'marseilia-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page py-12 lg:py-16">
        <p class="eyebrow">{{ i18n.t('المجموعة') }}</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{{ groupName() ?? i18n.t('مرسيليا جروب') }}</h1>
        @if (tagline()) {
          <p class="mt-4 max-w-prose text-lg text-ink-600">{{ tagline() }}</p>
        }
        @if (slogan()) {
          <p class="mt-3 font-display text-xl font-semibold text-accent-700">{{ slogan() }}</p>
        }
        @if (relation()) {
          <p class="mt-4 max-w-prose text-sm text-ink-600">{{ relation() }}</p>
        }
        @if (groupWebsite()) {
          <a [href]="groupWebsite()" target="_blank" rel="noopener noreferrer" class="btn-secondary mt-6">
            <bdi>{{ groupWebsiteLabel() }}</bdi>
          </a>
        }

        <!-- The group's governance and investor-relations material is the issuer's own disclosure,
             published on the corporate site. This site links to it and stores none of it: a second
             copy here would be a copy the office cannot vouch for, and one that goes stale the day
             a restatement is published. -->
        <div class="mt-6 max-w-prose rounded-lg border border-ink-200 bg-ink-50 p-4 text-sm text-ink-700">
          <p class="font-semibold text-ink-900">{{ i18n.t('الحوكمة وعلاقات المستثمرين') }}</p>
          <p class="mt-1 text-xs text-ink-600">
            {{ i18n.t('القوائم المالية والحوكمة بتتنشر على موقع المجموعة الرسمي، والموقع ده بيلينك ليها وبيحفظش نسخة منها.') }}
          </p>
          <ul class="mt-3 space-y-2">
            <li>
              <a
                [href]="governanceUrl()"
                target="_blank"
                rel="noopener noreferrer"
                class="font-semibold text-accent-700 hover:underline"
              >
                {{ i18n.t('الحوكمة والقوائم المالية على موقع المجموعة') }}
                <marseilia-icon name="arrow-up-right" size="sm" />
              </a>
            </li>
            <li>
              <a
                [href]="investorRelationsUrl()"
                target="_blank"
                rel="noopener noreferrer"
                class="font-semibold text-accent-700 hover:underline"
              >
                {{ i18n.t('علاقات المستثمرين على موقع المجموعة') }}
                <marseilia-icon name="arrow-up-right" size="sm" />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section class="container-page py-12">
      <div class="border-s-2 border-accent-500 bg-ink-100 p-5 text-sm leading-relaxed text-ink-700">
        {{ i18n.t('المشروعات والفروع المنشورة على الموقع الرسمي لمجموعة مرسيليا. فرعنا تابع لمرسيليا جروب، ومش واحد من الفروع المذكورة في القائمة.') }}
      </div>

      @for (block of sections(); track block.key) {
        <section class="mt-12">
          @if (block.title) {
            <h2 class="font-display text-2xl font-bold text-ink-900">{{ block.title }}</h2>
          }
          <div
            class="mt-4 max-w-prose text-ink-700 [&_a]:text-accent-700 [&_a]:underline [&_li]:my-1 [&_p]:my-3 [&_ul]:list-disc [&_ul]:ps-6"
            [innerHTML]="block.bodyHtml"
          ></div>
        </section>
      }

      <!-- The group's own photography, one frame per project it belongs to. -->
      <section class="mt-12">
        <h2 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('من مشروعات المجموعة') }}</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          @for (shot of projectShots(); track shot.src) {
            <figure class="overflow-hidden rounded-lg bg-ink-100">
              <img
                [src]="shot.src"
                [srcset]="shot.srcset"
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                [attr.alt]="i18n.t(shot.alt)"
                loading="lazy"
                decoding="async"
                class="aspect-[3/2] w-full object-cover"
              />
              <figcaption class="px-3 py-2 text-xs text-ink-600">{{ i18n.t(shot.caption) }}</figcaption>
            </figure>
          }
        </div>
      </section>

      @if (!sections().length) {
        <div class="mt-10 border border-dashed border-ink-300 p-8 text-center text-sm text-ink-600">
          {{ i18n.t('بيانات المجموعة بتتحدث من لوحة التحكم.') }}
        </div>
      }

      <div class="mt-12 flex flex-wrap gap-3">
        <a routerLink="/contact" class="btn-primary">{{ i18n.t('كلم الفرع') }}</a>
        <a routerLink="/about" class="btn-secondary">{{ i18n.t('عن الفرع') }}</a>
      </div>
    </section>
  `,
})
export class GroupPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly seo = inject(SeoService);

  readonly groupName = computed(() => this.store.identity()?.groupNameAr ?? null);

  /** Photographs the group publishes, grouped by the project each one belongs to. */
  readonly projectShots = () => GROUP_PROJECT_SHOTS;
  readonly tagline = computed(() => this.store.identity()?.groupTaglineAr ?? null);
  readonly slogan = computed(() => this.store.identity()?.groupSloganAltAr ?? null);
  readonly relation = this.store.relation;
  readonly groupWebsite = this.store.groupWebsite;

  /**
   * The group's own pages, in the visitor's language. Both are the issuer's, on the corporate
   * domain: this site never stores or re-serves a statement.
   */
  readonly governanceUrl = computed(() =>
    this.language.isArabic()
      ? 'https://marseilia.com/ar/marseilia-governance/'
      : 'https://marseilia.com/marseilia-governance/',
  );

  readonly investorRelationsUrl = computed(() =>
    this.language.isArabic()
      ? 'https://marseilia.com/ar/investor-relations/'
      : 'https://marseilia.com/investor-relations/',
  );
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;

  /** Fixed order, and only the blocks that are published and non-empty. */
  readonly sections = computed(() => {
    const wanted = ['group.companies', 'group.projects', 'group.branches'];
    return wanted
      .map((key) => this.store.content().find((b) => b.key === key))
      .filter((b): b is { key: string; title: string | null; bodyHtml: string | null } => !!b && !!b.bodyHtml);
  });

  constructor() {
    this.seo.set({
      title: 'مرسيليا جروب',
      description: 'مشروعات وشركات وفروع مرسيليا جروب كما هي منشورة على موقعها الرسمي.',
      canonicalPath: '/group',
    });
  }
}
