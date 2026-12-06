\---

version: alpha

name: Crazy Games Dark

description: A playful dark gaming platform with neon accents, rounded controls, and bold promotional hierarchy.

colors:

&#x20; primary: "#7361ff"

&#x20; primary-contrast: "#FBFBFF"

&#x20; secondary: "#918EFF"

&#x20; tertiary: "#C7FF4D"

&#x20; neutral: "#0F1117"

&#x20; surface: "#171A22"

&#x20; surface-raised: "#20232D"

&#x20; on-surface: "#FFFFFF"

&#x20; on-surface-muted: "#B4BAC7"

&#x20; border: "#374151"

&#x20; overlay: "#000000CC"

&#x20; error: "#FF5A6A"

typography:

&#x20; headline-display:

&#x20;   fontFamily: "Artex SemiExtended"

&#x20;   fontSize: "24px"

&#x20;   fontWeight: 700

&#x20;   lineHeight: "31px"

&#x20;   letterSpacing: "0px"

&#x20; headline-lg:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "21px"

&#x20;   fontWeight: 700

&#x20;   lineHeight: "28px"

&#x20;   letterSpacing: "0px"

&#x20; headline-md:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "18px"

&#x20;   fontWeight: 600

&#x20;   lineHeight: "22px"

&#x20;   letterSpacing: "0px"

&#x20; headline-sm:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "16px"

&#x20;   fontWeight: 600

&#x20;   lineHeight: "19px"

&#x20;   letterSpacing: "0px"

&#x20; body-lg:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "16px"

&#x20;   fontWeight: 400

&#x20;   lineHeight: "24px"

&#x20;   letterSpacing: "0px"

&#x20; body-md:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "14px"

&#x20;   fontWeight: 400

&#x20;   lineHeight: "20px"

&#x20;   letterSpacing: "0px"

&#x20; body-sm:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "12px"

&#x20;   fontWeight: 400

&#x20;   lineHeight: "16px"

&#x20;   letterSpacing: "0px"

&#x20; label-lg:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "14px"

&#x20;   fontWeight: 700

&#x20;   lineHeight: "20px"

&#x20;   letterSpacing: "0px"

&#x20; label-md:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "14px"

&#x20;   fontWeight: 400

&#x20;   lineHeight: "20px"

&#x20;   letterSpacing: "0px"

&#x20; label-sm:

&#x20;   fontFamily: "APK Protocol"

&#x20;   fontSize: "12px"

&#x20;   fontWeight: 700

&#x20;   lineHeight: "16px"

&#x20;   letterSpacing: "0px"

rounded:

&#x20; none: "0px"

&#x20; sm: "4px"

&#x20; md: "8px"

&#x20; lg: "16px"

&#x20; xl: "30px"

&#x20; full: "9999px"

spacing:

&#x20; xs: "2px"

&#x20; sm: "12px"

&#x20; md: "16px"

&#x20; lg: "20px"

&#x20; xl: "46px"

components:

&#x20; button-primary:

&#x20;   backgroundColor: "{colors.primary-contrast}"

&#x20;   textColor: "{colors.surface}"

&#x20;   typography: "{typography.label-md}"

&#x20;   rounded: "{rounded.full}"

&#x20;   padding: "8px 16px"

&#x20;   height: "48px"

&#x20; button-primary-hover:

&#x20;   backgroundColor: "{colors.secondary}"

&#x20;   textColor: "{colors.on-surface}"

&#x20;   rounded: "{rounded.full}"

&#x20; button-secondary:

&#x20;   backgroundColor: "{colors.secondary}"

&#x20;   textColor: "{colors.on-surface}"

&#x20;   typography: "{typography.label-md}"

&#x20;   rounded: "{rounded.full}"

&#x20;   padding: "8px 16px"

&#x20;   height: "48px"

&#x20; button-tertiary:

&#x20;   backgroundColor: "transparent"

&#x20;   textColor: "{colors.secondary}"

&#x20;   typography: "{typography.label-lg}"

&#x20;   rounded: "{rounded.none}"

&#x20;   padding: "0px"

&#x20; card:

&#x20;   backgroundColor: "{colors.surface}"

&#x20;   textColor: "{colors.on-surface}"

&#x20;   rounded: "{rounded.md}"

&#x20;   padding: "16px"

&#x20; input:

&#x20;   backgroundColor: "{colors.surface-raised}"

&#x20;   textColor: "{colors.on-surface}"

&#x20;   rounded: "{rounded.full}"

&#x20;   padding: "12px 16px"

&#x20; chip:

&#x20;   backgroundColor: "{colors.surface-raised}"

&#x20;   textColor: "{colors.on-surface-muted}"

&#x20;   rounded: "{rounded.full}"

&#x20;   padding: "8px 12px"

&#x20; modal:

&#x20;   backgroundColor: "{colors.surface-raised}"

&#x20;   textColor: "{colors.on-surface}"

&#x20;   rounded: "{rounded.lg}"

&#x20;   padding: "16px"

\---



\# Crazy Games Dark



\## Overview

CrazyGames feels energetic, youthful, and highly entertainment-driven, with a dark interface that lets vivid game art and neon accents do most of the visual work. The experience is dense with content but still approachable thanks to soft corners, clear hierarchy, and large clickable targets. The tone is playful rather than formal, optimized for quick browsing and fast launches rather than editorial reading.



\## Colors

