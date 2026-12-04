export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-brand-cream flex items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-6 animate-pulse">
        <div className="h-12 bg-brand-ivory rounded-2xl w-1/3" />
        <div className="h-64 bg-brand-ivory rounded-3xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-56 bg-brand-ivory rounded-3xl" />
          <div className="h-56 bg-brand-ivory rounded-3xl" />
          <div className="h-56 bg-brand-ivory rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
