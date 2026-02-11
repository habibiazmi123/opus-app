import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        {/* Logo/Brand */}
        <div className="space-y-4">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-[var(--color-primary)] to-blue-400 bg-clip-text text-transparent">
            ViralClip AI
          </h1>
          <p className="text-xl text-[var(--color-muted-foreground)]">
            Transform long-form videos into viral-ready short clips with AI
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="p-6 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 transition-colors">
            <div className="text-4xl mb-4">🎬</div>
            <h3 className="text-lg font-semibold mb-2">Smart Clipping</h3>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              AI detects the most engaging moments automatically
            </p>
          </div>

          <div className="p-6 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 transition-colors">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-lg font-semibold mb-2">Virality Score</h3>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              Rank clips by their potential to go viral
            </p>
          </div>

          <div className="p-6 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 transition-colors">
            <div className="text-4xl mb-4">✨</div>
            <h3 className="text-lg font-semibold mb-2">Auto Captions</h3>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              Word-by-word captions with highlights and emojis
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-12 space-y-4">
          <Link href="/login" className="px-8 py-4 bg-[var(--color-primary)] text-[var(--color-background)] font-semibold rounded-lg hover:opacity-90 transition-opacity">
            Get Started
          </Link>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Backend API and AI service coming soon...
          </p>
        </div>

        {/* Status */}
        <div className="mt-12 p-4 rounded-lg bg-[var(--color-muted)]/50 border border-[var(--color-border)]">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            <span className="text-green-400">●</span> Frontend: Ready | 
            <span className="text-yellow-400"> ●</span> Backend: In Progress | 
            <span className="text-yellow-400"> ●</span> AI Service: In Progress
          </p>
        </div>
      </div>
    </div>
  );
}
