export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-brand-cream p-6 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 bg-brand-ivory rounded-3xl" />
          <div className="h-28 bg-brand-ivory rounded-3xl" />
          <div className="h-28 bg-brand-ivory rounded-3xl" />
          <div className="h-28 bg-brand-ivory rounded-3xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-brand-ivory rounded-3xl" />
          <div className="h-72 bg-brand-ivory rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
