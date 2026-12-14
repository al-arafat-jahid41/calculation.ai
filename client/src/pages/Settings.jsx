import { ShieldCheck, Database, Palette, Bell } from 'lucide-react';
export default function Settings() {
  return <div><div className="page-heading"><div><span className="section-kicker">SYSTEM</span><h1>Settings</h1><p>Manage system preferences and account controls.</p></div></div><div className="settings-grid">
    {[['Security & Access', ShieldCheck, 'Roles, permissions and session controls'], ['Database', Database, 'MongoDB connection and data retention'], ['Appearance', Palette, 'Theme and dashboard preferences'], ['Notifications', Bell, 'Email and in-app notification rules']].map(([title, Icon, copy]) => <section className="setting-card" key={title}><div className="setting-icon"><Icon size={22} /></div><div><h3>{title}</h3><p>{copy}</p></div><button>Configure</button></section>)}
  </div></div>;
}
