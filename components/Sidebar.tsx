"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/",            label: "Ringkasan",       icon: "▦" },
  { href: "/departments", label: "Per Departemen",  icon: "▤" },
  { href: "/monthly",     label: "Per Bulan",       icon: "▦" },
  { href: "/category",    label: "Per Kategori",    icon: "▧" },
  { href: "/topic",       label: "Per Topik/Trainer", icon: "≣" },
];

export default function Sidebar({ reminderCount = 0 }: { reminderCount?: number }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  const Item = ({ href, label, icon, badge }: { href: string; label: string; icon: string; badge?: number }) => (
    <Link href={href} className={`nav-item ${isActive(href) ? "active" : ""}`}>
      <span aria-hidden style={{ width: 18, textAlign: "center" }}>{icon}</span>
      <span>{label}</span>
      {badge != null && badge > 0 && <span className="badge" style={{ background: "var(--red)", color: "#fff" }}>{badge}</span>}
    </Link>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-logo">
          <div className="brand-mark">T</div>
          <div>
            <div className="brand-title">Harper Malioboro</div>
            <div className="brand-sub">Training 2026 · Yogyakarta</div>
          </div>
        </div>
      </div>

      <div className="nav-section-title">Menu Utama</div>
      {MENU.map((n) => <Item key={n.href} {...n} />)}

      <div className="nav-section-title">Aksi</div>
      <Item href="/kelola" label="Kelola Data" icon="✎" />
      <Item href="/reminders" label="Reminder Training" icon="🔔" badge={reminderCount} />

      <div className="nav-section-title">Data</div>
      <Item href="/upload" label="Upload Excel" icon="↑" />
    </aside>
  );
}
