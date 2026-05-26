# Example Patterns

Real-world patterns from Adobe's official React Spectrum S2 Vite example project.

## Lazy Loading with React.lazy

Code-split S2 components to reduce initial bundle size:

```tsx
import React, { useState } from "react";
import { ActionButton, Provider } from "@react-spectrum/s2";

const Lazy = React.lazy(() => import('./Lazy'));

function App() {
  let [isLazyLoaded, setLazyLoaded] = useState(false);
  return (
    <Provider elementType="main">
      {/* ... always-loaded components ... */}

      {!isLazyLoaded && (
        <ActionButton onPress={() => setLazyLoaded(true)}>
          Load more
        </ActionButton>
      )}
      {isLazyLoaded && (
        <React.Suspense fallback={<>Loading</>}>
          <Lazy />
        </React.Suspense>
      )}
    </Provider>
  );
}
```

The lazy-loaded module exports a default component that imports its own S2 components. This lets infrequently-used components (color pickers, date pickers, dialogs, etc.) load on demand.

## CardView with useAsyncList and SkeletonCollection

Paginated API loading with skeleton loading states:

```tsx
import {
  Card, CardPreview, CardView, Collection, Content,
  Image, SkeletonCollection, Text
} from '@react-spectrum/s2';
import { useAsyncList } from 'react-stately';
import { style } from "@react-spectrum/s2/style" with { type: "macro" };

const cardViewStyles = style({
  width: 'full',
  maxWidth: '[800px]',
  height: '[800px]',
  margin: 32
});

function PhotoCard({ item, layout }) {
  return (
    <Card id={item.id} textValue={item.description}>
      {({ size }) => (
        <>
          <CardPreview>
            <Image
              src={item.urls.regular}
              styles={style({ width: 'full', pointerEvents: 'none' })}
              UNSAFE_style={{
                aspectRatio: layout === 'waterfall'
                  ? `${item.width} / ${item.height}`
                  : '4/3',
                objectFit: layout === 'waterfall' ? 'contain' : 'cover'
              }}
            />
          </CardPreview>
          <Content>
            <Text slot="title">{item.description}</Text>
          </Content>
        </>
      )}
    </Card>
  );
}

export function CardViewExample(props) {
  let list = useAsyncList({
    async load({ signal, cursor, items }) {
      let page = cursor || 1;
      let res = await fetch(`/api/photos?page=${page}`, { signal });
      let nextItems = await res.json();
      // Filter duplicates which might be returned by the API
      let existingKeys = new Set(items.map(i => i.id));
      nextItems = nextItems.filter(i => !existingKeys.has(i.id));
      return { items: nextItems, cursor: nextItems.length ? page + 1 : null };
    }
  });

  return (
    <CardView
      aria-label="Photos"
      loadingState={list.loadingState}
      onLoadMore={list.loadMore}
      styles={cardViewStyles}
    >
      <Collection items={list.items} dependencies={[props.layout]}>
        {item => <PhotoCard item={item} layout={props.layout} />}
      </Collection>
      {(list.loadingState === 'loading' || list.loadingState === 'loadingMore') && (
        <SkeletonCollection>
          {() => (
            <PhotoCard
              item={{
                id: Math.random(),
                urls: { regular: '' },
                description: 'Loading placeholder text...',
                width: 400,
                height: 300
              }}
              layout={props.layout}
            />
          )}
        </SkeletonCollection>
      )}
    </CardView>
  );
}
```

Key patterns:
- `useAsyncList` handles pagination, cursor tracking, and loading state
- `Collection` with `dependencies` prop re-renders cards when layout changes
- `SkeletonCollection` renders skeleton placeholders during loading — reuses the same card component with placeholder data
- `onLoadMore` triggers infinite scroll loading

## UNSAFE_style for Truly Dynamic Values

When a value must be computed at runtime (e.g., aspect ratios from API data), use `UNSAFE_style`:

```tsx
<Image
  styles={style({ width: 'full', pointerEvents: 'none' })}
  UNSAFE_style={{
    aspectRatio: `${item.width} / ${item.height}`,
    objectFit: 'contain'
  }}
/>
```

Use `UNSAFE_style` sparingly — only for values that genuinely cannot be known at build time. Prefer static `style()` macro variants for everything else.

## Provider as elementType

Use `Provider elementType` to render semantic HTML:

```tsx
<Provider elementType="main">
  {/* App content renders inside a <main> element */}
</Provider>
```

This avoids an extra wrapper div and improves accessibility.

## Section Component Pattern

A reusable layout component using the style macro:

```tsx
import { style } from "@react-spectrum/s2/style" with { type: "macro" };

export default function Section({ title, children }) {
  return (
    <section className={style({ marginY: 8 })}>
      <h2
        id={title.toLowerCase()}
        className={style({ textAlign: "center", font: "heading-lg" })}
      >
        {title}
      </h2>
      <div
        className={style({
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
        })}
      >
        {children}
      </div>
    </section>
  );
}
```

This pattern demonstrates:
- `style()` on native elements via `className` — unrestricted property set.
- Page-level headings are native `<h1>`–`<h6>` + `font` token (which sets `color` per element). Reserve S2 `<Heading>` for composition-slot contexts (`InlineAlert`, `IllustratedMessage`, `Card`, `Dialog`, etc.) where the parent provides the slot wiring — see `references/theming-setup.md`.

## CollectionCardPreview

For card grids showing preview images from a collection:

```tsx
import { Card, CardView, Collection, CollectionCardPreview, Content, Image, Text } from '@react-spectrum/s2';

function TopicCard({ topic }) {
  return (
    <Card href={topic.url} target="_blank" textValue={topic.title}>
      <CollectionCardPreview>
        {topic.photos.slice(0, 4).map(photo => (
          <Image key={photo.id} alt="" src={photo.url} />
        ))}
      </CollectionCardPreview>
      <Content>
        <Text slot="title">{topic.title}</Text>
        <Text slot="description">{topic.count} items</Text>
      </Content>
    </Card>
  );
}
```

`CollectionCardPreview` automatically arranges up to 4 preview images in a grid layout within the card.
