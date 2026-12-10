
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { RevealDirective, VerificationBadgeComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VerificationBadgeComponent, RevealDirective],
  template: `
    <section class="container-page section">
      <div class="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 class="font-display text-3xl font-bold text-ink-900">{{ title() }}</h1>
          <div class="mt-4 space-y-4 text-ink-700 [&_p]:m-0" [innerHTML]="intro()"></div>

          <dl class="card mt-8 grid gap-0 divide-y divide-ink-200 text-sm">
            @if (relation()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">{{ i18n.t('علاقة المكتب بالمجموعة') }}</dt>
                <dd class="font-semibold text-ink-900">{{ relation() }}</dd>
              </div>
            }
            @if (category()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">{{ i18n.t('التصنيف') }}</dt>
                <dd class="font-semibold text-ink-900">{{ category() }}</dd>
              </div>
            }
            @if (services()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">{{ i18n.t('نشاط المجموعة') }}</dt>
                <dd class="max-w-sm text-end font-semibold text-ink-900">{{ services() }}</dd>
              </div>
            }
            @if (linkedProject()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">{{ i18n.t('المشروع المرتبط') }}</dt>
                <dd class="font-semibold text-ink-900">{{ linkedProject() }}</dd>
              </div>
            }
            <div class="flex flex-wrap items-center justify-between gap-2 p-4">
              <dt class="text-ink-600">{{ i18n.t('المجموعة') }}</dt>
              <dd>
                <a routerLink="/group" class="font-semibold text-accent-700 hover:underline">{{ i18n.t('مشروعات وشركات وفروع مرسيليا جروب') }}</a>
              </dd>
            </div>
            @if (groupWebsite()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">{{ i18n.t('موقع المجموعة') }}</dt>
                <dd>
                  <a [href]="groupWebsite()" target="_blank" rel="noopener" class="font-semibold text-accent-700 hover:underline">
                    <bdi>{{ groupWebsiteLabel() }}</bdi>
                  </a>
                </dd>
              </div>
            }
          </dl>
        </div>

        <div class="space-y-4">
          @if (aboutImage()) {
            <img [src]="aboutImage()!" [alt]="siteName()" class="w-full rounded-lg object-cover" />
          } @else {
            <div class="brand-pattern frame-gold relative flex aspect-[4/3] flex-col justify-end p-6">
              <p class="eyebrow text-accent-300">{{ siteName() }}</p>
              @if (branchName()) {
                <p class="mt-2 font-display text-2xl font-bold text-white">{{ i18n.t('فرع') }} {{ branchName() }}</p>
              }
              <p class="mt-1 text-sm text-white/75">{{ i18n.t('شارع شكري القواتلي، فوق البنك العربي الأفريقي الدولي') }}</p>
            </div>
          }

          <div class="card space-y-2 p-5 text-sm text-ink-600">
            <div class="flex items-center gap-2">
              <p class="font-semibold text-ink-900">{{ i18n.t('مدى تأكيد البيانات') }}</p>
              <marseilia-verification-badge [status]="status()" />
            </div>
            <p>
              {{ i18n.t('بيانات التواصل من مصادر عامة، وفي انتظار تأكيد المالك على الأرقام والمواعيد.') }}
              <a routerLink="/contact" class="text-accent-700 underline">{{ i18n.t('كلمنا للتصحيح') }}</a>.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- The group's own three claims, the same content block the home page uses, so the owner
         edits them once. -->
    @if (whyBody()) {
      <section appReveal class="section border-t border-ink-200 bg-ink-0">
        <div class="container-page">
          <div class="section-head max-w-prose">
            <p class="eyebrow">{{ i18n.t('المجموعة') }}</p>
            <h2 class="mt-3 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {{ whyTitle() ?? i18n.t('لماذا مرسيليا') }}
            </h2>
          </div>
          <div
            class="text-sm leading-relaxed text-ink-700 [&_li]:rounded-lg [&_li]:bg-white [&_li]:p-6 [&_li]:shadow-sm [&_li]:ring-1 [&_li]:ring-line [&_strong]:mb-2 [&_strong]:block [&_strong]:font-display [&_strong]:text-base [&_strong]:text-ink-900 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-5 sm:[&_ul]:grid-cols-3 sm:[&_ul]:gap-6 lg:[&_ul]:gap-8"
            [innerHTML]="whyBody()"
          ></div>
        </div>
      </section>
    }
  `,
})
export class AboutPage {
  readonly i18n = inject(I18nService);

  private readonly store = inject(SiteBootstrapStore);
  readonly status = () => this.store.identity()?.verificationStatus ?? 'Probable';
  readonly siteName = this.store.siteName;
  readonly branchName = this.store.branchName;
  readonly relation = this.store.relation;
  readonly services = this.store.services;
  readonly category = () => this.store.identity()?.categoryAr ?? null;
  readonly linkedProject = this.store.linkedProject;
  readonly groupWebsite = this.store.groupWebsite;
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;
  readonly whyTitle = computed(() => this.store.blockTitle('home.why'));
  readonly whyBody = computed(() => this.store.block('home.why'));
  readonly aboutImage = () => this.store.media()?.aboutImageUrl ?? null;
  readonly title = () => this.store.blockTitle('about.intro') ?? this.i18n.t('عن مرسيليا');
  readonly intro = () =>
    this.store.block('about.intro') ??
    this.i18n.t('<p>مرسيليا من مرسيليا جروب. بنشتغل في بيع وتأجير الشقق والفيلات والمحلات.</p>');
}
