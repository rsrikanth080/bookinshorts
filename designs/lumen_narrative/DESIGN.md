# Design System Document: The Editorial Minimalist

## 1. Overview & Creative North Star
**Creative North Star: "The Digital Curator"**

This design system moves beyond the utility of a standard e-reader to create a high-end, editorial environment. The objective is to treat digital content with the same reverence as a limited-edition art book. We achieve this through "The Digital Curator" philosophy: every element must feel intentional, positioned with generous breathing room, and stripped of unnecessary "UI noise" like heavy borders or aggressive shadows.

By utilizing asymmetric layouts—such as shifting a headline slightly off-center or using varied card heights—we break the rigid, "templated" look of mobile apps. We prioritize content density only where necessary, allowing the "off-white" space to act as a premium frame for the user's reading experience.

---

## 2. Colors: Tonal Depth & The "No-Line" Rule
The palette is rooted in a sophisticated interplay of `surface` tones. We do not use color to decorate; we use it to direct focus.

### The "No-Line" Rule
**Explicit Instruction:** 1px solid borders are strictly prohibited for sectioning. Boundaries must be defined solely through background color shifts.
*   **Implementation:** Place a `surface_container_lowest` card atop a `surface_container_low` background. The shift in hex value provides all the definition the eye needs.

### Surface Hierarchy & Nesting
Treat the UI as physical layers of fine paper.
*   **Base Layer:** `surface` (#f8f9fa)
*   **Sectional Layer:** `surface_container_low` (#f3f4f5) for grouping content.
*   **Interactive Layer:** `surface_container_lowest` (#ffffff) for primary cards and input areas.
*   **High-Impact Layer:** `surface_container_high` (#e7e8e9) for secondary utility bars or "sunken" metadata fields.

### The "Glass & Gradient" Rule
For elements that exist "above" the content (like the Bottom Navigation or Floating Action Buttons), use a glassmorphism effect:
*   **Background:** `surface` at 80% opacity.
*   **Backdrop Blur:** 12px–20px.
*   **Signature Texture:** Use a subtle linear gradient on the Primary FAB (from `primary` #004d64 to `primary_container` #006684) at a 135° angle to add a "jewel-like" depth to the interface.

---

### 3. Typography: The Editorial Voice
We use a dual-typeface system to balance authority with readability.

*   **Display & Headlines (Manrope):** Use `display-lg` and `headline-md` to create a bold, editorial rhythm. Manrope’s geometric but open curves provide a modern "curated" feel.
*   **Body & Labels (Inter):** Inter is used for all functional text. `body-lg` (1rem) is the standard for reading summaries.
*   **Visual Hierarchy:** Use `on_surface_variant` (#3f484d) for secondary metadata to ensure it recedes, allowing the `on_surface` (#191c1d) headlines to lead the eye.

---

## 4. Elevation & Depth: Tonal Layering
Traditional material shadows are too heavy for a minimalist reading app. We use **Ambient Shadows** and **Tonal Stacking**.

*   **The Layering Principle:** Instead of a shadow, elevate a book summary card by placing a `#ffffff` (`surface_container_lowest`) card on a `#f3f4f5` (`surface_container_low`) background.
*   **Ambient Shadows:** If an element must float (e.g., a "Current Read" FAB), use:
    *   **Blur:** 24px
    *   **Spread:** -4px
    *   **Color:** `on_surface` (#191c1d) at 6% opacity.
*   **The "Ghost Border" Fallback:** For accessibility in high-glare environments, use a 1px border of `outline_variant` (#bfc8cd) at **15% opacity**. It should be felt, not seen.

---

## 5. Components

### Cards & Content Lists
*   **Rule:** Forbid divider lines. Use `xl` (1.5rem/24px) vertical spacing between items.
*   **Styling:** Use `xl` (1.5rem) corner radius. Cards should utilize `surface_container_lowest` to pop against the `surface` background.
*   **Asymmetry:** In "Discover" feeds, alternate between full-width cards and two-column staggered cards to maintain visual interest.

### Buttons & FABs
*   **Primary Button:** `primary` (#004d64) background with `on_primary` (#ffffff) text. Radius: `full`.
*   **Floating Action Button (FAB):** Use the `xl` (1.5rem) radius for a "squircle" look rather than a perfect circle. Apply the signature gradient mentioned in Section 2.
*   **Secondary/Tertiary:** Use `secondary_container` (#cbe7f6) with `on_secondary_container` (#4e6875). No border.

### Bottom Navigation
*   **Container:** `surface` with a 90% opacity and 16px backdrop blur.
*   **Indicator:** An active state is indicated by a pill-shaped background using `secondary_fixed` (#cbe7f6) behind the icon.

### Input Fields
*   **Style:** Minimalist underline or soft-filled container using `surface_container_high`. 
*   **Focus State:** The label should transition to `primary` (#004d64) and the container should subtly brighten to `surface_container_lowest`.

---

## 6. Do’s and Don’ts

### Do
*   **Do** use extreme whitespace. If a screen feels "full," remove an element or increase padding.
*   **Do** use `xl` (24px) and `lg` (16px) corner radii for a friendly, premium feel.
*   **Do** use Manrope for large numbers (e.g., "15 min read") to give them a stylistic "look."

### Don’t
*   **Don’t** use pure black (#000000). Use `on_surface` (#191c1d) to maintain the "muted neutral" aesthetic.
*   **Don’t** use standard 1px dividers. If you need to separate content, use a 4px height block of `surface_container_low`.
*   **Don’t** crowd the text. Set line-height for `body-lg` to 1.6 for maximum reading comfort.