export default function DashboardLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      <div className="h-24 bg-gold/5 dark:bg-white/5 rounded-2xl w-2/3 mx-auto" />
      <div className="h-52 bg-gold/5 dark:bg-white/5 rounded-3xl" />
      <div className="space-y-3">
        <div className="h-20 bg-gold/5 dark:bg-white/5 rounded-xl" />
        <div className="h-20 bg-gold/5 dark:bg-white/5 rounded-xl" />
        <div className="h-20 bg-gold/5 dark:bg-white/5 rounded-xl" />
      </div>
    </div>
  )
}
