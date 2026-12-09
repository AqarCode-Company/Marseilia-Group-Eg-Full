import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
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
  imports: [RouterLink],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page py-12 lg:py-16">
        <p class="eyebrow">المجموعة</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{{ groupName() ?? 'مرسيليا جروب' }}</h1>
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
          <a [href]="groupWebsite()" target="_blank" rel="noopener" class="btn-secondary mt-6">
            <bdi>{{ groupWebsiteLabel() }}</bdi>
          </a>
        }
      </div>
    </section>

    <section class="container-page py-12">
      <div class="border-s-2 border-accent-500 bg-ink-100 p-5 text-sm leading-relaxed text-ink-700">
        المشاريع والفروع اللي تحت دي بتاعة مرسيليا جروب كما هي منشورة على موقعها الرسمي. فرعنا
        فرع تابع للمجموعة، ومش واحد من الفروع المذكورة في القائمة.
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
        <h2 class="font-display text-2xl font-bold text-ink-900">من مشروعات المجموعة</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          @for (shot of projectShots(); track shot.src) {
            <figure class="overflow-hidden rounded-lg bg-ink-100">
              <img
                [src]="shot.src"
                [srcset]="shot.srcset"
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                [alt]="shot.alt"
                loading="lazy"
                decoding="async"
                class="aspect-[3/2] w-full object-cover"
              />
              <figcaption class="px-3 py-2 text-xs text-ink-600">{{ shot.caption }}</figcaption>
            </figure>
          }
        </div>
      </section>

      @if (!sections().length) {
        <div class="mt-10 border border-dashed border-ink-300 p-8 text-center text-sm text-ink-600">
          بيانات المجموعة بتتحدث من لوحة التحكم.
        </div>
      }

      <div class="mt-12 flex flex-wrap gap-3">
        <a routerLink="/contact" class="btn-primary">كلم الفرع</a>
        <a routerLink="/about" class="btn-secondary">عن الفرع</a>
      </div>
    </section>
  `,
})
export class GroupPage {
  private readonly store = inject(SiteBootstrapStore);
  private readonly seo = inject(SeoService);

  readonly groupName = computed(() => this.store.identity()?.groupNameAr ?? null);

  /** Photographs the group publishes, grouped by the project each one belongs to. */
  readonly projectShots = signal([
    {
      src: '/img/projects/beach5-01-800.webp',
      srcset: '/img/projects/beach5-01-800.webp 800w, /img/projects/beach5-01-1402.webp 1402w',
      alt: 'مرسيليا بيتش ٥، من صور المجموعة',
      caption: 'مرسيليا بيتش ٥',
    },
    {
      src: '/img/projects/beach5-gusto-1-800.webp',
      srcset: '/img/projects/beach5-gusto-1-800.webp 800w, /img/projects/beach5-gusto-1-1402.webp 1402w',
      alt: 'مرسيليا بيتش ٥، من صور المجموعة',
      caption: 'مرسيليا بيتش ٥',
    },
    {
      src: '/img/projects/beach5-vista-1-800.webp',
      srcset: '/img/projects/beach5-vista-1-800.webp 800w, /img/projects/beach5-vista-1-1402.webp 1402w',
      alt: 'مرسيليا بيتش ٥، من صور المجموعة',
      caption: 'مرسيليا بيتش ٥',
    },
    {
      src: '/img/projects/hayat01-800.webp',
      srcset: '/img/projects/hayat01-800.webp 800w, /img/projects/hayat01-1200.webp 1200w',
      alt: 'حياة مرسيليا، من صور المجموعة',
      caption: 'حياة مرسيليا',
    },
    {
      src: '/img/projects/hayat02-800.webp',
      srcset: '/img/projects/hayat02-800.webp 800w, /img/projects/hayat02-1200.webp 1200w',
      alt: 'حياة مرسيليا، من صور المجموعة',
      caption: 'حياة مرسيليا',
    },
    {
      src: '/img/projects/hayat03-800.webp',
      srcset: '/img/projects/hayat03-800.webp 800w, /img/projects/hayat03-1200.webp 1200w',
      alt: 'حياة مرسيليا، من صور المجموعة',
      caption: 'حياة مرسيليا',
    },
  ]);
  readonly tagline = computed(() => this.store.identity()?.groupTaglineAr ?? null);
  readonly slogan = computed(() => this.store.identity()?.groupSloganAltAr ?? null);
  readonly relation = this.store.relation;
  readonly groupWebsite = this.store.groupWebsite;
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
      description: 'مشاريع وشركات وفروع مرسيليا جروب كما هي منشورة على موقعها الرسمي.',
      canonicalPath: '/group',
    });
  }
}
