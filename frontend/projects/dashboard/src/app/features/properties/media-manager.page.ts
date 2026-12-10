import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AdminPropertyListItem, PropertyMediaItem } from '@marseilia/models';
import { formatNumber } from '@marseilia/util';
import { IconComponent, NoticeComponent } from '@marseilia/ui';

interface UploadJob {
  name: string;
  sizeKb: number;
  state: 'queued' | 'uploading' | 'done' | 'failed';
  error: string | null;
}

/**
 * Property photographs, end to end: upload, order, cover, alt text, delete.
 *
 * Uploads go one file per request on purpose: a failed fifth photo must not lose the four
 * that already landed, and the queue below shows exactly which file failed and why. The
 * first photo is the cover, so "make it the cover" is a real reorder, not a cosmetic flag.
 */
@Component({
  selector: 'marseilia-media-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NoticeComponent, IconComponent],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">صور العقار</h1>
          <p class="text-sm text-ink-600">
            @if (property(); as p) {
              <bdi class="numeric" dir="ltr">{{ p.referenceCode }}</bdi> · {{ p.titleAr }}
            } @else if (propertyError()) {
              <span class="text-danger-700">{{ propertyError() }}</span>
            } @else {
              الصورة الأولى هي اللي بتظهر في الكارت ومعاينة واتساب.
            }
          </p>
        </div>
        <div class="flex gap-2">
          @if (property(); as p) {
            <a [routerLink]="['/properties', p.id, 'edit']" class="btn-secondary">تعديل البيانات</a>
          }
          <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
        </div>
      </header>

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''" />
      }
      @if (notice()) {
        <marseilia-notice tone="success" [message]="notice() ?? ''" />
      }

      <div class="card space-y-3 p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="label mb-0" for="files">ارفع صور</label>
          <span class="text-xs text-ink-500">
            <bdi class="numeric">{{ n(items().length) }}</bdi> من <bdi class="numeric">{{ n(20) }}</bdi> صورة
          </span>
        </div>
        <!-- The browser's own file control is English ("Choose Files" / "No file chosen"), so the
             picker stays hidden and an Arabic button opens it; the chosen names are shown below. -->
        <input
          #picker
          id="files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          class="sr-only"
          [disabled]="uploading() || atLimit() || !!propertyError()"
          (change)="onFiles($event)"
        />
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="btn-secondary"
            [disabled]="uploading() || atLimit() || !!propertyError()"
            (click)="picker.click()"
          >
            {{ uploading() ? 'بيرفع...' : 'اختار صور' }}
          </button>
          <span class="min-w-0 truncate text-sm text-ink-600" aria-live="polite">
            {{ picked() ?? 'لسه مفيش صور مختارة.' }}
          </span>
        </div>
        <p class="text-xs text-ink-500">
          JPG أو PNG أو WebP، أقصى ٨ ميجا للصورة و٢٠ صورة للعقار. السيرفر بيحوّل كل صورة لثلاث مقاسات WebP
          وبيشيل بيانات مكان التصوير من الصورة قبل التخزين.
        </p>
        @if (propertyError()) {
          <p class="text-sm text-danger-700">
            الرفع متوقف لحد ما بيانات العقار تتحمل، عشان الصور تتربط بعقار موجود فعلاً.
          </p>
        }
        @if (atLimit()) {
          <p class="text-sm text-warning-700">العقار وصل للحد الأقصى ٢٠ صورة. احذف صورة قبل ما ترفع غيرها.</p>
        }

        @if (jobs().length > 0) {
          <ul class="space-y-1 border-t border-line pt-3" aria-live="polite">
            @for (job of jobs(); track job.name + $index) {
              <li class="flex items-center justify-between gap-2 text-xs">
                <span class="min-w-0 truncate text-ink-700">{{ job.name }}</span>
                <span class="whitespace-nowrap">
                  @switch (job.state) {
                    @case ('uploading') {
                      <span class="text-brand-800">بيرفع...</span>
                    }
                    @case ('done') {
                      <span class="text-success-600">تم</span>
                    }
                    @case ('failed') {
                      <span class="text-danger-700">{{ job.error ?? 'فشل' }}</span>
                    }
                    @default {
                      <span class="text-ink-500">في الانتظار</span>
                    }
                  }
                </span>
              </li>
            }
          </ul>
        }
      </div>

      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (slot of [1, 2, 3]; track slot) {
            <div class="card h-56 animate-pulse bg-ink-100"></div>
          }
        </div>
      } @else if (items().length === 0 && !propertyError()) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">مفيش صور على العقار ده لسه</p>
          <p class="mt-1 text-sm text-ink-600">ارفع أول صورة وهي اللي هتظهر في الكارت ونتيجة البحث.</p>
        </div>
      } @else {
        <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (media of items(); track media.id; let index = $index) {
            <li class="card overflow-hidden" [class.opacity-60]="busy()">
              <div class="relative">
                <img [src]="media.url" [alt]="media.altAr ?? 'صورة العقار'" loading="lazy" class="aspect-[4/3] w-full object-cover" />
                <span
                  class="badge absolute start-2 top-2"
                  [class]="media.isPrimary ? 'bg-accent-500 text-on-accent' : 'bg-brand-solid/80 text-white'"
                >
                  {{ media.isPrimary ? 'الغلاف' : 'صورة ' + n(index + 1) }}
                </span>
              </div>
              <div class="space-y-2 p-3">
                <div class="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    class="btn-secondary min-h-8 px-2 text-xs"
                    [disabled]="index === 0 || busy()"
                    (click)="makeCover(index)"
                  >
                    اجعلها الغلاف
                  </button>
                  <button
                    type="button"
                    class="btn-ghost min-h-8 px-2 text-xs"
                    [disabled]="index === 0 || busy()"
                    aria-label="حرّك الصورة خطوة للبداية"
                    (click)="move(index, -1)"
                  >
                    <!-- The list reads right to left, so "towards the start" is the right arrow. -->
                    <marseilia-icon name="arrow-right" size="sm" />
                  </button>
                  <button
                    type="button"
                    class="btn-ghost min-h-8 px-2 text-xs"
                    [disabled]="index === items().length - 1 || busy()"
                    aria-label="حرّك الصورة خطوة للنهاية"
                    (click)="move(index, 1)"
                  >
                    <marseilia-icon name="arrow-left" size="sm" />
                  </button>
                  <button
                    type="button"
                    class="btn-ghost ms-auto min-h-8 px-2 text-xs text-danger-700"
                    [disabled]="busy()"
                    (click)="remove(media)"
                  >
                    حذف
                  </button>
                </div>
                <label class="label mb-0 text-xs" [for]="'alt-' + media.id">وصف الصورة (لقارئ الشاشة وجوجل)</label>
                <input
                  [id]="'alt-' + media.id"
                  class="field text-sm"
                  [value]="media.altAr ?? ''"
                  (change)="saveAlt(media, $event)"
                  placeholder="مثال: صالة الشقة"
                />
                @if (media.width && media.height) {
                  <p class="text-xs text-ink-500">
                    <bdi class="numeric">{{ n(media.width) }}×{{ n(media.height) }}</bdi>
                  </p>
                }
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class MediaManagerPage implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  readonly id = input<string | null>(null);

  readonly items = signal<PropertyMediaItem[]>([]);
  readonly property = signal<AdminPropertyListItem | null>(null);
  readonly propertyError = signal<string | null>(null);
  readonly jobs = signal<UploadJob[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly atLimit = computed(() => this.items().length >= 20);
  /** What the hidden picker received, said in Arabic instead of the browser's own English line. */
  readonly picked = signal<string | null>(null);

  readonly n = (value: number) => formatNumber(value);

  private readonly allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  private readonly maxBytes = 8 * 1024 * 1024;
  private propertyId = 0;

  /**
   * The route parameter arrives as a component input, and inputs are bound after the
   * constructor runs and before ngOnInit. Reading it in the constructor is why this page
   * used to open with "رقم العقار غير صحيح في اللينك" for a property that exists: the id
   * was still undefined, Number(undefined) is NaN, and every request went to
   * /admin/properties/NaN/media. The route snapshot is the fallback, not the source of truth.
   */
  ngOnInit(): void {
    const raw = this.id() ?? this.route.snapshot.paramMap.get('id');
    const propertyId = Number(raw);

    if (!Number.isFinite(propertyId) || propertyId <= 0) {
      this.loading.set(false);
      this.error.set(`رقم العقار غير صحيح في اللينك (${raw ?? 'بدون رقم'}).`);
      return;
    }

    this.propertyId = propertyId;
    this.load();
    this.api.getProperty(propertyId).subscribe({
      next: (property) => {
        this.property.set(property);
        this.propertyError.set(null);
      },
      error: (error: { message?: string }) => {
        // Say what the API said. A silent null here is how a 404 became "the page is fine".
        this.property.set(null);
        this.propertyError.set(error.message ?? 'تعذر تحميل بيانات العقار.');
      },
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listMedia(this.propertyId).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الصور.');
      },
    });
  }

  onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length === 0) return;

    const names = files.map((file) => file.name);
    this.picked.set(
      names.length <= 2
        ? `المختار: ${names.join('، ')}`
        : `المختار: ${names[0]}، ${names[1]} و${this.n(names.length - 2)} غيرهم`,
    );

    const room = 20 - this.items().length;
    const accepted: File[] = [];
    const rejected: UploadJob[] = [];

    for (const file of files) {
      if (!this.allowedTypes.includes(file.type)) {
        rejected.push({ name: file.name, sizeKb: Math.round(file.size / 1024), state: 'failed', error: 'النوع مش مدعوم (JPG/PNG/WebP)' });
        continue;
      }
      if (file.size > this.maxBytes) {
        rejected.push({ name: file.name, sizeKb: Math.round(file.size / 1024), state: 'failed', error: 'أكبر من ٨ ميجا' });
        continue;
      }
      if (accepted.length >= room) {
        rejected.push({ name: file.name, sizeKb: Math.round(file.size / 1024), state: 'failed', error: 'الحد ٢٠ صورة' });
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length === 0) {
      this.jobs.set(rejected);
      this.error.set('مفيش صور اتقبلت. راجع النوع والحجم والعدد.');
      return;
    }

    const queue: UploadJob[] = [
      ...rejected,
      ...accepted.map((file) => ({ name: file.name, sizeKb: Math.round(file.size / 1024), state: 'queued' as const, error: null }))];
    this.jobs.set(queue);
    this.error.set(rejected.length ? 'بعض الصور ما اترفعتش: شوف السبب تحت.' : null);
    this.notice.set(null);
    // Rejected files count as failures in the summary, not just rows in the list.
    this.uploadNext(accepted, rejected.length, rejected.length);
  }

  /** Sequential, so the order the photos land in is the order they were chosen. */
  private uploadNext(files: File[], offset: number, failed = 0): void {
    if (files.length === 0) {
      this.uploading.set(false);
      // load() starts by clearing the banner, so the summary goes on after it, never before.
      this.load();
      if (failed === 0) {
        this.notice.set('الصور اترفعت.');
        this.error.set(null);
      } else {
        // Silence here was the second half of the bug: every upload 404'd and the page
        // still said the photos were up, so nothing looked wrong until someone checked.
        this.notice.set(null);
        this.error.set(`فشل رفع ${failed} صورة. السبب مكتوب تحت اسم كل صورة في القائمة.`);
      }
      return;
    }

    this.uploading.set(true);
    const [file, ...rest] = files;
    this.patchJob(offset, { state: 'uploading' });

    this.api.uploadMedia(this.propertyId, file, null).subscribe({
      next: (media) => {
        this.items.update((items) => [...items, media]);
        this.patchJob(offset, { state: 'done' });
        // Carry the failure count: a success after a failure must not reset it to zero.
        this.uploadNext(rest, offset + 1, failed);
      },
      error: (error: { message?: string }) => {
        this.patchJob(offset, { state: 'failed', error: error.message ?? 'فشل الرفع' });
        this.uploadNext(rest, offset + 1, failed + 1);
      },
    });
  }

  private patchJob(index: number, patch: Partial<UploadJob>): void {
    this.jobs.update((jobs) => jobs.map((job, i) => (i === index ? { ...job, ...patch } : job)));
  }

  makeCover(index: number): void {
    this.move(index, -index);
  }

  move(index: number, delta: number): void {
    const target = index + delta;
    const ordered = [...this.items()];
    if (target < 0 || target >= ordered.length) return;
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);
    this.items.set(ordered);
    this.persistOrder(ordered);
  }

  private persistOrder(ordered: PropertyMediaItem[]): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.reorderMedia(this.propertyId, ordered.map((m) => m.id)).subscribe({
      next: (items) => {
        this.items.set(items);
        this.busy.set(false);
        this.notice.set('الترتيب اتحفظ، وأول صورة بقت الغلاف.');
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.error.set(error.message ?? 'تعذر حفظ الترتيب.');
        this.load();
      },
    });
  }

  remove(media: PropertyMediaItem): void {
    if (!confirm('تحذف الصورة دي نهائياً من العقار؟')) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.deleteMedia(this.propertyId, media.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.notice.set('الصورة اتحذفت.');
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.error.set(error.message ?? 'تعذر حذف الصورة.');
      },
    });
  }

  saveAlt(media: PropertyMediaItem, event: Event): void {
    const alt = (event.target as HTMLInputElement).value.trim();
    this.api.setMediaAlt(this.propertyId, media.id, alt || null).subscribe({
      next: (items) => {
        this.items.set(items);
        this.notice.set('وصف الصورة اتحفظ.');
      },
      error: (error: { message?: string }) => this.error.set(error.message ?? 'تعذر حفظ الوصف.'),
    });
  }
}
