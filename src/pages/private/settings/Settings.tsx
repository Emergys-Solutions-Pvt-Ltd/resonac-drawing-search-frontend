import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { FolderSync } from 'lucide-react';
import './Settings.css';

/** Settings section: a side menu of configuration pages, each rendered in the outlet. */
const SETTINGS_PAGES = [
  { to: '/settings/shared-folders', label: 'Shared Folders', icon: FolderSync },
];

const Settings: React.FC = () => {
  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted">Configure where drawings are read from and how the application behaves.</p>
      </div>

      <div className="settings-body">
        <nav className="settings-nav" aria-label="Settings sections">
          {SETTINGS_PAGES.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'settings-nav-item active' : 'settings-nav-item')}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <section className="settings-content">
          <Outlet />
        </section>
      </div>
    </div>
  );
};

export default Settings;
