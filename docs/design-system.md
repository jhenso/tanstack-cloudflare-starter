# Design system

Colours are tokens in `src/styles.css` (`:root` for light, `.dark` for dark), exposed as Tailwind utilities (`bg-primary`, `text-muted-foreground`). Components use the utilities, never raw colours, so a new look is a change to the tokens only.

Every component in `src/components/` has a `*.stories.tsx` beside it covering its variants and states, and its first line links its section here. `pnpm storybook` shows them; CI checks every story with axe in light and dark (D-20261129-storybook-a11y-fails).

## Button

`#/components/ui/button`. Variants: primary (the one main action in a view), secondary, danger (destroys something). Sizes: md, sm. Disabled buttons stay visible.

## Text field

`#/components/ui/text-field`. Always has a visible label. An error shows under the field in the danger colour and is tied to it with `aria-describedby`, so screen readers read it with the field.
