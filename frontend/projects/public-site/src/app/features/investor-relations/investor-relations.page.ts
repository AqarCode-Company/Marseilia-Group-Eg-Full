import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { IconComponent } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-investor-relations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, PublicPageHeaderComponent],
  templateUrl: './investor-relations.page.html',
})
export class InvestorRelationsPage {
  readonly i18n = inject(I18nService);
  private readonly seo = inject(SeoService);

  readonly metrics = [
    { label: 'الإدراج في البورصة المصرية', value: 'أغسطس ٢٠١١' },
    { label: 'رأس المال المُصرَّح به', value: '٥٠٠ مليون جنيه مصري' },
    { label: 'رأس المال المُصدَر والمدفوع', value: '١٠٣.٨ مليون جنيه مصري' },
  ] as const;

  readonly leadership = [
    { role: 'مراقب الحسابات', name: 'أ. طارق عبد الوكيل أحمد' },
    { role: 'إدارة علاقات المستثمرين', name: 'أ. هاني محمد بشير' },
  ] as const;

  readonly reports = [
    { year: '2024', title: 'علاقات المستثمرين ٢٠٢٤' },
    { year: '2025', title: 'علاقات المستثمرين ٢٠٢٥' },
    { year: '2026', title: 'علاقات المستثمرين ٢٠٢٦' },
  ] as const;

  constructor() {
    this.seo.set({
      title: this.i18n.t('علاقات المستثمرين'),
      description: this.i18n.t(
        'تحتل شركة مرسيليا مكانة قيادية مرموقة في الاستثمار والتطوير العقاري، وتواصل تقديم الحداثة والخبرة والتميّز لعملائها، انطلاقًا من رؤية عصرية ترى في البناء أساسًا للحياة.',
      ),
      canonicalPath: '/investor-relations',
    });
  }
}