\- \*\*Primary (#7361FF):\*\* The core accent purple used for brand moments, interactive emphasis, and glow-like highlights around promotional content.

\- \*\*Secondary (#918EFF):\*\* A slightly softer violet used for supporting buttons, links, and secondary interactive states.

\- \*\*Tertiary (#C7FF4D):\*\* A lime-pop highlight that adds gaming energy and is ideal for badges, alerts, and attention-grabbing calls to action.

\- \*\*Neutral (#0F1117):\*\* The deep charcoal base of the app, giving the interface a true dark-mode foundation.

\- \*\*Surface (#171A22):\*\* The main panel and card background tone, subtly lifted from the neutral base for separation.

\- \*\*Surface-Raised (#20232D):\*\* A slightly brighter dark layer for inputs, chips, overlays, and modal bodies.

\- \*\*On-Surface (#FFFFFF):\*\* Primary text and icon color, used for maximum contrast over dark surfaces.

\- \*\*On-Surface-Muted (#B4BAC7):\*\* Secondary text color for supporting labels, descriptions, and less prominent navigation.

\- \*\*Border (#374151):\*\* Quiet divider and edge color that defines cards without making them feel heavy.

\- \*\*Overlay (#000000CC):\*\* Used to dim the background behind dialogs and focus the user on active modal content.

\- \*\*Error (#FF5A6A):\*\* Reserved for destructive or urgent states where a vivid warning is needed.



\## Typography

The system mixes a display face, Artex SemiExtended, with APK Protocol for most UI copy. Artex SemiExtended is reserved for the biggest headline treatment so the brand can feel bold and arcade-like, while APK Protocol handles navigation, game labels, body copy, and controls with a clean, compact rhythm.



Headlines lean heavy and tight: `headline-display` is the most expressive, while `headline-lg`, `headline-md`, and `headline-sm` provide consistent hierarchy across page sections and dialogs. Body styles stay readable at 14px and 16px with comfortable line heights for descriptions and helper text. Labels are generally restrained, with bold variants used for buttons and calls to action.



There is little to no uppercase-only system behavior visible; emphasis comes more from weight, size, contrast, and brand color than from letterspacing or caps styling. Letter spacing remains neutral and precise, keeping the interface crisp without feeling editorial or luxurious.



\## Layout

The layout is a content-dense, fixed-app shell with a left sidebar, top utility bar, and a large browsing canvas. The main grid favors broad cards and horizontally layered sections, allowing game thumbnails and category tiles to dominate the page. Content blocks feel modular and repeatable rather than highly bespoke.



Spacing follows a compact rhythm: `xs` at 2px for fine adjustments, then `sm` 12px, `md` 16px, `lg` 20px, and `xl` 46px for major separation. Cards and panels generally use 16px internal padding, while larger promotional surfaces rely on additional breathing room and centered composition. The overall effect is efficient and dense, but not cramped.



\## Elevation \& Depth

Depth is created mostly through tonal layering, border definition, and soft shadow usage rather than dramatic floating elevation. The dark palette naturally flattens surfaces, so contrast between `neutral`, `surface`, and `surface-raised` carries most of the hierarchy. Borders in `#374151` are subtle but important for separating cards and controls.



Shadows are restrained and used sparingly, especially on modal overlays and prominent content. The modal treatment suggests a strong layered stack: a dim overlay, a raised panel, and high-contrast internal content. This keeps the interface readable while preserving a lightweight, game-centric feel.



\## Shapes

The shape language is friendly and heavily rounded, especially for buttons, chips, search fields, and dialogs. `rounded.full` defines the signature pill treatment across key controls, reinforcing a casual, modern gaming feel. Cards use `rounded.md` to stay softer than a traditional desktop dashboard without becoming bubbly.



Sharp corners are rare and generally reserved for utility or structural elements. Overall, the system favors approachable geometry over angular precision.



\## Components

Buttons are the clearest branded interaction pattern. `button-primary` uses a bright light fill, dark text, pill rounding, and a 48px minimum height to make the main call to action highly legible. `button-secondary` keeps the same pill shape and height but uses the violet brand color to support less dominant actions. `button-tertiary` is link-like, transparent, and text-only, suitable for secondary text actions such as "continue" or support links. Hover and active states should deepen or shift toward `secondary` while preserving the pill silhouette.



Cards use `card` as a dark framed container with a 1px border and 16px padding. They should hold thumbnails, game metadata, and compact contextual actions without additional ornament. Keep card content dense but orderly, and rely on image contrast to do most of the visual lifting.



Inputs are pill-shaped and dark, designed for a search-first browsing experience. Use `input` for search bars and filter fields, pairing the surface-raised background with muted placeholder text and a clear icon treatment. Focus states should be visible through accent color, border emphasis, or glow rather than thick outlines.



Chips and category pills should use `chip` with compact padding and full rounding. These work best in rows or carousels where quick scanning matters. Modal surfaces should use `modal` with the largest internal spacing and the strongest visual separation from the overlay; the ad-block prompt is a good reference for how to combine illustration, headline, body copy, and one primary action.



Lists and navigation items should remain lightweight and icon-led, with muted inactive states and stronger contrast for selected items. Keep utility actions small but readable, and avoid introducing complex chrome that competes with the game content.



\## Do's and Don'ts

\- Do keep primary actions pill-shaped, bold, and at least 48px tall.

\- Do use dark tonal layering and subtle borders before reaching for heavy shadows.

\- Do reserve the most saturated accent colors for calls to action, badges, and brand moments.

\- Do favor compact, readable body text with clear hierarchy over decorative typography.

\- Don't use sharp corners on major controls unless the element is purely structural.

\- Don't introduce bright neutral backgrounds that break the dark browsing environment.

\- Don't overuse shadows or gradients; the UI should feel crisp, not glossy or heavy.

\- Don't let secondary text compete with game thumbnails or hero promotional artwork.

