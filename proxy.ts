import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Proxy Next.js 16 — s'exécute sur CHAQUE requête avant le rendu (Node.js runtime).
 * Deux rôles :
 * 1. Rafraîchir automatiquement la session Supabase (token JWT)
 * 2. Rediriger vers /login si l'utilisatrice n'est pas connectée
 */
export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Met à jour les cookies dans la requête et la réponse
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          reponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            reponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Rafraîchit le token si nécessaire et vérifie la session. `getClaims` vérifie le
  // jeton localement si le projet utilise des clés de signature asymétriques (sinon,
  // il appelle Supabase Auth comme `getUser`). La page refait une vérification complète.
  const { data: claimsData } = await supabase.auth.getClaims()
  const user = claimsData?.claims?.sub ? claimsData.claims : null

  const { pathname } = request.nextUrl

  // Page proche publique (lien sans compte). `/proches` seul reste protégé.
  const estLienProchePublic = pathname.startsWith('/proches/')

  // Redirige vers /login si non connectée (sauf pour /login et /auth/*)
  // /api/aliments : table CIQUAL (données publiques ANSES), sans donnée personnelle.
  const estPagePublique =
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth') ||
    estLienProchePublic ||
    pathname.startsWith('/api/aliments') ||
    // Raccourcis iPhone : sans session, protégés par la clé privée (vérifiée dans la route).
    pathname.startsWith('/api/raccourci/') ||
    // Tâche quotidienne Vercel : sans session, protégée par CRON_SECRET dans la route.
    pathname.startsWith('/api/cron/')
  if (!user && !estPagePublique) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Redirige vers l'accueil si déjà connectée et sur /login
  if (user && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return reponse
}

// Le proxy s'applique à toutes les routes sauf les assets statiques
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|workbox-.*\\.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
