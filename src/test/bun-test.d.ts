// The native-* tests run under `bun test` and import from 'bun:test'; the
// typecheck has no bun types installed, so map the module onto vitest's
// identical describe/it/expect surface.
declare module 'bun:test' {
  export { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, test } from 'vitest';
}
