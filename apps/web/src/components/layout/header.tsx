'use client';

import { Bell, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Header() {
  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-30 px-6 flex items-center justify-between">
      {/* Search Bar (Future Feature) */}
      <div className="hidden md:flex items-center w-full max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-muted/50 border-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground/70 text-sm"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-4 ml-auto">
        <button className="relative p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
        </button>
        
        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-blue-500 overflow-hidden ring-2 ring-background">
          {/* Avatar placeholder */}
          <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white">
            AZ
          </div>
        </div>
      </div>
    </header>
  );
}
