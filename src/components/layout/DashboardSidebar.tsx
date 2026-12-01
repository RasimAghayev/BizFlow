'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  LayoutDashboard,
  Calendar,
  Wallet,
  ListChecks,
  BarChart2,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Target,
  Shield,
  Briefcase,
  Eye,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSession } from 'next-auth/react';

const navigationItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Calendar',
    href: '/dashboard/calendar',
    icon: Calendar,
  },
  {
    title: 'Revenue',
    href: '/dashboard/revenue',
    icon: Wallet,
  },
  {
    title: 'Expenses',
    href: '/dashboard/expenses',
    icon: ListChecks,
  },
  {
    title: 'Budgets',
    href: '/dashboard/budgets',
    icon: Target,
  },
  {
    title: 'Recurring',
    href: '/dashboard/recurring',
    icon: Repeat,
  },
  {
    title: 'Analytics',
    href: '/dashboard/analytics',
    icon: BarChart2,
  },
];

const secondaryItems = [
  {
    title: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
  },
  {
    title: 'Help',
    href: '/dashboard/help',
    icon: HelpCircle,
  },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { state } = useSidebar();
  const { data: session } = useSession();

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'owner':
        return (
          <Shield className="h-3 w-3 text-yellow-500" />
        );
      case 'accountant':
        return (
          <Briefcase className="h-3 w-3 text-blue-500" />
        );
      case 'viewer':
        return (
          <Eye className="h-3 w-3 text-gray-500" />
        );
      default:
        return null;
    }
  };

  return (
    <SidebarProvider defaultOpen>
      <TooltipProvider delayDuration={200}>
        <Sidebar className="border-r bg-sidebar-background transition-all duration-300" collapsible="icon">
          <SidebarHeader className="flex h-16 items-center px-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                <BarChart2 className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-sidebar-foreground">BizFlow</span>
            </div>
          </SidebarHeader>
          <SidebarContent className="flex flex-col h-[calc(100vh-3.5rem)]">
            <ScrollArea className="flex-1 overflow-y-auto">
              <SidebarGroup>
                <SidebarGroupLabel>Navigation</SidebarGroupLabel>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <SidebarMenuButton
                            asChild
                            className={cn(
                              'gap-2 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground',
                              state === 'collapsed' && 'justify-center'
                            )}
                            tooltip={state === 'collapsed' ? item.title : undefined}
                          >
                            <Link
                              href={item.href}
                              className={cn(
                                'flex items-center gap-2 w-full',
                                pathname === item.href && 'bg-sidebar-accent text-sidebar-accent-foreground'
                              )}
                            >
                              <item.icon className="h-4 w-4 flex-shrink-0" />
                              <span className="truncate">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="w-auto">
                          <p>{item.title}</p>
                        </TooltipContent>
                      </Tooltip>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
              <SidebarGroup>
                <SidebarGroupLabel>More</SidebarGroupLabel>
                <SidebarMenu>
                  {secondaryItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <SidebarMenuButton
                            asChild
                            className={cn(
                              'gap-2 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground',
                              state === 'collapsed' && 'justify-center'
                            )}
                            tooltip={state === 'collapsed' ? item.title : undefined}
                          >
                            <Link
                              href={item.href}
                              className={cn(
                                'flex items-center gap-2 w-full',
                                pathname === item.href && 'bg-sidebar-accent text-sidebar-accent-foreground'
                              )}
                            >
                              <item.icon className="h-4 w-4 flex-shrink-0" />
                              <span className="truncate">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="w-auto">
                          <p>{item.title}</p>
                        </TooltipContent>
                      </Tooltip>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            </ScrollArea>
          </SidebarContent>
          <SidebarFooter className="p-4 space-y-2">
            <SidebarSeparator />
            {session?.user && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton
                    asChild
                    className="gap-2 justify-start w-full"
                  >
                    <div className="flex items-center gap-2 w-full">
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-primary-foreground" />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex items-center gap-1">
                          <p className="font-medium truncate">{session.user.name || session.user.email}</p>
                          {getRoleBadge((session.user as any).role)}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                      </div>
                    </div>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right" className="w-auto">
                  <p>Signed in as {session.user.email}</p>
                </TooltipContent>
              </Tooltip>
            )}
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">
                &copy; {new Date().getFullYear()} BizFlow
              </p>
              {session && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              )}
              <SidebarTrigger className="-ml-1" aria-label="Toggle sidebar" />
            </div>
          </SidebarFooter>
        </Sidebar>
      </TooltipProvider>
    </SidebarProvider>
  );
}

export function MobileSidebarTrigger() {
  const { toggleSidebar } = useSidebar();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="lg:hidden"
      onClick={toggleSidebar}
      aria-label="Toggle menu"
    >
      <ChevronLeft className="h-4 w-4" />
    </Button>
  );
}