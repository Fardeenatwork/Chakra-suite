# Chakra Productivity Suite - Design Guidelines

## Authentication

**Strategy**: SSO only (Apple Sign-In/Google Sign-In) - no email/password
**Profile Screen** (Settings): Avatar (5 preset options), display name, notifications, theme toggle, connected services, Delete Account (nested: Settings > Account > Delete Account with double confirmation), logout with alert

## Navigation

**Bottom Tab Bar** (5 tabs, left to right):
1. Workspace (Feather: clipboard)
2. Search (Feather: search)
3. Wallet (Feather: credit-card)
4. Flows (Feather: zap)
5. Life (Feather: activity)

**Patterns**:
- Each tab maintains own stack
- Cross-module actions = modals
- Transparent headers default
- Active tab: `#7C3AED`, Inactive: `#64748B`

## Safe Area Insets

| Context | Top | Bottom |
|---------|-----|--------|
| Transparent header + tab bar | `headerHeight + 24px` | `tabBarHeight + 24px` |
| Non-transparent header (modal) | `24px` | `insets.bottom + 24px` |
| No header | `insets.top + 24px` | As above |

## Screen Layouts

### Workspace
**Main**: Stats cards row → Project spaces (horizontal scroll) → Today's tasks list
**Create/Edit Task Modal**: Title input → Description → Project dropdown → Priority (high/medium/low) → Due date → Save
**Clipboard Manager Modal**: List of recent items (tap to copy, long-press for options)
**Calendar**: Month view → Scrollable events list

### Search
**Custom header** with integrated search bar
**Layout**: Search bar (purple focus) → Recent chips → Results grouped by source (Workspace, Wallet, Life, Files)
**Interaction**: Real-time filtering

### Wallet
**Dashboard**: Balance card (large, gradient) → Connected accounts row → Spending chart → Transaction history
**Transaction Detail Modal**: Amount → Category → Date → Linked events
**Add Transaction Modal**: Amount → Category → Date → Description

### Flows
**Hub**: Active routines (toggleable) → Templates gallery (horizontal) → My flows list
**Builder**: Name → Trigger ("When this happens") → Actions ("Do this", multi-block) → Visual flow diagram → Test button
**Interaction**: Drag to reorder, tap to edit

### Life
**Dashboard**: Daily metrics row (steps, water, focus) → Active Pomodoro (if running) → Habits checklist → Weekly chart
**Pomodoro Modal**: Large circular timer → Session type → Start/Pause/Skip → Counter (haptics + notification on complete)
**Habits**: List with streak indicators

## Design System

### Colors
| Type | Hex | Usage |
|------|-----|-------|
| Primary | `#7C3AED` | CTAs, active states |
| Secondary | `#06B6D4` | Info, secondary actions |
| Success | `#10B981` | Confirmations, completed |
| Warning | `#F59E0B` | Alerts |
| Accent | `#EC4899` | Highlights |
| Background | `#F8FAFC` | App background |
| Card | `#FFFFFF` | Surfaces |
| Text Primary | `#1E293B` | Main text |
| Text Secondary | `#64748B` | Supporting text |
| Border | `#E2E8F0` | Dividers |

### Typography
**Font**: Inter (Android) / SF Pro Display (iOS)

| Style | Size | Weight | Letter Spacing | Line Height |
|-------|------|--------|----------------|-------------|
| Headline | 28px | Bold | -0.5 | - |
| Title | 22px | Semibold | -0.3 | - |
| Subheading | 18px | Semibold | - | - |
| Body | 16px | Regular | - | 24 |
| Caption | 14px | Regular | - | 20 |
| Small | 12px | Medium | 0.2 | - |

### Spacing (4px base)
`xs:4px` `sm:8px` `md:12px` `lg:16px` `xl:24px` `2xl:32px` `3xl:48px`

### Components

**Cards**:
- White background, 16px radius, 20px padding
- NO shadow default
- Touchable: Scale to 0.98 on press

**Buttons**:
- **Primary**: `#7C3AED` bg, white text, 48px height, 16px radius, full width
  - Press: opacity 0.85
- **Secondary**: 2px `#7C3AED` border, purple text, 48px height
  - Press: `#F3E8FF` bg
- **Icon**: 44x44px tap target, 24px icon
  - Press: subtle gray circle

**FAB** (if used):
- 56x56px, gradient `#7C3AED` to `#9333EA`, white icon 24px
- Position: bottom right, 16px from edges
- Shadow: `{width:0, height:2}`, opacity 0.10, radius 2, elevation 4

**Input Fields**:
- 48px height, 12px radius, 12px-16px padding
- Border: 1px `#E2E8F0`, focus: 2px `#7C3AED`
- Placeholder: `#94A3B8`

**Lists**:
- Min row height: 72px (complex items)
- Separator: 1px `#F1F5F9`, 16px left indent, none on last item

**Toggles**:
- Track: `#E2E8F0` (off), `#7C3AED` (on)
- White thumb with shadow

### Visual Standards

**Icons**: Feather only, 24px default (20px compact, 28px headers), NO emojis

**Assets to Generate**:
1. 5 user avatars (geometric patterns, purple/cyan/pink gradients)
2. 5 empty state illustrations (line art, one per mini-app)
3. 3 onboarding illustrations

**Animations**:
- Page: 300ms ease-in-out
- Micro: 200ms ease-out
- Tab switch: 250ms cross-fade
- Modal: 350ms slide-up

**Feedback**:
- All touchables: Immediate visual response
- Loading: Skeleton screens
- Success: Checkmark animation + `#10B981`
- Destructive: Red alert

**Accessibility**:
- Min touch: 44x44px
- Contrast: WCAG AA (4.5:1)
- Icons + labels/hints
- Dynamic type support
- VoiceOver labels
- Haptics for key actions (task complete, timer done)