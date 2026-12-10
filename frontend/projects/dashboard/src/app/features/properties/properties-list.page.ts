import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService, SiteApiService } from '@marseilia/data-access';
import {
  AdminPropertyListItem,
  LISTING_TYPE_LABELS,
  PagedResult,
  PROPERTY_STATUS_LABELS,
} from '@marseilia/models';
import { formatDate, formatNumber, formatPrice, formatPriceShort } from '@marseilia/util';
import { NoticeComponent, PageHeaderComponent, PageHeaderNoteDirective, PaginationComponent, SearchFieldComponent, SelectFieldComponent } from '@marseilia/ui';
import { AuthStore } from '../../core/auth.store';

/**
 * The properties table: the screen the office actually lives in.
 *
 * Every row can be edited, given photos, published, withdrawn and archived from here.
 * The two actions that change what the public sees (publish, withdraw) are gated on
 * properties.publish, because the API refuses them without it and a button that always
 * fails is worse than no button.
 */
@Component({
  selector: 'marseilia-properties-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, PageHeaderNoteDirective, NoticeComponent, SelectFieldComponent, SearchFieldComponent, PaginationComponent],
  templateUrl: './properties-list.page.html',
})
export class PropertiesListPage {
  private readonly api = inject(AdminApiService);
  private readonly site = inject(SiteApiService);
  private readonly store = inject(AuthStore);
  /** Code to Arabic label, from the same reference data the public site uses. */
  private readonly typeNames = signal<Record<string, string>>({});

  readonly page = signal<PagedResult<AdminPropertyListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);

  readonly query = signal('');
  readonly status = signal('');
  readonly listingType = signal('');
  readonly sort = signal('updated');
  private currentPage = 1;

  readonly items = computed(() => this.page()?.items ?? []);
  readonly hasFilters = computed(() => !!this.query() || !!this.status() || !!this.listingType());
  readonly canWrite = computed(() => this.store.can('properties.write'));
  readonly canPublish = computed(() => this.store.can('properties.publish'));

  readonly statusOptions = Object.entries(PROPERTY_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  readonly listingOptions = Object.entries(LISTING_TYPE_LABELS).map(([value, label]) => ({
    value,
    label,
  }));
  readonly sortOptions = [
    { value: 'updated', label: 'آخر تعديل' },
    { value: 'newest', label: 'الأحدث' },
    { value: 'price_desc', label: 'السعر من الأعلى' },
    { value: 'price_asc', label: 'السعر من الأقل' },
    { value: 'reference', label: 'الكود المرجعي' },
  ];
  readonly skeleton = [1, 2, 3, 4, 5];

  readonly n = (value: number) => formatNumber(value);
  readonly updated = (value: string) => formatDate(value);
  readonly price = (item: AdminPropertyListItem) =>
    formatPrice(item.price, 'EGP', item.priceOnRequest);
  readonly statusLabel = (code: string) => PROPERTY_STATUS_LABELS[code] ?? 'حالة غير معروفة';
  readonly listingLabel = (code: string) => LISTING_TYPE_LABELS[code] ?? 'نوع غير معروف';
  readonly typeLabel = (code: string) => this.typeNames()[code] ?? code.replace(/_/g, ' ');
  readonly media = (count: number) => (count === 0 ? '—' : formatNumber(count));
  readonly priceShort = (item: AdminPropertyListItem) =>
    formatPriceShort(item.priceOnRequest ? null : item.price);

  readonly statusClass = (code: string) => {
    switch (code) {
      case 'available':
        return 'bg-success-50 text-success-600';
      case 'reserved':
        return 'bg-warning-50 text-warning-700';
      case 'sold':
      case 'rented':
        return 'bg-brand-tint text-ink-900';
      case 'withdrawn':
        return 'bg-danger-50 text-danger-700';
      default:
        return 'bg-ink-100 text-ink-700';
    }
  };

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();

    // A property type is a database row, not an enum in the client: ask for the labels
    // instead of hard-coding a list that drifts the first time the office adds a type.
    this.site.referenceData().subscribe({
      next: (data) =>
        this.typeNames.set(
          Object.fromEntries(data.propertyTypes.map((type) => [type.code, type.labelAr])),
        ),
      error: () => this.typeNames.set({}),
    });
  }

  onQuery(value: string): void {
    this.query.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.load();
    }, 300);
  }

  onStatus(value: string): void {
    this.status.set(value);
    this.currentPage = 1;
    this.load();
  }

  onListingType(value: string): void {
    this.listingType.set(value);
    this.currentPage = 1;
    this.load();
  }

  onSort(value: string): void {
    this.sort.set(value);
    this.currentPage = 1;
    this.load();
  }

  goTo(page: number): void {
    this.currentPage = page;
    this.load();
  }

  clearFilters(): void {
    this.query.set('');
    this.status.set('');
    this.listingType.set('');
    this.currentPage = 1;
    this.load();
  }

  publish(item: AdminPropertyListItem): void {
    if (!confirm(`ننشر "${item.titleAr}" على الموقع؟`)) return;
    this.run(
      item.id,
      () => this.api.changePropertyStatus(item.id, { status: 'available', note: 'نشر من اللوحة' }),
      'العقار اتنشر على الموقع.',
    );
  }

  withdraw(item: AdminPropertyListItem): void {
    if (!confirm(`نسحب "${item.titleAr}" من الموقع؟ هيفضل في اللوحة بكل بياناته.`)) return;
    this.run(
      item.id,
      () => this.api.changePropertyStatus(item.id, { status: 'withdrawn', note: 'سحب من اللوحة' }),
      'العقار اتسحب من الموقع.',
    );
  }

  archive(item: AdminPropertyListItem): void {
    if (
      !confirm(
        `نأرشف "${item.titleAr}"؟ هيختفي من اللوحة والموقع، وتاريخه بيفضل محفوظ في الداتابيز.`,
      )
    ) {
      return;
    }
    this.run(item.id, () => this.api.archiveProperty(item.id), 'العقار اتأرشف.');
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api
      .listProperties({
        q: this.query() || null,
        status: this.status() || null,
        listingType: this.listingType() || null,
        sort: this.sort(),
        page: this.currentPage,
        pageSize: 25,
      })
      .subscribe({
        next: (page) => {
          this.page.set(page);
          this.loading.set(false);
        },
        error: (error: { message?: string }) => {
          this.loading.set(false);
          this.error.set(error.message ?? 'تعذر تحميل العقارات.');
        },
      });
  }

  private run(
    id: number,
    work: () => {
      subscribe: (handlers: { next: () => void; error: (e: { message?: string }) => void }) => void;
    },
    success: string,
  ): void {
    this.busyId.set(id);
    this.error.set(null);
    this.notice.set(null);
    work().subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(success);
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busyId.set(null);
        this.error.set(error.message ?? 'الإجراء ما تمّش. جرّب تاني.');
      },
    });
  }
}
