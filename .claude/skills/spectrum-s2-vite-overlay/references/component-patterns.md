# Component Patterns

Common patterns and gotchas when working with React Spectrum S2 components.

## Dialog Render Prop Pattern

S2 Dialogs use a render prop to provide the `close` function:

```tsx
// WRONG - old custom modal pattern
{showModal && (
  <div className="modal-overlay">
    <div className="modal-content">...</div>
  </div>
)}

// CORRECT - S2 Dialog pattern
<DialogTrigger>
  <Button>Open</Button>
  <Dialog>
    {({ close }) => (
      <>
        <Heading slot="title">Title</Heading>
        <Content>Body content</Content>
        <ButtonGroup>
          <Button variant="secondary" onPress={close}>Cancel</Button>
          <Button variant="accent" onPress={() => { handleSubmit(); close(); }}>
            Confirm
          </Button>
        </ButtonGroup>
      </>
    )}
  </Dialog>
</DialogTrigger>

// For programmatic dialogs (e.g., from state):
const [dialogType, setDialogType] = useState<string | null>(null);

<DialogContainer onDismiss={() => setDialogType(null)}>
  {dialogType === "delete" && (
    <Dialog>
      {({ close }) => (
        <>
          <Heading slot="title">Confirm Delete</Heading>
          <Content>Are you sure?</Content>
          <ButtonGroup>
            <Button variant="secondary" onPress={close}>Cancel</Button>
            <Button variant="negative" onPress={() => { handleDelete(); close(); }}>
              Delete
            </Button>
          </ButtonGroup>
        </>
      )}
    </Dialog>
  )}
</DialogContainer>
```

## TableView Migration from Raw Tables

When replacing raw `<table>` elements with S2 `TableView`:

```tsx
// BEFORE - raw table
<table>
  <thead>
    <tr><th>Name</th><th>Status</th></tr>
  </thead>
  <tbody>
    {items.map(item => (
      <tr key={item.id}>
        <td>{item.name}</td>
        <td>{item.status}</td>
      </tr>
    ))}
  </tbody>
</table>

// AFTER - S2 TableView
<TableView
  aria-label="Items table"
  onAction={(key) => handleRowClick(key)}
>
  <TableHeader>
    <Column isRowHeader>Name</Column>
    <Column>Status</Column>
  </TableHeader>
  <TableBody items={items}>
    {(item) => (
      <Row id={item.id}>
        <Cell>{item.name}</Cell>
        <Cell>
          <StatusLight variant={getStatusVariant(item.status)}>
            {item.status}
          </StatusLight>
        </Cell>
      </Row>
    )}
  </TableBody>
</TableView>
```

Key requirements:
- Each `Row` needs a unique `id` prop (usually from data)
- First column should have `isRowHeader` for accessibility
- Use `onAction` for row clicks instead of onClick on tr
- `TableBody items={data}` with render function for dynamic content

## Full Viewport Height with React Router

When a component needs to fill the entire viewport height and is rendered inside React Router's `<Routes>`:

```tsx
// PROBLEMATIC - depends on parent flex chain
const containerStyles = style({
  height: "full",    // 100% - requires parent to have explicit height
  flex: 1,           // won't work if Routes breaks the chain
});

// RELIABLE - uses viewport units directly
const containerStyles = style({
  minHeight: "screen",  // 100vh - works regardless of parent
});
```

React Router's `<Routes>` and `<Route>` elements don't participate in flex layouts, so `flex: 1` and `height: "full"` may not expand to fill the viewport.

## Applying S2 Typography to Native Elements

If S2's `Heading` or `Text` components don't apply fonts correctly (e.g., fonts not loading, showing serif fallback), use native HTML elements with the style macro's `font` property:

```tsx
const headingStyles = style({
  font: "heading-xl",
  marginTop: 0,
  marginBottom: 8,
});

<h1 className={headingStyles}>Title</h1>
```

The `font` shorthand sets `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, and `color` together, ensuring consistent S2 typography even on native elements.

## UNSAFE_className Does Not Accept Style Macro Output

S2 components have `UNSAFE_className` prop, but it does NOT accept the output of the `style()` macro directly.

```tsx
// WRONG - TypeScript error: incompatible types for UNSAFE_className
const activeStyles = style({ backgroundColor: 'informative-200', padding: 12 });
<Link UNSAFE_className={activeStyles}>Link</Link>

// CORRECT - wrap in a styled div instead
const wrapperStyles = style({ backgroundColor: 'informative-200', padding: 12 });
<div className={wrapperStyles}>
  <Link href="/path" variant="secondary" isStandalone>
    Link Text
  </Link>
</div>
```

## S2 Has No TopNav or Nav Components

Unlike Spectrum v3, S2 does **not** include dedicated `TopNav`, `SideNav`, or `Nav` components.

For navigation UI, build custom layouts using:
- Standard HTML elements (`<header>`, `<nav>`, `<main>`, `<aside>`)
- S2 `Link` component with `isStandalone` for navigation items
- S2 `Picker` for dropdown navigation
- S2 `ActionMenu` or `Menu` for action menus
- Style macro for layout (flexbox recommended over grid)

Example sidebar navigation pattern:
```tsx
const sideNavStyles = style({
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: 'gray-50',
  borderRightWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  paddingY: 16,
  paddingX: 8,
});

<nav className={sideNavStyles} aria-label="Main navigation">
  <Link href="/" variant="secondary" isStandalone>Dashboard</Link>
  <Link href="/orders" variant="secondary" isStandalone>Orders</Link>
</nav>
```
