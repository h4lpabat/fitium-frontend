# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner of a small gym in Colombia, who runs the whole operation alone: opens and closes the cash register, sells memberships and products, registers members and checks the numbers. One person, many short interactions spread across the day, often between attending people at the front desk.

## Product Purpose

Fitium is the gym's management system: cash register shifts, sales, products and inventory, membership plans, memberships and members. Success means the owner can charge, register and check the day's money in seconds, without training, and trust that the numbers are right.

## Operating Context

- Used as much on the front-desk computer as on the owner's phone. Power outages are frequent, so the phone over mobile data is a real working device, not a fallback.
- Hosted in the cloud; one isolated copy per gym.
- Sold in Colombia as a one-time license plus a yearly fee. Money is Colombian pesos (COP).
- Long sessions: the app stays open most of the day.

## Capabilities and Constraints

- Existing modules: login and users, cash register (open, close, history), products, categories, inventory movements, membership plans, sales. Members, memberships, sales and plans screens are still placeholders.
- No user roles: every user is an administrator.
- Stack: React + Vite + Tailwind + shadcn/ui, also packaged as a Tauri desktop shell.
- Interface copy is in Spanish (Colombia); code in English.
- Opens in dark mode by default; the user can switch to light.

## Brand Commitments

- Name: Fitium.
- Brand direction chosen by the owner on 2026-12-04: "Terminal verde" (electric green on charcoal, pink as a rare detail), inspired by HTTPie. Replaces the previous warm orange/ember identity.

## Evidence on Hand

No real customers, testimonials or metrics yet. Sample figures in mocks are illustrative only and must never be presented as real.

## Product Principles

1. Speed over ceremony: the most frequent actions (charge, open/close register) are always one obvious step away.
2. Money must be unmistakable: amounts, dates and states are legible at a glance, on a phone in sunlight too.
3. One person does everything: no screen assumes a trained specialist or a second employee.
4. Works on the phone as well as on the PC.

## Accessibility & Inclusion

WCAG 2.1 AA: text contrast 4.5:1, control boundaries 3:1, keyboard operable, touch targets 44px on touch devices, information never conveyed by color alone.
