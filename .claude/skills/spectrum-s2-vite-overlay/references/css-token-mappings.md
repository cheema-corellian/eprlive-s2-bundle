# CSS to S2 Token Mappings

Quick reference for converting common CSS values to S2 style macro tokens.

## Common Conversions

| CSS | S2 Token |
|-----|----------|
| `height: 100vh` | `height: "screen"` |
| `width: 100%` | `width: "full"` |
| `padding: 16px` | `padding: 16` |
| `gap: 24px` | `gap: 24` |
| `color: #666` | `color: "gray-700"` |
| `color: #333` | `color: "gray-800"` |
| `background: white` | `backgroundColor: "gray-25"` |
| `background: #f5f5f5` | `backgroundColor: "gray-100"` |
| `border-radius: 8px` | `borderRadius: "lg"` |
| `font-weight: 600` | `fontWeight: "bold"` |
| `font-size: 1.75rem` (heading) | `font: "heading-2xl"` |
| `font-size: 0.875rem` (body) | `font: "body-sm"` |

## StatusLight Variant Mapping

```tsx
const getStatusVariant = (status: string) => {
  const map: Record<string, "neutral" | "positive" | "negative" | "notice" | "informative"> = {
    draft: "neutral",
    pending: "notice",
    warning: "notice",
    active: "informative",
    processing: "informative",
    error: "negative",
    failed: "negative",
    success: "positive",
    complete: "positive",
    cancelled: "neutral",
  };
  return map[status.toLowerCase()] || "neutral";
};
```
