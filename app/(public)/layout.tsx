import { Footer } from "@/components/site/footer"
import { Navbar, type NavUser } from "@/components/site/navbar"
import { getSession } from "@/lib/session"

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  const user: NavUser | null = session
    ? { username: session.username, role: session.role, image: session.image }
    : null

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-coach px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Navbar user={user} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
