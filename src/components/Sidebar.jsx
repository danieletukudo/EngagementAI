import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Video, LogOut, Menu, History, Sun, Moon, Database } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTheme } from './ThemeProvider';

export default function Sidebar() {
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Video, label: 'Live Session', path: '/live' },
    { icon: History, label: 'History', path: '/history' },
    { icon: Users, label: 'Register', path: '/register' },
  ];

  return (
    <>
      {/* Mobile Trigger */}
      <button 
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 right-4 z-50 p-2 bg-background border border-border rounded-md text-foreground shadow-sm"
      >
        <Menu size={20} />
      </button>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-background border-r border-border transition-transform duration-300 lg:translate-x-0 flex flex-col",
        isMobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground">
              <Database size={18} />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-none tracking-tight">Engagement AI</h1>
              <p className="text-[10px] text-muted-foreground font-mono mt-0.5">v2.4.0-stable</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-secondary text-secondary-foreground" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border space-y-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
              <span>Theme</span>
            </span>
            <span className="text-xs font-mono opacity-50 capitalize">{theme}</span>
          </button>

          {/* User Profile */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-border bg-card">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
              AD
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">Admin User</p>
              <p className="text-[10px] text-muted-foreground truncate">admin@system.local</p>
            </div>
            <button 
              onClick={() => window.location.href = '/'}
              className="text-muted-foreground hover:text-destructive transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
