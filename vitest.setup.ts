import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock next-auth
vi.mock('next-auth/react', () => ({
  useSession: vi.fn(() => ({
    data: {
      user: {
        id: 'test-user-id',
        name: 'Test User',
        email: 'test@bizflow.com',
      },
    },
    status: 'authenticated',
  })),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

// Mock next-themes
vi.mock('next-themes', () => ({
  useTheme: vi.fn(() => ({
    theme: 'light',
    setTheme: vi.fn(),
    resolvedTheme: 'light',
  })),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock TanStack Query
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(({ queryFn }: any) => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  })),
  useMutation: vi.fn(({ mutationFn }: any) => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
  })),
  QueryClient: vi.fn(() => ({
    invalidateQueries: vi.fn(),
    setQueryData: vi.fn(),
    getQueryData: vi.fn(),
  })),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
  usePathname: vi.fn(() => '/dashboard'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

// Mock lucide-react icons
vi.mock('lucide-react', async () => {
  // vi.mock factories are hoisted above imports, so React is loaded here.
  const React = await vi.importActual<typeof import('react')>('react');
  const icons = [
    'LayoutDashboard', 'Calendar', 'Wallet', 'ListChecks', 'BarChart2',
    'Settings', 'HelpCircle', 'ChevronLeft', 'ChevronRight', 'LogOut',
    'User', 'Plus', 'Download', 'Filter', 'Search', 'Edit', 'Trash2',
    'MoreHorizontal', 'Sparkles', 'Loader2', 'Bell', 'Menu', 'Moon', 'Sun',
    'TrendingUp', 'TrendingDown', 'PanelLeft', 'X', 'Check', 'AlertCircle',
    'FileText', 'ArrowRight', 'ArrowLeft', 'Home', 'CreditCard', 'DollarSign',
    'Target', 'PieChart', 'LineChart', 'Activity', 'RefreshCw', 'Save', 'XCircle'
  ];
  
  const mockComponents = icons.reduce((acc, name) => {
    // This is a .ts file, so no JSX: build the element with React.createElement.
    // TODO: justify any — icon props are arbitrary SVG attributes in tests.
    acc[name] = ({ className, ...props }: any) =>
      React.createElement('svg', { className, ...props, 'data-testid': `icon-${name.toLowerCase()}` });
    return acc;
  }, {} as Record<string, import('react').ComponentType<any>>);
  
  return mockComponents;
});

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
  },
  Toaster: () => null,
}));

// Mock @radix-ui/react-slot
vi.mock('@radix-ui/react-slot', () => ({
  Slot: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock class-variance-authority
vi.mock('class-variance-authority', () => ({
  cva: vi.fn((base: string) => {
    const fn = (...args: any[]) => args.filter(Boolean).join(' ');
    fn.base = base;
    return fn;
  }),
  VariantProps: vi.fn(),
}));

// Global test timeout
vi.setConfig({ testTimeout: 10000 });

// Cleanup after each test
afterEach(() => {
  vi.clearAllMocks();
});