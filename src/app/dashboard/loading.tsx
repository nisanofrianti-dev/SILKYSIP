export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-brand-cream p-6 lg:p-10">
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-44 bg-brand-ivory rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="h-32 bg-brand-ivory rounded-3xl" />
          <div className="h-32 bg-brand-ivory rounded-3xl" />
          <div className="h-32 bg-brand-ivory rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
