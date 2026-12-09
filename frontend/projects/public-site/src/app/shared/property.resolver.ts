import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { PropertyDetail } from '@marseilia/models';

/** A missing or withdrawn listing is a 404 page, not an empty template. */
export const propertyResolver: ResolveFn<PropertyDetail | null> = (route: ActivatedRouteSnapshot) => {
  const api = inject(PropertiesApiService);
  const router = inject(Router);
  const slug = route.paramMap.get('slug');
  if (!slug) {
    void router.navigate(['/properties']);
    return of(null);
  }
  return api.bySlugOrReference(slug).pipe(
    catchError(() => {
      void router.navigate(['/not-found']);
      return of(null);
    }),
  );
};
