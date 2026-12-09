import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SettingsApiService, SettingRow } from '@marseilia/data-access';

/**
 * The one settings screen that is wired end to end, because the identity flags decide
 * whether the public site may publish the phone number at all.
 */
@Component({
  selector: 'marseilia-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">الإعدادات</h1>
          <p class="text-sm text-ink-600">كل قيمة ليها حالة تحقق، والقيم غير المؤكدة مش بتتنشر.</p>
        </div>
        <nav class="flex flex-wrap gap-2 text-sm">
          <a routerLink="/settings/users" class="btn-secondary">المستخدمين</a>
          <a routerLink="/settings/roles" class="btn-secondary">الأدوار</a>
          <a routerLink="/settings/content" class="btn-secondary">المحتوى</a>
          <a routerLink="/settings/locations" class="btn-secondary">المناطق</a>
          <a routerLink="/settings/audit" class="btn-secondary">سجل التغييرات</a>
        </nav>
      </header>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card overflow-x-auto">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">المفتاح</th>
              <th scope="col">القيمة</th>
              <th scope="col">الحالة</th>
              <th scope="col">عام</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.settingKey) {
              <tr>
                <td class="font-mono text-xs" dir="ltr">{{ row.settingKey }}</td>
                <td>{{ row.valueText ?? '—' }}</td>
                <td>
                  <span class="badge" [class]="row.verificationStatus === 'Confirmed' ? 'bg-success-50 text-success-600' : 'bg-warning-50 text-warning-700'">
                    {{ row.verificationStatus }}
                  </span>
                </td>
                <td>{{ row.isPublic ? 'نعم' : 'لا' }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="py-8 text-center text-sm text-ink-500">
                  {{ loading() ? 'بنجيب الإعدادات...' : 'مفيش إعدادات معروضة.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class SettingsPage {
  private readonly api = inject(SettingsApiService);
  readonly rows = signal<SettingRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.api.list().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الإعدادات.');
      },
    });
  }
}
