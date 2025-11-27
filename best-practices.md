# Next.js 16 + Supabase Best Practices Checklist

> This document serves as an audit checklist for AI code review. Use it to verify that a Next.js 16 codebase follows Scott Moss's production-first methodology with Supabase integration.

## Core Principles

### ✅ Must Follow

1. **Server Components First** - Default to Server Components; only use Client Components when necessary
2. **Colocation** - Keep related code together (components, actions, types, schemas)
3. **Type Safety** - Use Zod for runtime validation, TypeScript for compile-time safety
4. **Small, Focused Components** - Avoid "god" components; prefer composition
5. **Happy Path + Guards** - Early returns for errors; never bury error branches
6. **Cache Intentionally** - Understand what you're caching and why

### ❌ Must Avoid

- Using `'use client'` unless necessary
- Fetching data in Client Components
- Skipping validation
- Using `any` type
- Caching everything blindly
- Ignoring errors
- Creating "god" components
- Mixing concerns

---

## Component Patterns

### Server Components (Default)

**Check for:**
- ✅ No `'use client'` directive at top
- ✅ Can be `async` functions
- ✅ Can fetch data directly (Supabase, APIs, etc.)
- ✅ Can access server-only APIs (cookies, headers, filesystem)
- ✅ Cannot use React hooks (`useState`, `useEffect`, etc.)
- ✅ Cannot use browser APIs (`window`, `document`, `localStorage`)
- ✅ Cannot use event handlers directly (`onClick`, `onChange`)

**Example Pattern:**
```typescript
// ✅ CORRECT: Server Component
import { createClient } from '@/utils/supabase/server';

export default async function Page() {
  const supabase = await createClient();
  const { data } = await supabase.from('issues').select('*');
  return <div>{/* render data */}</div>;
}
```

### Client Components (When Needed)

