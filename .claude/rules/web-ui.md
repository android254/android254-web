---
paths: ["app/**/*.tsx", "app/**/*.css"]
---

# Web UI

## Components

- Reuse `app/ui` first: `Article`, `FactList`, `Button`, `ButtonLink`, `IconButton`, `BackLink`, `MeetupBadge`, `Avatar`, `Icon`, `IconTile`, `StatusBadge`, `InlineNote`, `Message`, `StepProgressHeader`, `OptionCards`, `Chips` and `Brand`.
- Figma's layer names match the app's Compose components. Use the same name for a new one, such as `TextField` or `OptionCard`.
- Give a form's submit `Button` `busy` while it sends, from `useNavigation`, so it can't be sent twice. A `reloadDocument` form uses `useSending` from `app/ui` instead.
- Anything pressed that waits shows it at once and ignores more presses. `ButtonLink` does this itself, and `NavigationProgress` in the shell covers every other link. Try new pages on a slowed connection.
- `ui` components take no `className`. A parent that needs to place one wraps it.
- A component takes only the values it needs.

## Styles

- Use tokens from `app/ui/tokens.css`. No hex values, and no new sizes where a token fits.
- Dark values belong in `tokens.css` with `light-dark()`. Components have no dark theme rules of their own.
- Styles sit beside the component as `<component>.module.css`.
- Use `min-height`, not `height`, on anything with text in it, so large text still fits.
- Turn off movement under `prefers-reduced-motion`.

## Accessibility

- Use the real element: `button`, `a`, `label`, `fieldset`, `table`, `nav`. Add ARIA only when no element fits.
- One `h1` per page, then `h2`, without skipping levels. Overlines are paragraphs.
- Every control has a visible `:focus-visible` style and a touch area of at least 48px.
- Colour is never the only sign of a state.
- Form fields have a `label`. `TextField` does this for text, and `OptionCards` and `Chips` for choices. An error uses `aria-invalid` and `aria-describedby`, and a failed submit moves focus to the first invalid field.
- Decorative images and icons are hidden from screen readers.

## Without JavaScript

- Everything a visitor came to read is in the first response.
- Forms use React Router's `Form` with an `action`, so they submit before scripts load.
