# @marseilia/util

Pure functions used by both applications. No Angular services, no state, no side effects.

## What belongs here

| Module | Responsibility |
| --- | --- |
| `format.ts` | Numbers, prices, areas, bedrooms, bathrooms and rent periods, in Arabic |
| `date.ts` | Arabic dates and times, the relative form ("اليوم", "بعد 5 يوم"), and a local-safe ISO date |
| `phone.ts` | Egyptian phone normalisation, formatting, the mobile and landline checks, and the WhatsApp URL |
| `validators.ts` | The Angular validators the forms share, plus the Arabic message for a validation error |

## Rules

- A function here takes values and returns a value. If it needs `inject`, it belongs in a service.
- Formatting that both the site and the dashboard print lives here, so a price cannot be
  formatted two ways. Templates still wrap a number in `<bdi class="numeric">`, because a currency
  suffix jumps sides in RTL without isolation.
- No hardcoded country data beyond what the product supports today. The phone helpers are
  Egyptian only.

## Usage

```ts
import { formatPrice, normalizeEgyptianPhone } from '@marseilia/util';

formatPrice(1_250_000);                    // "١٬٢٥٠٬٠٠٠ ج.م"
normalizeEgyptianPhone('0106 667 5512');   // "+201066675512"
```

## Tests

```bash
npx ng test util --watch=false
```

Every exported function has a spec beside it, including the edge cases: an empty value, an
unparseable value, and the calendar day a date field must not shift.
