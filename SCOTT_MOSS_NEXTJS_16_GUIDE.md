# Scott Moss's Next.js Teaching Methodology: Updated for Next.js 16 with Supabase

> Based on [Next.js Fundamentals v4](https://github.com/Hendrixer/next.js-fundamentals) by Scott Moss (Hendrixer)  
> Updated from Next.js 14 to Next.js 16 with modern best practices  
> Adapted for Supabase database and authentication

## Who This Guide Is For

This guide is designed for developers who:
- Have coding bootcamp experience (like Hack Reactor)
- Are building apps with AI assistants
- Want to understand **what's actually happening** in their Next.js code
- Need to bridge the gap between AI-generated code and real understanding

If you've been copy-pasting AI-generated Next.js code and want to know **why** it works (or doesn't), this guide explains the underlying concepts and patterns.

## Table of Contents

1. [Core Philosophy](#core-philosophy)
2. [Understanding the Basics: What's Actually Happening](#understanding-the-basics-whats-actually-happening)
3. [Project Structure](#project-structure)
4. [Server Components First](#server-components-first)
5. [Data Fetching Patterns](#data-fetching-patterns)
6. [Server Actions](#server-actions)
7. [Type Safety with Zod](#type-safety-with-zod)
8. [Caching Strategies](#caching-strategies)
9. [Error Handling](#error-handling)
10. [Authentication Patterns](#authentication-patterns)
11. [Performance Optimization](#performance-optimization)
12. [Common AI-Generated Code Patterns Explained](#common-ai-generated-code-patterns-explained)
13. [Debugging AI-Generated Next.js Code](#debugging-ai-generated-nextjs-code)
14. [Migration Guide: Next.js 14 → 16](#migration-guide-nextjs-14--16)

---

## Core Philosophy

Scott Moss emphasizes a **production-first, practical approach** to Next.js development:

### Key Principles

1. **Server Components by Default** - Start with Server Components; only use Client Components when necessary
2. **Colocation** - Keep related code together (components, actions, types, schemas)
3. **Type Safety** - Use Zod for runtime validation, TypeScript for compile-time safety
4. **Small, Focused Components** - Avoid "god" components; prefer composition
5. **Happy Path + Guards** - Early returns for errors; never bury error branches
6. **Cache Intentionally** - Understand what you're caching and why

---

## Understanding the Basics: What's Actually Happening

### The Big Picture: Server vs Client

When AI generates Next.js code, you'll see terms like "Server Component" and "Client Component." Here's what that actually means:

**Traditional React (what you learned in bootcamp):**
- Everything runs in the browser
- JavaScript downloads → React renders → User sees page
- All data fetching happens in the browser (useEffect, fetch calls)

**Next.js 16 (what AI is generating):**
- **Server Components**: Code runs on the server BEFORE sending HTML to browser
- **Client Components**: Code runs in the browser (like traditional React)
- The server can fetch data, talk to databases, then send pre-rendered HTML

### Why This Matters

When you see this AI-generated code:
```typescript
export default async function Page() {
  const data = await fetchData(); // This runs on the SERVER
  return <div>{data}</div>;
}
```

**What's happening:**
1. User requests the page
2. Next.js server runs `fetchData()` (not in the browser!)
3. Server gets the data
4. Server renders the HTML with the data already in it
5. Browser receives complete HTML (faster, better SEO)

**vs Traditional React:**
```typescript
function Page() {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    fetchData().then(setData); // This runs in the BROWSER
  }, []);
  
  return <div>{data}</div>;
}
```

**What's happening:**
1. Browser downloads JavaScript
2. React renders empty page
3. JavaScript runs, makes fetch call
4. Data arrives, page updates

### The 'use client' Directive: What It Actually Does

When AI adds `'use client'` to your file, it's telling Next.js:
- "This component needs to run in the browser"
- "It uses browser APIs (window, localStorage, etc.)"
- "It uses React hooks (useState, useEffect, etc.)"

**Without 'use client':**
```typescript
// This is a Server Component (default)
export default function Button() {
  // Can't use useState, onClick, etc. here
  return <button>Click me</button>; // Just HTML, no interactivity
}
```

**With 'use client':**
```typescript
'use client'; // Now it's a Client Component

export default function Button() {
  const [count, setCount] = useState(0); // Now this works!
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

### Understanding Async Components

When AI generates `async function Page()`, here's what's happening:

```typescript
export default async function Page() {
  const data = await fetchData();
  return <div>{data}</div>;
}
```

**This is NOT like async/await in regular JavaScript:**
- In regular JS: async functions return Promises
- In Next.js Server Components: async functions are special
- Next.js waits for the Promise to resolve, then renders the result
- The user never sees a loading state (unless you add Suspense)

**Think of it like:**
- Server Component = "Wait for data, then send complete HTML"
- Client Component = "Send HTML immediately, load data later"

### Understanding Server Actions: What They Actually Are

When AI generates `'use server'`, it's creating a function that:
- Runs ONLY on the server (never in the browser)
- Can access databases, files, environment variables securely
- Can be called from Client Components (but executes on server)

```typescript
'use server';

import { createClient } from '@/utils/supabase/server';

export async function createUser(formData: FormData) {
  // This code runs on the SERVER, even if called from browser
  const name = formData.get('name');
  const supabase = await createClient();
  await supabase.from('users').insert({ name });
}
```

**What's happening when you call this:**
1. User clicks submit in browser
2. Browser sends form data to Next.js server
3. Server runs `createUser()` function
4. Server updates database
5. Server sends response back to browser

**This is different from API routes:**
- API routes: You create `/api/users` endpoint, call it with fetch
- Server Actions: You import the function directly, call it like a normal function

---

## Project Structure

Scott's recommended structure follows Next.js 16 App Router conventions with Supabase:

```
app/
├── (auth)/
│   ├── login/
│   │   ├── page.tsx
│   │   └── actions.ts     # Login/signup server actions
│   ├── register/
│   │   └── page.tsx
│   └── confirm/
│       └── route.ts        # Email confirmation handler
├── (dashboard)/
│   ├── issues/
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── page.tsx
│   └── layout.tsx
├── _lib/
│   ├── actions.ts          # Server actions
│   ├── schemas.ts          # Zod schemas
│   └── types.ts            # TypeScript types
├── components/
│   ├── ui/                 # Reusable UI components
│   └── features/           # Feature-specific components
├── layout.tsx
└── page.tsx

utils/
├── supabase/
│   ├── client.ts           # Browser client
│   ├── server.ts           # Server client
│   └── middleware.ts       # Middleware session update
└── cn.ts                   # className utility

middleware.ts               # Auth middleware (uses Supabase)

.env.local                  # Supabase credentials
```

### Directory Conventions

- **Route Groups** `(auth)`, `(dashboard)` - Organize routes without affecting URLs
- **Colocation** - Server actions, schemas, and types live near their usage
- **Feature Folders** - Group related components, actions, and types together
- **Supabase Utilities** - Separate client/server utilities in `utils/supabase/`

---

## Supabase Setup

### Installing Supabase

```bash
npm install @supabase/supabase-js @supabase/ssr
```

### Environment Variables

Create a `.env.local` file:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Get these from your [Supabase Dashboard](https://supabase.com/dashboard/project/_/settings/api).

### Creating Supabase Clients

**Why you need different clients:**
- **Browser Client**: For Client Components (runs in browser)
- **Server Client**: For Server Components, Server Actions, Route Handlers (runs on server)
- **Middleware Client**: For middleware (handles cookie refresh)

#### Browser Client

```typescript
// utils/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

**When AI generates this:**
- It's creating a client that works in the browser
- Uses `NEXT_PUBLIC_` prefix so it's available in browser code
- Automatically handles authentication via cookies

#### Server Client

```typescript
// utils/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component - can't set cookies here
            // Middleware will handle session refresh
          }
        },
      },
    }
  );
}
```

**What's happening:**
- Reads cookies to get the user's session
- Tries to set cookies (fails in Server Components, works in Server Actions)
- Middleware handles cookie refresh automatically

#### Middleware Client

```typescript
// utils/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Refresh the session by calling getUser()
  // This validates the JWT and refreshes if needed
  await supabase.auth.getUser();

  return supabaseResponse;
}
```

**Why middleware is needed:**
- Server Components can't write cookies
- Middleware runs before every request
- Refreshes expired auth tokens automatically
- Updates cookies so Server Components can read them

#### Middleware Setup

> **Note**: In Next.js 16, `middleware` is deprecated and has been renamed to `proxy`. The `middleware` filename and function still work for backwards compatibility, but new projects should use `proxy.ts` and the `proxy` function instead. The `edge` runtime is not supported in `proxy` - it uses the `nodejs` runtime.

```typescript
// middleware.ts (deprecated in Next.js 16, use proxy.ts instead)
// For Next.js 16+, use proxy.ts:
// proxy.ts
import { type NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

// Legacy middleware.ts (still works but deprecated):
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

**What this does:**
- Runs before every route (except static files)
- Refreshes user session if expired
- Makes session available to Server Components

### Row Level Security (RLS)

**Important**: Supabase uses Row Level Security to protect your data. Always enable RLS on your tables and create policies.

```sql
-- Enable RLS on a table
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own issues
CREATE POLICY "Users can view own issues"
  ON issues FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own issues
CREATE POLICY "Users can insert own issues"
  ON issues FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**What this means:**
- Even if someone gets your API key, they can only access data they're allowed to see
- Policies run on the database level (secure)
- The Supabase client automatically sends the user's auth token with every request

---

## Server Components First

### Next.js 16 Default: All Components are Server Components

In Next.js 16, components are Server Components by default. You only need `'use client'` when you need:
- Browser APIs (`window`, `document`, `localStorage`)
- Event handlers (`onClick`, `onChange`)
- React hooks (`useState`, `useEffect`, `useContext`)
- Third-party libraries that require client-side JavaScript

### Example: Server Component (Default)

```typescript
// app/issues/page.tsx
import { createClient } from '@/utils/supabase/server';
import { IssueCard } from '@/components/features/issues/issue-card';

// This is a Server Component by default in Next.js 16
export default async function IssuesPage() {
  // Create Supabase client for server-side data fetching
  const supabase = await createClient();

  // Fetch data directly from Supabase
  // RLS policies automatically apply based on the user's session
  const { data: issues, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    // Handle error (could redirect to error page)
    console.error('Error fetching issues:', error);
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Issues</h1>
      <div className="grid gap-4">
        {issues?.map((issue) => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
    </div>
  );
}
```

**What's happening:**
1. Server Component creates Supabase client (reads cookies for auth)
2. Supabase query runs on the server
3. RLS policies check if user can access the data
4. Server renders HTML with the data
5. Browser receives complete HTML

**Key difference from generic database:**
- Supabase client automatically includes auth token from cookies
- RLS policies enforce security at database level
- No need to manually pass user ID - Supabase handles it

### Example: Client Component (When Needed)

```typescript
// app/components/features/issues/issue-form.tsx
'use client';

import { useState } from 'react';
import { createIssue } from '@/app/_lib/actions';

export function IssueForm() {
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    try {
      await createIssue(formData);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form action={handleSubmit}>
      {/* form fields */}
      <button type="submit" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create Issue'}
      </button>
    </form>
  );
}

// Note: In Client Components, you can use React's use() hook to read
// async params/searchParams if needed:
// import { use } from 'react';
// const params = use(pageParams);
```

---

## Data Fetching Patterns

### Pattern 1: Direct Supabase Access in Server Components

**Next.js 16 Best Practice**: Fetch data directly in Server Components when possible using Supabase client.

```typescript
// app/issues/page.tsx
import { createClient } from '@/utils/supabase/server';
import { cache } from 'react';

// Use React cache() for request memoization (deduplicates within a single request)
const getIssues = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
});

export default async function IssuesPage() {
  const issues = await getIssues();

  return (
    <div>
      {issues?.map((issue) => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </div>
  );
}
```

**What's happening:**
- `createClient()` reads cookies to get user session
- Supabase query includes auth token automatically
- RLS policies enforce data access rules
- `cache()` deduplicates multiple calls in the same request

**Note**: `cache()` from React provides request memoization (deduplication within a single request), not persistent caching. For persistent caching, use `fetch` with cache options or `unstable_cache`.

### Pattern 2: Parallel Data Fetching

```typescript
// app/issues/[id]/page.tsx
import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';

export default async function IssuePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // Next.js 16: params is async
  const supabase = await createClient();

  // Fetch in parallel - both queries use the same auth session
  const [issueResult, commentsResult] = await Promise.all([
    supabase
      .from('issues')
      .select('*')
      .eq('id', id)
      .single(),
    supabase
      .from('comments')
      .select('*')
      .eq('issue_id', id)
      .order('created_at', { ascending: true }),
  ]);

  if (issueResult.error || !issueResult.data) {
    notFound();
  }

  return (
    <div>
      <h1>{issueResult.data.title}</h1>
      <p>{issueResult.data.description}</p>
      <CommentsList comments={commentsResult.data || []} />
    </div>
  );
}
```

**Key points:**
- Both queries share the same Supabase client (same auth session)
- RLS policies apply to both queries automatically
- Use `.single()` when expecting one row
- Always check for errors from Supabase queries

### Pattern 3: Streaming with Suspense

```typescript
// app/issues/page.tsx
import { Suspense } from 'react';
import { IssuesList } from '@/components/features/issues/issues-list';
import { IssuesSkeleton } from '@/components/features/issues/issues-skeleton';

export default function IssuesPage() {
  return (
    <div>
      <h1>Issues</h1>
      <Suspense fallback={<IssuesSkeleton />}>
        <IssuesList />
      </Suspense>
    </div>
  );
}

// app/components/features/issues/issues-list.tsx
import { createClient } from '@/utils/supabase/server';

export async function IssuesList() {
  // This fetch can be slow; Suspense will show fallback
  const supabase = await createClient();
  const { data: issues, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    // Could throw error to trigger error boundary
    console.error('Error fetching issues:', error);
    return <div>Error loading issues</div>;
  }

  return (
    <div>
      {issues?.map((issue) => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </div>
  );
}
```

**What's happening:**
- Suspense shows loading state while Supabase query runs
- Server streams the HTML as it becomes available
- User sees content faster (progressive rendering)

---

## Server Actions

### Next.js 16: Server Functions/Server Actions are Stable

Server Functions (also called Server Actions when used in form contexts) are now stable in Next.js 16. Use them for mutations instead of API routes. They execute on the server and can be called from both Server and Client Components.

### Pattern: Colocated Server Actions

**Terminology**: Functions marked with `'use server'` are called "Server Functions". When used in form contexts (passed to `action` prop), they're called "Server Actions". Both terms refer to the same thing.

```typescript
// app/_lib/actions.ts
'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { issueSchema } from './schemas';

export async function createIssue(formData: FormData) {
  // 1. Create Supabase client (reads auth from cookies)
  const supabase = await createClient();

  // 2. Validate session - ALWAYS use getUser(), never getSession() in server code
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Unauthorized' };
  }

  // 3. Parse and validate input
  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
  };

  const result = issueSchema.safeParse(rawData);
  if (!result.success) {
    return {
      ok: false,
      error: 'Validation failed',
      issues: result.error.issues,
    };
  }

  // 4. Perform mutation with Supabase
  // RLS policies will automatically check if user can insert
  const { data: issue, error } = await supabase
    .from('issues')
    .insert({
      ...result.data,
      user_id: user.id, // Supabase uses snake_case by default
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to create issue:', error);
    return { ok: false, error: 'Failed to create issue' };
  }

  // 5. Revalidate cache
  revalidatePath('/issues');
  revalidatePath('/dashboard');

  return { ok: true, data: issue };
}
```

**Key differences with Supabase:**
- Use `supabase.auth.getUser()` (validates JWT) - **never** `getSession()` in server code
- Supabase uses snake_case for column names by default
- RLS policies automatically enforce permissions
- Use `.select().single()` to get the inserted row back

export async function updateIssue(id: string, formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Unauthorized' };
  }

  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
  };

  const result = issueSchema.partial().safeParse(rawData);
  if (!result.success) {
    return { ok: false, error: 'Validation failed', issues: result.error.issues };
  }

  // RLS policies will check if user owns the issue
  const { data: issue, error } = await supabase
    .from('issues')
    .update(result.data)
    .eq('id', id)
    .eq('user_id', user.id) // Extra safety check (RLS should also enforce this)
    .select()
    .single();

  if (error) {
    return { ok: false, error: 'Failed to update issue' };
  }

  if (!issue) {
    return { ok: false, error: 'Issue not found' };
  }

  revalidatePath('/issues');
  revalidatePath(`/issues/${id}`);

  return { ok: true, data: issue };
}

export async function deleteIssue(id: string) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Unauthorized' };
  }

  // RLS policies will check if user owns the issue
  const { error } = await supabase
    .from('issues')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id); // Extra safety check

  if (error) {
    return { ok: false, error: 'Failed to delete issue' };
  }

  revalidatePath('/issues');
  return { ok: true };
}
```

### Using Server Actions in Client Components

```typescript
// app/components/features/issues/issue-form.tsx
'use client';

import { useActionState } from 'react'; // React 19.2 hook (replaces useFormState)
import { createIssue } from '@/app/_lib/actions';

export function IssueForm() {
  // useActionState provides: [state, action, pending]
  // - state: The return value from the Server Action
  // - action: The action to pass to the form
  // - pending: Boolean indicating if the action is in progress
  const [state, action, pending] = useActionState(createIssue, null);

  return (
    <form action={action}>
      <input name="title" placeholder="Title" required />
      <textarea name="description" placeholder="Description" required />
      
      {state?.error && (
        <div className="text-red-500">{state.error}</div>
      )}
      
      {state?.issues && (
        <ul>
          {state.issues.map((issue, index) => (
            <li key={index}>{issue.message}</li>
          ))}
        </ul>
      )}

      <button type="submit" disabled={pending}>
        {pending ? 'Creating...' : 'Create Issue'}
      </button>
    </form>
  );
}
```

**Note**: Server Functions can be imported and called directly from Client Components, similar to calling a JavaScript function. You don't need to create API endpoints manually.

---

## Type Safety with Zod

### Schema Definition Pattern

```typescript
// app/_lib/schemas.ts
import { z } from 'zod';

export const issueSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().min(1, 'Description is required').max(1000),
  status: z.enum(['open', 'in_progress', 'closed']).default('open'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type IssueInput = z.infer<typeof issueSchema>;

// For updates, make all fields optional
export const updateIssueSchema = issueSchema.partial();
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>;
```

### Using Schemas in Server Actions

```typescript
'use server';

import { issueSchema } from './schemas';

export async function createIssue(formData: FormData) {
  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
  };

  // Use safeParse for non-throwing validation
  const result = issueSchema.safeParse(rawData);
  
  if (!result.success) {
    return {
      ok: false,
      error: 'Validation failed',
      issues: result.error.issues,
    };
  }

  // result.data is now fully typed
  const validatedData = result.data;
  // ... rest of the action
}
```

---

## Caching Strategies

### Next.js 16 Caching Model

Understanding Next.js 16's caching is crucial:

1. **Request Memoization** - Automatic deduplication of identical requests within a single request lifecycle (not persistent across requests)
2. **Data Cache** - Persistent cache for fetch requests across requests and deployments
3. **Full Route Cache** - Cached rendered pages (static by default)
4. **Router Cache** - Client-side cache of route segments

**Key Difference**: The Data Cache is persistent across requests and deployments, whereas Request Memoization only lasts the lifetime of a single request.

### Pattern: Static by Default, Dynamic When Needed

```typescript
// Static page (default) - Only works for public data
// app/issues/page.tsx
import { createClient } from '@supabase/supabase-js'; // Use regular client for static

export default async function IssuesPage() {
  // For static pages, use regular Supabase client (no auth needed)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  const { data: issues } = await supabase
    .from('issues')
    .select('*')
    .eq('is_public', true); // Only public issues
  
  // This page is statically generated at build time
  // Note: Using authenticated Supabase client (from utils/supabase/server)
  // will make the page dynamic because it reads cookies
  return <IssuesList issues={issues || []} />;
}

// Dynamic page (with authentication)
// app/issues/[id]/page.tsx
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic'; // Opt into dynamic rendering

export default async function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient(); // Uses cookies → makes page dynamic
  
  const { data: issue } = await supabase
    .from('issues')
    .select('*')
    .eq('id', id)
    .single();
    
  return <IssueDetail issue={issue} />;
}

// ISR (Incremental Static Regeneration)
// app/issues/page.tsx
import { createClient } from '@supabase/supabase-js';

export const revalidate = 3600; // Revalidate every hour

export default async function IssuesPage() {
  // Use regular client for ISR (no auth cookies)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  const { data: issues } = await supabase
    .from('issues')
    .select('*')
    .eq('is_public', true);
    
  return <IssuesList issues={issues || []} />;
}

// Note: Using authenticated Supabase client (from utils/supabase/server)
// automatically opts your page into dynamic rendering because it reads cookies
// Use regular createClient() from @supabase/supabase-js for static/ISR pages
```

### Pattern: Selective Revalidation

```typescript
// app/_lib/actions.ts
'use server';

import { revalidatePath, revalidateTag } from 'next/cache';

export async function createIssue(formData: FormData) {
  // ... create issue logic

  // Revalidate specific paths
  revalidatePath('/issues');
  revalidatePath('/dashboard');

  // Or use tags for more granular control
  revalidateTag('issues');
  
  // Note: When you call revalidation functions from a Server Action,
  // the Data Cache, Full Route Cache, and Router Cache are all invalidated
}
```

### Pattern: Unstable Cache for Dynamic Data

```typescript
import { unstable_cache } from 'next/cache';
import { createClient } from '@/utils/supabase/server';

const getCachedIssues = unstable_cache(
  async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('issues')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },
  ['issues'], // cache key
  {
    revalidate: 3600, // 1 hour
    tags: ['issues'], // for revalidation
  }
);

export default async function IssuesPage() {
  const issues = await getCachedIssues();
  return <IssuesList issues={issues} />;
}
```

**Note**: Be careful with caching when using authentication. The cache is shared across users, so:
- Only cache public data, or
- Include user ID in cache key, or
- Use `cache: 'no-store'` for user-specific data

---

## Error Handling

### Pattern: Error Boundaries

```typescript
// app/issues/error.tsx
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
      <p className="text-red-500 mb-4">{error.message}</p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        Try again
      </button>
    </div>
  );
}
```

### Pattern: Not Found Pages

```typescript
// app/issues/[id]/not-found.tsx
export default function NotFound() {
  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold">Issue Not Found</h2>
      <p>The issue you're looking for doesn't exist.</p>
    </div>
  );
}

// app/issues/[id]/page.tsx
import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';

export default async function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: issue, error } = await supabase
    .from('issues')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !issue) {
    notFound(); // Triggers not-found.tsx
  }

  return <IssueDetail issue={issue} />;
}
```

### Pattern: Result Type for Server Actions

```typescript
// lib/types.ts
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; issues?: Array<{ path: string[]; message: string }> };

