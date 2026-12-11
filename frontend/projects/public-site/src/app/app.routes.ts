import { Routes } from '@angular/router';
import { propertyResolver } from './shared/property.resolver';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.page').then((m) => m.HomePage),
    title: 'عقارات للبيع والإيجار',
    data: { description: 'شقق وفيلات ومحلات للبيع والإيجار، بمعاينة وكود مرجعي لكل عقار.' },
  },
  {
    path: 'properties',
    loadComponent: () => import('./features/properties/properties.page').then((m) => m.PropertiesPage),
    title: 'العقارات المتاحة',
    data: { description: 'ابحث في العقارات المتاحة بالسعر والمساحة وعدد الغرف.' },
  },
  {
    path: 'property/:slug',
    loadComponent: () =>
      import('./features/property-detail/property-detail.page').then((m) => m.PropertyDetailPage),
    resolve: { property: propertyResolver },
  },
  {
    path: 'projects',
    loadChildren: () => import('./features/projects/projects.routes').then((m) => m.PROJECT_ROUTES),
  },
  {
    path: 'achievements',
    loadComponent: () =>
      import('./features/achievements/achievements.page').then((m) => m.AchievementsPage),
    title: 'إنجازاتنا',
  },
  {
    path: 'news',
    loadChildren: () => import('./features/news/news.routes').then((m) => m.NEWS_ROUTES),
  },
  {
    path: 'group',
    loadComponent: () => import('./features/group/group.page').then((m) => m.GroupPage),
    title: 'مرسيليا جروب',
    data: { description: 'مشروعات وشركات وفروع مرسيليا جروب كما هي منشورة.' },
  },
  {
    path: 'investor-relations',
    loadComponent: () =>
      import('./features/investor-relations/investor-relations.page').then((m) => m.InvestorRelationsPage),
    title: 'علاقات المستثمرين',
    data: { description: 'إفصاحات وتقارير علاقات المستثمرين لمجموعة مرسيليا.' },
  },
  {
    path: 'governance',
    loadComponent: () => import('./features/governance/governance.page').then((m) => m.GovernancePage),
    title: 'الحوكمة',
    data: { description: 'إطار الحوكمة الرشيدة وتقارير الحوكمة لمجموعة مرسيليا.' },
  },
  {
    path: 'services',
    loadComponent: () => import('./features/services/services.page').then((m) => m.ServicesPage),
    title: 'خدماتنا',
    data: { description: 'بيع، شراء، تأجير، وإدارة أملاك.' },
  },
  {
    path: 'sell-or-rent',
    loadComponent: () => import('./features/sell-or-rent/sell-or-rent.page').then((m) => m.SellOrRentPage),
    title: 'اعرض عقارك للبيع أو الإيجار',
    data: { description: 'ابعت بيانات عقارك وهنرجعلك بمكالمة، بدون رسوم على العرض.' },
  },
  {
    path: 'request-property',
    loadComponent: () =>
      import('./features/request-property/request-property.page').then((m) => m.RequestPropertyPage),
    title: 'اطلب عقار',
    data: { description: 'قوللنا بتدور على إيه وهنبعتلك المناسب أول ما ينزل.' },
  },
  {
    path: 'about',
    loadComponent: () => import('./features/about/about.page').then((m) => m.AboutPage),
    title: 'عن مرسيليا',
    data: { description: 'مكتب عقاري، شغل بالكود المرجعي والشفافية في السعر.' },
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/contact/contact.page').then((m) => m.ContactPage),
    title: 'تواصل معنا',
    data: { description: 'عنوان المكتب، الموبايل، ومواعيد العمل.' },
  },
  {
    path: 'privacy',
    loadComponent: () => import('./features/privacy/privacy.page').then((m) => m.PrivacyPage),
    title: 'سياسة الخصوصية',
  },
  {
    path: 'terms',
    loadComponent: () => import('./features/terms/terms.page').then((m) => m.TermsPage),
    title: 'الشروط والأحكام',
  },
  {
    path: '**',
    loadComponent: () => import('./core/not-found.page').then((m) => m.NotFoundPage),
    title: 'الصفحة مش موجودة',
  },
];
