export function SkeletonBlock({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-obsidian-elevated/80 ${className}`}
    />
  );
}

export function CardGridSkeleton({ count = 3 }) {
  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading dossiers">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="dossier-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-5 w-24 rounded-full" />
          </div>
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-3 w-1/3" />
          <div className="space-y-2 pt-2">
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-5/6" />
          </div>
          <div className="flex items-center justify-between border-t border-dossier-border pt-4">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-8 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6" aria-label="Loading analytics">
      <div className="space-y-3 border-b border-dossier-border pb-6">
        <SkeletonBlock className="h-5 w-32" />
        <SkeletonBlock className="h-8 w-64" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="dossier-card space-y-3 p-5">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-7 w-32" />
            <SkeletonBlock className="h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="dossier-card p-6 lg:col-span-6">
          <SkeletonBlock className="h-[320px] w-full" />
        </div>
        <div className="dossier-card space-y-4 p-6 lg:col-span-6">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="space-y-2">
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-2 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6" aria-label="Loading workspace">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-28" />
        <SkeletonBlock className="h-9 w-40" />
      </div>
      <div className="dossier-card space-y-3 p-6">
        <SkeletonBlock className="h-5 w-36" />
        <SkeletonBlock className="h-7 w-72 max-w-full" />
        <SkeletonBlock className="h-4 w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="dossier-card space-y-3 p-4">
              <SkeletonBlock className="h-5 w-20" />
              <SkeletonBlock className="h-4 w-3/4" />
              <SkeletonBlock className="h-3 w-full" />
            </div>
          ))}
        </div>
        <div className="dossier-card h-[480px] p-5 lg:col-span-4">
          <SkeletonBlock className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}
