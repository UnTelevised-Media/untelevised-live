---
type: "always_apply"
---

# UnTelevised Live - Coding Standards

## 🚫 Critical Rules - Zero Tolerance

1. **TypeScript**: Code must compile without errors (`npx tsc --noEmit`)
2. **ESLint**: Zero errors allowed (`npx eslint src/`)
3. **Pre-commit**: Run both checks before committing

## 📋 Essential Rules

### Type Safety

- **No `any` types**: Use `unknown` or proper interfaces
- **Nullish coalescing**: Use `??` for null checks, `||` for boolean logic
- **Unused params**: Prefix with `_` (e.g., `_event: Event`)
- **Escaping**: Always escape characters when possible

### Code Structure

- **Curly braces**: Always use for conditionals (`if (x) { ... }`)
- **Imports**: Include all required imports, no unused imports, no duplicate imports, no require statements
- **Console**: Only `console.warn` and `console.error` allowed
- **Function Signatures**: Always use functional components (`const MyComponent = () => { ... }`) with export default (`export default MyComponent`)

### API Patterns

```typescript
// ✅ Response helpers
createSuccessResponse(data);
createErrorResponse("message", details, status);

// ✅ Type assertions
const typedData = data as { user: User };
```

## � Pre-Commit Checklist

1. ✅ `npx tsc --noEmit` passes without errors
2. ✅ `npx eslint src/` shows 0 errors
3. ✅ All imports are present and correct
4. ✅ No `any` types used
5. ✅ Proper `??` vs `||` usage
6. ✅ Curly braces for all conditionals

## 🚨 Common Anti-Patterns to Avoid

1. **Type Assertions Without Validation**
2. **Missing Error Boundaries**
3. **Unhandled Promise Rejections**
4. **Unsafe Property Access**
5. **Mixed Boolean Logic Operators**

## �️ Development Commands

```bash
# Before committing
npx tsc --noEmit
npx eslint src/

# Auto-fix issues
npm run lint:fix
```
