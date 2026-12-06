'use client'

export default function Tienda() {
  return (
    <main className="flex min-h-[55vh] items-center justify-center bg-background px-4 py-16 text-foreground">
      <section className="w-full max-w-3xl rounded-3xl border border-surface-border bg-surface/50 px-6 py-14 text-center shadow-xl shadow-black/10 sm:px-12 sm:py-20">
        <div className="mx-auto mb-6 h-px w-16 bg-accent/70" />
        <div className="mx-auto mt-6 h-px w-16 bg-accent/70" />
      </section>
    </main>
  )
}