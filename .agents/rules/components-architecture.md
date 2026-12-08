---
description: Architecture rules for React components, container/presenter separation, hooks, services, utils, and TypeScript types in this repository.
---

# Components, Container/Presenter, Services & Types Rules

Follow these architectural standards whenever creating or refactoring frontend components, hooks, services, utilities, or types in `src/`.

---

## 1. Container / Presenter Pattern for Components

Any stateful or interactive component must be split into three dedicated layers:

1. **State & Side-Effect Hook (`src/hooks/use<Feature>.ts`)**:
   - Owns all `useState`, `useRef`, `useEffect`, `useCallback`, timers, keyboard listeners, and event handlers.
   - Delegates all network/API calls to a service in `src/services/`.
   - Never renders JSX.
   - Example: `src/hooks/useNotionReader.ts`.

2. **Presenter Component (`src/components/<Feature>View.tsx`)**:
   - Pure, stateless UI component.
   - Receives all data and callbacks via a dedicated props interface from `src/types/`.
   - Contains **zero** `useState`, `useEffect`, `useRef`, `fetch`, or business logic.
   - Uses explicit typed status values (e.g. `syncStatus === "error"`) instead of string-matching UI messages.
   - Example: `src/components/NotionReaderView.tsx`.

3. **Container Component (`src/components/<Feature>.tsx`)**:
   - Thin composition layer that calls `use<Feature>(...)` and passes state + callbacks into `<Feature>View`.
   - Preserves clean public exports for consumers.
   - Example: `src/components/NotionReader.tsx`.

---

## 2. Service Layer for API Calls (`src/services/`)

- Components and hooks must **never** call `fetch(...)` directly.
- Place all client-side HTTP/API calls in dedicated domain service classes/modules under `src/services/<domain>-service.ts` (e.g. `src/services/notion-reader-service.ts`).
- Accept an injectable `fetch` implementation in the constructor (`constructor(fetchFn: typeof fetch = fetch)`) so services are cleanly unit-testable without global monkey-patching.
- Parse and validate all JSON responses via dedicated runtime parsers before returning typed data.

---

## 3. Types Organization & Zero `as` Casts (`src/types/` & `src/utils/`)

- **Dedicated Literal Type Files**:
  - Never inline string/number literal union types inside component state or function signatures (e.g. avoid `useState<"idle" | "saving" | "error">("idle")`).
  - Extract literal unions into dedicated files under `src/types/` (e.g. `src/types/notion-reader-status.ts`).
- **Separated Domain & Interface Types**:
  - Place component props, presenter props, hook params/return types, and API request/response contracts in dedicated files under `src/types/<domain>.ts` (e.g. `src/types/notion-reader.ts`).
  - Do not define non-trivial interfaces inline inside component or hook files.
- **No `as` Type Assertions**:
  - Do **not** use `as` to cast `unknown`, `any`, or API JSON responses (e.g. never write `(await res.json()) as MyType`).
  - Instead, type raw external payloads as `unknown` and narrow them with runtime type guards and parser functions in `src/utils/`:
    - Generic type guards in `src/utils/type-guards.ts` (e.g. `isRecord`, `isStringArray`).
    - Domain-specific parsers/guards in `src/utils/<domain>-parsers.ts` (e.g. `src/utils/notion-reader-parsers.ts`).

---

## 4. Mirrored Test Structure (`tests/`)

Every unit and component test must mirror the exact directory structure and filename of its implementation under `src/`, using the `.spec.ts` or `.spec.tsx` suffix:

- `src/components/<Feature>.tsx` → `tests/components/<Feature>.spec.tsx`
- `src/components/<Feature>View.tsx` → `tests/components/<Feature>View.spec.tsx`
- `src/hooks/use<Feature>.ts` → `tests/hooks/use<Feature>.spec.ts`
- `src/services/<domain>-service.ts` → `tests/services/<domain>-service.spec.ts`
- `src/utils/<name>.ts` → `tests/utils/<name>.spec.ts`

Do not place new unit tests flat at the root of `tests/` when a corresponding `src/<layer>/...` path exists.

---

## 5. File Naming Convention

- Never use `snake_case` filenames anywhere in `src/` or `tests/` (enforced by workspace invariants).
- Use:
  - `PascalCase.tsx` for React components (`NotionReader.tsx`, `NotionReaderView.tsx`).
  - `camelCase.ts` for React hooks (`useNotionReader.ts`).
  - `kebab-case.ts` for types, services, utils, and tests (`notion-reader-status.ts`, `notion-reader-service.ts`, `type-guards.ts`, `notion-reader-parsers.ts`).
