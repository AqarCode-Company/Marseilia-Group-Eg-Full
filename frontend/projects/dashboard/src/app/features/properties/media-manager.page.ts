import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { PropertyMediaItem } from '@marseilia/models';

/**
 * Upload is one file per request on purpose: a failed fifth photo must not lose the four
 * that already landed. The first photo is the primary one, so reordering is a real action
 * with a real consequence, not a cosmetic drag.
 */
@Component({
  selector: 'marseilia-media-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">صور العقار</h1>
          <p class="text-sm text-ink-600">الصورة الأولى هي اللي بتظهر في الكارت ومعاينة واتساب.</p>
        </div>
        <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
      </header>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card space-y-3 p-5">
        <label class="label" for="files">ارفع صور (حتى ٢٠ صورة، ٨ ميجا للصورة)</label>
        <input
          id="files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          class="field"
          [disabled]="uploading()"
          (change)="onFiles($event)"
        />
        <p class="text-xs text-ink-500">
          السيرفر بيحوّل الصورة لثلاث مقاسات WebP وبيشيل بيانات EXIF (مكان التصوير) قبل التخزين.
        </p>
        @if (uploading()) {
          <p class="text-sm text-brand-800">بنرفع {{ pendingCount() }} صورة...</p>
        }
      </div>

      @if (loading()) {
        <p class="card p-6 text-sm text-ink-600">بنجيب الصور...</p>
      } @else if (items().length === 0) {
        <div class="card p-8 text-center text-sm text-ink-600">
          مفيش صور على العقار ده لسه. ارفع أول صورة وهي اللي هتظهر في الكارت.
        </div>
      } @else {
        <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (media of items(); track media.id; let index = $index) {
            <li class="card overflow-hidden">
              <img [src]="media.url" [alt]="media.altAr ?? 'صورة العقار'" class="aspect-[4/3] w-full object-cover" />
              <div class="space-y-2 p-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="badge" [class]="media.isPrimary ? 'bg-brand-100 text-brand-800' : 'bg-ink-100 text-ink-600'">
                    {{ media.isPrimary ? 'الصورة الرئيسية' : 'صورة ' + (index + 1) }}
                  </span>
                  <div class="flex gap-1">
                    <button
                      type="button"
                      class="btn-ghost px-2 py-1 text-xs"
                      [disabled]="index === 0 || busy()"
                      (click)="move(index, -1)"
                      aria-label="حرّك الصورة لبداية القائمة"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      class="btn-ghost px-2 py-1 text-xs"
                      [disabled]="index === items().length - 1 || busy()"
                      (click)="move(index, 1)"
                      aria-label="حرّك الصورة لنهاية القائمة"
                    >
                      ↓
                    </button>
                    <button type="button" class="btn-ghost px-2 py-1 text-xs text-danger-700" [disabled]="busy()" (click)="remove(media)">
                      حذف
                    </button>
                  </div>
                </div>
                <label class="label text-xs" [for]="'alt-' + media.id">وصف الصورة (للـSEO وقارئ الشاشة)</label>
                <input
                  [id]="'alt-' + media.id"
                  class="field text-sm"
                  [value]="media.altAr ?? ''"
                  (change)="saveAlt(media, $event)"
                  placeholder="مثال: صالة الشقة"
                />
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class MediaManagerPage {
  private readonly api = inject(AdminApiService);
  readonly id = input<string | null>(null);

  readonly items = signal<PropertyMediaItem[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly uploading = signal(false);
  readonly pendingCount = signal(0);
  readonly error = signal<string | null>(null);

  constructor() {
    const propertyId = Number(this.id());
    if (!Number.isFinite(propertyId) || propertyId <= 0) {
      this.loading.set(false);
      this.error.set('رقم العقار غير صحيح في اللينك.');
      return;
    }
    this.load(propertyId);
  }

  private load(propertyId: number): void {
    this.api.listMedia(propertyId).subscribe({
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
    if (files.length === 0) return;

    const propertyId = Number(this.id());
    this.uploading.set(true);
    this.pendingCount.set(files.length);
    this.error.set(null);

    let remaining = files.length;
    for (const file of files) {
      this.api.uploadMedia(propertyId, file, null).subscribe({
        next: (media) => {
          this.items.update((items) => [...items, media]);
          remaining -= 1;
          this.pendingCount.set(remaining);
          if (remaining === 0) this.uploading.set(false);
        },
        error: (error: { message?: string }) => {
          remaining -= 1;
          this.pendingCount.set(remaining);
          if (remaining === 0) this.uploading.set(false);
          this.error.set(error.message ?? 'تعذر رفع الصورة.');
        },
      });
    }
    input.value = '';
  }

  move(index: number, marseilia: number): void {
    const ordered = [...this.items()];
    const target = index + marseilia;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    this.items.set(ordered);
    this.persistOrder(ordered);
  }

  private persistOrder(ordered: PropertyMediaItem[]): void {
    const propertyId = Number(this.id());
    this.busy.set(true);
    this.api.reorderMedia(propertyId, ordered.map((m) => m.id)).subscribe({
      next: (items) => {
        this.items.set(items);
        this.busy.set(false);
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.error.set(error.message ?? 'تعذر حفظ الترتيب.');
        this.load(propertyId);
      },
    });
  }

  remove(media: PropertyMediaItem): void {
    if (!confirm('تحذف الصورة دي نهائياً؟')) return;
    const propertyId = Number(this.id());
    this.busy.set(true);
    this.api.deleteMedia(propertyId, media.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.load(propertyId);
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.error.set(error.message ?? 'تعذر حذف الصورة.');
      },
    });
  }

  saveAlt(media: PropertyMediaItem, event: Event): void {
    const alt = (event.target as HTMLInputElement).value;
    this.api.setMediaAlt(Number(this.id()), media.id, alt || null).subscribe({
      next: (items) => this.items.set(items),
      error: (error: { message?: string }) => this.error.set(error.message ?? 'تعذر حفظ الوصف.'),
    });
  }
}
