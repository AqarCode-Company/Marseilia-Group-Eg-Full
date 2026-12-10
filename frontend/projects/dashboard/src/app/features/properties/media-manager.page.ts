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
  templateUrl: './media-manager.page.html',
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
