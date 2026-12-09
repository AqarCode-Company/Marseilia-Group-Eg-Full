import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ProblemDetails } from '@marseilia/models';

const FALLBACK: Record<number, string> = {
  0: 'تعذر الاتصال بالسيرفر. جرّب تاني بعد لحظة.',
  400: 'البيانات المرسلة غير صحيحة.',
  401: 'الجلسة انتهت. سجّل الدخول من جديد.',
  403: 'مالكش صلاحية للحركة دي.',
  404: 'الصفحة أو العقار مش موجود.',
  409: 'حصل تعارض مع تعديل تاني. حدّث الصفحة.',
  422: 'فيه حقول محتاجة تصحيح.',
  429: 'محاولات كتير في وقت قصير. استنى دقيقة.',
  500: 'حصل خطأ عندنا. جرّب تاني، ولو تكرر ابعتلنا رقم التتبع.',
};

export function mapHttpError(error: HttpErrorResponse): ApiError {
  const problem = (error.error ?? null) as ProblemDetails | null;
  const status = error.status ?? 0;
  const detail = problem?.detail ?? problem?.title ?? FALLBACK[status] ?? 'حصل خطأ غير متوقع.';
  return new ApiError(
    status,
    detail,
    problem?.traceId ?? error.headers?.get('x-request-id') ?? null,
    problem?.errors ?? {},
    problem,
  );
}
