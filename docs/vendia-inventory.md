VendIA — Inventory of reusable components and libraries

Purpose: quick map of WACRM modules to reuse/extend when building VendIA features (menus, products, orders, automation actions).

Key reusable modules

- Automation Engine
  - `src/lib/automations/engine.ts` — execution, pending queue, step implementations.
  - `src/lib/automations/meta-send.ts` — wrappers to send text, interactive, template messages.
  - `src/components/automations/automation-builder.tsx` — UI builder (node canvas, step editor).

- Flows Engine
  - `src/lib/flows/engine.ts` — state machine that handles interactive menus; templates in `src/lib/flows/templates.ts`.
  - `src/components/flows/*` — builder UI and nodes (menu node exists).

- WhatsApp integration
  - `src/app/api/whatsapp/webhook/route.ts` — inbound handling and dispatch.
  - `src/lib/whatsapp/*` — send, resolve-conversation, interactive validation.

- Contacts / Conversations
  - `src/lib/contacts/*` — dedupe, tag handling, custom fields.
  - `src/lib/whatsapp/resolve-conversation.ts` — find-or-create conversation helper (reusable by APIs).

- Auth / Tenancy
  - `supabase/migrations/017_account_sharing.sql` — tenancy model with `accounts`, `profiles.account_id`, and `is_account_member` helper.
  - `src/lib/auth/*` — helpers to resolve `account_id` from profile and API context.

- UI primitives
  - `src/components/interactive/*` — preview and builder for interactive messages (menus/buttons/lists).
  - `src/components/ui/*` — dropdowns, forms, pickers used across builders.

Recommendations for VendIA

- DB: created migration `supabase/migrations/100_vendia_menus_orders.sql` with `products`, `menus`, `menu_items`, `orders`, `order_items`, all scoped by `account_id`.
- Automation actions: implement `sendMenu` and `createOrder` as pluggable action modules reusing `meta-send` and `resolveConversationByPhone`.
- UI: extend `interactive` components to include menu-specific renditions (price, add-to-order CTA).
- Permissions: decide whether automations should be account-owned (all agents can edit) or user-owned (current behavior). I updated several endpoints to use `account_id` checks so agents can operate on account automations.

Next steps

1. Implement `sendMenu` action in `src/lib/automations/actions` reusing `engineSendInteractive`.
2. Add API routes for `menus` and `orders` (CRUD), respecting `account_id` tenancy and RLS.
3. Add UI pages/components for menu management and order viewing/creation.
4. Add tests and run typecheck.