// app/_lib/actions.ts
export async function createIssue(formData: FormData): Promise<ActionResult<Issue>> {
  // ... validation

  if (!result.success) {
    return {
      ok: false,
      error: 'Validation failed',
      issues: result.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    };
  }

  const supabase = await createClient();
  const { data: issue, error } = await supabase
    .from('issues')
    .insert(result.data)
    .select()
    .single();

  if (error) {
    return { ok: false, error: 'Failed to create issue' };
  }

  return { ok: true, data: issue };
}
```

---

## Authentication Patterns

### Pattern: Middleware for Route Protection

> **Note**: In Next.js 16, `middleware` is deprecated and renamed to `proxy`. Use `proxy.ts` and the `proxy` function for new projects. The examples below show both the new `proxy` pattern and the legacy `middleware` pattern (which still works).

```typescript
// proxy.ts (Next.js 16+ recommended)
import { type NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
  // Update session (refreshes token if needed)
  const response = await updateSession(request);

  // You can add additional route protection logic here
  // For example, check user role, redirect based on auth state, etc.
  
  return response;
}

// Legacy middleware.ts (deprecated but still works):
export async function middleware(request: NextRequest) {
  // Update session (refreshes token if needed)
  const response = await updateSession(request);

  // You can add additional route protection logic here
  // For example, check user role, redirect based on auth state, etc.
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

**What's happening:**
- Middleware refreshes auth session before every request
- Makes session available to Server Components
- You can add route protection logic here if needed

### Pattern: Server Component Auth Check

```typescript
// app/dashboard/page.tsx
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const supabase = await createClient();

  // ALWAYS use getUser() in server code, never getSession()
  // getUser() validates the JWT with Supabase Auth server
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  // User is guaranteed to exist here
  // Fetch user-specific data (RLS will automatically filter)
  const { data: issues } = await supabase
    .from('issues')
    .select('*')
    .eq('user_id', user.id);

  return (
    <div>
      <h1>Welcome, {user.email}</h1>
      <p>You have {issues?.length || 0} issues</p>
      {/* dashboard content */}
    </div>
  );
}
```

**Critical Security Note:**
- **ALWAYS** use `supabase.auth.getUser()` in server code
- **NEVER** use `supabase.auth.getSession()` in server code
- `getSession()` reads from cookies without validation (can be tampered with)
- `getUser()` validates JWT with Supabase Auth server (secure)

**Why this matters:**
- Server Components can securely access cookies, headers, and databases
- RLS policies automatically enforce data access based on authenticated user
- No need for separate API routes for protected data

### Pattern: Login and Signup with Supabase

#### Login Server Action

```typescript
// app/login/actions.ts
'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const supabase = await createClient();

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  };

  const { error } = await supabase.auth.signInWithPassword(data);

  if (error) {
    redirect('/error');
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}
```

**What's happening:**
- Server Action receives form data
- Calls Supabase Auth to sign in
- Supabase sets auth cookies automatically
- Revalidates cache and redirects

#### Signup Server Action

```typescript
// app/login/actions.ts
export async function signup(formData: FormData) {
  const supabase = await createClient();

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  };

  const { error } = await supabase.auth.signUp({
    ...data,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
    },
  });

  if (error) {
    redirect('/error');
  }

  revalidatePath('/', 'layout');
  redirect('/check-email'); // Tell user to check their email
}
```

**What's happening:**
- Creates user account in Supabase
- Sends confirmation email (if email confirmation is enabled)
- User clicks link in email → goes to `/auth/confirm`
- That route exchanges token for session

#### Email Confirmation Route

```typescript
// app/auth/confirm/route.ts
import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as 'email' | null;
  const next = '/dashboard';

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = next;
  redirectTo.searchParams.delete('token_hash');
  redirectTo.searchParams.delete('type');

  if (token_hash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });

    if (!error) {
      redirectTo.searchParams.delete('next');
      return NextResponse.redirect(redirectTo);
    }
  }

  // Error - redirect to error page
  redirectTo.pathname = '/error';
  return NextResponse.redirect(redirectTo);
}
```

**What's happening:**
- User clicks confirmation link from email
- Link contains `token_hash` and `type` query params
- Route exchanges token for session
- Session is stored in cookies
- User is redirected to dashboard

#### Sign Out

```typescript
// app/auth/signout/route.ts
import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  // Check if user is logged in
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await supabase.auth.signOut();
  }

  revalidatePath('/', 'layout');
  return NextResponse.redirect(new URL('/login', req.url), {
    status: 302,
  });
}
```

**What's happening:**
- Signs out user from Supabase
- Clears auth cookies
- Revalidates cache
- Redirects to login

### Pattern: Client-Side Authentication (When Needed)

Sometimes you need auth in Client Components (e.g., for real-time subscriptions):

```typescript
// app/components/auth-button.tsx
'use client';

import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function AuthButton() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Get initial session
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      router.refresh(); // Refresh server components
    });

    return () => subscription.unsubscribe();
  }, [supabase, router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  if (!user) {
    return <a href="/login">Sign In</a>;
  }

  return (
    <div>
      <span>Hello, {user.email}</span>
      <button onClick={handleSignOut}>Sign Out</button>
    </div>
  );
}
```

**What's happening:**
- Uses browser client (works in Client Components)
- Listens for auth state changes
- Calls `router.refresh()` to update Server Components when auth changes
- This syncs client and server state

---

## Performance Optimization

### Pattern: Dynamic Imports for Heavy Components

```typescript
// app/issues/page.tsx
import dynamic from 'next/dynamic';

// Lazy load heavy components
const IssueChart = dynamic(
  () => import('@/components/features/issues/issue-chart'),
  {
    loading: () => <div>Loading chart...</div>,
    ssr: false, // Disable SSR if component requires browser APIs
  }
);

export default async function IssuesPage() {
  const supabase = await createClient();
  const { data: issues } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div>
      <IssuesList issues={issues || []} />
      <IssueChart issues={issues || []} />
    </div>
  );
}
```

### Pattern: Image Optimization

```typescript
import Image from 'next/image';

export function UserAvatar({ user }: { user: User }) {
  return (
    <Image
      src={user.avatarUrl}
      alt={user.name}
      width={40}
      height={40}
      className="rounded-full"
      priority={false} // Set to true for above-the-fold images
    />
  );
}
```

### Pattern: Metadata for SEO

```typescript
// app/issues/[id]/page.tsx
import type { Metadata } from 'next';
import { createClient } from '@/utils/supabase/server';

// In Next.js 16, params and searchParams are async in generateMetadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data: issue } = await supabase
    .from('issues')
    .select('title, description')
    .eq('id', id)
    .single();

  if (!issue) {
    return {
      title: 'Issue Not Found',
    };
  }

  return {
    title: issue.title,
    description: issue.description,
    openGraph: {
      title: issue.title,
      description: issue.description,
    },
  };
}

// For type completion, you can use PageProps<'/route'>
// export async function generateMetadata({
//   params,
// }: PageProps<'/issues/[id]'>): Promise<Metadata> {
//   const { id } = await params;
//   // ...
// }
```

---

## Migration Guide: Next.js 14 → 16

### 1. Async `params` and `searchParams`

**Next.js 14:**
```typescript
export default function Page({ params, searchParams }: {
  params: { id: string };
  searchParams: { q?: string };
}) {
  const id = params.id;
  const query = searchParams.q;
}
```

**Next.js 16:**
```typescript
// Server Components: params and searchParams are now Promises
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const { q } = await searchParams;
}

// Client Components: Use React's use() hook to unwrap the Promise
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
}

// For type safety, use PageProps helper:
import type { PageProps } from 'next';
export default async function Page(props: PageProps<'/issues/[id]'>) {
  const { id } = await props.params;
  const { q } = await props.searchParams;
}
```

### 2. React 19.2 Compatibility

**Next.js 16 uses React 19.2**, which includes:
- `useActionState` hook (replaces `useFormState` - `useFormState` is deprecated)
- Improved Server Components support
- Better Suspense boundaries
- The `use` hook for consuming promises in Client Components
- View Transitions, `useEffectEvent`, and Activity features

### 3. Server Functions/Server Actions are Stable

No need for `experimental.serverActions` flag. Server Functions (called Server Actions when used in forms) are enabled by default and stable in Next.js 16. They can be called from both Server and Client Components.

### 4. Improved TypeScript Support

Better type inference for:
- Server Components
- Server Actions
- Route handlers
- Metadata

### 5. Enhanced Caching

- Clear distinction between Request Memoization (single request) and Data Cache (persistent)
- More granular cache control with `revalidatePath` and `revalidateTag`
- Improved `unstable_cache` for custom caching
- When revalidation functions are called from Server Actions, the entire client router cache is cleared immediately

---

## Best Practices Summary

### ✅ Do

- Start with Server Components
- Use Server Actions for mutations
- Validate with Zod at boundaries
- Use TypeScript for type safety
- Cache intentionally
- Handle errors gracefully
- Use Suspense for loading states
- Colocate related code
- Write small, focused components

### ❌ Don't

- Don't use `'use client'` unless necessary
- Don't fetch data in Client Components
- Don't skip validation
- Don't use `any` type
- Don't cache everything
- Don't ignore errors
- Don't create "god" components
- Don't mix concerns

---

## Example: Complete Feature Implementation

Here's a complete example following Scott's methodology:

```typescript
// app/_lib/schemas.ts
import { z } from 'zod';

export const issueSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().min(1).max(1000),
});

export type IssueInput = z.infer<typeof issueSchema>;

// app/_lib/actions.ts
'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { issueSchema } from './schemas';
import type { ActionResult } from '@/lib/types';

export async function createIssue(
  formData: FormData
): Promise<ActionResult<Issue>> {
  const supabase = await createClient();

  // Validate session - ALWAYS use getUser() in server code
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Unauthorized' };
  }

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

  // Insert with Supabase - RLS policies will check permissions
  const { data: issue, error } = await supabase
    .from('issues')
    .insert({
      ...result.data,
      user_id: user.id, // Supabase uses snake_case
    })
    .select()
    .single();

  if (error) {
    return { ok: false, error: 'Failed to create issue' };
  }

  revalidatePath('/issues');
  return { ok: true, data: issue };
}

// app/components/features/issues/issue-form.tsx
'use client';

import { useActionState } from 'react';
import { createIssue } from '@/app/_lib/actions';

export function IssueForm() {
  const [state, action, pending] = useActionState(createIssue, null);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          required
          className="w-full px-3 py-2 border rounded"
        />
      </div>

      <div>
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          required
          rows={6}
          className="w-full px-3 py-2 border rounded"
        />
      </div>

      {state?.error && (
        <div className="text-red-500">{state.error}</div>
      )}

      {state?.issues && (
        <ul className="text-red-500">
          {state.issues.map((issue, i) => (
            <li key={i}>{issue.message}</li>
          ))}
        </ul>
      )}

      <button
        type="submit"
        disabled={pending}
        className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
      >
        {pending ? 'Creating...' : 'Create Issue'}
      </button>
    </form>
  );
}

// app/issues/page.tsx
import { createClient } from '@/utils/supabase/server';
import { IssueCard } from '@/components/features/issues/issue-card';
import { IssueForm } from '@/components/features/issues/issue-form';

export default async function IssuesPage() {
  const supabase = await createClient();

  // Fetch issues - RLS policies automatically filter based on user
  const { data: issues, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching issues:', error);
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Issues</h1>
      
      <div className="mb-8">
        <IssueForm />
      </div>

      <div className="grid gap-4">
        {issues?.map((issue) => (
          <IssueCard key={issue.id} issue={issue} />
        ))}
      </div>
    </div>
  );
}
```

---

## Common AI-Generated Code Patterns Explained

### Pattern 1: Why Does AI Always Use `async` in Page Components?

**AI often generates:**
```typescript
export default async function Page() {
  const data = await fetchData();
  return <div>{data}</div>;
}
```

**Why?**
- Next.js 16 Server Components can be async
- This lets you fetch data directly in the component
- No need for useEffect, useState, or loading states
- The server waits for data before sending HTML

**What AI might not tell you:**
- This only works in Server Components (no 'use client')
- If you need interactivity, you'll need Client Components
- You can mix both: Server Component fetches data, passes to Client Component

### Pattern 2: Why Does AI Use `'use server'` Everywhere?

**AI often generates:**
```typescript
'use server';

export async function doSomething() {
  // ...
}
```

**Why?**
- Server Actions are the modern way to handle mutations
- They're simpler than API routes
- They provide type safety
- They work seamlessly with forms

**What AI might not tell you:**
- You can't use browser APIs in Server Actions (no window, localStorage)
- They always run on the server, even if called from Client Components
- They're great for forms, but API routes are better for external APIs

### Pattern 3: Why Does AI Use Zod for Everything?

**AI often generates:**
```typescript
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function createUser(formData: FormData) {
  const result = schema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
  });
  
  if (!result.success) {
    return { error: 'Validation failed' };
  }
  // ...
}
```

**Why?**
- Form data from browsers is always strings (or FormData)
- You need to validate and convert types
- Zod provides runtime validation (TypeScript only checks at compile time)
- It catches errors before they hit your database

**What AI might not tell you:**
- You could use TypeScript alone, but it doesn't validate at runtime
- Zod ensures data is correct shape AND correct types
- It's especially important for user input (forms, API requests)

### Pattern 4: Why Does AI Use `revalidatePath` After Mutations?

**AI often generates:**
```typescript
export async function createIssue(formData: FormData) {
  const supabase = await createClient();
  await supabase.from('issues').insert(data);
  revalidatePath('/issues'); // Why this?
  return { success: true };
}
```

**Why?**
- Next.js caches pages for performance
- After creating data, the cache is stale
- `revalidatePath` tells Next.js: "This page's cache is invalid, rebuild it"
- Without this, users might see old data

**What AI might not tell you:**
- This invalidates the Data Cache, Full Route Cache, and Router Cache
- When called from a Server Action, the Router Cache is immediately cleared
- You can use `revalidateTag` for more granular control

### Pattern 5: Why Does AI Use `cache()` from React?

**AI often generates:**
```typescript
import { cache } from 'react';

const getData = cache(async () => {
  return await fetchData();
});
```

**Why?**
- If the same data is fetched multiple times in one request, `cache()` deduplicates
- Example: Layout and Page both call `getData()` → only fetches once
- This is request memoization (not persistent caching)

**What AI might not tell you:**
- This only works within a single request
- It's not persistent across requests
- For persistent caching, use `fetch` with cache options or `unstable_cache`

### Pattern 6: Why Does AI Always Use `await params`?

**AI often generates:**
```typescript
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // Why await?
  // ...
}
```

**Why?**
- In Next.js 16, `params` and `searchParams` are Promises
- This is a breaking change from Next.js 14
- You must await them in Server Components
- In Client Components, use React's `use()` hook

**What AI might not tell you:**
- This is async because Next.js can now generate params at request time
- It enables better streaming and performance
- TypeScript will error if you forget to await

### Pattern 7: Why Does AI Use `createClient()` Everywhere with Supabase?

**AI often generates:**
```typescript
const supabase = await createClient();
const { data } = await supabase.from('issues').select('*');
```

**Why?**
- Supabase needs different clients for browser vs server
- Browser client: `createClient()` from `utils/supabase/client.ts`
- Server client: `createClient()` from `utils/supabase/server.ts`
- Each client handles authentication differently (cookies vs localStorage)

**What AI might not tell you:**
- Server client reads auth from cookies (set by middleware)
- Browser client uses localStorage by default (but SSR package uses cookies)
- Always use the correct client for the context (server vs client)
- Never mix them - server client won't work in browser, browser client won't work on server

### Pattern 8: Why Does AI Always Use `getUser()` Instead of `getSession()`?

**AI often generates:**
```typescript
const { data: { user } } = await supabase.auth.getUser();
```

**Why?**
- `getUser()` validates the JWT with Supabase Auth server (secure)
- `getSession()` reads from cookies without validation (insecure)
- In server code, you MUST use `getUser()` for security

**What AI might not tell you:**
- `getSession()` can be tampered with by users
- `getUser()` makes a network request to validate (slightly slower, but secure)
- Always use `getUser()` in Server Components, Server Actions, Route Handlers
- `getSession()` is OK in Client Components (browser validates it)

### Pattern 9: Why Does AI Use RLS Policies?

**AI often generates SQL like:**
```sql
CREATE POLICY "Users can view own issues"
  ON issues FOR SELECT
  USING (auth.uid() = user_id);
```

**Why?**
- Row Level Security (RLS) enforces permissions at the database level
- Even if someone gets your API key, they can only see allowed data
- Policies check `auth.uid()` (the authenticated user's ID)
- More secure than checking permissions in application code

**What AI might not tell you:**
- RLS is enabled per table: `ALTER TABLE issues ENABLE ROW LEVEL SECURITY;`
- Without RLS, anyone with your API key can access all data
- Always enable RLS on tables with sensitive data
- Test your policies thoroughly - they're critical for security

---

## Debugging AI-Generated Next.js Code

### Common Issues When Using AI-Generated Code

#### Issue 1: "Cannot use hooks in Server Component"

**Error:**
```
Error: useState can only be used in Client Components
```

**What happened:**
- AI generated a Server Component (no 'use client')
- You tried to use useState, useEffect, or other hooks
- Hooks only work in Client Components

**Fix:**
```typescript
// Add 'use client' at the top
'use client';

import { useState } from 'react';

export default function Component() {
  const [state, setState] = useState(0);
  // Now it works
}
```

#### Issue 2: "Cannot access window/document in Server Component"

**Error:**
```
ReferenceError: window is not defined
```

**What happened:**
- Server Components run on the server (no browser APIs)
- You tried to access `window`, `document`, or `localStorage`

**Fix:**
```typescript
'use client'; // Make it a Client Component

export default function Component() {
  useEffect(() => {
    // Now window is available
    const width = window.innerWidth;
  }, []);
}
```

#### Issue 3: "Server Actions must be async"

**Error:**
```
Error: Server Actions must be async functions
```

**What happened:**
- You created a Server Action but forgot `async`

**Fix:**
```typescript
'use server';

export async function myAction() { // Must be async
  // ...
}
```

#### Issue 4: "Cannot read property of undefined" with params

**Error:**
```
TypeError: Cannot read property 'id' of undefined
```

**What happened:**
- In Next.js 16, params is a Promise
- You tried to access `params.id` without awaiting

**Fix:**
```typescript
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // Must await!
  // ...
}
```

#### Issue 5: "Form data is always strings"

**Issue:**
```typescript
const age = formData.get('age'); // This is a string "25", not number 25
```

**What happened:**
- FormData always returns strings
- You need to parse/validate with Zod

**Fix:**
```typescript
import { z } from 'zod';

const schema = z.object({
  age: z.coerce.number(), // Converts string to number
});

const result = schema.parse({
  age: formData.get('age'),
});
// result.age is now a number
```

#### Issue 6: "Supabase client not found" or "Cannot read property 'from'"

**Error:**
```
TypeError: Cannot read property 'from' of undefined
```

**What happened:**
- You're using the wrong client (browser client on server, or vice versa)
- Or you forgot to await `createClient()` in server code

**Fix:**
```typescript
// Server Component - use server client
import { createClient } from '@/utils/supabase/server';

export default async function Page() {
  const supabase = await createClient(); // Must await!
  const { data } = await supabase.from('issues').select('*');
}

// Client Component - use browser client
'use client';
import { createClient } from '@/utils/supabase/client';

export default function Component() {
  const supabase = createClient(); // No await needed
  // ...
}
```

#### Issue 7: "User is null" even though they're logged in

**Error:**
```typescript
const { data: { user } } = await supabase.auth.getUser();
// user is null
```

**What happened:**
- Session expired or invalid
- Middleware didn't refresh the session
- Using `getSession()` instead of `getUser()` in server code

**Fix:**
```typescript
// ALWAYS use getUser() in server code
const {
  data: { user },
  error,
} = await supabase.auth.getUser();

if (error || !user) {
  // Handle not authenticated
  redirect('/login');
}

// Make sure middleware is set up correctly
// It should call supabase.auth.getUser() to refresh tokens
```

#### Issue 8: "RLS policy violation" or "permission denied"

**Error:**
```
new row violates row-level security policy
```

**What happened:**
- RLS is enabled but no policy allows the operation
- Policy is checking wrong user ID
- User is not authenticated (auth.uid() returns null)

**Fix:**
```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'issues';

-- Check existing policies
SELECT * FROM pg_policies WHERE tablename = 'issues';

-- Create/update policy
CREATE POLICY "Users can insert own issues"
  ON issues FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**Debugging tips:**
- Make sure user is authenticated: `SELECT auth.uid();`
- Check policy conditions match your data structure
- Test policies in Supabase Dashboard SQL Editor

### How to Read AI-Generated Next.js Code

When AI generates Next.js code, ask yourself:

1. **Is this a Server or Client Component?**
   - Look for `'use client'` at the top
   - No directive = Server Component

2. **Where does this code run?**
   - Server Component = runs on server
   - Client Component = runs in browser
   - Server Action = runs on server (even if called from browser)

3. **What data does this need?**
   - Server Component = can fetch directly
   - Client Component = needs data passed as props or fetched client-side

4. **Is this async for a reason?**
   - Server Component async = fetching data
   - Server Action async = required by Next.js
   - Client Component async = usually unnecessary

### Mental Model: The Request Flow

When a user visits your Next.js app, here's what actually happens:

```
1. User clicks link → Browser requests /issues
2. Next.js server receives request
3. Server runs Server Components:
   - Layout components
   - Page component
   - Any nested Server Components
4. Server fetches data (database, APIs, etc.)
5. Server renders HTML with data
6. Server sends HTML + JavaScript to browser
7. Browser displays HTML immediately
8. JavaScript hydrates (makes it interactive)
9. Client Components become interactive
```

**Key insight:** The server does most of the work BEFORE sending to browser. This is why Next.js is fast.

### Debugging Checklist

When AI-generated code doesn't work:

- [ ] Is it a Server or Client Component? (check for 'use client')
- [ ] Are you using browser APIs? (needs 'use client')
- [ ] Are you using React hooks? (needs 'use client')
- [ ] Is params/searchParams awaited? (Next.js 16 requirement)
- [ ] Is the Server Action async? (required)
- [ ] Is form data validated? (use Zod)
- [ ] Is the cache revalidated after mutations? (use revalidatePath)
- [ ] Are you mixing Server and Client Component patterns? (common mistake)
- [ ] Using correct Supabase client? (server vs browser)
- [ ] Using `getUser()` not `getSession()` in server code? (security)
- [ ] RLS policies enabled and correct? (check Supabase dashboard)
- [ ] Middleware set up correctly? (refreshes session)

---

## Resources

### Next.js
- [Next.js 16 Documentation](https://nextjs.org/docs)
- [Next.js 16 App Router Guide](https://nextjs.org/docs/app)
- [Next.js 16 Release Notes](https://nextjs.org/blog/next-16)
- [Next.js Caching Guide](https://nextjs.org/docs/app/guides/caching)
- [Next.js Server Actions Guide](https://nextjs.org/docs/app/getting-started/updating-data)

### React
- [React 19 Documentation](https://react.dev)

### Supabase
- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth with Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/start)
- [Supabase SSR Package](https://supabase.com/docs/guides/auth/server-side/creating-a-client)

### Validation
- [Zod Documentation](https://zod.dev)

### Learning Resources
- [Scott Moss's Next.js Fundamentals Course](https://github.com/Hendrixer/next.js-fundamentals)
- [Supabase + Next.js Tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)

---

## Conclusion

Scott Moss's teaching methodology emphasizes:
1. **Practical, production-ready patterns**
2. **Type safety at every boundary**
3. **Server-first architecture**
4. **Small, composable components**
5. **Intentional caching and performance**

With Supabase integration:
6. **Row Level Security** - Database-level security with RLS policies
7. **Built-in Authentication** - Supabase Auth handles sessions, tokens, and security
8. **Automatic API** - PostgREST generates REST API from your database schema
9. **Real-time Support** - Built-in subscriptions for live data updates

By following these patterns with Next.js 16 and Supabase, you'll build maintainable, performant, type-safe, and secure applications.

### Key Takeaways

**For Bootcamp Graduates Building with AI:**
- Understand **why** AI generates certain patterns (Server Components, Server Actions, etc.)
- Know the difference between Server and Client Components
- Always validate with Zod (AI-generated code often skips this)
- Use Supabase's RLS for security (don't trust client-side checks)
- Always use `getUser()` in server code, never `getSession()`
- Set up middleware correctly (it refreshes auth tokens)
- Test your RLS policies thoroughly

**Remember:** AI generates code, but you need to understand it to debug and maintain it. This guide bridges that gap.

