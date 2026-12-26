type SessionStatusProps = {
  kind: "loading" | "error"
  message: string
}

export function SessionStatus({ kind, message }: SessionStatusProps) {
  const title = kind === "loading" ? "Loading stage session" : "Stage session unavailable"

  return (
    <main className="dark flex min-h-svh flex-col bg-background px-4 py-6 text-foreground md:px-6">
      <h1 className="text-base font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">{message}</p>
    </main>
  )
}