**Check for:**
- ✅ Has `'use client'` directive at top
- ✅ Uses React hooks (`useState`, `useEffect`, `useContext`)
- ✅ Uses browser APIs (`window`, `document`, `localStorage`)
- ✅ Uses event handlers (`onClick`, `onChange`)
- ✅ Receives data as props (doesn't fetch directly)
- ✅ Can call Server Actions

**Example Pattern:**
```typescript
// ✅ CORRECT: Client Component
'use client';

import { useState } from 'react';
import { createIssue } from '@/app/_lib/actions';

export function IssueForm() {
  const [pending, setPending] = useState(false);
  // ... form logic
}
```

---

## Data Fetching Patterns

### Server Component Data Fetching

**Check for:**
- ✅ Uses `createClient()` from `@/utils/supabase/server` (not browser client)
- ✅ Awaits `createClient()` (it's async)
- ✅ Uses `cache()` from React for request memoization when needed
- ✅ Handles errors appropriately
- ✅ Uses `.single()` when expecting one row
- ✅ Checks for errors from Supabase queries

**Example Pattern:**
```typescript
// ✅ CORRECT
import { createClient } from '@/utils/supabase/server';
import { cache } from 'react';

const getIssues = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
});
```

### Parallel Data Fetching

**Check for:**
- ✅ Uses `Promise.all()` for parallel queries
- ✅ Both queries use the same Supabase client (same auth session)
- ✅ Always checks for errors

**Example Pattern:**
```typescript
// ✅ CORRECT
const [issueResult, commentsResult] = await Promise.all([
  supabase.from('issues').select('*').eq('id', id).single(),
  supabase.from('comments').select('*').eq('issue_id', id),
]);
```

### Streaming with Suspense

**Check for:**
- ✅ Uses `<Suspense>` boundary for slow data fetching
- ✅ Provides meaningful fallback UI
- ✅ Error handling within Suspense boundary

---

## Server Actions

### Server Action Structure

**Check for:**
- ✅ Has `'use server'` directive at top of file or function
- ✅ Function is `async`
- ✅ Uses `createClient()` from `@/utils/supabase/server`
- ✅ **ALWAYS** uses `supabase.auth.getUser()` (never `getSession()`)
- ✅ Validates input with Zod before database operations
- ✅ Returns consistent result type: `{ ok: true, data } | { ok: false, error, issues? }`
- ✅ Calls `revalidatePath()` or `revalidateTag()` after mutations
- ✅ Handles errors gracefully

**Example Pattern:**
```typescript
// ✅ CORRECT
'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { issueSchema } from './schemas';

export async function createIssue(formData: FormData) {
  const supabase = await createClient();
  
  // ALWAYS use getUser(), never getSession()
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'Unauthorized' };
  }
  
  // Validate with Zod
  const result = issueSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
  });
  
  if (!result.success) {
    return { ok: false, error: 'Validation failed', issues: result.error.issues };
  }
  
  // Database operation
  const { data: issue, error } = await supabase
    .from('issues')
    .insert({ ...result.data, user_id: user.id })
    .select()
    .single();
  
  if (error) {
    return { ok: false, error: 'Failed to create issue' };
  }
  
  // Revalidate cache
  revalidatePath('/issues');
  
  return { ok: true, data: issue };
}
```

### Using Server Actions in Client Components

**Check for:**
- ✅ Uses `useActionState` (React 19.2) instead of deprecated `useFormState`
- ✅ Handles pending state
- ✅ Displays validation errors from result
- ✅ Passes action to form's `action` prop

**Example Pattern:**
```typescript
// ✅ CORRECT
'use client';

import { useActionState } from 'react';
import { createIssue } from '@/app/_lib/actions';

export function IssueForm() {
  const [state, action, pending] = useActionState(createIssue, null);
  
  return (
    <form action={action}>
      {/* form fields */}
      {state?.error && <div>{state.error}</div>}
      <button type="submit" disabled={pending}>
        {pending ? 'Creating...' : 'Create Issue'}
      </button>
    </form>
  );
}
```

---

## Type Safety with Zod

### Schema Definition

**Check for:**
- ✅ Zod schemas defined for all user inputs
- ✅ Schemas have meaningful error messages
- ✅ Types inferred from schemas using `z.infer<typeof schema>`
- ✅ Update schemas use `.partial()` for optional fields

**Example Pattern:**
```typescript
// ✅ CORRECT
import { z } from 'zod';

export const issueSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().min(1, 'Description is required').max(1000),
  status: z.enum(['open', 'in_progress', 'closed']).default('open'),
});

export type IssueInput = z.infer<typeof issueSchema>;
export const updateIssueSchema = issueSchema.partial();
```

### Validation in Server Actions

**Check for:**
- ✅ All FormData inputs validated with Zod
- ✅ Uses `safeParse()` for non-throwing validation
- ✅ Returns validation errors in consistent format
- ✅ Never uses type assertions (`as`) for external data

**Example Pattern:**
```typescript
// ✅ CORRECT
const result = issueSchema.safeParse({
  title: formData.get('title'),
  description: formData.get('description'),
});

if (!result.success) {
  return {
    ok: false,
    error: 'Validation failed',
    issues: result.error.issues,
  };
}

// result.data is now fully typed and validated
```

---

## Caching Strategies

### Request Memoization

**Check for:**
- ✅ Uses `cache()` from React for deduplication within single request
- ✅ Understands it's NOT persistent caching
- ✅ Used when same data fetched multiple times in one request

### Persistent Caching

**Check for:**
- ✅ Uses `unstable_cache` for custom persistent caching
- ✅ Includes user ID in cache key for user-specific data
- ✅ Uses `revalidate` option appropriately
- ✅ Uses `tags` for granular revalidation

### Cache Revalidation

**Check for:**
- ✅ Calls `revalidatePath()` after mutations
- ✅ Calls `revalidateTag()` when using tagged caching
- ✅ Revalidates all affected paths (list page, detail page, dashboard, etc.)

**Example Pattern:**
```typescript
// ✅ CORRECT
export async function createIssue(formData: FormData) {
  // ... create issue logic
  
  revalidatePath('/issues');
  revalidatePath('/dashboard');
  revalidateTag('issues');
  
  return { ok: true, data: issue };
}
```

### Static vs Dynamic Rendering

**Check for:**
- ✅ Uses regular Supabase client (not server client) for static pages
- ✅ Uses `export const dynamic = 'force-dynamic'` when opting into dynamic
- ✅ Uses `export const revalidate = 3600` for ISR
- ✅ Understands that server client (with cookies) makes pages dynamic

---

## Error Handling

### Error Boundaries

**Check for:**
- ✅ Has `error.tsx` files for error boundaries
- ✅ Error boundaries are Client Components
- ✅ Provides user-friendly error messages
- ✅ Includes reset functionality

### Not Found Pages

**Check for:**
- ✅ Has `not-found.tsx` files where appropriate
- ✅ Uses `notFound()` from `next/navigation` when resource not found
- ✅ Provides helpful error messages

### Server Action Error Handling

**Check for:**
- ✅ Returns consistent error format: `{ ok: false, error: string, issues? }`
- ✅ Never throws errors (uses return values)
- ✅ Handles Supabase errors appropriately
- ✅ Handles validation errors with detailed messages

**Example Pattern:**
```typescript
// ✅ CORRECT
export async function createIssue(formData: FormData) {
  // ... validation
  
  if (!result.success) {
    return { ok: false, error: 'Validation failed', issues: result.error.issues };
  }
  
  const { data, error } = await supabase.from('issues').insert(result.data);
  
  if (error) {
    console.error('Failed to create issue:', error);
    return { ok: false, error: 'Failed to create issue' };
  }
  
  return { ok: true, data };
}
```

---

## Authentication Patterns

### Supabase Client Usage

**Check for:**
- ✅ Server Components use `createClient()` from `@/utils/supabase/server`
- ✅ Client Components use `createClient()` from `@/utils/supabase/client`
- ✅ Server client is awaited (it's async)
- ✅ Browser client is NOT awaited (it's synchronous)

### Authentication Checks

**Check for:**
- ✅ **ALWAYS** uses `supabase.auth.getUser()` in server code
- ✅ **NEVER** uses `supabase.auth.getSession()` in server code
- ✅ Checks for both `error` and `user` existence
- ✅ Redirects unauthenticated users appropriately

**Example Pattern:**
```typescript
// ✅ CORRECT: Server Component
const supabase = await createClient();
const { data: { user }, error } = await supabase.auth.getUser();

if (error || !user) {
  redirect('/login');
}

// ✅ WRONG: Never do this in server code
const { data: { session } } = await supabase.auth.getSession(); // ❌ INSECURE
```

### Middleware/Proxy Setup

**Check for:**
- ✅ Has `proxy.ts` (Next.js 16+) or `middleware.ts` file
- ✅ Calls `updateSession()` from `@/utils/supabase/middleware`
- ✅ Middleware calls `supabase.auth.getUser()` to refresh tokens
- ✅ Matcher excludes static files appropriately

**Example Pattern:**
```typescript
// ✅ CORRECT: proxy.ts (Next.js 16+)
import { type NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}
```

### Row Level Security (RLS)

**Check for:**
- ✅ RLS is enabled on all tables with sensitive data
- ✅ Policies are created for SELECT, INSERT, UPDATE, DELETE operations
- ✅ Policies use `auth.uid()` to check user ownership
- ✅ Policies are tested thoroughly

**Example SQL Pattern:**
```sql
-- ✅ CORRECT
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own issues"
  ON issues FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own issues"
  ON issues FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

---

## Next.js 16 Specific Requirements

### Async Params and SearchParams

**Check for:**
- ✅ Server Components: `params` and `searchParams` are typed as `Promise<T>`
- ✅ Server Components: Awaits `params` and `searchParams`
- ✅ Client Components: Uses `use()` hook from React to unwrap Promises

**Example Pattern:**
```typescript
// ✅ CORRECT: Server Component
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const { q } = await searchParams;
  // ...
}

// ✅ CORRECT: Client Component
'use client';
import { use } from 'react';

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = use(params);
  const { q } = use(searchParams);
  // ...
}
```

### React 19.2 Compatibility

**Check for:**
- ✅ Uses `useActionState` (not deprecated `useFormState`)
- ✅ Uses `use()` hook for consuming promises in Client Components
- ✅ Leverages improved Suspense boundaries

---

## Project Structure

### Directory Organization

**Check for:**
- ✅ Uses route groups `(auth)`, `(dashboard)` for organization
- ✅ Colocates server actions, schemas, and types near usage
- ✅ Feature folders group related components, actions, types
- ✅ Supabase utilities in `utils/supabase/` directory

**Expected Structure:**
```
app/
├── (auth)/
│   ├── login/
│   │   ├── page.tsx
│   │   └── actions.ts
├── (dashboard)/
│   ├── issues/
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── page.tsx
├── _lib/
│   ├── actions.ts
│   ├── schemas.ts
│   └── types.ts
├── components/
│   ├── ui/
│   └── features/
utils/
├── supabase/
│   ├── client.ts
│   ├── server.ts
│   └── middleware.ts
proxy.ts (or middleware.ts)
```

---

## Security Checklist

### Critical Security Rules

**Check for:**
- ✅ **NEVER** uses `getSession()` in server code (use `getUser()`)
- ✅ **ALWAYS** validates user input with Zod
- ✅ **ALWAYS** enables RLS on sensitive tables
- ✅ **NEVER** trusts client-side data
- ✅ **ALWAYS** checks authentication before database operations
- ✅ **NEVER** exposes secrets in client bundles
- ✅ **ALWAYS** uses server client for server-side operations
- ✅ **ALWAYS** uses browser client for client-side operations

### Supabase Security

**Check for:**
- ✅ Uses `@supabase/ssr` package (not just `@supabase/supabase-js`)
- ✅ Server client reads from cookies (not localStorage)
- ✅ Middleware refreshes auth tokens automatically
- ✅ RLS policies are comprehensive and tested

---

## Performance Optimization

### Code Splitting

**Check for:**
- ✅ Uses `dynamic()` imports for heavy components
- ✅ Provides loading states for dynamic imports
- ✅ Sets `ssr: false` when component requires browser APIs

### Image Optimization

**Check for:**
- ✅ Uses `next/image` component
- ✅ Sets `width` and `height` props
- ✅ Uses `priority` for above-the-fold images
- ✅ Uses appropriate image formats (WebP, AVIF)

### Metadata

**Check for:**
- ✅ Defines `generateMetadata` for dynamic routes
- ✅ Awaits `params` in `generateMetadata` (Next.js 16)
- ✅ Provides OpenGraph metadata

---

## Common Anti-Patterns to Flag

### ❌ Server Component Anti-Patterns

- Using hooks without `'use client'`
- Accessing `window` or `document` in Server Components
- Fetching data in Client Components when Server Components could do it
- Using `getSession()` instead of `getUser()` in server code

### ❌ Type Safety Anti-Patterns

- Using `as` type assertions for external data
- Skipping Zod validation
- Using `any` type
- Not inferring types from Zod schemas

### ❌ Caching Anti-Patterns

- Not revalidating cache after mutations
- Caching user-specific data without user ID in key
- Using `cache()` for persistent caching (wrong tool)

### ❌ Security Anti-Patterns

- Using `getSession()` in server code
- Not enabling RLS on sensitive tables
- Trusting client-side validation alone
- Exposing secrets in client code

---

## Quick Reference: Do's and Don'ts

### ✅ DO

- Start with Server Components
- Use Server Actions for mutations
- Validate with Zod at boundaries
- Use TypeScript for type safety
- Cache intentionally
- Handle errors gracefully
- Use Suspense for loading states
- Colocate related code
- Write small, focused components
- Use `getUser()` in server code
- Enable RLS on sensitive tables
- Revalidate cache after mutations
- Await `params` and `searchParams` in Server Components

### ❌ DON'T

- Use `'use client'` unless necessary
- Fetch data in Client Components
- Skip validation
- Use `any` type
- Cache everything blindly
- Ignore errors
- Create "god" components
- Mix concerns
- Use `getSession()` in server code
- Trust client-side checks for security
- Forget to revalidate cache
- Access `params.id` without awaiting in Next.js 16

---

## Audit Checklist Summary

When reviewing a Next.js 16 + Supabase codebase, verify:

1. **Components**: Server Components by default, Client Components only when needed
2. **Data Fetching**: Server Components fetch data, use correct Supabase client
3. **Server Actions**: Proper structure, validation, error handling, revalidation
4. **Type Safety**: Zod schemas, no `any`, no type assertions for external data
5. **Authentication**: `getUser()` in server code, proper client usage, middleware setup
6. **Security**: RLS enabled, proper auth checks, no secrets in client
7. **Caching**: Intentional caching, proper revalidation after mutations
8. **Error Handling**: Error boundaries, not-found pages, consistent error formats
9. **Next.js 16**: Async params/searchParams, React 19.2 hooks
10. **Project Structure**: Colocation, feature folders, proper organization

---

*This checklist is based on Scott Moss's Next.js teaching methodology, updated for Next.js 16 with Supabase integration.*

