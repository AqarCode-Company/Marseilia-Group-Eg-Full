import { HttpParams } from '@angular/common/http';

/** Array-aware, null-skipping query builder. `?propertyTypes=a&propertyTypes=b`. */
export function toHttpParams(source: Record<string, unknown>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(source)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === null || item === undefined || item === '') continue;
        params = params.append(key, String(item));
      }
      continue;
    }
    params = params.set(key, String(value));
  }
  return params;
}
