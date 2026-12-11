import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { IconComponent } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-governance',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, PublicPageHeaderComponent],
  templateUrl: './governance.page.html',
})
export class GovernancePage {
  readonly i18n = inject(I18nService);
  private readonly seo = inject(SeoService);

  readonly pillars = [
    {
      title: 'الشفافية والإفصاح الدوري',
      body: 'تُراجع الحسابات وتُعتمد الإفصاحات الدورية وفق المعايير المحاسبية المصرية وقواعد البورصة المصرية.',
    },
    {
      title: 'ميثاق مجلس الإدارة ولجان المراجعة',
      body: 'رقابة مؤسسية مستقلة تدعم كفاءة القرارات الاستثمارية وحماية مصالح المساهمين.',
    },
    {
      title: 'الاستدامة وإدارة المخاطر',
      body: 'تطبيق سياسات إدارة المخاطر والامتثال لضمان نمو متوازن ومستدام عبر مشروعات المجموعة.',
    },
  ] as const;

  readonly reports = [
    { year: '2024', title: 'الحوكمة ٢٠٢٤' },
    { year: '2025', title: 'الحوكمة ٢٠٢٥' },
    { year: '2026', title: 'الحوكمة ٢٠٢٦' },
  ] as const;

  constructor() {
    this.seo.set({
      title: this.i18n.t('الحوكمة'),
      description: this.i18n.t(
        'تلتزم مجموعة مرسيليا بأعلى معايير الشفافية والإفصاح والحوكمة الرشيدة، وفقًا لقواعد القيد بالبورصة المصرية والهيئة العامة للرقابة المالية، بما يضمن حقوق المساهمين واستدامة الأداء المؤسسي.',
      ),
      canonicalPath: '/governance',
    });
  }
}
