import { PageHero } from "@/components/shared/page-hero";
import { StatCard } from "@/features/statistics/components/user/stat-card";
import { ItemCard } from "@/features/reports/components/item-card";
import { LayoutDashboard, Package, Search, FileText, Megaphone } from "lucide-react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { getUserDashboard } from "@/features/statistics/server/dashboard.query";

type Props = {
  stats: NonNullable<Awaited<ReturnType<typeof getUserDashboard>>>;
  viewerName: string;
};

export function UserDashboard({ stats, viewerName }: Props) {
  const { activeAnnouncement, statLost, statFound, statMyReports, recentLost, recentFound } = stats;
  const todayStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Bagian sambutan */}
      <PageHero
        variant="large"
        icon={LayoutDashboard}
        title={`Selamat datang, ${viewerName.split(' ')[0]}!`}
        subtitle={todayStr}
      >
        <Link
          href="/dashboard/report/lost"
          className="hidden sm:flex items-center justify-center gap-2 bg-white px-4 py-2.5 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all group"
        >
          <Package size={16} className="text-red-500" strokeWidth={2.5} />
          <span className="text-sm font-bold text-slate-800">Lapor Hilang</span>
        </Link>
        <Link
          href="/dashboard/report/found"
          className="hidden sm:flex items-center justify-center gap-2 bg-white px-4 py-2.5 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all group"
        >
          <Search size={16} className="text-green-600" strokeWidth={2.5} />
          <span className="text-sm font-bold text-slate-800">Lapor Ditemukan</span>
        </Link>
      </PageHero>

      {/* Pemberitahuan pengumuman */}
      {activeAnnouncement && (
        <div
          className="rounded-xl md:rounded-2xl p-4 md:p-5 flex items-start gap-3 md:gap-4 relative overflow-hidden"
          style={{
            background: 'rgba(255, 237, 213, 0.4)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(253, 186, 116, 0.5)',
            boxShadow: '0 4px 16px rgba(234, 88, 12, 0.05)'
          }}
        >
          <div className="absolute left-0 top-0 bottom-0 w-1 md:w-1.5 bg-orange-500" />
          <div className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 bg-white" style={{ boxShadow: '0 2px 8px rgba(234,88,12,0.1)' }}>
            <Megaphone className="w-[18px] h-[18px] md:w-5 md:h-5 text-orange-600" />
          </div>
          <div className="flex-1 mt-0.5">
            <h3 className="text-sm md:text-[15px] font-bold text-orange-950">{activeAnnouncement.title}</h3>
            <p className="text-xs md:text-[13px] text-orange-700 font-medium mt-0.5 md:mt-1">{activeAnnouncement.content}</p>
          </div>
        </div>
      )}

      {/* Ringkasan statistik */}
      <div className="flex sm:grid sm:grid-cols-3 gap-3 md:gap-5 overflow-x-auto pb-2 sm:pb-0 snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="w-[240px] sm:w-auto shrink-0 snap-center">
          <StatCard icon={Package} value={statLost} label="Barang Hilang" color="#EA580C" />
        </div>
        <div className="w-[240px] sm:w-auto shrink-0 snap-center">
          <StatCard icon={Search} value={statFound} label="Barang Ditemukan" color="#F97316" />
        </div>
        <div className="w-[240px] sm:w-auto shrink-0 snap-center">
          <StatCard icon={FileText} value={statMyReports} label="Laporan Saya" color="#C2410C" />
        </div>
      </div>

      {/* Tindakan cepat khusus perangkat seluler */}
      <div className="grid grid-cols-2 gap-3 sm:hidden">
        <Link
          href="/dashboard/report/lost"
          className="flex flex-col gap-2 p-4 rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
            <Package size={18} className="text-red-500" />
          </div>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B' }}>Lapor Hilang</p>
            <p style={{ fontSize: '11px', color: '#94A3B8' }}>Buat laporan</p>
          </div>
        </Link>
        <Link
          href="/dashboard/report/found"
          className="flex flex-col gap-2 p-4 rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
            <Search size={18} className="text-green-600" />
          </div>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B' }}>Lapor Ditemukan</p>
            <p style={{ fontSize: '11px', color: '#94A3B8' }}>Buat laporan</p>
          </div>
        </Link>
      </div>

      {/* Barang hilang terbaru */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1E293B' }}>Barang Hilang Terbaru</h2>
          <Link href="/dashboard/lost-items" className="flex items-center gap-1 text-orange-600 hover:underline" style={{ fontSize: '13px', fontWeight: 500 }}>
            Lihat Semua <ArrowRight size={14} />
          </Link>
        </div>

        {recentLost.length === 0 ? (
           <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-slate-200 p-8 text-center">
             <p className="text-slate-500 text-sm">Belum ada laporan barang hilang.</p>
           </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {recentLost.map(report => (
              <ItemCard key={report.id} report={{
                id: report.id,
                type: report.type,
                status: report.status,
                itemName: report.itemName,
                location: report.location,
                date: report.date,
                category: { name: report.category.name, imageUrl: report.category.imageUrl },
                reportImageUrl: report.images[0]?.url,
              }} />
            ))}
          </div>
        )}
      </div>

      {/* Barang ditemukan terbaru */}
      <div>
        <div className="flex items-center justify-between mb-4 mt-2">
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1E293B' }}>Barang Ditemukan Terbaru</h2>
          <Link href="/dashboard/found-items" className="flex items-center gap-1 text-orange-600 hover:underline" style={{ fontSize: '13px', fontWeight: 500 }}>
            Lihat Semua <ArrowRight size={14} />
          </Link>
        </div>

        {recentFound.length === 0 ? (
           <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-slate-200 p-8 text-center">
             <p className="text-slate-500 text-sm">Belum ada laporan barang ditemukan.</p>
           </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {recentFound.map(report => (
              <ItemCard key={report.id} report={{
                 id: report.id,
                 type: report.type,
                 status: report.status,
                 itemName: report.itemName,
                 location: report.location,
                 date: report.date,
                 category: { name: report.category.name, imageUrl: report.category.imageUrl }
              }} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
