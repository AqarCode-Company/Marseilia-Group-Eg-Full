
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { VerificationBadgeComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VerificationBadgeComponent],
  template: `
    <section class="container-page py-12">
      <div class="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 class="font-display text-3xl font-bold text-ink-900">{{ title() }}</h1>
          <div class="mt-4 space-y-4 text-ink-700 [&_p]:m-0" [innerHTML]="intro()"></div>

          <dl class="card mt-8 grid gap-0 divide-y divide-ink-200 text-sm">
            @if (relation()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">العلاقة بالمجموعة</dt>
                <dd class="font-semibold text-ink-900">{{ relation() }}</dd>
              </div>
            }
            @if (category()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">التصنيف</dt>
                <dd class="font-semibold text-ink-900">{{ category() }}</dd>
              </div>
            }
            @if (services()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">نشاط المجموعة</dt>
                <dd class="max-w-sm text-end font-semibold text-ink-900">{{ services() }}</dd>
              </div>
            }
            @if (linkedProject()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">المشروع المرتبط</dt>
                <dd class="font-semibold text-ink-900">{{ linkedProject() }}</dd>
              </div>
            }
            <div class="flex flex-wrap items-center justify-between gap-2 p-4">
              <dt class="text-ink-600">المجموعة</dt>
              <dd>
                <a routerLink="/group" class="font-semibold text-accent-700 hover:underline">مشاريع وشركات وفروع مرسيليا جروب</a>
              </dd>
            </div>
            @if (groupWebsite()) {
              <div class="flex flex-wrap items-center justify-between gap-2 p-4">
                <dt class="text-ink-600">موقع المجموعة</dt>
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
                <p class="mt-2 font-display text-2xl font-bold text-white">فرع {{ branchName() }}</p>
              }
              <p class="mt-1 text-sm text-white/75">شارع شكري القواتلي، فوق البنك العربي الأفريقي الدولي</p>
            </div>
          }

          <div class="card space-y-2 p-5 text-sm text-ink-600">
            <div class="flex items-center gap-2">
              <p class="font-semibold text-ink-900">حالة البيانات</p>
              <marseilia-verification-badge [status]="status()" />
            </div>
            <p>
              بيانات التواصل من مصادر عامة، وفي انتظار تأكيد المالك على الأرقام والمواعيد.
              <a routerLink="/contact" class="text-accent-700 underline">كلمنا للتصحيح</a>.
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class AboutPage {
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
  readonly aboutImage = () => this.store.media()?.aboutImageUrl ?? null;
  readonly title = () => this.store.blockTitle('about.intro') ?? 'عن مرسيليا';
  readonly intro = () =>
    this.store.block('about.intro') ??
    '<p>مرسيليا من مرسيليا جروب. بنشتغل في بيع وتأجير الشقق والفيلات والمحلات.</p>';
}
