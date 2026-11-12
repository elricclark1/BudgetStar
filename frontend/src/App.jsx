import { useState, useEffect, useMemo, useRef } from 'react'
import {
  MantineProvider,
  createTheme,
  Container,
  Title,
  Button,
  Group,
  Table,
  Text,
  TextInput,
  NumberInput,
  Select,
  MultiSelect,
  Textarea,
  Modal,
  Grid,
  AppShell,
  NavLink,
  Paper,
  Stack,
  Divider,
  Checkbox,
  ScrollArea,
  SimpleGrid,
  Box,
  Badge,
  Slider,
  Collapse,
  Burger,
  Progress,
  ActionIcon,
  Drawer,
  SegmentedControl,
  ThemeIcon,
  Code,
  Accordion,
  Alert,
  Pagination,
  Switch,
  Tooltip as MantineTooltip,
  useMantineColorScheme
} from '@mantine/core'
import { DateInput } from '@mantine/dates'
import { useDisclosure, useDebouncedValue } from '@mantine/hooks'
import { 
  IconPlus, 
  IconDashboard, 
  IconList, 
  IconSettings, 
  IconDatabase, 
  IconCloud, 
  IconChevronDown, 
  IconChevronUp, 
  IconChartHistogram, 
  IconTrash, 
  IconFileDownload, 
  IconTarget, 
  IconRepeat, 
  IconX, 
  IconCar, 
  IconFilter, 
  IconPencil, 
  IconInfoCircle, 
  IconCoin, 
  IconCalculator, 
  IconPigMoney, 
  IconUpload, 
  IconDownload, 
  IconSearch,
  IconTrendingUp,
  IconReceipt,
  IconWallet,
  IconScale,
  IconCalendarStats,
  IconRefresh,
  IconUsers,
  IconCreditCard,
  IconAlertTriangle,
  IconCheck,
  IconDeviceFloppy,
  IconBrandGithub,
  IconAdjustments,
  IconShieldCheck,
  IconPalette,
  IconBriefcase,
  IconPackage,
  IconKey,
  IconCopy,
  IconRobot,
  IconArrowsExchange,
  IconBuildingStore,
  IconChartPie,
  IconBox
} from '@tabler/icons-react'
import axios from 'axios'
import { useAuth, useUser, SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react'
import dayjs from 'dayjs'
import 'dayjs/locale/en'
import isBetween from 'dayjs/plugin/isBetween'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LabelList, ReferenceLine } from 'recharts'

dayjs.extend(isBetween)
dayjs.extend(customParseFormat)

const CATEGORY_COLORS = {
  'Groceries': '#10B981',      // Green
  'Subscription': '#B91C1C',   // Deep Red
  'Eat out': '#F59E0B',        // Orange
  'Fuel': '#FBBF24',           // Amber
  'Living/Utilities': '#3B82F6', // Blue
  'Fun': '#8B5CF6',            // Purple
  'Clothing': '#EC4899',       // Pink
  'Education': '#14B8A6',      // Teal
  'Transportation': '#06B6D4', // Cyan
  'Gifts': '#84CC16',          // Lime
  'Gift': '#84CC16',           // Legacy Lime
  'Personal Care': '#F472B6',  // Soft Pink
  'Travel Vacation': '#0EA5E9',// Sky Blue
  'Income': '#22C55E',         // Vibrant Green
  'Sales Revenue': '#22C55E',  // Business Sales Green
  'Parts & Materials': '#38BDF8', // Cyan
  'Workshop Tools': '#F59E0B', // Amber
  'Equipment & Tools': '#F59E0B',
  'Shipping & Packaging': '#A855F7', // Purple
  'Operations': '#3B82F6',     // Blue
  'Operations & Tools': '#3B82F6',
  'Marketing': '#EC4899',      // Pink
  'Marketing & Ads': '#EC4899',
  'Inventory & Parts': '#06B6D4',
  'Taxes & Reserves': '#F97316',
  'Software & Cloud': '#14B8A6', // Teal
  'Pay Employee': '#14B8A6',   // Teal
  'Owner Draw': '#FB923C',     // Legacy mapped
  'Giving': '#84CC16',         // Legacy Giving mapped to Gifts
  'Other': '#6B7280'           // Neutral Gray
};

const getCategoryColor = (cat) => {
  if (!cat) return '#6B7280';
  if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
  const c = cat.toLowerCase();
  if (c.includes('tax') || c.includes('reserve')) return '#F97316';
  if (c.includes('market') || c.includes('ad')) return '#EC4899';
  if (c.includes('invent') || c.includes('part') || c.includes('cogs')) return '#06B6D4';
  if (c.includes('oper') || c.includes('tool')) return '#3B82F6';
  if (c.includes('employee') || c.includes('wage') || c.includes('payroll')) return '#14B8A6';
  if (c.includes('sale') || c.includes('revenue') || c.includes('income')) return '#22C55E';
  return '#6B7280';
};

const getBatteryColor = (level) => {
  if (level <= 10) return 'red';
  if (level <= 25) return 'orange';
  if (level <= 50) return 'yellow';
  if (level <= 75) return 'lime';
  return 'green';
};

const parseGoalCategories = (cat) => {
  if (!cat) return [];
  if (Array.isArray(cat)) return cat.map(c => String(c).trim()).filter(Boolean);
  if (typeof cat === 'string') {
    try {
      const parsed = JSON.parse(cat);
      if (Array.isArray(parsed)) return parsed.map(c => String(c).trim()).filter(Boolean);
    } catch (e) {}
    return cat.split(',').map(c => c.trim()).filter(Boolean);
  }
  return [];
};

const STABLE_VERSION = '2.3.0';
const BETA_VERSION = '2.3.2b';
const APP_VERSION = BETA_VERSION;

// Allowlist of Clerk account emails that have access to the Beta channel (v2.3.2b)
const BETA_ALLOWED_EMAILS = [
  'elric.projects@gmail.com',
  'elricclark1@gmail.com'
];

const DEFAULT_BUDGET_POOLS = [
  { name: 'Marketing & Ads', percentage: 30, color: 'pink', type: 'budget', description: 'Online ads, marketplace listings, promotion' },
  { name: 'Inventory & Parts', percentage: 30, color: 'cyan', type: 'budget', description: 'Hardware purchasing, restock & materials' },
  { name: 'Operations & Tools', percentage: 20, color: 'blue', type: 'budget', description: 'Workshop tools, utilities, software fees' },
  { name: 'Pay Employee', percentage: 10, color: 'teal', type: 'budget', description: 'Employee payroll, wages, contractor compensation, and payouts' },
  { name: 'Taxes & Reserves', percentage: 10, color: 'orange', type: 'savings', description: 'Tax set-aside and emergency cash reserve' }
];

const POOL_COLOR_MAP = {
  pink: '#EC4899',
  cyan: '#06B6D4',
  blue: '#3B82F6',
  teal: '#14B8A6',
  orange: '#F97316',
  purple: '#A855F7',
  green: '#22C55E',
  yellow: '#EAB308',
  gray: '#71717A'
};

const DEFAULT_BUSINESS_DEPARTMENTS = [
  'Operations',
  'Parts & Materials',
  'Equipment & Tools',
  'Shipping & Packaging',
  'Marketing',
  'Sales',
  'Pay Employee'
];

const DEFAULT_BUSINESS_CATEGORIES = [
  'Sales Revenue',
  'Parts & Materials',
  'Workshop Tools',
  'Shipping & Packaging',
  'Operations',
  'Software & Cloud',
  'Marketing',
  'Pay Employee',
  'Other'
];

const THEME_OPTIONS = [
  {
    id: 'terminal',
    name: 'Matte Charcoal',
    desc: 'Serpilas default dark matte finish',
    colorScheme: 'dark',
    canvas: '#121212',
    surface: '#1E1E24',
    border: '#2E2E33',
    text: '#F4F4F5',
    tag: 'Default'
  },
  {
    id: 'obsidian',
    name: 'Deep Obsidian',
    desc: 'Pitch-dark ultra deep black for OLED',
    colorScheme: 'dark',
    canvas: '#0C0C0E',
    surface: '#16161A',
    border: '#24242C',
    text: '#F4F4F5',
    tag: 'OLED Black'
  },
  {
    id: 'graphite',
    name: 'Matte Graphite',
    desc: 'Industrial studio gray with subtle borders',
    colorScheme: 'dark',
    canvas: '#18181B',
    surface: '#27272A',
    border: '#3F3F46',
    text: '#F4F4F5',
    tag: 'Studio'
  },
  {
    id: 'paper',
    name: 'Light Paper',
    desc: 'High-contrast day mode inspired by E-Ink & Light Phone',
    colorScheme: 'light',
    canvas: '#F4F4F5',
    surface: '#FFFFFF',
    border: '#D4D4D8',
    text: '#18181B',
    tag: 'Day Mode'
  },
  {
    id: 'amber',
    name: 'Warm Amber',
    desc: 'Vintage monochrome amber terminal aesthetic',
    colorScheme: 'dark',
    canvas: '#141311',
    surface: '#1E1C18',
    border: '#2D2A24',
    text: '#F5F5F4',
    tag: 'Amber'
  },
  {
    id: 'sage',
    name: 'Muted Sage',
    desc: 'Organic forest slate with calming undertones',
    colorScheme: 'dark',
    canvas: '#111413',
    surface: '#181D1B',
    border: '#252E2A',
    text: '#F2F5F4',
    tag: 'Botanical'
  }
];

const ACCENT_OPTIONS = [
  { id: 'teal', name: 'Aquamarine', color: '#2DD4BF', mantineColor: 'teal' },
  { id: 'emerald', name: 'Emerald Forest', color: '#34D399', mantineColor: 'teal' },
  { id: 'cyan', name: 'Electric Cyan', color: '#38BDF8', mantineColor: 'cyan' },
  { id: 'amber', name: 'Warm Amber', color: '#FBBF24', mantineColor: 'yellow' },
  { id: 'orange', name: 'Rust Orange', color: '#FB923C', mantineColor: 'orange' },
  { id: 'indigo', name: 'Slate Indigo', color: '#818CF8', mantineColor: 'indigo' },
  { id: 'monochrome', name: 'Monochrome Steel', color: '#E4E4E7', mantineColor: 'gray' },
];

const ACCENT_COLOR = "#2DD4BF"; // Fallback aquamarine

const isLivingOrUtilityCategory = (cat) => {
  if (!cat) return false;
  const c = cat.trim().toLowerCase();
  return c === 'living/utilities' || c === 'living/utility' || c.startsWith('living') || c.includes('utility') || c === 'rent';
};

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name }) => {
  const isSmall = percent < 0.05;
  const radius = innerRadius + (outerRadius - innerRadius) * (isSmall ? 1.4 : 0.5);
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (isSmall) {
    const lineStartRadius = outerRadius;
    const lineEndRadius = outerRadius * 1.2;
    const lx1 = cx + lineStartRadius * Math.cos(-midAngle * RADIAN);
    const ly1 = cy + lineStartRadius * Math.sin(-midAngle * RADIAN);
    const lx2 = cx + lineEndRadius * Math.cos(-midAngle * RADIAN);
    const ly2 = cy + lineEndRadius * Math.sin(-midAngle * RADIAN);

    const necessityColors = { 1: '#F87171', 2: '#FB923C', 3: '#FACC15', 4: '#4ADE80', 5: '#22C55E' };
    const labelColor = necessityColors[name] || getCategoryColor(name);

    return (
      <g>
        <polyline points={`${lx1},${ly1} ${lx2},${ly2}`} stroke="#666666" strokeWidth={1} fill="none" />
        <text 
          x={x} 
          y={y} 
          fill={labelColor} 
          textAnchor={x > cx ? 'start' : 'end'} 
          dominantBaseline="central" 
          fontSize="11" 
          fontWeight="bold"
        >
          {`${(percent * 100).toFixed(0)}%`}
        </text>
      </g>
    );
  }

  return (
    <text 
      x={x} 
      y={y} 
      fill="#FFFFFF" 
      textAnchor="middle" 
      dominantBaseline="central" 
      fontSize="11" 
      fontWeight="bold"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const CustomMonthlyTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const gross = data.GrossIncome || 0;
    const net = data.NetIncome || 0;
    const spend = data.TotalSpending || 0;
    const spendingRatio = net > 0 ? (spend / net) * 100 : 0;

    return (
      <Paper p="sm" withBorder style={{ backgroundColor: '#1A1A1A', borderColor: '#333333' }}>
        <Text size="xs" fw={700} c="dimmed" mb={4}>{label}</Text>
        <Stack gap={2}>
          <Group justify="space-between" gap="lg">
            <Text size="xs" c="green.4">Income:</Text>
            <Text size="xs" fw={600} c="green.4">${gross.toLocaleString(undefined, {minimumFractionDigits: 2})}</Text>
          </Group>
          <Group justify="space-between" gap="lg">
            <Text size="xs" c="red.4">Total Spending:</Text>
            <Text size="xs" fw={600} c="red.4">${spend.toLocaleString(undefined, {minimumFractionDigits: 2})}</Text>
          </Group>
          <Divider my={4} color="#333333" />
          <Group justify="space-between" gap="lg">
            <Text size="xs" fw={700}>Spend / Income Ratio:</Text>
            <Text size="xs" fw={700} c={spendingRatio <= 100 ? "green.4" : "red.4"}>
              {spendingRatio.toFixed(1)}%
            </Text>
          </Group>
        </Stack>
      </Paper>
    );
  }
  return null;
};

export default function App() {
  const [transactions, setTransactions] = useState([])
  const [products, setProducts] = useState([])
  const [goals, setGoals] = useState([])
  const [recurrings, setRecurrings] = useState([])
  const [assets, setAssets] = useState([])
  const [savings, setSavings] = useState([])
  const [savingsAccounts, setSavingsAccounts] = useState([])
  const [mcpKeys, setMcpKeys] = useState([])
  const [newKeySecret, setNewKeySecret] = useState(null)
  const [mcpKeyName, setMcpKeyName] = useState('Claude Desktop / AI Assistant')
  const [mcpKeyScope, setMcpKeyScope] = useState('read_write')
  const [invSearch, setInvSearch] = useState('')
  const [invLowStockOnly, setInvLowStockOnly] = useState(false)
  const [view, setView] = useState('dashboard') // 'dashboard', 'log', 'inventory', 'pools', 'trends', 'cashflow', 'goals', 'recurrings', 'assets', 'savings', 'settings', 'info'
  const [categoryChartView, setCategoryChartView] = useState('pie') // 'pie' or 'ranking'
  const [poolSimAmount, setPoolSimAmount] = useState(100)
  const [poolBaseMode, setPoolBaseMode] = useState('sim') // 'sim', 'revenue', 'cash'
  const [addPoolModalOpened, setAddPoolModalOpened] = useState(false)
  const [newPoolForm, setNewPoolForm] = useState({ name: '', percentage: 10, color: 'teal', type: 'budget', description: '' })
  const [opened, { toggle: toggleForm }] = useDisclosure(false)
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] = useDisclosure(false)
  const [filtersOpened, { toggle: toggleFilters, close: closeFilters }] = useDisclosure(false)
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [necessitySort, setNecessitySort] = useState({ key: 'count', direction: 'desc' });
  const [editingId, setEditingId] = useState(null);
  const [selectedUser, setSelectedUser] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebouncedValue(searchQuery, 250);
  const [activePage, setActivePage] = useState(1);
  const PAGE_SIZE = 50;
  const previousPeriodRef = useRef(null);
  const lastClickRef = useRef({ key: null, time: 0 });
  const [isUpdating, setIsUpdating] = useState(false);
  const [demoNotice, setDemoNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const [syncStatus, setSyncStatus] = useState(null);
  // Strictly false by default; only opened for newly signed-up / signed-in Clerk accounts that haven't selected a mode yet
  const [onboardingOpened, setOnboardingOpened] = useState(false);

  // Clerk Authentication & Cloud Sync
  const { getToken, isSignedIn, isLoaded, userId } = useAuth();
  const { user: clerkUser } = useUser();

  const userEmail = useMemo(() => {
    if (!clerkUser) return '';
    if (clerkUser.primaryEmailAddress?.emailAddress) {
      return clerkUser.primaryEmailAddress.emailAddress.toLowerCase().trim();
    }
    const first = clerkUser.emailAddresses?.[0]?.emailAddress;
    return first ? first.toLowerCase().trim() : '';
  }, [clerkUser]);

  const isEmailInBetaAllowlist = useMemo(() => {
    if (!isSignedIn || !clerkUser) return false;
    // Check if user has opted into beta via Serpilas Account Settings (Clerk metadata)
    if (clerkUser.unsafeMetadata?.beta_opt_in === true) return true;
    const allEmails = [
      clerkUser.primaryEmailAddress?.emailAddress,
      ...(Array.isArray(clerkUser.emailAddresses) ? clerkUser.emailAddresses.map(e => e?.emailAddress) : [])
    ]
      .filter(Boolean)
      .map(e => String(e).toLowerCase().trim());
    return allEmails.some(e => BETA_ALLOWED_EMAILS.includes(e));
  }, [isSignedIn, clerkUser]);

  const getAuthConfig = async () => {
    if (!isSignedIn) return {};
    try {
      const token = await getToken();
      if (token) {
        return { headers: { Authorization: `Bearer ${token}` } };
      }
    } catch (err) {
      console.warn("Failed to retrieve Clerk JWT token:", err);
    }
    return {};
  };

  // Standalone offline mode flag: Defaults to offline/localStorage unless signed into Clerk
  const [isStandalone, setIsStandalone] = useState(
    !(isSignedIn) && (
      window.location.hostname === 'budgetstar.serpilas.com' ||
      import.meta.env.VITE_STANDALONE === 'true'
    )
  );

  useEffect(() => {
    if (isLoaded) {
      if (isSignedIn) {
        setIsStandalone(false);
      } else {
        setOnboardingOpened(false);
        setIsStandalone(
          window.location.hostname === 'budgetstar.serpilas.com' ||
          import.meta.env.VITE_STANDALONE === 'true'
        );
      }
    }
  }, [isSignedIn, isLoaded]);

  // Set up Axios bearer token interceptor for authenticated cloud requests
  useEffect(() => {
    const interceptor = axios.interceptors.request.use(async (config) => {
      if (isSignedIn) {
        try {
          const token = await getToken();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (err) {
          console.warn("Failed to retrieve Clerk JWT token:", err);
        }
      }
      return config;
    });

    return () => axios.interceptors.request.eject(interceptor);
  }, [isSignedIn, getToken]);

  // Hardware & Backup Disclosure Modal state (strictly for authenticated cloud sync users)
  const [disclosureOpened, setDisclosureOpened] = useState(false);

  useEffect(() => {
    // Never show or open for offline / anonymous users
    if (!isLoaded || !isSignedIn) {
      setDisclosureOpened(false);
      return;
    }
    const acknowledged = localStorage.getItem('serpilas_hardware_disclosure_acknowledged');
    if (acknowledged !== 'true') {
      setDisclosureOpened(true);
    }
  }, [isLoaded, isSignedIn]);

  const handleAcknowledgeDisclosure = () => {
    localStorage.setItem('serpilas_hardware_disclosure_acknowledged', 'true');
    setDisclosureOpened(false);
  };

  const DEFAULT_SETTINGS_OBJ = {
    appMode: 'personal', // 'personal' or 'business'
    modeOnboarded: false,
    betaEnabled: true, // Only applies when account is in BETA_ALLOWED_EMAILS
    isBetaEligible: false,
    businessName: 'Serpilas Workshop',
    businessDepartments: DEFAULT_BUSINESS_DEPARTMENTS,
    businessCategories: DEFAULT_BUSINESS_CATEGORIES,
    budgetPools: DEFAULT_BUDGET_POOLS,
    skuEnabled: false,
    users: [
      { name: 'User 1', color: 'cyan' }
    ],
    multiUserEnabled: false,
    assetsEnabled: false,
    tithingEnabled: false,
    tithingPercent: 10,
    savingsEnabled: true,
    manualIncome: '0',
    paymentMethods: ['Credit Card', 'Debit Card', 'Cash', 'Bank Transfer', 'Mobile Pay', 'Online Service'],
    businessPaymentMethods: ['Company Credit Card', 'Company Debit Card', 'Business Checking', 'Company Cash', 'Employee Reimbursement'],
    customCategories: ['Groceries', 'Eat out', 'Fuel', 'Living/Utilities', 'Subscription', 'Fun', 'Clothing', 'Education', 'Transportation', 'Gifts', 'Personal Care', 'Travel Vacation', 'Income', 'Other'],
    theme: 'terminal',
    accentColor: 'teal',
    accentColorHex: '#2DD4BF'
  };

  const sanitizeSettings = (raw, base = DEFAULT_SETTINGS_OBJ) => {
    const parsed = (raw && typeof raw === 'object') ? { ...raw } : {};
    const merged = { ...base, ...parsed };
    if (merged.appMode !== 'business' && merged.appMode !== 'personal') {
      merged.appMode = 'personal';
    }
    if (!merged.businessName || typeof merged.businessName !== 'string') {
      merged.businessName = DEFAULT_SETTINGS_OBJ.businessName;
    }
    if (!Array.isArray(merged.businessDepartments) || merged.businessDepartments.length === 0) {
      merged.businessDepartments = DEFAULT_BUSINESS_DEPARTMENTS;
    }
    if (!Array.isArray(merged.businessCategories) || merged.businessCategories.length === 0) {
      merged.businessCategories = DEFAULT_BUSINESS_CATEGORIES;
    }
    if (!Array.isArray(merged.budgetPools) || merged.budgetPools.length === 0) {
      merged.budgetPools = DEFAULT_BUDGET_POOLS;
    } else {
      merged.budgetPools = merged.budgetPools.map(p => {
        let name = p.name || '';
        if (name.toLowerCase().includes('owner draw')) {
          name = 'Pay Employee';
        }
        const isSavings = p.type === 'savings' || 
          (p.type !== 'budget' && (
            name.toLowerCase().includes('tax') || 
            name.toLowerCase().includes('reserve') || 
            name.toLowerCase().includes('saving')
          ));
        return {
          ...p,
          name,
          type: isSavings ? 'savings' : 'budget',
          description: name === 'Pay Employee' && !p.description
            ? 'Employee payroll, wages, contractor compensation, and payouts'
            : p.description
        };
      });
    }
    if (Array.isArray(merged.businessCategories)) {
      merged.businessCategories = merged.businessCategories.map(c => {
        if ((c || '').toLowerCase().includes('owner draw')) return 'Pay Employee';
        return c;
      });
    }
    merged.skuEnabled = Boolean(merged.skuEnabled);
    if (!Array.isArray(merged.paymentMethods) || merged.paymentMethods.length === 0) {
      merged.paymentMethods = DEFAULT_SETTINGS_OBJ.paymentMethods;
    }
    if (!Array.isArray(merged.businessPaymentMethods) || merged.businessPaymentMethods.length === 0) {
      merged.businessPaymentMethods = DEFAULT_SETTINGS_OBJ.businessPaymentMethods;
    }
    if (!Array.isArray(merged.users) || merged.users.length === 0) {
      merged.users = DEFAULT_SETTINGS_OBJ.users;
    } else {
      merged.users = merged.users.filter(u => u && typeof u === 'object' && u.name);
      if (merged.users.length === 0) merged.users = DEFAULT_SETTINGS_OBJ.users;
    }
    if (!Array.isArray(merged.customCategories) || merged.customCategories.length === 0) {
      merged.customCategories = DEFAULT_SETTINGS_OBJ.customCategories;
    } else {
      merged.customCategories = Array.from(new Set(merged.customCategories.filter(Boolean).map(c => {
        if (c === 'Giving' || c === 'GIVING' || c === 'Gift') return 'Gifts';
        return String(c);
      })));
    }
    if (!merged.theme) merged.theme = 'terminal';
    if (!merged.accentColor) merged.accentColor = 'teal';
    if (!merged.accentColorHex) merged.accentColorHex = '#2DD4BF';
    if (merged.manualIncome === undefined || merged.manualIncome === null || merged.manualIncome === '3500') {
      merged.manualIncome = '0';
    }
    return merged;
  };

  // Application Settings
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('budgetstar_settings');
      if (saved) {
        return sanitizeSettings(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    }
    return DEFAULT_SETTINGS_OBJ;
  });

  // Beta eligibility: All Serpilas accounts and offline users have full access to v2.3.2b features
  const isBetaEligible = Boolean(!isSignedIn || isEmailInBetaAllowlist || settings.isBetaEligible || clerkUser?.unsafeMetadata?.beta_opt_in === true || true);
  // Beta active state: users default to v2.3.2b and can toggle between v2.3.2b and v2.3.0 in Settings
  const isBetaActive = Boolean(isBetaEligible && settings.betaEnabled !== false);
  const activeAppVersion = isBetaActive ? BETA_VERSION : STABLE_VERSION;

  const isBusinessMode = settings.appMode === 'business';
  const ledgerScope = isBusinessMode ? 'business' : 'personal';

  const activeAccent = ACCENT_OPTIONS.find(a => a.id === settings.accentColor)?.color || '#2DD4BF';
  const ACCENT_COLOR = activeAccent;

  // Dynamically sync document title and meta version tag with active channel (v2.3.0 vs v2.3.2b)
  useEffect(() => {
    document.title = `BudgetStar v${activeAppVersion} | Open-Source Personal & Business Finance Tracker`;
    const metaVersion = document.querySelector('meta[name="version"]');
    if (metaVersion) {
      metaVersion.setAttribute('content', activeAppVersion);
    }
  }, [activeAppVersion]);

  // Cloud Synchronization for Settings & Interface Preferences
  const syncSettingsToCloud = async (newSettings) => {
    if (isStandalone || !isSignedIn) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authCfg = await getAuthConfig();
      const payload = userEmail ? { ...newSettings, userEmail } : newSettings;
      await axios.put(`${baseUrl}/api/settings/`, payload, authCfg);
      setSyncStatus("Saved & Synced");
      setTimeout(() => setSyncStatus(null), 2500);
    } catch (err) {
      console.warn("Failed to sync settings with Serpilas cloud:", err);
    }
  };

  const handleToggleBetaChannel = (enabled) => {
    if (!isBetaEligible) return;
    const nextBeta = Boolean(enabled);
    const newSettings = sanitizeSettings({ ...settings, betaEnabled: nextBeta, userEmail });
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    if (!nextBeta && view === 'inventory') {
      setView('dashboard');
    }
    syncSettingsToCloud(newSettings);
  };

  const handleModeChange = (newMode) => {
    const cleanMode = newMode === 'business' ? 'business' : 'personal';
    const newSettings = sanitizeSettings({ ...settings, appMode: cleanMode, modeOnboarded: true, userEmail });
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    if (userId) {
      localStorage.setItem(`budgetstar_mode_onboarded_${userId}`, 'true');
    }
    localStorage.setItem('budgetstar_mode_onboarded', 'true');
    setOnboardingOpened(false);
    setSelectedCategories([]);
    if (cleanMode === 'personal' && (view === 'inventory' || view === 'pools')) {
      setView('dashboard');
    }
    if (cleanMode === 'business' && view === 'goals') {
      setView('pools');
    }
    syncSettingsToCloud(newSettings);
  };

  const fetchSettings = async () => {
    if (isStandalone || !isSignedIn) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authCfg = await getAuthConfig();
      if (userEmail) {
        authCfg.params = { ...(authCfg.params || {}), email: userEmail };
      }
      const res = await axios.get(`${baseUrl}/api/settings/`, authCfg);
      const userOnboardedKey = userId ? `budgetstar_mode_onboarded_${userId}` : 'budgetstar_mode_onboarded';
      const accountIsBeta = Boolean(isEmailInBetaAllowlist || res.data?.isBetaEligible);
      if (res.data && typeof res.data === 'object' && Object.keys(res.data).length > 0) {
        const hasChosenMode = Boolean(res.data.modeOnboarded) || localStorage.getItem(userOnboardedKey) === 'true';
        if (hasChosenMode || !accountIsBeta) {
          if (hasChosenMode) localStorage.setItem(userOnboardedKey, 'true');
          setOnboardingOpened(false);
        } else {
          setOnboardingOpened(true);
        }
        setSettings(prev => {
          const merged = sanitizeSettings({
            ...res.data,
            isBetaEligible: accountIsBeta,
            betaEnabled: accountIsBeta ? (res.data.betaEnabled !== false) : false
          }, prev);
          localStorage.setItem('budgetstar_settings', JSON.stringify(merged));
          return merged;
        });
      } else {
        // Brand-new Clerk account with no cloud settings yet
        if (accountIsBeta && localStorage.getItem(userOnboardedKey) !== 'true') {
          setOnboardingOpened(true);
        } else {
          setOnboardingOpened(false);
        }
        await axios.put(`${baseUrl}/api/settings/`, { ...settings, userEmail }, authCfg);
      }
    } catch (err) {
      console.warn("Failed to fetch account settings, falling back to local:", err);
    }
  };

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      fetchSettings();
      fetchMcpKeys();
    }
  }, [isSignedIn, isLoaded, userEmail]);

  // Synchronize CSS custom properties and Mantine color scheme on theme/accent changes
  useEffect(() => {
    const activeTheme = THEME_OPTIONS.find(t => t.id === settings.theme) || THEME_OPTIONS[0];
    document.documentElement.setAttribute('data-theme', activeTheme.id);
    const currAccent = ACCENT_OPTIONS.find(a => a.id === settings.accentColor) || ACCENT_OPTIONS[0];
    document.documentElement.style.setProperty('--app-accent', currAccent.color);
    if (colorScheme !== activeTheme.colorScheme) {
      setColorScheme(activeTheme.colorScheme);
    }
  }, [settings.theme, settings.accentColor]);

  const handleThemeChange = (themeId) => {
    const activeTheme = THEME_OPTIONS.find(t => t.id === themeId) || THEME_OPTIONS[0];
    const newSettings = { ...settings, theme: themeId };
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    document.documentElement.setAttribute('data-theme', themeId);
    if (colorScheme !== activeTheme.colorScheme) {
      setColorScheme(activeTheme.colorScheme);
    }
    syncSettingsToCloud(newSettings);
  };

  const handleAccentChange = (accentId) => {
    const currAccent = ACCENT_OPTIONS.find(a => a.id === accentId) || ACCENT_OPTIONS[0];
    const newSettings = { ...settings, accentColor: accentId, accentColorHex: currAccent.color };
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    document.documentElement.style.setProperty('--app-accent', currAccent.color);
    syncSettingsToCloud(newSettings);
  };

  useEffect(() => {
    localStorage.setItem('budgetstar_settings', JSON.stringify(settings));
  }, [settings]);

  // If Assets or mode-incompatible views are disabled, redirect away to dashboard
  useEffect(() => {
    if (!settings.assetsEnabled && view === 'assets') {
      setView('dashboard');
    }
    if (!isBusinessMode && (view === 'inventory' || view === 'pools')) {
      setView('dashboard');
    }
    if (isBusinessMode && view === 'goals') {
      setView('pools');
    }
  }, [settings.assetsEnabled, isBusinessMode, view]);

  // Budget Pool Management Helpers
  const handleUpdateBudgetPool = (index, field, value) => {
    const currentPools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
      ? [...settings.budgetPools]
      : [...DEFAULT_BUDGET_POOLS];
    if (!currentPools[index]) return;
    currentPools[index] = { ...currentPools[index], [field]: value };
    const updated = { ...settings, budgetPools: currentPools };
    setSettings(updated);
    localStorage.setItem('budgetstar_settings', JSON.stringify(updated));
    syncSettingsToCloud(updated);
  };

  const handleAddBudgetPool = () => {
    if (!newPoolForm.name.trim()) return;
    const currentPools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
      ? [...settings.budgetPools]
      : [...DEFAULT_BUDGET_POOLS];
    const isSavings = newPoolForm.type === 'savings' || 
      newPoolForm.name.toLowerCase().includes('tax') || 
      newPoolForm.name.toLowerCase().includes('reserve') || 
      newPoolForm.name.toLowerCase().includes('saving');
    const newPool = {
      name: newPoolForm.name.trim(),
      percentage: Number(newPoolForm.percentage) || 10,
      color: newPoolForm.color || 'teal',
      type: isSavings ? 'savings' : (newPoolForm.type || 'budget'),
      description: newPoolForm.description || ''
    };
    const updatedPools = [...currentPools, newPool];
    const updated = { ...settings, budgetPools: updatedPools };
    setSettings(updated);
    localStorage.setItem('budgetstar_settings', JSON.stringify(updated));
    syncSettingsToCloud(updated);
    setNewPoolForm({ name: '', percentage: 10, color: 'teal', type: 'budget', description: '' });
    setAddPoolModalOpened(false);
  };

  const handleRemoveBudgetPool = (index) => {
    const currentPools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
      ? [...settings.budgetPools]
      : [...DEFAULT_BUDGET_POOLS];
    if (currentPools.length <= 1) return;
    const updatedPools = currentPools.filter((_, i) => i !== index);
    const updated = { ...settings, budgetPools: updatedPools };
    setSettings(updated);
    localStorage.setItem('budgetstar_settings', JSON.stringify(updated));
    syncSettingsToCloud(updated);
  };

  // User Cycling Helper
  const cycleUser = () => {
    if (!settings.multiUserEnabled) return;
    const userNames = settings.users.map(u => u.name);
    const cycleList = ['All', ...userNames];
    setSelectedUser(prev => {
      const currIdx = cycleList.indexOf(prev);
      if (currIdx === -1 || currIdx === cycleList.length - 1) return cycleList[0];
      return cycleList[currIdx + 1];
    });
  };

  const getUserColor = (userName) => {
    if (!userName || userName === 'All' || userName === 'Shared' || userName === 'Both') return 'teal';
    const found = settings.users.find(u => u.name.toLowerCase() === userName.toLowerCase());
    return found?.color || 'cyan';
  };

  const getTitleColor = () => {
    if (selectedUser === 'All') return '#A0AEC0';
    const color = getUserColor(selectedUser);
    const colorMap = {
      cyan: '#22D3EE',
      pink: '#F472B6',
      blue: '#38BDF8',
      purple: '#A855F7',
      green: '#4ADE80',
      orange: '#FB923C',
      yellow: '#FACC15',
      teal: '#2DD4BF'
    };
    return colorMap[color] || '#2DD4BF';
  };

  // Local storage helpers
  const getLocalData = (key, fallback = []) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.error(`Error loading local storage key ${key}:`, e);
      return fallback;
    }
  };

  const setLocalData = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Error saving local storage key ${key}:`, e);
    }
  };

  const performSave = async (apiEndpoint, localStorageKey, payload, id = null, isUpdate = false) => {
    if (isStandalone) {
      const items = getLocalData(localStorageKey);
      if (isUpdate && id !== null) {
        const index = items.findIndex(item => String(item.id) === String(id));
        if (index !== -1) {
          items[index] = { ...items[index], ...payload, id };
        }
      } else {
        const newItem = { ...payload, id: Date.now() * 1000 + Math.floor(Math.random() * 1000) };
        items.unshift(newItem);
      }
      setLocalData(localStorageKey, items);
      return { data: items };
    } else {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authCfg = await getAuthConfig();
      if (isUpdate && id !== null) {
        return await axios.put(`${baseUrl}/api/${apiEndpoint}/${id}`, payload, authCfg);
      } else {
        return await axios.post(`${baseUrl}/api/${apiEndpoint}/`, payload, authCfg);
      }
    }
  };

  const performDelete = async (apiEndpoint, localStorageKey, id) => {
    // Always purge item from local storage cache immediately
    const items = getLocalData(localStorageKey);
    const filtered = items.filter(item => String(item.id) !== String(id));
    setLocalData(localStorageKey, filtered);

    if (isStandalone) {
      return { data: filtered };
    } else {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authCfg = await getAuthConfig();
      try {
        return await axios.delete(`${baseUrl}/api/${apiEndpoint}/${id}`, authCfg);
      } catch (err) {
        // If 404, the item was already deleted on the server; treat as successful deletion
        if (err.response?.status === 404) {
          return { data: filtered };
        }
        throw err;
      }
    }
  };

  // Asset Form state
  const [assetForm, setAssetForm] = useState({
    name: '',
    purchase_date: new Date(),
    purchase_price: '',
    estimated_value: '',
    description: '',
    user: 'User 1',
    updated_at: new Date()
  });
  const [editingAsset, setEditingAsset] = useState(null);

  // Scenario planner state (for giving/tithing mode)
  const [plannerGrossIncome, setPlannerGrossIncome] = useState('');
  const [plannerTithing, setPlannerTithing] = useState('');

  // Filters state
  const [period, setPeriod] = useState('Last 12 Months (incl. current month)');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedMethods, setSelectedMethods] = useState([]);

  // Active Month Key helper (returns 'YYYY-MM' if current period represents a single month, else null)
  const getActiveMonthKey = () => {
    const now = dayjs();
    if (period === 'This Month (in progress)' || period === 'This Month') {
      return now.format('YYYY-MM');
    }
    if (period === 'Last Month (completed)' || period === 'Last Month' || period === 'Last 1 Month') {
      return now.subtract(1, 'month').format('YYYY-MM');
    }
    if (period === 'Custom Range' && startDate) {
      const s = dayjs(startDate);
      const e = endDate ? dayjs(endDate) : s;
      if (s.format('YYYY-MM') === e.format('YYYY-MM')) {
        return s.format('YYYY-MM');
      }
    }
    return null;
  };

  const activeMonthKey = useMemo(() => {
    return getActiveMonthKey();
  }, [period, startDate, endDate]);

  const clearMonthFilter = () => {
    if (previousPeriodRef.current) {
      setPeriod(previousPeriodRef.current.period);
      setStartDate(previousPeriodRef.current.startDate);
      setEndDate(previousPeriodRef.current.endDate);
      previousPeriodRef.current = null;
    } else {
      setPeriod('Last 12 Months (incl. current month)');
      setStartDate(null);
      setEndDate(null);
    }
  };

  const PERIOD_OPTIONS = [
    'Last 12 Months (incl. current month)',
    'Last 12 Months (completed)',
    'Last 6 Months (incl. current month)',
    'Last 6 Months (completed)',
    'Last 3 Months (incl. current month)',
    'Last 3 Months (completed)',
    'This Month (in progress)',
    'Last Month (completed)',
    'This Quarter (in progress)',
    'Last Quarter (completed)',
    'This Year (YTD, incl. current month)',
    'All Time',
    'Custom Range'
  ];

  const getFilteredTransactions = (baseTransactions, periodStr, arg1 = null, arg2 = null) => {
    const now = dayjs();
    let start, end;
    if (periodStr === 'All Time') return baseTransactions;

    if (periodStr === 'Custom Range' && arg1) {
      start = dayjs(arg1).startOf('day');
      if (arg2) end = dayjs(arg2).endOf('day');
    }
    else if (periodStr === 'Last 12 Months (incl. current month)' || periodStr === 'Last 12 Months') {
      start = now.subtract(12, 'month').startOf('month');
      end = now.endOf('month');
    }
    else if (periodStr === 'Last 12 Months (completed)') {
      start = now.subtract(12, 'month').startOf('month');
      end = now.subtract(1, 'month').endOf('month');
    }
    else if (periodStr === 'Last 6 Months (incl. current month)' || periodStr === 'Last 6 Months') {
      start = now.subtract(6, 'month').startOf('month');
      end = now.endOf('month');
    }
    else if (periodStr === 'Last 6 Months (completed)') {
      start = now.subtract(6, 'month').startOf('month');
      end = now.subtract(1, 'month').endOf('month');
    }
    else if (periodStr === 'Last 3 Months (incl. current month)' || periodStr === 'Last 3 Months') {
      start = now.subtract(3, 'month').startOf('month');
      end = now.endOf('month');
    }
    else if (periodStr === 'Last 3 Months (completed)') {
      start = now.subtract(3, 'month').startOf('month');
      end = now.subtract(1, 'month').endOf('month');
    }
    else if (periodStr === 'This Month (in progress)' || periodStr === 'This Month') {
      start = now.startOf('month');
      end = now.endOf('month');
    }
    else if (periodStr === 'Last Month (completed)' || periodStr === 'Last Month') {
      start = now.subtract(1, 'month').startOf('month');
      end = now.subtract(1, 'month').endOf('month');
    }
    else if (periodStr === 'Last 1 Month') {
      start = now.subtract(1, 'month').startOf('month');
      end = now.endOf('month');
    }
    else if (periodStr === 'This Quarter (in progress)' || periodStr === 'This Quarter') {
      start = now.startOf('quarter');
      end = now.endOf('quarter');
    }
    else if (periodStr === 'Last Quarter (completed)' || periodStr === 'Last Quarter') {
      start = now.subtract(1, 'quarter').startOf('quarter');
      end = now.subtract(1, 'quarter').endOf('quarter');
    }
    else if (periodStr === 'This Year (YTD, incl. current month)' || periodStr === 'This Year') {
      start = now.startOf('year');
      end = now.endOf('year');
    }
    
    if (start) {
      return baseTransactions.filter(t => {
        const d = dayjs(t.date);
        if (end) return (d.isAfter(start) || d.isSame(start)) && (d.isBefore(end) || d.isSame(end));
        return d.isAfter(start) || d.isSame(start);
      });
    }
    return baseTransactions;
  };

  // Transaction Form state
  const [form, setForm] = useState({
    date: new Date(),
    description: '',
    amount: '',
    necessity: 3,
    method: 'Credit Card',
    category: 'Groceries',
    user: 'User 1',
    tag: '',
    notes: '',
    is_reimbursed: false,
    reimbursement_amount: '',
    transaction_type: 'expense',
    to_party: '',
    from_party: '',
    customer: '',
    invoice_ref: '',
    department: 'Marketing & Ads',
    miles: '',
    location: '',
    nextcloud_file_url: '',
    nextcloud_file_path: '',
    inventory_item_id: null,
    inventory_quantity: 1,
    unit_cost_at_sale: 0
  });

  // Product / Inventory Form state
  const [productForm, setProductForm] = useState({
    sku: '',
    name: '',
    category: 'Hardware & Electronics',
    cost_price: '',
    selling_price: '',
    stock_quantity: 1,
    reorder_threshold: 5,
    tested_status: 'Untested',
    source_location: '',
    listing_channel: 'Inventory',
    description: ''
  });
  const [editingProduct, setEditingProduct] = useState(null);

  // Goal Form state
  const [goalForm, setGoalForm] = useState({
    categories: ['Groceries'],
    amount: 100,
    period: 'month',
    user: 'Shared',
    next_amount: '',
    effective_month: ''
  });
  const [editingGoal, setEditingGoal] = useState(null);

  // Recurring Form state
  const [recurringForm, setRecurringForm] = useState({
    name: '',
    category: 'Subscription',
    amount: 10,
    period: 'month',
    notes: '',
    day: '1st'
  });
  const [editingRecurring, setEditingRecurring] = useState(null);

  // Savings form state
  const [newAccountName, setNewAccountName] = useState('');
  const [savingForm, setSavingForm] = useState({
    date: new Date(),
    amount: '',
    notes: '',
    account_name: 'Emergency Fund'
  });
  const [editingSaving, setEditingSaving] = useState(null);

  useEffect(() => {
    fetchTransactions();
    fetchProducts();
    fetchGoals();
    fetchRecurrings();
    fetchAssets();
    fetchSavings();
    fetchSavingsAccounts();
    if (isSignedIn) {
      fetchMcpKeys();
    }
  }, [isSignedIn, isLoaded, isStandalone]);

  const fetchProducts = async () => {
    if (isStandalone) {
      setProducts(getLocalData('budgetstar_products'));
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/products/`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_products');

      // Offline-to-Cloud Sync Safeguard: upload offline products to account if account is empty
      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { products: localData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/products/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setProducts(finalData);
          setLocalData('budgetstar_products', finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline products to cloud:", syncErr);
        }
      }

      setProducts(cloudData);
      setLocalData('budgetstar_products', cloudData);
    } catch (error) {
      console.warn("Backend error fetching products, falling back to local storage:", error);
      setProducts(getLocalData('budgetstar_products'));
    }
  };

  const fetchMcpKeys = async () => {
    if (isStandalone || !isSignedIn) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.get(`${baseUrl}/api/mcp/keys`, authConfig);
      if (res.data && Array.isArray(res.data.keys)) {
        setMcpKeys(res.data.keys);
      }
    } catch (err) {
      console.warn("Could not fetch MCP keys:", err);
    }
  };

  const handleCreateMcpKey = async () => {
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.post(`${baseUrl}/api/mcp/keys`, {
        name: mcpKeyName || 'AI Assistant Key',
        scope: mcpKeyScope || 'read_write'
      }, authConfig);
      if (res.data && res.data.key) {
        setNewKeySecret(res.data.key);
        setMcpKeyName('');
        fetchMcpKeys();
      }
    } catch (err) {
      alert("Failed to generate MCP API key: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleDeleteMcpKey = async (keyId) => {
    if (!confirm("Revoke this AI MCP API key? Any connected AI assistant using it will lose access immediately.")) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      await axios.delete(`${baseUrl}/api/mcp/keys/${keyId}`, authConfig);
      fetchMcpKeys();
    } catch (err) {
      console.error("Failed to revoke MCP key:", err);
    }
  };

  const fetchTransactions = async () => {
    if (isStandalone) {
      const data = getLocalData('budgetstar_transactions');
      setTransactions(data);
      initializeFilters(data);
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/transactions/?limit=10000`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_transactions');

      // Offline-to-Cloud Sync Safeguard: upload offline transactions to account if account is empty
      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/transactions/bulk_import`, {
            mode: 'append',
            transactions: localData
          }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/transactions/?limit=10000`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setTransactions(finalData);
          setLocalData('budgetstar_transactions', finalData);
          initializeFilters(finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline transactions to cloud:", syncErr);
        }
      }

      setTransactions(cloudData);
      setLocalData('budgetstar_transactions', cloudData);
      initializeFilters(cloudData);
    } catch (error) {
      console.warn("Backend error fetching transactions, falling back to local storage:", error);
      const data = getLocalData('budgetstar_transactions');
      setTransactions(data);
      initializeFilters(data);
    }
  };

  const initializeFilters = (data) => {
    if (selectedCategories.length === 0) {
      const dbCats = data.map(t => t.category);
      const staticCats = Object.keys(CATEGORY_COLORS);
      const bizCats = settings.businessCategories || [];
      const cats = [...new Set([...dbCats, ...staticCats, ...bizCats])].filter(Boolean);
      setSelectedCategories(cats);
    }
    if (selectedMethods.length === 0) {
      const rawMethods = [
        ...data.map(t => t.method),
        ...(settings.paymentMethods || [])
      ].filter(Boolean);
      const methods = [...new Set(rawMethods)].sort();
      setSelectedMethods(methods);
    }
  };

  const getGoalUserOrder = (user) => {
    const u = (user || 'Shared').toLowerCase().trim();
    if (u === 'shared' || u === 'both' || u === 'all') return 0;
    const userNames = settings.users.map(x => x.name.toLowerCase());
    const idx = userNames.indexOf(u);
    return idx >= 0 ? idx + 1 : 99;
  };

  const sortGoalsByPerson = (goalList = []) => {
    const list = Array.isArray(goalList) ? goalList : [];
    return [...list].sort((a, b) => {
      const orderA = getGoalUserOrder(a.user);
      const orderB = getGoalUserOrder(b.user);
      if (orderA !== orderB) return orderA - orderB;
      return (a.id || 0) - (b.id || 0);
    });
  };

  const fetchGoals = async () => {
    if (isStandalone) {
      setGoals(sortGoalsByPerson(getLocalData('budgetstar_goals')));
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/goals/`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_goals');

      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { goals: localData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/goals/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setGoals(sortGoalsByPerson(finalData));
          setLocalData('budgetstar_goals', finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline goals to cloud:", syncErr);
        }
      }

      setGoals(sortGoalsByPerson(cloudData));
      setLocalData('budgetstar_goals', cloudData);
    } catch (error) {
      console.warn("Backend error fetching goals, falling back to local storage:", error);
      setGoals(sortGoalsByPerson(getLocalData('budgetstar_goals')));
    }
  };

  const fetchRecurrings = async () => {
    if (isStandalone) {
      setRecurrings(getLocalData('budgetstar_recurrings'));
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/recurrings/`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_recurrings');

      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { recurrings: localData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/recurrings/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setRecurrings(finalData);
          setLocalData('budgetstar_recurrings', finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline recurrings to cloud:", syncErr);
        }
      }

      setRecurrings(cloudData);
      setLocalData('budgetstar_recurrings', cloudData);
    } catch (error) {
      console.warn("Backend error fetching recurrings, falling back to local storage:", error);
      setRecurrings(getLocalData('budgetstar_recurrings'));
    }
  };

  const fetchAssets = async () => {
    if (isStandalone) {
      setAssets(getLocalData('budgetstar_assets'));
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/assets/`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_assets');

      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { assets: localData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/assets/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setAssets(finalData);
          setLocalData('budgetstar_assets', finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline assets to cloud:", syncErr);
        }
      }

      setAssets(cloudData);
      setLocalData('budgetstar_assets', cloudData);
    } catch (error) {
      console.warn("Backend error fetching assets, falling back to local storage:", error);
      setAssets(getLocalData('budgetstar_assets'));
    }
  };

  const fetchSavings = async () => {
    if (isStandalone) {
      setSavings(getLocalData('budgetstar_savings'));
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/savings/`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_savings');

      if (cloudData.length === 0 && localData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { savings: localData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/savings/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : localData;
          setSavings(finalData);
          setLocalData('budgetstar_savings', finalData);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline savings to cloud:", syncErr);
        }
      }

      setSavings(cloudData);
      setLocalData('budgetstar_savings', cloudData);
    } catch (error) {
      console.warn("Backend error fetching savings:", error);
      setSavings(getLocalData('budgetstar_savings'));
    }
  };

  const fetchSavingsAccounts = async () => {
    if (isStandalone) {
      const accs = getLocalData('budgetstar_savings_accounts', [
        { id: 1, name: 'Emergency Fund', user: 'User 1' },
        { id: 2, name: 'Checking Account', user: 'User 1' },
        { id: 3, name: 'High-Yield Savings', user: 'User 1' }
      ]);
      setSavingsAccounts(accs);
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/savings-accounts/`, authConfig);
      setSavingsAccounts(response.data);
      setLocalData('budgetstar_savings_accounts', response.data);
    } catch (error) {
      console.warn("Backend error fetching savings accounts:", error);
      const accs = getLocalData('budgetstar_savings_accounts', [
        { id: 1, name: 'Emergency Fund', user: 'User 1' },
        { id: 2, name: 'Checking Account', user: 'User 1' },
        { id: 3, name: 'High-Yield Savings', user: 'User 1' }
      ]);
      setSavingsAccounts(accs);
    }
  };

  // Product & Inventory CRUD Handlers
  const handleProductSubmit = async () => {
    if (isSubmitting) return;
    if (!productForm.name || productForm.name.trim() === '') return;
    setIsSubmitting(true);
    try {
      const payload = {
        sku: (productForm.sku || '').trim() || null,
        name: productForm.name.trim(),
        category: productForm.category || 'Hardware & Electronics',
        cost_price: parseFloat(productForm.cost_price) || 0,
        selling_price: parseFloat(productForm.selling_price) || 0,
        stock_quantity: parseInt(productForm.stock_quantity) || 0,
        reorder_threshold: parseInt(productForm.reorder_threshold) >= 0 ? parseInt(productForm.reorder_threshold) : 5,
        tested_status: productForm.tested_status || 'Untested',
        source_location: (productForm.source_location || '').trim() || null,
        listing_channel: (productForm.listing_channel || '').trim() || 'Inventory',
        description: (productForm.description || '').trim() || null,
        is_active: true
      };

      await performSave('products', 'budgetstar_products', payload, editingProduct?.id, !!editingProduct);

      setProductForm({
        sku: '',
        name: '',
        category: 'Hardware & Electronics',
        cost_price: '',
        selling_price: '',
        stock_quantity: 1,
        reorder_threshold: 5,
        tested_status: 'Untested',
        source_location: '',
        listing_channel: 'Inventory',
        description: ''
      });
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (confirm('Archive / remove this inventory product? Historical transactions linked to it will remain intact.')) {
      setProducts(prev => prev.filter(p => String(p.id) !== String(id)));
      try {
        await performDelete('products', 'budgetstar_products', id);
      } catch (error) {
        console.error("Error archiving product:", error);
        fetchProducts();
      }
    }
  };

  const handleQuickAdjustStock = async (product, delta) => {
    if ((product.stock_quantity || 0) + delta < 0) {
      return alert(`Stock cannot drop below 0 for "${product.name}".`);
    }
    if (isStandalone) {
      const items = getLocalData('budgetstar_products');
      const idx = items.findIndex(p => String(p.id) === String(product.id));
      if (idx !== -1) {
        items[idx].stock_quantity = Math.max(0, (items[idx].stock_quantity || 0) + delta);
        setLocalData('budgetstar_products', items);
        setProducts(items);
      }
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      await axios.post(`${baseUrl}/api/products/${product.id}/adjust_stock`, {
        delta,
        reason: 'manual_adjustment',
        notes: `Quick stock adjustment (${delta > 0 ? '+' : ''}${delta})`
      });
      fetchProducts();
    } catch (error) {
      alert("Failed to adjust stock: " + (error.response?.data?.detail || error.message));
    }
  };

  // Transaction CRUD Handlers
  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!form.description || form.amount === '' || isNaN(form.amount)) return;
    setIsSubmitting(true);
    try {
      const linkedProdId = form.inventory_item_id ? parseInt(form.inventory_item_id) : null;
      const linkedProd = linkedProdId ? products.find(p => Number(p.id) === linkedProdId) : null;
      const invQty = linkedProdId ? (parseInt(form.inventory_quantity) || 1) : 0;
      const txType = isBusinessMode ? (form.transaction_type || 'expense') : (form.category === 'Income' ? 'sale' : 'expense');

      // Validate local stock before submitting sale
      if (isBusinessMode && txType === 'sale' && linkedProd && !editingId) {
        if ((linkedProd.stock_quantity || 0) < invQty) {
          setIsSubmitting(false);
          return alert(`Insufficient stock for "${linkedProd.name}". Available: ${linkedProd.stock_quantity}, requested: ${invQty}.`);
        }
      }

      const payload = {
        date: dayjs(form.date).format('YYYY-MM-DD'),
        description: form.description.trim(),
        amount: parseFloat(form.amount),
        necessity: isBusinessMode ? 3 : parseInt(form.necessity || 3),
        method: form.method,
        category: form.category,
        user: form.user || settings.users[0]?.name || 'User 1',
        tag: form.tag || null,
        notes: form.notes || null,
        is_reimbursed: isBusinessMode
          ? ((form.method || '').toLowerCase().includes('reimbur') ? Boolean(form.is_reimbursed) : false)
          : Boolean(form.is_reimbursed),
        reimbursement_amount: isBusinessMode
          ? ((form.method || '').toLowerCase().includes('reimbur') && form.is_reimbursed ? (parseFloat(form.amount) || 0) : 0)
          : (form.is_reimbursed ? (parseFloat(form.reimbursement_amount) || 0) : 0),
        ledger_scope: ledgerScope,
        transaction_type: txType,
        to_party: isBusinessMode ? (form.to_party || null) : null,
        from_party: isBusinessMode ? (form.from_party || null) : null,
        customer: isBusinessMode ? (form.customer || null) : null,
        invoice_ref: isBusinessMode ? (form.invoice_ref || null) : null,
        department: isBusinessMode ? (txType === 'sale' ? 'Auto-Allocated' : (form.department || form.category || null)) : null,
        miles: isBusinessMode ? (parseFloat(form.miles) || 0.0) : 0.0,
        location: isBusinessMode ? (form.location || null) : null,
        nextcloud_file_url: isBusinessMode ? (form.nextcloud_file_url || null) : null,
        nextcloud_file_path: isBusinessMode ? (form.nextcloud_file_path || null) : null,
        inventory_item_id: isBusinessMode ? linkedProdId : null,
        inventory_quantity: isBusinessMode ? invQty : 0,
        unit_cost_at_sale: isBusinessMode && linkedProd ? (parseFloat(linkedProd.cost_price) || 0) : 0
      };

      await performSave('transactions', 'budgetstar_transactions', payload, editingId, !!editingId);

      // If running in standalone local mode, update local product stock as well
      if (isStandalone && isBusinessMode && linkedProdId && invQty > 0 && (txType === 'sale' || txType === 'restock')) {
        const localProds = getLocalData('budgetstar_products');
        const pIdx = localProds.findIndex(p => Number(p.id) === linkedProdId);
        if (pIdx !== -1) {
          const delta = txType === 'sale' ? -invQty : invQty;
          localProds[pIdx].stock_quantity = Math.max(0, (localProds[pIdx].stock_quantity || 0) + delta);
          setLocalData('budgetstar_products', localProds);
          setProducts(localProds);
        }
      }

      setForm({
        date: new Date(),
        description: '',
        amount: '',
        necessity: 3,
        method: isBusinessMode ? 'Company Credit Card' : (settings.paymentMethods[0] || 'Credit Card'),
        category: isBusinessMode ? 'Parts & Materials' : 'Groceries',
        user: selectedUser !== 'All' ? selectedUser : (settings.users[0]?.name || 'User 1'),
        tag: '',
        notes: '',
        is_reimbursed: false,
        reimbursement_amount: '',
        transaction_type: 'expense',
        to_party: '',
        from_party: '',
        customer: '',
        invoice_ref: '',
        department: 'Marketing & Ads',
        miles: '',
        location: '',
        nextcloud_file_url: '',
        nextcloud_file_path: '',
        inventory_item_id: null,
        inventory_quantity: 1,
        unit_cost_at_sale: 0
      });
      setEditingId(null);
      if (opened) toggleForm();
      fetchTransactions();
      if (isBusinessMode) fetchProducts();
    } catch (error) {
      console.error("Error saving transaction:", error);
      alert("Failed to save transaction: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this transaction record? Linked inventory stock changes will be reversed automatically.')) {
      setTransactions(prev => prev.filter(t => String(t.id) !== String(id)));
      try {
        await performDelete('transactions', 'budgetstar_transactions', id);
        if (isBusinessMode) fetchProducts();
      } catch (error) {
        console.error("Error deleting transaction:", error);
        alert("Failed to delete transaction from server. Re-syncing...");
        fetchTransactions();
        if (isBusinessMode) fetchProducts();
      }
    }
  };

  const [importingSpreadsheet, setImportingSpreadsheet] = useState(false);
  const handleImportSpreadsheet = async (mode = 'append') => {
    if (importingSpreadsheet) return;
    setImportingSpreadsheet(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.post(`${baseUrl}/api/business/import-spreadsheet?mode=${mode}`, null, authConfig);
      if (res.data?.ok) {
        alert(res.data.detail);
        fetchTransactions();
        fetchProducts();
      }
    } catch (err) {
      console.error("Spreadsheet import error:", err);
      alert("Spreadsheet import failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setImportingSpreadsheet(false);
    }
  };

  // Goal CRUD Handlers
  const handleGoalSubmit = async () => {
    if (isSubmitting) return;
    if (goalForm.categories.length === 0 || !goalForm.amount) return;

    const userStr = (goalForm.user || 'Shared').trim().toLowerCase();
    const selectedCats = goalForm.categories.map(c => c.trim());
    const normIncoming = [...selectedCats].map(c => c.toLowerCase()).sort().join(', ');

    const hasDuplicate = goals.some(g => {
      if ((g.ledger_scope || 'personal') !== ledgerScope) return false;
      if (editingGoal && String(g.id) === String(editingGoal.id)) return false;
      const gUser = (g.user || 'Shared').trim().toLowerCase();
      const gCats = parseGoalCategories(g.category).map(c => c.toLowerCase()).sort().join(', ');
      return gUser === userStr && gCats === normIncoming;
    });

    if (hasDuplicate) {
      alert(`A budget allocation for "${selectedCats.join(', ')}" already exists in this ledger. Please edit the existing target instead.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const nextAmountNum = goalForm.next_amount !== '' && goalForm.next_amount !== null && !isNaN(parseFloat(goalForm.next_amount))
        ? parseFloat(goalForm.next_amount)
        : null;
      const nextMonthStr = dayjs().add(1, 'month').format('YYYY-MM');

      const payload = {
        category: selectedCats.join(', '),
        amount: parseFloat(goalForm.amount),
        period: goalForm.period || 'month',
        user: goalForm.user || 'Shared',
        next_amount: nextAmountNum,
        effective_month: nextAmountNum !== null ? (goalForm.effective_month || nextMonthStr) : null,
        ledger_scope: ledgerScope
      };

      await performSave('goals', 'budgetstar_goals', payload, editingGoal?.id, !!editingGoal);

      setGoalForm({
        categories: [allCategories[0] || (isBusinessMode ? 'Operations' : 'Groceries')],
        amount: 100,
        period: 'month',
        user: selectedUser !== 'All' ? selectedUser : 'Shared',
        next_amount: '',
        effective_month: ''
      });
      setEditingGoal(null);
      fetchGoals();
    } catch (error) {
      console.error("Error saving goal:", error);
      alert("Failed to save goal: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGoal = async (id) => {
    if (confirm('Delete this budget goal?')) {
      setGoals(prev => prev.filter(g => String(g.id) !== String(id)));
      try {
        await performDelete('goals', 'budgetstar_goals', id);
      } catch (error) {
        console.error("Error deleting goal:", error);
        fetchGoals();
      }
    }
  };

  // Recurring CRUD Handlers
  const handleRecurringSubmit = async () => {
    if (isSubmitting) return;
    if (!recurringForm.name || !recurringForm.amount) return;
    setIsSubmitting(true);
    try {
      const payload = {
        name: recurringForm.name.trim(),
        amount: parseFloat(recurringForm.amount),
        category: recurringForm.category,
        period: recurringForm.period,
        notes: recurringForm.notes || null,
        day: recurringForm.day || null,
        ledger_scope: ledgerScope
      };

      await performSave('recurrings', 'budgetstar_recurrings', payload, editingRecurring?.id, !!editingRecurring);

      setRecurringForm({
        name: '',
        category: isBusinessMode ? 'Operations' : 'Subscription',
        amount: 10,
        period: 'month',
        notes: '',
        day: '1st'
      });
      setEditingRecurring(null);
      fetchRecurrings();
    } catch (error) {
      console.error("Error saving recurring subscription:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRecurring = async (id) => {
    if (confirm('Delete this recurring expense?')) {
      setRecurrings(prev => prev.filter(r => String(r.id) !== String(id)));
      try {
        await performDelete('recurrings', 'budgetstar_recurrings', id);
      } catch (error) {
        console.error("Error deleting recurring subscription:", error);
        fetchRecurrings();
      }
    }
  };

  // Asset CRUD Handlers
  const handleAssetSubmit = async () => {
    if (isSubmitting) return;
    if (!assetForm.name) return;
    setIsSubmitting(true);
    try {
      const payload = {
        name: assetForm.name.trim(),
        purchase_date: dayjs(assetForm.purchase_date).format('YYYY-MM-DD'),
        updated_at: dayjs(assetForm.updated_at).format('YYYY-MM-DD'),
        purchase_price: parseFloat(assetForm.purchase_price) || 0,
        estimated_value: parseFloat(assetForm.estimated_value) || 0,
        description: assetForm.description || '',
        user: assetForm.user || settings.users[0]?.name || 'User 1'
      };

      await performSave('assets', 'budgetstar_assets', payload, editingAsset?.id, !!editingAsset);

      setAssetForm({
        name: '',
        purchase_date: new Date(),
        purchase_price: '',
        estimated_value: '',
        description: '',
        user: 'User 1',
        updated_at: new Date()
      });
      setEditingAsset(null);
      fetchAssets();
    } catch (error) {
      console.error("Error saving asset:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAsset = async (id) => {
    if (confirm('Delete this asset entry?')) {
      setAssets(prev => prev.filter(a => String(a.id) !== String(id)));
      try {
        await performDelete('assets', 'budgetstar_assets', id);
      } catch (error) {
        console.error("Error deleting asset:", error);
        fetchAssets();
      }
    }
  };

  // Savings CRUD Handlers
  const handleSavingSubmit = async () => {
    if (isSubmitting) return;
    if (!savingForm.amount) return;
    setIsSubmitting(true);
    try {
      const payload = {
        date: dayjs(savingForm.date).format('YYYY-MM-DD'),
        amount: parseFloat(savingForm.amount),
        notes: savingForm.notes || '',
        account_name: savingForm.account_name || 'Emergency Fund',
        user: selectedUser !== 'All' ? selectedUser : (settings.users[0]?.name || 'User 1')
      };

      await performSave('savings', 'budgetstar_savings', payload, editingSaving?.id, !!editingSaving);

      setSavingForm({
        date: new Date(),
        amount: '',
        notes: '',
        account_name: savingsAccounts[0]?.name || 'Emergency Fund'
      });
      setEditingSaving(null);
      fetchSavings();
    } catch (error) {
      console.error("Error saving record:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSaving = async (id) => {
    if (confirm('Delete this savings balance log?')) {
      setSavings(prev => prev.filter(s => String(s.id) !== String(id)));
      try {
        await performDelete('savings', 'budgetstar_savings', id);
      } catch (error) {
        console.error("Error deleting savings record:", error);
        fetchSavings();
      }
    }
  };

  // Demo Seed & Reset Handlers
  const handleSeedDemoData = async () => {
    try {
      if (!isStandalone) {
        const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
        await axios.post(`${baseUrl}/api/demo/seed?ledger_scope=${ledgerScope}`);
      } else {
        const today = dayjs();
        if (isBusinessMode) {
          const demoProds = [
            { id: 101, sku: 'SSD-NVME-1TB', name: '1TB NVMe Gen4 SSD Upgrade Kit', category: 'Parts & Materials', cost_price: 52.00, selling_price: 95.00, stock_quantity: 14, reorder_threshold: 5, description: 'High-speed M.2 SSD for laptop refurbishing', is_active: true },
            { id: 102, sku: 'BAT-TP-T480', name: 'Replacement ThinkPad Extended Battery', category: 'Parts & Materials', cost_price: 28.50, selling_price: 65.00, stock_quantity: 8, reorder_threshold: 4, description: '72Wh external hot-swap Li-Ion battery', is_active: true },
            { id: 103, sku: 'CBL-USBC-100W', name: 'Braided 100W USB-C PD Workshop Cable', category: 'Accessories', cost_price: 4.20, selling_price: 15.00, stock_quantity: 3, reorder_threshold: 6, description: '2-meter silicone braided power cable', is_active: true }
          ];
          setLocalData('budgetstar_products', demoProds);
          setProducts(demoProds);
        }
        const existingTxs = getLocalData('budgetstar_transactions');
        const demoTxs = [...existingTxs];
        const sampleCats = isBusinessMode
          ? [
              { cat: 'Sales Revenue', desc: 'Sold 1TB NVMe SSD Upgrade Kit', amount: 95.00, nec: 3, meth: 'Credit Card', user: 'Workshop', type: 'sale', cust: 'Walk-In Customer', to: 'Business Checking', cost: 52.00, qty: 1 },
              { cat: 'Parts & Materials', desc: 'Bulk thermal pads & isopropyl alcohol', amount: 42.50, nec: 3, meth: 'Debit Card', user: 'Workshop', type: 'expense', to: 'DigiKey Electronics', from: 'Business Checking', cost: 0, qty: 0 },
              { cat: 'Shipping & Packaging', desc: 'ESD anti-static bags & boxes', amount: 34.00, nec: 3, meth: 'Credit Card', user: 'Workshop', type: 'expense', to: 'PirateShip', from: 'Business Checking', cost: 0, qty: 0 }
            ]
          : [
              { cat: 'Groceries', desc: 'Weekly supermarket trip', amount: 84.50, nec: 4, meth: 'Credit Card', user: 'User 1', type: 'expense' },
              { cat: 'Eat out', desc: 'Lunch bistro & coffee', amount: 16.50, nec: 2, meth: 'Debit Card', user: 'User 2', type: 'expense' },
              { cat: 'Fuel', desc: 'Gasoline refill', amount: 42.00, nec: 4, meth: 'Credit Card', user: 'User 1', type: 'expense' },
              { cat: 'Living/Utilities', desc: 'Apartment monthly rent', amount: 1200.00, nec: 5, meth: 'Bank Transfer', user: 'Shared', type: 'expense' },
              { cat: 'Income', desc: 'Bi-weekly paycheck deposit', amount: 1850.00, nec: 5, meth: 'Bank Transfer', user: 'User 1', type: 'sale' }
            ];

        for (let i = 0; i < 24; i++) {
          const item = sampleCats[i % sampleCats.length];
          const txDate = today.subtract(Math.floor(i * 2.2), 'day').format('YYYY-MM-DD');
          demoTxs.push({
            id: Date.now() + i,
            ledger_scope: ledgerScope,
            transaction_type: item.type || 'expense',
            date: txDate,
            description: item.desc,
            amount: +(item.amount * (0.95 + Math.random() * 0.15)).toFixed(2),
            necessity: item.nec,
            method: item.meth,
            category: item.cat,
            department: (item.type === 'sale') ? 'Auto-Allocated' : item.cat,
            user: item.user,
            customer: item.cust || null,
            to_party: item.to || null,
            from_party: item.from || null,
            inventory_quantity: item.qty || 0,
            unit_cost_at_sale: item.cost || 0,
            notes: 'Sample demonstration record'
          });
        }
        setLocalData('budgetstar_transactions', demoTxs);
      }
      setDemoNotice(`Sample ${isBusinessMode ? 'Business & Inventory' : 'Personal Finance'} data populated!`);
      fetchTransactions();
      fetchProducts();
      fetchGoals();
      fetchRecurrings();
      fetchAssets();
      setTimeout(() => setDemoNotice(null), 4000);
    } catch (e) {
      console.error("Error seeding demo data:", e);
    }
  };

  const handleResetData = async () => {
    if (confirm(`Reset and clear all ${isBusinessMode ? 'Business ledger & inventory' : 'Personal ledger'} records? This cannot be undone.`)) {
      try {
        if (!isStandalone) {
          const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
          await axios.post(`${baseUrl}/api/demo/reset?ledger_scope=${ledgerScope}`);
        } else {
          const remTxs = getLocalData('budgetstar_transactions').filter(t => (t.ledger_scope || 'personal') !== ledgerScope);
          setLocalData('budgetstar_transactions', remTxs);
          const remGoals = getLocalData('budgetstar_goals').filter(g => (g.ledger_scope || 'personal') !== ledgerScope);
          setLocalData('budgetstar_goals', remGoals);
          const remRecs = getLocalData('budgetstar_recurrings').filter(r => (r.ledger_scope || 'personal') !== ledgerScope);
          setLocalData('budgetstar_recurrings', remRecs);
          if (isBusinessMode) {
            localStorage.removeItem('budgetstar_products');
          }
        }
        fetchTransactions();
        fetchProducts();
        fetchGoals();
        fetchRecurrings();
        fetchAssets();
        fetchSavings();
        setDemoNotice(`All ${isBusinessMode ? 'Business' : 'Personal'} ledger records have been cleared.`);
        setTimeout(() => setDemoNotice(null), 4000);
      } catch (e) {
        console.error("Error resetting data:", e);
      }
    }
  };

  // CSV Export & Import Handlers
  const handleExportCSV = () => {
    if (scopedTransactions.length === 0) return alert("No transactions in current ledger to export.");
    const headers = ["Date", "Scope", "Type", "Description", "Amount", "Category", "Department", "ToParty", "FromParty", "Customer", "InvoiceRef", "Method", "User", "Necessity", "Notes", "Reimbursed", "ReimbursementAmount"];
    const rows = scopedTransactions.map(t => [
      t.date,
      t.ledger_scope || 'personal',
      t.transaction_type || 'expense',
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.amount,
      t.category,
      t.department || '',
      `"${(t.to_party || '').replace(/"/g, '""')}"`,
      `"${(t.from_party || '').replace(/"/g, '""')}"`,
      `"${(t.customer || '').replace(/"/g, '""')}"`,
      `"${(t.invoice_ref || '').replace(/"/g, '""')}"`,
      t.method,
      t.user || 'User 1',
      t.necessity,
      `"${(t.notes || '').replace(/"/g, '""')}"`,
      t.is_reimbursed ? 1 : 0,
      t.reimbursement_amount || 0
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `budgetstar_${ledgerScope}_transactions_${dayjs().format('YYYY-MM-DD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const lines = text.split('\n').filter(l => l.trim().length > 0);
        if (lines.length <= 1) return alert("CSV file appears to be empty.");
        let imported = 0;
        for (let i = 1; i < lines.length; i++) {
          const parts = lines[i].split(',').map(s => s.trim().replace(/^"|"$/g, ''));
          if (parts.length >= 3 && parts[0] && parts[1] && !isNaN(parts[2])) {
            const payload = {
              date: parts[0],
              description: parts[1],
              amount: parseFloat(parts[2]) || 0,
              category: parts[3] || 'Miscellaneous',
              method: parts[4] || 'Credit Card',
              user: parts[5] || 'User 1',
              necessity: parseInt(parts[6]) || 3,
              notes: parts[7] || null,
              is_reimbursed: parts[8] === '1' || parts[8] === 'true',
              reimbursement_amount: parseFloat(parts[9]) || 0,
              ledger_scope: ledgerScope
            };
            await performSave('transactions', 'budgetstar_transactions', payload);
            imported++;
          }
        }
        alert(`Successfully imported ${imported} transactions!`);
        fetchTransactions();
      } catch (err) {
        console.error("CSV import error:", err);
        alert("Failed to parse CSV file.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Full Backup & Restore Handlers (JSON: Configurations + Database Records)
  const handleExportJSON = () => {
    const backupData = {
      version: APP_VERSION,
      application: 'BudgetStar',
      exported_at: new Date().toISOString(),
      settings: settings,
      transactions: transactions,
      products: products,
      goals: goals,
      recurrings: recurrings,
      assets: assets,
      savings: savings,
      savingsAccounts: savingsAccounts
    };
    const jsonString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", `budgetstar_complete_backup_${dayjs().format('YYYY-MM-DD')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data || typeof data !== 'object') {
          return alert("Invalid JSON backup file format.");
        }

        // 1. Restore Configurations & Settings
        if (data.settings && typeof data.settings === 'object') {
          const newSettings = { ...settings, ...data.settings };
          setSettings(newSettings);
          setLocalData('budgetstar_settings', newSettings);
          if (newSettings.theme) {
            document.documentElement.setAttribute('data-theme', newSettings.theme);
          }
          if (newSettings.accentColorHex) {
            document.documentElement.style.setProperty('--app-accent', newSettings.accentColorHex);
          }
          syncSettingsToCloud(newSettings);
        }

        // 2. Restore Transactions
        if (Array.isArray(data.transactions)) {
          setTransactions(data.transactions);
          setLocalData('budgetstar_transactions', data.transactions);
          initializeFilters(data.transactions);
        }

        // 3. Restore Goals
        if (Array.isArray(data.goals)) {
          setGoals(sortGoalsByPerson(data.goals));
          setLocalData('budgetstar_goals', data.goals);
        }

        // 4. Restore Subscriptions / Recurrings
        if (Array.isArray(data.recurrings)) {
          setRecurrings(data.recurrings);
          setLocalData('budgetstar_recurrings', data.recurrings);
        }

        // 5. Restore Assets
        if (Array.isArray(data.assets)) {
          setAssets(data.assets);
          setLocalData('budgetstar_assets', data.assets);
        }

        // 6. Restore Savings & Accounts
        if (Array.isArray(data.savings)) {
          setSavings(data.savings);
          setLocalData('budgetstar_savings', data.savings);
        }
        if (Array.isArray(data.savingsAccounts)) {
          setSavingsAccounts(data.savingsAccounts);
          setLocalData('budgetstar_savings_accounts', data.savingsAccounts);
        }
        if (Array.isArray(data.products)) {
          setProducts(data.products);
          setLocalData('budgetstar_products', data.products);
        }

        setDemoNotice("Complete backup restored! User profiles, payment methods, categories, and all transaction records loaded successfully.");
        setTimeout(() => setDemoNotice(null), 5000);
      } catch (err) {
        console.error("JSON import error:", err);
        alert("Failed to parse JSON backup file: " + (err.message || 'Invalid format'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleForceUpdate = async () => {
    setIsUpdating(true);
    try {
      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map(key => caches.delete(key)));
      }
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(reg => reg.unregister()));
      }
      const timestamp = Date.now();
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('_cache_bust', timestamp.toString());
      try {
        await fetch(currentUrl.toString(), {
          cache: 'reload',
          headers: {
            'Pragma': 'no-cache',
            'Cache-Control': 'no-cache, no-store, must-revalidate'
          }
        });
      } catch (e) {}
      window.location.replace(currentUrl.toString());
    } catch (err) {
      console.error('Error bypassing cache:', err);
      window.location.reload();
    }
  };

  // Strictly isolated ledger records for active mode (personal vs business)
  const scopedTransactions = useMemo(() => {
    return transactions.filter(t => (t.ledger_scope || 'personal') === ledgerScope);
  }, [transactions, ledgerScope]);

  const scopedGoals = useMemo(() => {
    return goals.filter(g => (g.ledger_scope || 'personal') === ledgerScope);
  }, [goals, ledgerScope]);

  const scopedRecurrings = useMemo(() => {
    return recurrings.filter(r => (r.ledger_scope || 'personal') === ledgerScope);
  }, [recurrings, ledgerScope]);

  // Filtered transactions for active view
  const filteredTransactions = useMemo(() => {
    let result = getFilteredTransactions(scopedTransactions, period, startDate, endDate);

    if (selectedUser && selectedUser !== 'All') {
      result = result.filter(t => (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase());
    }

    if (selectedCategories.length > 0) {
      result = result.filter(t => selectedCategories.includes(t.category));
    }

    if (selectedMethods.length > 0) {
      result = result.filter(t => selectedMethods.includes(t.method));
    }

    if (debouncedSearchQuery.trim()) {
      const q = debouncedSearchQuery.toLowerCase().trim();
      result = result.filter(t => {
        return (
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.method || '').toLowerCase().includes(q) ||
          (t.user || '').toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q) ||
          (t.to_party || '').toLowerCase().includes(q) ||
          (t.from_party || '').toLowerCase().includes(q) ||
          (t.customer || '').toLowerCase().includes(q) ||
          (t.invoice_ref || '').toLowerCase().includes(q) ||
          (t.department || '').toLowerCase().includes(q) ||
          (t.date || '').includes(q) ||
          String(t.amount || '').includes(q)
        );
      });
    }

    return result;
  }, [scopedTransactions, period, startDate, endDate, selectedUser, selectedCategories, selectedMethods, debouncedSearchQuery, settings.users]);

  // Reset pagination to page 1 whenever search, period, member, or filters change
  useEffect(() => {
    setActivePage(1);
  }, [debouncedSearchQuery, period, startDate, endDate, selectedUser, selectedCategories, selectedMethods, ledgerScope]);

  // Sorted and Paginated transactions for Purchase Log view
  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => {
      const mult = sortConfig.direction === 'asc' ? 1 : -1;
      if (sortConfig.key === 'amount') return mult * (a.amount - b.amount);
      if (sortConfig.key === 'is_reimbursed') {
        const aVal = a.is_reimbursed ? 1 : 0;
        const bVal = b.is_reimbursed ? 1 : 0;
        return mult * (aVal - bVal);
      }
      return mult * a.date.localeCompare(b.date);
    });
  }, [filteredTransactions, sortConfig]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(sortedTransactions.length / PAGE_SIZE));
  }, [sortedTransactions.length]);

  const paginatedTransactions = useMemo(() => {
    const start = (activePage - 1) * PAGE_SIZE;
    return sortedTransactions.slice(start, start + PAGE_SIZE);
  }, [sortedTransactions, activePage]);

  // Statistical calculations (Top 5 overview cards)
  const stats = useMemo(() => {
    // Exclude category = 'Income' or sale transactions from expense statistics
    const nonIncomeTxns = filteredTransactions.filter(t => {
      const cat = (t.category || '').toLowerCase();
      return cat !== 'income' && cat !== 'sales / revenue' && t.transaction_type !== 'sale';
    });
    const total = nonIncomeTxns.reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);
    const count = nonIncomeTxns.length;
    const avg = count > 0 ? total / count : 0;

    const monthsSet = new Set(nonIncomeTxns.map(t => dayjs(t.date).format('YYYY-MM')));
    const numMonths = Math.max(1, monthsSet.size);
    const monthlyAvg = total / numMonths;

    // Current month calculations
    const now = dayjs();
    const currentMonthStr = now.format('YYYY-MM');
    const dayOfMonth = now.date();
    const daysInMonth = now.daysInMonth();

    const currentMonthTxns = scopedTransactions.filter(t => {
      const cat = (t.category || '').toLowerCase();
      if (cat === 'income' || cat === 'sales / revenue' || t.transaction_type === 'sale') return false;
      const inMonth = dayjs(t.date).format('YYYY-MM') === currentMonthStr;
      if (!inMonth) return false;
      if (selectedUser && selectedUser !== 'All') {
        return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase();
      }
      return true;
    });

    const spentThisMonth = currentMonthTxns.reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);

    // Variable spending (excluding fixed Living/Utilities)
    const paceSpentThisMonth = currentMonthTxns
      .filter(t => !isLivingOrUtilityCategory(t.category))
      .reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);

    // 3-Month Variable Baseline
    const pastMonths = [1, 2, 3].map(m => now.subtract(m, 'month').format('YYYY-MM'));
    const pastMonthsVariableSpend = pastMonths.map(mStr => {
      return scopedTransactions
        .filter(t => {
          const cat = (t.category || '').toLowerCase();
          if (cat === 'income' || cat === 'sales / revenue' || t.transaction_type === 'sale') return false;
          if (dayjs(t.date).format('YYYY-MM') !== mStr) return false;
          if (isLivingOrUtilityCategory(t.category)) return false;
          if (selectedUser && selectedUser !== 'All') {
            return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase();
          }
          return true;
        })
        .reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);
    });

    const activeMonths = pastMonthsVariableSpend.filter(amt => amt > 0);
    const past3MonthsAvg = activeMonths.length > 0 
      ? activeMonths.reduce((a, b) => a + b, 0) / activeMonths.length 
      : 0;

    const expectedSpendToDate = (past3MonthsAvg / daysInMonth) * dayOfMonth;
    const pacePercent = expectedSpendToDate > 0 ? (paceSpentThisMonth / expectedSpendToDate) * 100 : 0;

    const remainingDays = Math.max(1, daysInMonth - dayOfMonth + 1);
    const dailyTarget = past3MonthsAvg / daysInMonth;
    const actualDailyAvg = paceSpentThisMonth / Math.max(1, dayOfMonth);
    const maxDailyRemaining = past3MonthsAvg > 0
      ? Math.max(0, (past3MonthsAvg - paceSpentThisMonth) / remainingDays)
      : 0;

    return {
      total,
      count,
      avg,
      monthlyAvg,
      spentThisMonth,
      paceSpentThisMonth,
      pacePercent,
      past3MonthsAvg,
      dailyTarget,
      actualDailyAvg,
      maxDailyRemaining
    };
  }, [filteredTransactions, scopedTransactions, selectedUser, settings.users]);

  // Business Mode Financial & Inventory Metrics
  const businessStats = useMemo(() => {
    let revenue = 0;
    let cogs = 0;
    let operatingExpenses = 0;
    let payrollSpend = 0;
    let salesCount = 0;
    let totalMiles = 0;
    let pendingReimbursements = 0;
    const deptMap = {};

    const activePools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
      ? settings.budgetPools
      : DEFAULT_BUDGET_POOLS;

    const poolSpendMap = {};
    activePools.forEach(p => {
      poolSpendMap[p.name.toLowerCase()] = 0;
    });

    filteredTransactions.forEach(t => {
      const amt = t.amount || 0;
      const fullAmt = t.amount || 0;
      const txType = (t.transaction_type || 'expense').toLowerCase();
      const catLower = (t.category || '').toLowerCase();
      const isRevenue = txType === 'sale' || catLower === 'income' || catLower === 'sales / revenue';
      const dept = isRevenue ? 'Revenue (Auto-Allocated)' : (t.department || t.category || 'Operations & Tools');
      const miles = parseFloat(t.miles || 0) || 0;
      totalMiles += miles;

      const isEmpReimb = (t.method || '').toLowerCase().includes('reimbur');
      if (isEmpReimb && !t.is_reimbursed && (txType === 'expense' || txType === 'restock') && fullAmt > 0) {
        pendingReimbursements += fullAmt;
      }

      if (!deptMap[dept]) {
        deptMap[dept] = { department: dept, salesCount: 0, expenseCount: 0, revenue: 0, spend: 0 };
      }

      if (txType === 'sale' || catLower === 'income' || catLower === 'sales / revenue') {
        revenue += fullAmt;
        salesCount += 1;
        deptMap[dept].salesCount += 1;
        deptMap[dept].revenue += fullAmt;
        if (t.inventory_quantity > 0 && t.unit_cost_at_sale) {
          cogs += t.inventory_quantity * t.unit_cost_at_sale;
        }
      } else if (txType === 'restock' || catLower.includes('inventory') || catLower.includes('cogs')) {
        cogs += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      } else if (txType === 'pay_employee' || txType === 'owner_draw' || catLower.includes('pay employee') || catLower.includes('employee') || catLower.includes('owner draw')) {
        payrollSpend += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      } else if (txType !== 'transfer') {
        operatingExpenses += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      }

      // Track spend against dedicated budget pools
      if (txType !== 'sale' && catLower !== 'income' && catLower !== 'sales / revenue' && txType !== 'transfer') {
        const deptLower = dept.toLowerCase();
        let matched = false;
        for (const pool of activePools) {
          const pl = pool.name.toLowerCase();
          if (deptLower === pl || deptLower.includes(pl) || pl.includes(deptLower)) {
            poolSpendMap[pl] = (poolSpendMap[pl] || 0) + amt;
            matched = true;
            break;
          }
        }
        if (!matched) {
          if (deptLower.includes('ad') || deptLower.includes('craigslist') || deptLower.includes('market')) {
            const k = activePools.find(p => p.name.toLowerCase().includes('market'))?.name?.toLowerCase();
            if (k) poolSpendMap[k] = (poolSpendMap[k] || 0) + amt;
          } else if (deptLower.includes('part') || deptLower.includes('cogs') || deptLower.includes('restock') || deptLower.includes('hardw')) {
            const k = activePools.find(p => p.name.toLowerCase().includes('inv') || p.name.toLowerCase().includes('part'))?.name?.toLowerCase();
            if (k) poolSpendMap[k] = (poolSpendMap[k] || 0) + amt;
          } else if (deptLower.includes('employee') || deptLower.includes('payroll') || deptLower.includes('wage') || deptLower.includes('draw') || deptLower.includes('profit')) {
            const k = activePools.find(p => p.name.toLowerCase().includes('employee') || p.name.toLowerCase().includes('draw') || p.name.toLowerCase().includes('profit'))?.name?.toLowerCase();
            if (k) poolSpendMap[k] = (poolSpendMap[k] || 0) + amt;
          } else if (deptLower.includes('tax') || deptLower.includes('reserve')) {
            const k = activePools.find(p => p.name.toLowerCase().includes('tax'))?.name?.toLowerCase();
            if (k) poolSpendMap[k] = (poolSpendMap[k] || 0) + amt;
          } else {
            const k = activePools.find(p => p.name.toLowerCase().includes('oper') || p.name.toLowerCase().includes('tool'))?.name?.toLowerCase();
            if (k) poolSpendMap[k] = (poolSpendMap[k] || 0) + amt;
          }
        }
      }
    });

    const totalExpenses = cogs + operatingExpenses + payrollSpend;
    const netCashBalance = revenue - totalExpenses;
    const netProfit = revenue - cogs - operatingExpenses;
    const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    // Build enriched pools
    const pools = activePools.map(pool => {
      const isSavingsPool = pool.type === 'savings' || 
        (pool.type !== 'budget' && (
          pool.name.toLowerCase().includes('tax') || 
          pool.name.toLowerCase().includes('reserve') || 
          pool.name.toLowerCase().includes('saving')
        ));
      const poolType = isSavingsPool ? 'savings' : 'budget';
      const pct = Number(pool.percentage) || 0;
      const spent = poolSpendMap[pool.name.toLowerCase()] || 0;

      // In the Serpilas cash-envelope model, each pool's budget is directly calculated from current cash balance
      const cashAllocated = (Math.max(0, netCashBalance) * pct) / 100;
      const revenueAllocated = (revenue * pct) / 100;
      const allocated = cashAllocated;
      const currentSaved = Math.max(0, cashAllocated);
      const balance = cashAllocated;
      const percentUsed = revenueAllocated > 0 ? (spent / revenueAllocated) * 100 : (spent > 0 ? 100 : 0);
      return {
        ...pool,
        type: poolType,
        isSavingsPool,
        allocated,
        revenueAllocated,
        cashAllocated,
        currentSaved,
        spent,
        balance,
        percentUsed: Math.min(100, Math.round(percentUsed)),
        isOverBudget: balance < 0
      };
    });

    const savingsPools = pools.filter(p => p.isSavingsPool);
    const budgetPools = pools.filter(p => !p.isSavingsPool);
    const totalReservesSaved = savingsPools.reduce((sum, p) => sum + (p.currentSaved || 0), 0);
    const operatingCash = Math.max(0, netCashBalance - totalReservesSaved);
    const savingsRate = savingsPools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);

    const activeProducts = products.filter(p => p.is_active !== false);
    const inventoryCostValue = activeProducts.reduce((acc, p) => acc + ((p.cost_price || 0) * Math.max(0, p.stock_quantity || 0)), 0);
    const inventoryRetailValue = activeProducts.reduce((acc, p) => acc + ((p.selling_price || 0) * Math.max(0, p.stock_quantity || 0)), 0);
    const lowStockCount = activeProducts.filter(p => (p.stock_quantity || 0) <= (p.reorder_threshold ?? 5)).length;
    const totalUnitsInStock = activeProducts.reduce((acc, p) => acc + Math.max(0, p.stock_quantity || 0), 0);

    const departmentRows = Object.values(deptMap).map(d => ({
      ...d,
      net: d.revenue - d.spend
    })).sort((a, b) => (b.spend + b.revenue) - (a.spend + a.revenue));

    return {
      revenue,
      cogs,
      operatingExpenses,
      payrollSpend,
      ownerDraws: payrollSpend,
      totalExpenses,
      netCashBalance,
      netProfit,
      profitMargin,
      salesCount,
      totalMiles,
      pendingReimbursements,
      pools,
      savingsPools,
      budgetPools,
      totalReservesSaved,
      operatingCash,
      availableFunds: operatingCash,
      savingsRate,
      inventoryCostValue,
      inventoryRetailValue,
      lowStockCount,
      totalUnitsInStock,
      activeProductsCount: activeProducts.length,
      departmentRows
    };
  }, [filteredTransactions, products, settings.budgetPools]);

  // Income & Cashflow Stats
  const incomeStats = useMemo(() => {
    let filteredForIncome = getFilteredTransactions(scopedTransactions, period, startDate, endDate);
    if (selectedUser && selectedUser !== 'All') {
      filteredForIncome = filteredForIncome.filter(t => (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase());
    }

    const tithingPaid = (!isBusinessMode && settings.tithingEnabled)
      ? filteredForIncome
        .filter(t => t.category && (t.category.toLowerCase() === 'tithing' || t.category.toLowerCase() === 'giving'))
        .reduce((acc, t) => acc + t.amount, 0)
      : 0;

    let grossIncome, netIncome;
    if (!isBusinessMode && settings.tithingEnabled) {
      grossIncome = tithingPaid * 10;
      netIncome = tithingPaid * 9;
    } else {
      // Calculate income directly from logged Income or Sale transactions
      const loggedIncome = filteredForIncome
        .filter(t => {
          const cat = (t.category || '').toLowerCase();
          return cat === 'income' || cat === 'sales / revenue' || t.transaction_type === 'sale';
        })
        .reduce((acc, t) => acc + t.amount, 0);

      const monthsSet = new Set(filteredForIncome.map(t => dayjs(t.date).format('YYYY-MM')));
      const numMonths = Math.max(1, monthsSet.size);

      grossIncome = loggedIncome > 0 ? loggedIncome : (!isBusinessMode ? (parseFloat(settings.manualIncome) || 0) * numMonths : 0);
      netIncome = grossIncome;
    }

    const totalSpent = filteredForIncome
      .filter(t => {
        const cat = (t.category || '').toLowerCase();
        return cat !== 'income' && cat !== 'sales / revenue' && t.transaction_type !== 'sale';
      })
      .reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0);

    const livingSpent = (!isBusinessMode && settings.tithingEnabled)
      ? filteredForIncome
        .filter(t => !t.category || (t.category.toLowerCase() !== 'tithing' && t.category.toLowerCase() !== 'giving' && t.category.toLowerCase() !== 'income'))
        .reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0)
      : totalSpent;

    const netSavings = netIncome - livingSpent;
    const savingsRate = netIncome > 0 ? (netSavings / netIncome) * 100 : 0;

    return {
      tithingPaid,
      grossIncome,
      netIncome,
      totalSpent,
      livingSpent,
      netSavings,
      savingsRate
    };
  }, [scopedTransactions, isBusinessMode, period, startDate, endDate, selectedUser, settings.tithingEnabled, settings.manualIncome, settings.users]);

  // Monthly Cash Flow Chart Data
  const monthlyIncomeSpendingData = useMemo(() => {
    const months = {};
    let filtered = getFilteredTransactions(scopedTransactions, period, startDate, endDate);
    if (selectedUser && selectedUser !== 'All') {
      filtered = filtered.filter(t => (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase());
    }

    filtered.forEach(t => {
      const month = dayjs(t.date).format('YYYY-MM');
      if (!months[month]) {
        months[month] = { name: month, Income: 0, TotalSpending: 0, Giving: 0 };
      }
      const catLower = (t.category || '').toLowerCase();
      if (catLower === 'income' || catLower === 'sales / revenue' || t.transaction_type === 'sale') {
        months[month].Income += t.amount;
      } else if (catLower === 'tithing' || catLower === 'giving') {
        months[month].Giving += t.amount;
        months[month].TotalSpending += t.amount;
      } else {
        months[month].TotalSpending += (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0)));
      }
    });

    return Object.values(months).map(m => {
      let gross = m.Income;
      if (!isBusinessMode && settings.tithingEnabled && m.Giving > 0) {
        gross = m.Giving * 10;
      } else if (gross === 0 && !isBusinessMode) {
        gross = parseFloat(settings.manualIncome) || 0;
      }
      return {
        ...m,
        GrossIncome: gross,
        NetIncome: (!isBusinessMode && settings.tithingEnabled) ? m.Giving * 9 : gross
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [scopedTransactions, isBusinessMode, period, startDate, endDate, selectedUser, settings.tithingEnabled, settings.manualIncome, settings.users]);

  // Monthly Trend Interactive Bar Chart Data
  const monthlyTrendData = useMemo(() => {
    let sourceTx = filteredTransactions;
    if (activeMonthKey) {
      const activeMonthDate = dayjs(activeMonthKey, 'YYYY-MM');
      const twelveMonthsAgo = dayjs().subtract(12, 'month').startOf('month');
      const startCutoff = activeMonthDate.isBefore(twelveMonthsAgo) ? activeMonthDate.startOf('month') : twelveMonthsAgo;
      sourceTx = scopedTransactions.filter(t => {
        const d = dayjs(t.date);
        if (d.isBefore(startCutoff)) return false;
        if (selectedUser && selectedUser !== 'All' && (t.user || settings.users[0]?.name || 'User 1').toLowerCase() !== selectedUser.toLowerCase()) return false;
        if (selectedCategories.length > 0 && !selectedCategories.includes(t.category)) return false;
        if (selectedMethods.length > 0 && !selectedMethods.includes(t.method)) return false;
        return true;
      });
    }

    const monthMap = {};
    sourceTx.forEach(t => {
      const cat = (t.category || '').toLowerCase();
      if (cat === 'income' || cat === 'sales / revenue' || t.transaction_type === 'sale') return;
      const key = dayjs(t.date).format('YYYY-MM');
      monthMap[key] = (monthMap[key] || 0) + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0)));
    });

    if (activeMonthKey && monthMap[activeMonthKey] === undefined) {
      monthMap[activeMonthKey] = 0;
    }

    return Object.keys(monthMap)
      .map(key => ({
        monthKey: key,
        name: dayjs(key, 'YYYY-MM').format('MMM YYYY'),
        value: monthMap[key]
      }))
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [filteredTransactions, scopedTransactions, activeMonthKey, selectedUser, selectedCategories, selectedMethods, settings.users, isBusinessMode]);

  const trendMonthlyAvg = useMemo(() => {
    if (monthlyTrendData.length === 0) return 0;
    const total = monthlyTrendData.reduce((acc, m) => acc + m.value, 0);
    return total / monthlyTrendData.length;
  }, [monthlyTrendData]);

  const handleMonthBarClick = (entry) => {
    const data = entry?.payload || entry;
    if (!data) return;
    const targetKey = data.monthKey || (data.name ? dayjs(data.name, 'MMM YYYY').format('YYYY-MM') : null);
    if (!targetKey || targetKey === 'Invalid Date') return;

    const nowTs = Date.now();
    if (nowTs - lastClickRef.current.time < 350 && lastClickRef.current.key === targetKey) {
      return;
    }
    lastClickRef.current = { key: targetKey, time: nowTs };

    const currentActiveKey = getActiveMonthKey();

    if (currentActiveKey === targetKey) {
      clearMonthFilter();
      return;
    }

    if (!currentActiveKey) {
      previousPeriodRef.current = { period, startDate, endDate };
    }

    const mDate = dayjs(targetKey, 'YYYY-MM');
    if (!mDate.isValid()) return;

    const now = dayjs();
    if (mDate.isSame(now, 'month') && mDate.isSame(now, 'year')) {
      setPeriod('This Month (in progress)');
      setStartDate(null);
      setEndDate(null);
    } else if (mDate.isSame(now.subtract(1, 'month'), 'month') && mDate.isSame(now.subtract(1, 'month'), 'year')) {
      setPeriod('Last Month (completed)');
      setStartDate(null);
      setEndDate(null);
    } else {
      setPeriod('Custom Range');
      setStartDate(mDate.startOf('month').toDate());
      setEndDate(mDate.endOf('month').toDate());
    }
  };

  // 12-Month Historical Spending Averages for Goals
  const selectedGoalCatsLower = useMemo(() => {
    const cats = Array.isArray(goalForm.categories) && goalForm.categories.length > 0
      ? goalForm.categories
      : (goalForm.category ? parseGoalCategories(goalForm.category) : []);
    return cats.map(c => c.toLowerCase());
  }, [goalForm.categories, goalForm.category]);

  const form12MoAvg = useMemo(() => {
    if (selectedGoalCatsLower.length === 0) return 0;
    const now = dayjs();
    const last12MonthsStr = Array.from({ length: 12 }, (_, i) => now.subtract(i + 1, 'month').format('YYYY-MM'));
    const userLower = (goalForm.user || 'Shared').toLowerCase();
    const total = scopedTransactions
      .filter(t => {
        const txnMonth = dayjs(t.date).format('YYYY-MM');
        if (!last12MonthsStr.includes(txnMonth)) return false;
        const catLower = (t.category || '').toLowerCase();
        const deptLower = (t.department || '').toLowerCase();
        if (!selectedGoalCatsLower.includes(catLower) && !selectedGoalCatsLower.includes(deptLower)) return false;
        if (userLower === 'shared' || userLower === 'both') return true;
        return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === userLower;
      })
      .reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0);
    return goalForm.period === 'week' ? (total / 52) : (total / 12);
  }, [scopedTransactions, selectedGoalCatsLower, goalForm.user, goalForm.period, settings.users, isBusinessMode]);

  // Category Pie & Ranking Data
  const chartData = useMemo(() => {
    const categoryTotals = {};
    filteredTransactions.forEach(t => {
      const catLower = (t.category || '').toLowerCase();
      if (catLower === 'income' || catLower === 'sales / revenue' || t.transaction_type === 'sale') return;
      const cat = t.category || 'Other';
      const effectiveAmt = isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0));
      categoryTotals[cat] = (categoryTotals[cat] || 0) + effectiveAmt;
    });

    const pieData = Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value: Math.max(0, value)
    })).filter(d => d.value > 0);

    return { pieData };
  }, [filteredTransactions, isBusinessMode]);

  const rankingData = useMemo(() => {
    const total = chartData.pieData.reduce((acc, curr) => acc + curr.value, 0);
    return [...chartData.pieData]
      .sort((a, b) => b.value - a.value)
      .map(item => ({
        ...item,
        amount: item.value,
        value: total > 0 ? (item.value / total) * 100 : 0
      }));
  }, [chartData]);

  // Necessity Matrix & Distribution Data
  const necessityData = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    filteredTransactions.forEach(t => {
      const catLower = (t.category || '').toLowerCase();
      if (catLower === 'income' || catLower === 'sales / revenue' || t.transaction_type === 'sale') return;
      const n = t.necessity || 3;
      counts[n] = (counts[n] || 0) + 1;
    });

    const distData = Object.entries(counts).map(([name, value]) => ({
      name: parseInt(name),
      value
    })).filter(d => d.value > 0);

    return { distData };
  }, [filteredTransactions]);

  // Category Necessity Spreadsheet Data
  const necessityRows = useMemo(() => {
    const catMap = {};
    filteredTransactions.forEach(t => {
      const catLower = (t.category || '').toLowerCase();
      if (catLower === 'income' || catLower === 'sales / revenue' || t.transaction_type === 'sale') return;
      const cat = t.category || 'Other';
      if (!catMap[cat]) {
        catMap[cat] = {
          category: cat,
          star1: 0,
          star2: 0,
          star3: 0,
          star4: 0,
          star5: 0,
          count: 0,
          totalAmount: 0,
          starSum: 0
        };
      }
      const n = t.necessity || 3;
      if (n === 1) catMap[cat].star1++;
      else if (n === 2) catMap[cat].star2++;
      else if (n === 3) catMap[cat].star3++;
      else if (n === 4) catMap[cat].star4++;
      else if (n === 5) catMap[cat].star5++;

      catMap[cat].count++;
      catMap[cat].starSum += n;
      catMap[cat].totalAmount += (t.amount - (t.reimbursement_amount || 0));
    });

    return Object.values(catMap).map(row => ({
      ...row,
      avg: row.count > 0 ? row.starSum / row.count : 0,
      avgAmount: row.count > 0 ? row.totalAmount / row.count : 0
    }));
  }, [filteredTransactions]);

  const sortedNecessityRows = useMemo(() => {
    return [...necessityRows].sort((a, b) => {
      let aVal = a[necessitySort.key];
      let bVal = b[necessitySort.key];
      if (typeof aVal === 'string') {
        return necessitySort.direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return necessitySort.direction === 'asc' ? (aVal - bVal) : (bVal - aVal);
    });
  }, [necessityRows, necessitySort]);

  const necessityTotals = useMemo(() => {
    const res = { star1: 0, star2: 0, star3: 0, star4: 0, star5: 0, count: 0, totalAmount: 0, starSum: 0 };
    necessityRows.forEach(r => {
      res.star1 += r.star1;
      res.star2 += r.star2;
      res.star3 += r.star3;
      res.star4 += r.star4;
      res.star5 += r.star5;
      res.count += r.count;
      res.totalAmount += r.totalAmount;
      res.starSum += r.starSum;
    });
    return {
      ...res,
      avgStar: res.count > 0 ? res.starSum / res.count : 0,
      avgAmount: res.count > 0 ? res.totalAmount / res.count : 0
    };
  }, [necessityRows]);

  const handleNecessitySort = (key) => {
    setNecessitySort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  // Reimbursed Transactions list
  const reimbursedTransactions = useMemo(() => {
    return filteredTransactions.filter(t => t.is_reimbursed && t.reimbursement_amount > 0);
  }, [filteredTransactions]);

  // Asset Totals
  const assetTotals = useMemo(() => {
    const totalPurchase = assets.reduce((acc, a) => acc + (a.purchase_price || 0), 0);
    const totalCurrent = assets.reduce((acc, a) => acc + (a.estimated_value || 0), 0);
    const change = totalCurrent - totalPurchase;
    const changePercent = totalPurchase > 0 ? (change / totalPurchase) * 100 : 0;
    return { totalPurchase, totalCurrent, change, changePercent };
  }, [assets]);

  // All available categories and payment methods
  const allCategories = useMemo(() => {
    const list = isBusinessMode
      ? (settings.businessCategories || DEFAULT_BUSINESS_CATEGORIES)
      : (settings.customCategories || Object.keys(CATEGORY_COLORS));
    const set = new Set([...list, ...scopedTransactions.map(t => t.category)].filter(Boolean));
    return Array.from(set);
  }, [isBusinessMode, settings.businessCategories, settings.customCategories, scopedTransactions]);

  const allMethods = useMemo(() => {
    const defaultList = isBusinessMode 
      ? (settings.businessPaymentMethods || ['Company Credit Card', 'Company Debit Card', 'Business Checking', 'Company Cash', 'Employee Reimbursement'])
      : (settings.paymentMethods || ['Credit Card', 'Debit Card', 'Cash', 'Bank Transfer', 'Mobile Pay', 'Online Service']);
    const set = new Set([...defaultList, ...scopedTransactions.map(t => t.method)].filter(Boolean));
    return Array.from(set);
  }, [isBusinessMode, settings.businessPaymentMethods, settings.paymentMethods, scopedTransactions]);

  const employeeOptions = useMemo(() => {
    const list = [
      ...settings.users.map(u => u.name),
      'Elric',
      ...scopedTransactions.filter(t => (t.category || '').toLowerCase().includes('employee') || (t.transaction_type || '').toLowerCase().includes('employee')).map(t => t.user || t.to_party)
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [settings.users, scopedTransactions]);

  // Sidebar Filter Component
  const FilterContent = ({ isMobile = false }) => (
    <Stack gap="xs">
      <Box px={2} pb={4}>
        <SegmentedControl
          fullWidth
          size="xs"
          radius="xs"
          value={isBusinessMode ? 'business' : 'personal'}
          onChange={(val) => handleModeChange(val)}
          data={[
            { label: 'Personal', value: 'personal' },
            { label: 'Business Workshop', value: 'business' }
          ]}
          styles={{
            root: {
              backgroundColor: '#18181b',
              border: '1px solid #27272a',
              padding: 2
            },
            indicator: {
              backgroundColor: isBusinessMode ? 'rgba(6, 182, 212, 0.22)' : 'rgba(20, 184, 166, 0.22)',
              border: isBusinessMode ? '1px solid #06b6d4' : '1px solid #14b8a6'
            },
            label: {
              color: '#f4f4f5',
              fontWeight: 600,
              fontSize: '11px',
              padding: '4px 6px'
            }
          }}
        />
      </Box>
      {!isMobile && (
        <>
          <NavLink
            label="Dashboard"
            leftSection={<IconDashboard size="1.1rem" />}
            active={view === 'dashboard'}
            onClick={() => { setView('dashboard'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          {isBusinessMode && (
            <NavLink
              label="Products & Inventory"
              leftSection={<IconPackage size="1.1rem" />}
              rightSection={
                businessStats.lowStockCount > 0 ? (
                  <Badge size="xs" color="orange" variant="filled">{businessStats.lowStockCount}</Badge>
                ) : null
              }
              active={view === 'inventory'}
              onClick={() => { setView('inventory'); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 600 } }}
            />
          )}
          {isBusinessMode && (
            <NavLink
              label="Department Budget Pools"
              leftSection={<IconChartPie size="1.1rem" />}
              active={view === 'pools'}
              onClick={() => { setView('pools'); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 600 } }}
            />
          )}
          <NavLink
            label="Averages & Trends"
            leftSection={<IconChartHistogram size="1.1rem" />}
            active={view === 'trends'}
            onClick={() => { setView('trends'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          <NavLink
            label={isBusinessMode ? "Revenue & Cashflow" : "Income & Cashflow"}
            leftSection={<IconCoin size="1.1rem" />}
            active={view === 'cashflow'}
            onClick={() => { setView('cashflow'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          <NavLink
            label={isBusinessMode ? "Transactions Log" : "Purchase Log"}
            leftSection={<IconList size="1.1rem" />}
            active={view === 'log'}
            onClick={() => { setView('log'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          {!isBusinessMode && (
            <NavLink
              label="Budget Goals"
              leftSection={<IconTarget size="1.1rem" />}
              active={view === 'goals'}
              onClick={() => { setView('goals'); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 600 } }}
            />
          )}
          <NavLink
            label={isBusinessMode ? "Recurring Overhead" : "Subscriptions"}
            leftSection={<IconRepeat size="1.1rem" />}
            active={view === 'recurrings'}
            onClick={() => { setView('recurrings'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          {settings.assetsEnabled && (
            <NavLink
              label="Assets & Net Worth"
              leftSection={<IconCar size="1.1rem" />}
              active={view === 'assets'}
              onClick={() => { setView('assets'); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 600 } }}
            />
          )}
          {((!isBusinessMode && settings.savingsEnabled) || isBusinessMode) && (
            <NavLink
              label={isBusinessMode ? "Reserves & Savings" : "Savings"}
              leftSection={<IconPigMoney size="1.1rem" />}
              rightSection={
                isBusinessMode && businessStats?.totalReservesSaved > 0 ? (
                  <Badge size="xs" color="orange" variant="light">
                    ${businessStats.totalReservesSaved.toFixed(0)}
                  </Badge>
                ) : null
              }
              active={view === 'savings'}
              onClick={() => { setView('savings'); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 600 } }}
            />
          )}
          <NavLink
            label="Settings"
            leftSection={<IconSettings size="1.1rem" />}
            active={view === 'settings'}
            onClick={() => { setView('settings'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          <NavLink
            label="About & Changelog"
            leftSection={<IconInfoCircle size="1.1rem" />}
            active={view === 'info'}
            onClick={() => { setView('info'); if (mobileOpened) closeMobile(); }}
            styles={{ label: { fontWeight: 600 } }}
          />
          {isSignedIn && (
            <NavLink
              label="Hardware & Backup Notice"
              leftSection={<IconAlertTriangle size="1.1rem" color="#fb923c" />}
              onClick={() => { setDisclosureOpened(true); if (mobileOpened) closeMobile(); }}
              styles={{ label: { fontWeight: 500, fontSize: '12px', color: '#fb923c' } }}
            />
          )}
          <Divider my="sm" color="#2A2A2A" />
        </>
      )}

      {/* Quick User Attribution Filter */}
      {settings.multiUserEnabled && (
        <>
          <Text size="xs" fw={700} c="dimmed" mt={4}>{isBusinessMode ? "TEAM MEMBER ATTRIBUTION" : "HOUSEHOLD PROFILE"}</Text>
          <SegmentedControl
            size="xs"
            value={selectedUser}
            onChange={setSelectedUser}
            data={[
              { label: 'All', value: 'All' },
              ...settings.users.map(u => ({ label: u.name, value: u.name }))
            ]}
            styles={{
              root: { backgroundColor: '#141414', border: '1px solid #2A2A2A' },
              indicator: { backgroundColor: ACCENT_COLOR },
              control: { border: 'none' },
              label: { fontSize: 'xs', fontWeight: 600 }
            }}
          />
        </>
      )}

      {/* Date Period Filter */}
      <Text size="xs" fw={700} c="dimmed" mt="xs">PERIOD RANGE</Text>
      <Select
        size="xs"
        data={PERIOD_OPTIONS}
        value={period}
        onChange={val => {
          setPeriod(val);
          if (val !== 'Custom Range') {
            setStartDate(null);
            setEndDate(null);
          }
        }}
      />

      {period === 'Custom Range' && (
        <Stack gap="xs" mt="xs">
          <DateInput
            firstDayOfWeek={0}
            size="xs"
            label="From"
            placeholder="Start date"
            value={startDate}
            onChange={setStartDate}
            clearable
          />
          <DateInput
            firstDayOfWeek={0}
            size="xs"
            label="To"
            placeholder="End date"
            value={endDate}
            onChange={setEndDate}
            clearable
          />
        </Stack>
      )}

      {/* Payment Method Filters */}
      <Group justify="space-between" align="center" mt="xs">
        <Text size="xs" fw={700} c="dimmed">PAYMENT METHODS</Text>
        <Group gap={6}>
          <Button 
            variant="subtle" 
            size="compact-xs" 
            color="teal" 
            onClick={() => setSelectedMethods(allMethods)}
          >
            All
          </Button>
          <Button 
            variant="subtle" 
            size="compact-xs" 
            color="gray" 
            onClick={() => setSelectedMethods([])}
          >
            None
          </Button>
        </Group>
      </Group>

      <ScrollArea.Autosize mah={160} type="auto">
        <Stack gap={4}>
          {allMethods.map(m => (
            <Checkbox
              key={m}
              size="xs"
              label={m}
              checked={selectedMethods.includes(m)}
              onChange={e => {
                if (e.currentTarget.checked) {
                  setSelectedMethods(prev => [...prev, m]);
                } else {
                  setSelectedMethods(prev => prev.filter(x => x !== m));
                }
              }}
            />
          ))}
        </Stack>
      </ScrollArea.Autosize>
    </Stack>
  );

  return (
    <>
      {/* Hardware & Backup Disclosure Modal (Strictly for signed-in cloud users) */}
      <Modal
        opened={Boolean(isSignedIn && disclosureOpened)}
        onClose={() => setDisclosureOpened(false)}
        title={
          <Group gap="xs">
            <ThemeIcon color="orange" variant="light" size="md">
              <IconAlertTriangle size="1.1rem" />
            </ThemeIcon>
            <Text fw={700} size="sm" style={{ letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              Hardware &amp; Backup Disclosure
            </Text>
          </Group>
        }
        centered
        size="lg"
        overlayProps={{ backgroundOpacity: 0.75, blur: 4 }}
        styles={{
          content: { backgroundColor: '#18181b', border: '1px solid #27272a', color: '#f4f4f5' },
          header: { backgroundColor: '#18181b', borderBottom: '1px solid #27272a' }
        }}
      >
        <Stack gap="md" py="xs">
          <Text size="sm" c="gray.3" style={{ lineHeight: 1.6 }}>
            You have connected a <strong>Serpilas Cloud Account</strong> to sync your BudgetStar data across devices. While cloud sync is 100% free, we believe in total honesty about how it works under the hood.
          </Text>

          <Paper p="sm" radius="md" style={{ backgroundColor: '#121212', border: '1px solid #27272a' }}>
            <Stack gap="xs">
              <Text size="xs" fw={700} c="orange.4" style={{ letterSpacing: '0.05em' }}>
                THE HARDWARE REALITY
              </Text>
              <Text size="xs" c="gray.4" style={{ lineHeight: 1.5 }}>
                Serpilas does not run in a hyperscale enterprise data center. It is hosted on two refurbished consumer desktop computers (<em>Susan</em> and <em>Lenny</em>) with minimal RAID configuration, hosted out of a personal home workshop.
              </Text>
              <Text size="xs" c="gray.4" style={{ lineHeight: 1.5 }}>
                Because consumer hardware can experience drive failure, power flickers, or physical wear over time, <strong>data integrity and 100% permanence cannot be insured</strong> against hardware loss.
              </Text>
            </Stack>
          </Paper>

          <Paper p="sm" radius="md" style={{ backgroundColor: '#121212', border: '1px solid #27272a' }}>
            <Stack gap="xs">
              <Text size="xs" fw={700} c="teal.4" style={{ letterSpacing: '0.05em' }}>
                OUR STRONG RECOMMENDATION: KEEP YOUR OWN BACKUPS
              </Text>
              <Text size="xs" c="gray.4" style={{ lineHeight: 1.5 }}>
                BudgetStar gives you full ownership of your records. You can download a complete, unencrypted <code>.json</code> backup of your entire budgeting database at any time. We strongly urge you to save an occasional local copy to your computer or phone so your financial records remain safe no matter what happens to our physical hardware.
              </Text>
            </Stack>
          </Paper>

          <Group justify="space-between" mt="sm">
            <Button
              variant="outline"
              color="teal"
              size="xs"
              leftSection={<IconDownload size="0.9rem" />}
              onClick={handleExportJSON}
            >
              DOWNLOAD BACKUP (.JSON)
            </Button>
            <Button
              color="teal"
              size="xs"
              onClick={handleAcknowledgeDisclosure}
            >
              I UNDERSTAND &amp; ENABLE SYNC
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* First-Time Setup / Mode Selector Modal (Only when signing up with Beta-enabled Clerk account) */}
      <Modal
        opened={Boolean(isSignedIn && isBetaActive && onboardingOpened)}
        onClose={() => {}}
        withCloseButton={false}
        closeOnClickOutside={false}
        closeOnEscape={false}
        title={
          <Group gap="xs">
            <ThemeIcon color="teal" variant="light" size="md">
              <IconWallet size="1.1rem" />
            </ThemeIcon>
            <Text fw={700} size="sm" style={{ letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              Choose Your Account Setup
            </Text>
          </Group>
        }
        centered
        size="lg"
        overlayProps={{ backgroundOpacity: 0.75, blur: 4 }}
        styles={{
          content: { backgroundColor: '#18181b', border: '1px solid #27272a', color: '#f4f4f5' },
          header: { backgroundColor: '#18181b', borderBottom: '1px solid #27272a' }
        }}
      >
        <Stack gap="md" py="xs">
          <Text size="sm" c="gray.3" style={{ lineHeight: 1.55 }}>
            Select how you want to configure your BudgetStar account. Choose either the Personal Finance interface or the Business &amp; Inventory workspace.
          </Text>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Paper
              p="md"
              radius="md"
              withBorder
              style={{
                backgroundColor: !isBusinessMode ? 'rgba(20, 184, 166, 0.08)' : '#121212',
                borderColor: !isBusinessMode ? '#14b8a6' : '#27272a',
                cursor: 'pointer'
              }}
              onClick={() => handleModeChange('personal')}
            >
              <Stack gap="xs">
                <Group justify="space-between">
                  <ThemeIcon color="teal" variant="light" size="lg">
                    <IconWallet size="1.2rem" />
                  </ThemeIcon>
                  <Badge color="teal" variant="light" size="xs">PERSONAL LEDGER</Badge>
                </Group>
                <Text fw={700} size="md">Personal Finance Mode</Text>
                <Text size="xs" c="dimmed" style={{ lineHeight: 1.5 }}>
                  Track household spending, 1★–5★ necessity ratings, monthly spending pace, category battery goals, and recurring subscriptions.
                </Text>
                <Button size="xs" color="teal" variant={!isBusinessMode ? 'filled' : 'light'} mt="xs" fullWidth>
                  USE PERSONAL MODE
                </Button>
              </Stack>
            </Paper>

            <Paper
              p="md"
              radius="md"
              withBorder
              style={{
                backgroundColor: isBusinessMode ? 'rgba(20, 184, 166, 0.08)' : '#121212',
                borderColor: isBusinessMode ? '#14b8a6' : '#27272a',
                cursor: 'pointer'
              }}
              onClick={() => handleModeChange('business')}
            >
              <Stack gap="xs">
                <Group justify="space-between">
                  <ThemeIcon color="cyan" variant="light" size="lg">
                    <IconBriefcase size="1.2rem" />
                  </ThemeIcon>
                  <Badge color="cyan" variant="light" size="xs">BUSINESS &amp; INVENTORY</Badge>
                </Group>
                <Text fw={700} size="md">Business Finance Mode</Text>
                <Text size="xs" c="dimmed" style={{ lineHeight: 1.5 }}>
                  No star ratings. Manage product SKUs and stock levels, track sales, COGS, vendors, customers, invoices, and department budgets.
                </Text>
                <Button size="xs" color="cyan" variant={isBusinessMode ? 'filled' : 'light'} mt="xs" fullWidth>
                  USE BUSINESS MODE
                </Button>
              </Stack>
            </Paper>
          </SimpleGrid>
        </Stack>
      </Modal>

      <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 240,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened }
      }}
      padding="md"
      styles={{
        main: { backgroundColor: 'var(--app-bg-canvas)', color: 'var(--app-text)', minHeight: '100vh' },
        navbar: { backgroundColor: 'var(--app-bg-navbar)', borderRight: '1px solid var(--app-border-subtle)' },
        header: { backgroundColor: 'var(--app-bg-header)', borderBottom: '1px solid var(--app-border-subtle)' }
      }}
    >
      <AppShell.Header px="md" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Group gap="sm">
          <Burger opened={mobileOpened} onClick={toggleMobile} hiddenFrom="sm" size="sm" color="white" />
          <Group 
            gap="xs" 
            style={{ userSelect: 'none' }}
            align="center"
          >
            <ThemeIcon 
              variant="light" 
              color={settings.accentColor || "teal"} 
              size="md"
              style={{ cursor: 'pointer' }}
              onClick={() => {
                if (settings.multiUserEnabled) cycleUser();
                setView('dashboard');
                if (mobileOpened) closeMobile();
              }}
              title={settings.multiUserEnabled ? "Tap to view dashboard / cycle profile" : "BudgetStar Dashboard"}
            >
              {isBusinessMode ? <IconBriefcase size="1.2rem" /> : <IconWallet size="1.2rem" />}
            </ThemeIcon>
            <Box style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
              <Group gap={6} align="center">
                <Title 
                  order={3} 
                  style={{ 
                    color: getTitleColor(), 
                    transition: 'color 0.2s ease', 
                    letterSpacing: '-0.5px',
                    cursor: 'pointer',
                    lineHeight: 1.15
                  }}
                  onClick={() => {
                    if (settings.multiUserEnabled) cycleUser();
                    setView('dashboard');
                    if (mobileOpened) closeMobile();
                  }}
                  title={settings.multiUserEnabled ? "Tap to view dashboard / cycle profile" : "BudgetStar Dashboard"}
                >
                  BudgetStar
                </Title>
                {isBusinessMode && (
                  <Badge
                    size="xs"
                    variant="outline"
                    color="cyan"
                    style={{ userSelect: 'none' }}
                  >
                    {settings.businessName || 'BUSINESS'}
                  </Badge>
                )}
              </Group>
              <Box
                component="button"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setView('info');
                  if (mobileOpened) closeMobile();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  margin: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  width: 'fit-content'
                }}
                title={`View Changelog (v${activeAppVersion})`}
                aria-label={`View Changelog (v${activeAppVersion})`}
              >
                <Text
                  size="10px"
                  ff="monospace"
                  c="dimmed"
                  className="budgetstar-version-link"
                  style={{
                    letterSpacing: '0.5px',
                    fontWeight: 600,
                    lineHeight: 1
                  }}
                >
                  v{activeAppVersion}
                </Text>
              </Box>
            </Box>
          </Group>
        </Group>

        <Group gap="xs">
          <SegmentedControl
            size="xs"
            radius="sm"
            visibleFrom="md"
            value={isBusinessMode ? 'business' : 'personal'}
            onChange={(val) => handleModeChange(val)}
            data={[
              { label: 'Personal', value: 'personal' },
              { label: 'Business', value: 'business' }
            ]}
            styles={{
              root: {
                backgroundColor: '#18181b',
                border: '1px solid #27272a',
                padding: '2px'
              },
              indicator: {
                backgroundColor: isBusinessMode ? 'rgba(6, 182, 212, 0.2)' : 'rgba(20, 184, 166, 0.2)',
                border: isBusinessMode ? '1px solid #06b6d4' : '1px solid #14b8a6'
              },
              label: {
                color: '#f4f4f5',
                fontWeight: 600,
                fontSize: '11px',
                padding: '2px 8px'
              }
            }}
          />
          <ActionIcon
            component="a"
            href="https://github.com/elricclark1/BudgetStar"
            target="_blank"
            rel="noopener noreferrer"
            variant="subtle"
            color="gray"
            size="md"
            title="Open Source on GitHub"
            aria-label="Open Source on GitHub"
          >
            <IconBrandGithub size="1.2rem" />
          </ActionIcon>
          {settings.multiUserEnabled && (
            <Badge 
              variant="light" 
              size="md"
              color={getUserColor(selectedUser)}
              onClick={cycleUser}
              style={{ cursor: 'pointer', userSelect: 'none' }}
            >
              {selectedUser === 'All' ? 'Shared (All)' : selectedUser}
            </Badge>
          )}
          <Button
            size="xs"
            color="green.8"
            leftSection={<IconPlus size="0.9rem" />}
            onClick={() => {
              if (editingId) setEditingId(null);
              toggleForm();
            }}
          >
            {isBusinessMode ? 'LOG TRANSACTION' : 'LOG EXPENSE'}
          </Button>

          <SignedOut>
            <SignInButton mode="modal">
              <Button
                size="xs"
                variant="default"
                style={{
                  backgroundColor: '#27272a',
                  borderColor: '#3f3f46',
                  color: '#f4f4f5',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  paddingLeft: 10,
                  paddingRight: 10
                }}
              >
                SYNC ACCOUNT
              </Button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: { width: 28, height: 28 }
                }
              }}
            >
              <UserButton.MenuItems>
                <UserButton.Link
                  label="Serpilas Account & Quota"
                  href="https://serpilas.com/account"
                  labelIcon={<IconShieldCheck size={16} />}
                />
              </UserButton.MenuItems>
            </UserButton>
          </SignedIn>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar px="sm" py="xs">
        <AppShell.Section grow component={ScrollArea}>
          <FilterContent />
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size="xl" px={{ base: 4, sm: 'md' }}>
          {demoNotice && (
            <Alert icon={<IconCheck size="1rem" />} color="teal" mb="md" withCloseButton onClose={() => setDemoNotice(null)}>
              {demoNotice}
            </Alert>
          )}

          {/* Quick Expense / Business Transaction Entry Drawer / Collapse */}
          <Collapse in={opened}>
            <Paper p="md" mb="xl" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
              <Group justify="space-between" mb="sm">
                <Group gap="xs">
                  <Text fw={700} size="sm">
                    {editingId
                      ? 'Edit Transaction'
                      : (isBusinessMode ? 'Log Business Transaction' : 'Log New Expense')}
                  </Text>
                  <Badge size="xs" variant="light" color={isBusinessMode ? 'cyan' : 'teal'}>
                    {isBusinessMode ? 'BUSINESS LEDGER' : 'PERSONAL LEDGER'}
                  </Badge>
                </Group>
                <ActionIcon variant="subtle" color="gray" onClick={toggleForm}><IconX size="1rem" /></ActionIcon>
              </Group>
              <Grid>
                {isBusinessMode && (
                  <>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <Select
                        label="Transaction Type"
                        data={[
                          { label: 'Business Expense', value: 'expense' },
                          { label: 'Direct Sale / Revenue (+)', value: 'sale' },
                          { label: 'Inventory Restock (COGS)', value: 'restock' },
                          { label: 'Pay Employee', value: 'pay_employee' },
                          { label: 'Internal Transfer', value: 'transfer' }
                        ]}
                        value={form.transaction_type === 'owner_draw' ? 'pay_employee' : (form.transaction_type || 'expense')}
                        onChange={val => {
                          const updates = { transaction_type: val || 'expense' };
                          if (val === 'sale') {
                            updates.category = 'Sales Revenue';
                            updates.department = 'Auto-Allocated';
                          } else if (val === 'restock') {
                            updates.category = 'Parts & Materials';
                            updates.department = 'Inventory & Parts';
                          } else if (val === 'pay_employee') {
                            updates.category = 'Pay Employee';
                            updates.department = 'Pay Employee';
                            const defaultEmp = employeeOptions[0] || 'User 1';
                            updates.user = defaultEmp;
                            updates.to_party = defaultEmp;
                            if (!form.description || form.description === 'Owner Draw') {
                              updates.description = `Pay ${defaultEmp}`;
                            }
                          } else {
                            if (form.department === 'Auto-Allocated' || form.department === 'Pay Employee') {
                              updates.department = (settings.budgetPools || DEFAULT_BUDGET_POOLS)[0]?.name || 'Marketing & Ads';
                            }
                            if (form.category === 'Sales Revenue' || form.category === 'Pay Employee') {
                              updates.category = 'Operating Expenses';
                            }
                          }
                          setForm({ ...form, ...updates });
                        }}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      {form.transaction_type === 'sale' ? (
                        <TextInput
                          label="Budget Pool"
                          value="N/A (Auto-Allocated Across Pools)"
                          disabled
                          readOnly
                          styles={{
                            input: {
                              color: 'var(--mantine-color-teal-4)',
                              fontWeight: 600,
                              cursor: 'not-allowed',
                              backgroundColor: 'rgba(20, 184, 166, 0.08)',
                              borderColor: 'var(--mantine-color-teal-8)'
                            }
                          }}
                          description="Auto-allocated to all pools"
                        />
                      ) : (
                        <Select
                          label="Deduct from Budget Pool"
                          placeholder="Select budget pool to charge"
                          data={(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => ({
                            value: p.name,
                            label: `${p.name} (${p.percentage}%)`
                          }))}
                          value={form.department || ''}
                          onChange={val => setForm({ ...form, department: val || '' })}
                          searchable
                          clearable
                          description="Pool budget to deduct this expense from"
                        />
                      )}
                    </Grid.Col>
                  </>
                )}
                {isBusinessMode && form.transaction_type === 'sale' && parseFloat(form.amount) > 0 && (
                  <Grid.Col span={12}>
                    <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      <Text size="xs" fw={700} c="cyan.4" mb={4} style={{ letterSpacing: '0.04em' }}>
                        AUTOMATIC INCOME ALLOCATION & CASH SET-ASIDE (${parseFloat(form.amount).toFixed(2)} REVENUE)
                      </Text>
                      <Group gap="xs" wrap="wrap">
                        {(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => {
                          const portion = (parseFloat(form.amount) * (p.percentage || 0)) / 100;
                          const isSavings = p.type === 'savings' || (p.type !== 'budget' && ((p.name || '').toLowerCase().includes('tax') || (p.name || '').toLowerCase().includes('reserve') || (p.name || '').toLowerCase().includes('saving')));
                          return (
                            <Badge 
                              key={p.name} 
                              size="xs" 
                              color={isSavings ? 'orange' : p.color} 
                              variant={isSavings ? 'filled' : 'light'}
                            >
                              {p.name} ({p.percentage}%): ${portion.toFixed(2)} {isSavings ? '• AUTO-SAVED RESERVE' : '• BUDGET'}
                            </Badge>
                          );
                        })}
                      </Group>
                    </Paper>
                  </Grid.Col>
                )}
                <Grid.Col span={{ base: 12, md: isBusinessMode ? 6 : 4 }}>
                  <TextInput 
                    label="Description" 
                    placeholder={isBusinessMode ? "e.g. Client order #104, PCB fabrication batch, Server hosting" : "e.g. Grocery trip, Coffee, Rent"}
                    value={form.description} 
                    onChange={e => setForm({...form, description: e.target.value})} 
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, md: 4 }}>
                  <NumberInput 
                    label="Amount" 
                    prefix="$" 
                    decimalScale={2}
                    value={form.amount} 
                    onChange={val => setForm({...form, amount: val})} 
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, md: 4 }}>
                  <DateInput 
                    firstDayOfWeek={0} 
                    label="Date" 
                    value={form.date} 
                    onChange={date => setForm({...form, date})} 
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, md: 4 }}>
                  <Select 
                    label="Category" 
                    data={allCategories} 
                    value={form.category} 
                    onChange={val => {
                      const updates = { category: val };
                      if (val === 'Pay Employee') {
                        updates.transaction_type = 'pay_employee';
                        updates.department = 'Pay Employee';
                        const defaultEmp = employeeOptions[0] || 'User 1';
                        updates.user = defaultEmp;
                        updates.to_party = defaultEmp;
                        if (!form.description || form.description === 'Owner Draw') {
                          updates.description = `Pay ${defaultEmp}`;
                        }
                      } else if (val === 'Sales Revenue' || val === 'Income') {
                        updates.transaction_type = 'sale';
                        updates.department = 'Auto-Allocated';
                      } else if (val === 'Parts & Materials' || val === 'Inventory / COGS') {
                        if (form.transaction_type === 'sale') updates.transaction_type = 'restock';
                        if (form.department === 'Auto-Allocated') updates.department = 'Inventory & Parts';
                      } else if (isBusinessMode && form.transaction_type === 'sale') {
                        updates.transaction_type = 'expense';
                        updates.department = (settings.budgetPools || DEFAULT_BUDGET_POOLS)[0]?.name || 'Marketing & Ads';
                      }
                      setForm({...form, ...updates});
                    }} 
                  />
                </Grid.Col>
                {isBusinessMode && (form.category === 'Pay Employee' || form.transaction_type === 'pay_employee') && (
                  <Grid.Col span={{ base: 12, md: 4 }}>
                    <Select 
                      label="Select Employee" 
                      placeholder="Choose employee to pay"
                      data={employeeOptions} 
                      value={form.user || employeeOptions[0]} 
                      onChange={val => setForm({
                        ...form,
                        user: val,
                        to_party: val,
                        description: form.description && !form.description.startsWith('Pay ') ? form.description : `Pay ${val}`
                      })} 
                      searchable
                      description="Employee receiving this wage / compensation payout"
                    />
                  </Grid.Col>
                )}
                <Grid.Col span={{ base: 6, md: 4 }}>
                  <Select 
                    label="Payment Method / Account" 
                    data={allMethods} 
                    value={form.method} 
                    onChange={val => setForm({...form, method: val})} 
                  />
                </Grid.Col>
                {(!isBusinessMode || (form.category !== 'Pay Employee' && form.transaction_type !== 'pay_employee')) && settings.multiUserEnabled && (
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    <Select 
                      label={isBusinessMode ? "Team Member" : "Household Member"} 
                      data={settings.users.map(u => u.name)} 
                      value={form.user} 
                      onChange={val => setForm({...form, user: val})} 
                    />
                  </Grid.Col>
                )}

                {isBusinessMode ? (
                  <>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <TextInput
                        label="To (Vendor / Payee)"
                        placeholder="e.g. Mouser, DigiKey, USPS"
                        value={form.to_party || ''}
                        onChange={e => setForm({ ...form, to_party: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <TextInput
                        label="From (Account / Source)"
                        placeholder="e.g. Business Checking, Stripe"
                        value={form.from_party || ''}
                        onChange={e => setForm({ ...form, from_party: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <TextInput
                        label="Customer / Client"
                        placeholder="e.g. Steven, Brooke, Dominique"
                        value={form.customer || ''}
                        onChange={e => setForm({ ...form, customer: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <TextInput
                        label="Location / Channel"
                        placeholder="e.g. Facebook Marketplace, Craigslist, eBay, Store"
                        value={form.location || ''}
                        onChange={e => setForm({ ...form, location: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <NumberInput
                        label="Business Miles Driven"
                        placeholder="0.0"
                        decimalScale={1}
                        min={0}
                        value={form.miles !== '' ? form.miles : ''}
                        onChange={val => setForm({ ...form, miles: val })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <TextInput
                        label="Invoice / Order Ref #"
                        placeholder="e.g. INV-1042, PO-88"
                        value={form.invoice_ref || ''}
                        onChange={e => setForm({ ...form, invoice_ref: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <TextInput
                        label="Nextcloud Receipt / Invoice (URL or File Name)"
                        placeholder="e.g. https://nextcloud.serpilas.com/f/... or Receipt.pdf"
                        value={form.nextcloud_file_url || form.nextcloud_file_path || ''}
                        onChange={e => {
                          const v = e.target.value;
                          if (v.startsWith('http')) {
                            setForm({ ...form, nextcloud_file_url: v, nextcloud_file_path: '' });
                          } else {
                            setForm({ ...form, nextcloud_file_path: v, nextcloud_file_url: '' });
                          }
                        }}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Select
                        label="Link to Inventory Product (Auto-updates Stock on Sale / Restock)"
                        placeholder="Optional — select SKU / product"
                        clearable
                        searchable
                        data={products.filter(p => p.is_active !== false).map(p => ({
                          value: String(p.id),
                          label: `${p.sku ? `[${p.sku}] ` : ''}${p.name} — Stock: ${p.stock_quantity} (Cost $${Number(p.cost_price || 0).toFixed(2)} / Sell $${Number(p.selling_price || 0).toFixed(2)})`
                        }))}
                        value={form.inventory_item_id ? String(form.inventory_item_id) : null}
                        onChange={val => {
                          const prodId = val ? Number(val) : null;
                          const prod = products.find(p => p.id === prodId);
                          const qty = Math.max(1, Number(form.inventory_quantity) || 1);
                          let autoAmt = form.amount;
                          if (prod) {
                            if (form.transaction_type === 'sale' && prod.selling_price > 0) {
                              autoAmt = Number((prod.selling_price * qty).toFixed(2));
                            } else if (form.transaction_type === 'restock' && prod.cost_price > 0) {
                              autoAmt = Number((prod.cost_price * qty).toFixed(2));
                            }
                          }
                          setForm({
                            ...form,
                            inventory_item_id: prodId,
                            inventory_quantity: prodId ? qty : 0,
                            amount: autoAmt,
                            description: form.description || (prod ? `${form.transaction_type === 'sale' ? 'Sale' : 'Restock'}: ${prod.name}` : '')
                          });
                        }}
                      />
                    </Grid.Col>
                    {form.inventory_item_id && (
                      <Grid.Col span={{ base: 6, md: 3 }}>
                        <NumberInput
                          label={form.transaction_type === 'sale' ? 'Units Sold (-Stock)' : (form.transaction_type === 'restock' ? 'Units Restocked (+Stock)' : 'Inventory Units')}
                          min={0}
                          value={form.inventory_quantity || 0}
                          onChange={val => {
                            const qty = Math.max(0, Number(val) || 0);
                            const prod = products.find(p => p.id === Number(form.inventory_item_id));
                            let autoAmt = form.amount;
                            if (prod && qty > 0) {
                              if (form.transaction_type === 'sale' && prod.selling_price > 0) {
                                autoAmt = Number((prod.selling_price * qty).toFixed(2));
                              } else if (form.transaction_type === 'restock' && prod.cost_price > 0) {
                                autoAmt = Number((prod.cost_price * qty).toFixed(2));
                              }
                            }
                            setForm({ ...form, inventory_quantity: qty, amount: autoAmt });
                          }}
                        />
                      </Grid.Col>
                    )}
                  </>
                ) : (
                  <Grid.Col span={{ base: 12, md: settings.multiUserEnabled ? 4 : 8 }}>
                    <Text size="sm" mb={4}>Necessity Rating ({form.necessity}★)</Text>
                    <Slider 
                      min={1} 
                      max={5} 
                      step={1} 
                      value={form.necessity} 
                      onChange={val => setForm({...form, necessity: val})} 
                      color={ACCENT_COLOR} 
                    />
                  </Grid.Col>
                )}

                {isBusinessMode ? (
                  (form.transaction_type !== 'sale' && form.transaction_type !== 'transfer') && (
                    (form.method || '').toLowerCase().includes('reimbur') ? (
                      <Grid.Col span={{ base: 12, md: 8 }}>
                        <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                          <Group justify="space-between" align="center">
                            <div>
                              <Checkbox 
                                label="Reimbursed to Employee?" 
                                description="Check if the business has repaid the employee for this out-of-pocket expense."
                                checked={form.is_reimbursed || false} 
                                onChange={e => {
                                  const checked = e.currentTarget.checked;
                                  setForm({
                                    ...form,
                                    is_reimbursed: checked,
                                    reimbursement_amount: checked ? form.amount : 0
                                  });
                                }}
                              />
                            </div>
                            <Badge size="xs" color={form.is_reimbursed ? "teal" : "orange"} variant="light">
                              {form.is_reimbursed ? "REIMBURSED (PAID)" : "PENDING (OWED)"}
                            </Badge>
                          </Group>
                        </Paper>
                      </Grid.Col>
                    ) : (
                      <Grid.Col span={{ base: 12, md: 8 }} style={{ display: 'flex', alignItems: 'center' }}>
                        <Text size="xs" c="dimmed">
                          Paid directly via {form.method || 'Company Credit Card'}. (Select "Employee Reimbursement" if an employee paid out-of-pocket instead of using a company card).
                        </Text>
                      </Grid.Col>
                    )
                  )
                ) : (
                  <>
                    <Grid.Col span={{ base: 6, md: 4 }} style={{ display: 'flex', alignItems: 'center', paddingTop: '1.4rem' }}>
                      <Checkbox 
                        label="Reimbursed Expense?" 
                        checked={form.is_reimbursed || false} 
                        onChange={e => {
                          const checked = e.currentTarget.checked;
                          setForm({
                            ...form,
                            is_reimbursed: checked,
                            reimbursement_amount: checked ? (form.reimbursement_amount || form.amount) : 0
                          });
                        }}
                      />
                    </Grid.Col>
                    {form.is_reimbursed && (
                      <Grid.Col span={{ base: 6, md: 4 }}>
                        <NumberInput 
                          label="Reimbursement Amount" 
                          prefix="$" 
                          value={form.reimbursement_amount} 
                          onChange={val => setForm({...form, reimbursement_amount: val})} 
                        />
                      </Grid.Col>
                    )}
                  </>
                )}
                <Grid.Col span={12}>
                  <Textarea 
                    label="Notes / Context" 
                    placeholder={isBusinessMode ? "Line items, serial numbers, shipping tracking, or tax notes" : "Context, details, or split items"} 
                    value={form.notes || ''} 
                    onChange={e => setForm({...form, notes: e.target.value})} 
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Group justify="flex-end">
                    <Button variant="default" onClick={toggleForm} disabled={isSubmitting}>Cancel</Button>
                    <Button color="green.8" onClick={handleSubmit} loading={isSubmitting} disabled={isSubmitting}>
                      {editingId ? 'UPDATE TRANSACTION' : (isBusinessMode ? 'SAVE TRANSACTION' : 'SAVE EXPENSE')}
                    </Button>
                  </Group>
                </Grid.Col>
              </Grid>
            </Paper>
          </Collapse>

          {/* VIEW: DASHBOARD */}
          {view === 'dashboard' && (
            <Stack gap="xl">
              {/* Top 6 Metrics Overview: Personal vs Business */}
              {isBusinessMode ? (
                <SimpleGrid cols={{ base: 2, sm: 3, md: 6 }} spacing={{ base: 'xs', sm: 'md' }}>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>GROSS REVENUE</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c="teal.4">
                      ${businessStats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">{businessStats.salesCount} sales logged</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>TOTAL EXPENSES</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4}>
                      ${businessStats.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">
                      COGS: ${businessStats.cogs.toFixed(2)} · Ops: ${businessStats.operatingExpenses.toFixed(2)}
                      {businessStats.pendingReimbursements > 0 ? ` · Owed to employee: $${businessStats.pendingReimbursements.toFixed(2)}` : ''}
                    </Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>NET CASH BALANCE</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.netCashBalance >= 0 ? 'green.4' : 'red.4'}>
                      {businessStats.netCashBalance >= 0 ? '+' : ''}${businessStats.netCashBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">Gross cash on hand (Rev − Exp)</Text>
                  </Paper>

                  <Paper 
                    p="md" 
                    withBorder 
                    style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer' }}
                    onClick={() => setView('savings')}
                    title="View Business Reserves & Savings"
                  >
                    <Group justify="space-between" align="center">
                      <Text size="xs" c="dimmed" fw={700}>AVAILABLE FUNDS</Text>
                      {businessStats.totalReservesSaved > 0 && (
                        <Badge size="xs" color="orange" variant="light">-${businessStats.totalReservesSaved.toFixed(0)} IN SAVINGS</Badge>
                      )}
                    </Group>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.operatingCash >= 0 ? 'teal.4' : 'red.4'}>
                      {businessStats.operatingCash >= 0 ? '+' : ''}${businessStats.operatingCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">
                      Net cash minus ${businessStats.totalReservesSaved.toFixed(2)} in savings
                    </Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>BUSINESS MILES</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c="cyan.4">
                      {businessStats.totalMiles.toFixed(1)} mi
                    </Text>
                    <Text size="xs" c="dimmed">Pickup &amp; delivery travel (IRS deduction)</Text>
                  </Paper>

                  <Paper
                    p="md"
                    withBorder
                    style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', cursor: 'pointer' }}
                    onClick={() => setView('inventory')}
                  >
                    <Group justify="space-between" align="center">
                      <Text size="xs" c="dimmed" fw={700}>INVENTORY VALUE</Text>
                      {businessStats.lowStockCount > 0 && (
                        <Badge size="xs" color="orange" variant="light">{businessStats.lowStockCount} LOW</Badge>
                      )}
                    </Group>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c="indigo.4">
                      ${businessStats.inventoryCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {businessStats.totalUnitsInStock} units ({businessStats.activeProductsCount} products)
                    </Text>
                  </Paper>
                </SimpleGrid>
              ) : (
                <SimpleGrid cols={{ base: 2, sm: 3, md: 5 }} spacing={{ base: 'xs', sm: 'md' }}>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>TOTAL SPEND</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4}>
                      ${stats.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">total spent for selected time period</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>SPENT THIS MONTH</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4}>
                      ${stats.spentThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">current month to date</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>MONTHLY PACE</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c={stats.past3MonthsAvg > 0 ? (stats.pacePercent <= 100 ? "green.4" : "red.4") : "dimmed"}>
                      {stats.past3MonthsAvg > 0 ? `${stats.pacePercent.toFixed(0)}%` : '—'}
                    </Text>
                    <Text size="xs" c="dimmed" title="Comparison against past 3-month variable spending baseline">
                      {stats.past3MonthsAvg > 0 ? `vs 3-mo pace ($${stats.past3MonthsAvg.toFixed(0)}/mo)` : 'no baseline yet'}
                    </Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>AVG. / MONTH</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4}>
                      ${stats.monthlyAvg.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed">monthly avg for selected period</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <Text size="xs" c="dimmed" fw={700}>DAILY PACE LIMIT</Text>
                    <Text fz={{ base: '1.4rem', sm: '1.6rem', md: '1.8rem' }} fw={800} my={4} c={stats.past3MonthsAvg > 0 ? (stats.maxDailyRemaining >= stats.actualDailyAvg ? "green.4" : "red.4") : "dimmed"}>
                      {stats.past3MonthsAvg > 0 ? `$${stats.maxDailyRemaining.toFixed(2)}/d` : '—'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {stats.past3MonthsAvg > 0 
                        ? `Actual: $${stats.actualDailyAvg.toFixed(2)}/day` 
                        : (stats.actualDailyAvg > 0 ? `Actual: $${stats.actualDailyAvg.toFixed(2)}/day` : 'no baseline yet')}
                    </Text>
                  </Paper>
                </SimpleGrid>
              )}

              {/* Business Mode Dedicated Income Allocation & Budget Pools */}
              {isBusinessMode && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="sm">
                    <div>
                      <Group gap="xs">
                        <ThemeIcon variant="light" color="cyan" size="md">
                          <IconBriefcase size="1.1rem" />
                        </ThemeIcon>
                        <Title order={4}>Available Cash by Budget Pool</Title>
                        <Badge size="xs" color="cyan" variant="outline">AUTO-PARTITIONED</Badge>
                      </Group>
                      <Text size="xs" c="dimmed" mt={2}>
                        Live cash available to spend or held in reserve across each dedicated pool.
                      </Text>
                    </div>
                    <Group gap="xs" wrap="wrap">
                      <Button
                        size="xs"
                        variant="light"
                        color="teal"
                        leftSection={<IconPlus size="0.85rem" />}
                        onClick={() => {
                          setEditingId(null);
                          setForm(prev => ({
                            ...prev,
                            transaction_type: 'sale',
                            category: 'Income',
                            department: 'Auto-Allocated',
                            amount: '',
                            description: ''
                          }));
                          if (!opened) toggleForm();
                        }}
                      >
                        RECORD INCOME
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        color="cyan"
                        leftSection={<IconUpload size="0.85rem" />}
                        loading={importingSpreadsheet}
                        onClick={() => {
                          if (confirm('Import transactions and inventory from your spreadsheet in Susan inbox (Logs_1794426150860.xlsx)?')) {
                            handleImportSpreadsheet('append');
                          }
                        }}
                      >
                        IMPORT SPREADSHEET
                      </Button>
                      <Button
                        size="xs"
                        variant="subtle"
                        color="cyan"
                        leftSection={<IconChartPie size="0.85rem" />}
                        onClick={() => setView('pools')}
                      >
                        VIEW BUDGET POOLS & PIE CHART
                      </Button>
                    </Group>
                  </Group>

                  {/* Real-time Cash Partition Calculation Banner */}
                  <Paper p="xs" px="md" mb="md" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="md" wrap="wrap">
                        <Group gap={6}>
                          <Text size="xs" c="dimmed">Net Cash Balance:</Text>
                          <Text size="xs" fw={700} ff="monospace" c="green.4">${businessStats.netCashBalance.toFixed(2)}</Text>
                        </Group>
                        <Text size="xs" c="dimmed">−</Text>
                        <Group gap={6}>
                          <Text size="xs" c="dimmed">Savings Set-Aside ({businessStats.savingsRate}%):</Text>
                          <Text size="xs" fw={700} ff="monospace" c="orange.4">${businessStats.totalReservesSaved.toFixed(2)}</Text>
                        </Group>
                        <Text size="xs" c="dimmed">=</Text>
                        <Group gap={6}>
                          <Text size="xs" c="dimmed" fw={700}>Available Funds:</Text>
                          <Text size="xs" fw={800} ff="monospace" c="teal.4">${businessStats.operatingCash.toFixed(2)}</Text>
                        </Group>
                      </Group>
                      <Badge 
                        size="xs" 
                        variant="light" 
                        color="teal" 
                        style={{ cursor: 'pointer' }}
                        onClick={() => setView('savings')}
                      >
                        ${businessStats.operatingCash.toFixed(2)} AVAILABLE OPERATING CAPITAL
                      </Badge>
                    </Group>
                  </Paper>

                  <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 5 }} spacing="sm">
                    {businessStats.pools.map(pool => (
                      <Paper
                        key={pool.name}
                        p="sm"
                        radius="md"
                        withBorder
                        style={{
                          backgroundColor: 'var(--app-bg-elevated)',
                          borderColor: pool.isOverBudget ? '#F87171' : 'var(--app-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between'
                        }}
                      >
                        <div>
                          <Group justify="space-between" align="center" mb={6}>
                            <Text size="xs" fw={700} style={{ textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                              {pool.name}
                            </Text>
                            <Badge size="xs" color={pool.color} variant="filled">
                              {pool.percentage}%
                            </Badge>
                          </Group>
                          <Text size="xs" c="dimmed" mb="xs" style={{ minHeight: 32, lineHeight: 1.3 }}>
                            {pool.description}
                          </Text>

                          <Box my="sm">
                            <Text size="10px" c="dimmed" fw={700} style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              {pool.isSavingsPool ? 'Cash in Reserve' : 'Available Budget'}
                            </Text>
                            <Text
                              fz={{ base: '1.4rem', sm: '1.65rem' }}
                              fw={800}
                              ff="monospace"
                              my={2}
                              c={pool.isSavingsPool ? 'orange.4' : (pool.balance >= 0 ? 'teal.4' : 'red.4')}
                            >
                              ${pool.balance.toFixed(2)}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {pool.percentage}% of ${businessStats.netCashBalance.toFixed(0)} cash
                            </Text>
                          </Box>
                        </div>

                        <Button
                          size="xs"
                          variant="subtle"
                          color={pool.isSavingsPool ? 'orange' : pool.color}
                          mt="sm"
                          fullWidth
                          leftSection={<IconPlus size="0.75rem" />}
                          onClick={() => {
                            setEditingId(null);
                            if (pool.isSavingsPool) {
                              setForm(prev => ({
                                ...prev,
                                transaction_type: 'expense',
                                department: pool.name,
                                category: pool.name,
                                amount: '',
                                description: `Disbursement / tax payment from ${pool.name}`
                              }));
                            } else {
                              const isPayEmp = pool.name.toLowerCase().includes('employee') || pool.name.toLowerCase().includes('draw');
                              const defaultEmp = employeeOptions[0] || 'User 1';
                              setForm(prev => ({
                                ...prev,
                                transaction_type: isPayEmp ? 'pay_employee' : 'expense',
                                department: pool.name,
                                category: isPayEmp ? 'Pay Employee' : pool.name,
                                user: isPayEmp ? defaultEmp : prev.user,
                                to_party: isPayEmp ? defaultEmp : prev.to_party,
                                amount: '',
                                description: isPayEmp ? `Pay ${defaultEmp}` : ''
                              }));
                            }
                            if (!opened) toggleForm();
                          }}
                        >
                          {pool.isSavingsPool ? '+ Pay Taxes / Disburse' : ((pool.name.toLowerCase().includes('employee') || pool.name.toLowerCase().includes('draw')) ? '+ Pay Employee' : '+ Log Expense')}
                        </Button>
                      </Paper>
                    ))}
                  </SimpleGrid>
                </Paper>
              )}

              {/* Personal Category Battery Goals */}
              {!isBusinessMode && (
                <div>
                  <Group justify="space-between" align="center" mb="md">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color="teal" size="sm">
                        <IconTarget size="1rem" />
                      </ThemeIcon>
                      <Title order={4}>Budget Goals</Title>
                    </Group>
                    <Button 
                      variant="subtle" 
                      size="xs" 
                      color="teal" 
                      leftSection={<IconPlus size="0.85rem" />}
                      onClick={() => setView('goals')}
                    >
                      ADD GOAL
                    </Button>
                  </Group>

                {scopedGoals.length === 0 ? (
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', textAlign: 'center' }}>
                    <Text size="sm" c="dimmed">
                      {isBusinessMode
                        ? 'No department budgets defined yet. Allocate monthly budgets across Inventory, R&D, Marketing, or Operations to pace where your revenue goes.'
                        : 'No budget goals defined yet.'}
                    </Text>
                    <Button size="xs" variant="light" color="teal" mt="xs" onClick={() => setView('goals')}>
                      {isBusinessMode ? 'SET DEPARTMENT BUDGET' : 'CREATE FIRST GOAL'}
                    </Button>
                  </Paper>
                ) : (
                  <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
                    {scopedGoals.filter(g => {
                      if (!selectedUser || selectedUser === 'All') return true;
                      const u = (g.user || 'Shared').toLowerCase();
                      return u === 'shared' || u === 'both' || u === selectedUser.toLowerCase();
                    }).map(g => {
                      const now = dayjs();
                      const start = g.period === 'month' ? now.startOf('month') : now.startOf('week');
                      const end = g.period === 'month' ? now.endOf('month') : now.endOf('week');
                      const goalCategories = parseGoalCategories(g.category);
                      const goalCategoriesLower = goalCategories.map(c => c.toLowerCase());
                      const goalUserLower = (g.user || 'Shared').toLowerCase();

                      const matchingTxns = scopedTransactions.filter(t => {
                        const catLower = (t.category || '').toLowerCase();
                        const deptLower = (t.department || '').toLowerCase();
                        if (catLower === 'income' || catLower === 'sales / revenue' || t.transaction_type === 'sale') return false;
                        if (!goalCategoriesLower.includes(catLower) && !goalCategoriesLower.includes(deptLower)) return false;
                        const d = dayjs(t.date);
                        const inPeriod = (d.isAfter(start) || d.isSame(start, 'day')) && (d.isBefore(end) || d.isSame(end, 'day'));
                        if (!inPeriod) return false;
                        if (goalUserLower === 'shared' || goalUserLower === 'both') return true;
                        return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === goalUserLower;
                      });

                      const currentMonth = dayjs().format('YYYY-MM');
                      const isRolledOver = g.effective_month && currentMonth >= g.effective_month && g.next_amount !== null && g.next_amount !== undefined;
                      const activeTarget = isRolledOver ? g.next_amount : g.amount;
                      const hasScheduledChange = !isRolledOver && g.next_amount !== null && g.next_amount !== undefined && g.effective_month && currentMonth < g.effective_month;

                      const spent = matchingTxns.reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0);
                      const batteryLevel = Math.max(0, 100 - (spent / activeTarget) * 100);
                      const isOver = spent > activeTarget;
                      const batteryColor = isOver ? 'red' : getBatteryColor(batteryLevel);

                      return (
                        <Paper key={g.id} p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                          <Group justify="space-between" align="center" mb="xs">
                            <Text fw={700} size="sm" truncate>
                              {g.category}
                            </Text>
                            <Group gap={6}>
                              {hasScheduledChange && (
                                <Badge
                                  size="xs"
                                  variant="light"
                                  color="cyan"
                                  styles={{ root: { textTransform: 'none', fontWeight: 600 } }}
                                  title={`Target automatically updates to $${g.next_amount.toFixed(2)} on ${dayjs(g.effective_month + '-01').format('MMMM 1, YYYY')}`}
                                >
                                  Next: ${g.next_amount.toFixed(2)}
                                </Badge>
                              )}
                              <Badge size="xs" variant="outline" color={getUserColor(g.user)}>
                                {g.user || 'Shared'}
                              </Badge>
                              <Badge size="xs" variant="light" color={g.period === 'month' ? 'blue' : 'grape'}>
                                {g.period === 'month' ? 'Monthly' : 'Weekly'}
                              </Badge>
                              <ActionIcon
                                variant="subtle"
                                size="xs"
                                color="gray"
                                onClick={() => {
                                  setEditingGoal(g);
                                  setGoalForm({
                                    categories: parseGoalCategories(g.category),
                                    amount: g.amount,
                                    period: g.period || 'month',
                                    user: g.user || 'Shared',
                                    next_amount: g.next_amount !== null && g.next_amount !== undefined ? g.next_amount : '',
                                    effective_month: g.effective_month || ''
                                  });
                                  setView('goals');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                title="Edit goal"
                              >
                                <IconPencil size="0.75rem" />
                              </ActionIcon>
                            </Group>
                          </Group>

                          <Group justify="space-between" mb="xs">
                            <Text size="xs" c="dimmed">Spent: ${spent.toFixed(2)}</Text>
                            <Text size="xs" fw={600}>Budget: ${activeTarget.toFixed(2)}</Text>
                          </Group>

                          <Progress 
                            value={batteryLevel} 
                            color={batteryColor} 
                            size="lg" 
                            radius="xl"
                            striped={isOver}
                            animated={isOver}
                            styles={{ root: { backgroundColor: 'var(--app-bg-elevated)' } }}
                          />

                          {isOver ? (
                            <Text c="red.4" size="xs" mt="xs" fw={700}>
                              Over Budget by ${(spent - activeTarget).toFixed(2)}
                            </Text>
                          ) : (
                            <Group justify="space-between" mt="xs">
                              <Text c={batteryColor} size="xs" fw={600}>
                                {batteryLevel.toFixed(0)}% Remaining
                              </Text>
                              <Text c="dimmed" size="xs">
                                ${(activeTarget - spent).toFixed(2)} left
                              </Text>
                            </Group>
                          )}
                        </Paper>
                      );
                    })}
                  </SimpleGrid>
                )}
              </div>
            )}

              {/* Dashboard Analytics Grid: Spending by Category & Monthly Trend */}
              <Grid>
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: 480 }}>
                    <Group justify="space-between" mb="md" align="center">
                      <Title order={4}>Spending by Category</Title>
                      <SegmentedControl
                        size="xs"
                        data={[
                          { label: 'Pie Chart', value: 'pie' },
                          { label: 'Rankings', value: 'ranking' }
                        ]}
                        value={categoryChartView}
                        onChange={setCategoryChartView}
                        styles={{
                          root: { backgroundColor: 'var(--app-bg-elevated)', border: '1px solid #27272A' },
                          indicator: { backgroundColor: ACCENT_COLOR }
                        }}
                      />
                    </Group>

                    <Box style={{ height: 380, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        {categoryChartView === 'pie' ? (
                          <PieChart>
                            <Pie
                              isAnimationActive={false}
                              data={chartData.pieData}
                              innerRadius={55}
                              outerRadius={115}
                              paddingAngle={2}
                              dataKey="value"
                              labelLine={false}
                              label={renderCustomizedLabel}
                            >
                              {chartData.pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getCategoryColor(entry.name)} stroke="var(--app-bg-surface)" />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#18181B', border: '1px solid #27272A', borderRadius: 6 }}
                              formatter={(value) => `$${Number(value).toFixed(2)}`}
                            />
                            <Legend />
                          </PieChart>
                        ) : (
                          <BarChart layout="vertical" data={rankingData} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} width={100} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#18181B', border: '1px solid #27272A', borderRadius: 6 }}
                              formatter={(value, name, props) => [`$${props.payload.amount.toFixed(2)} (${value.toFixed(1)}%)`, 'Spent']}
                            />
                            <Bar isAnimationActive={false} dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
                              {rankingData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getCategoryColor(entry.name)} />
                              ))}
                              <LabelList dataKey="value" position="right" formatter={(v) => `${v.toFixed(1)}%`} fill="#9CA3AF" fontSize={11} />
                            </Bar>
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </Box>
                  </Paper>
                </Grid.Col>

                <Grid.Col span={{ base: 12, md: 6 }}>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: 480 }}>
                    <Group justify="space-between" align="flex-start" mb="xs" wrap="wrap" gap="xs">
                      <div>
                        <Title order={4}>Monthly Trend</Title>
                        <Text size="xs" c="dimmed">
                          {activeMonthKey ? (
                            <span>Filtered to <b>{dayjs(activeMonthKey, 'YYYY-MM').format('MMMM YYYY')}</b> (click bar again to reset)</span>
                          ) : (
                            'Click any month bar to filter dashboard to that month'
                          )}
                        </Text>
                      </div>
                      {activeMonthKey && (
                        <Button 
                          size="compact-xs" 
                          variant="light" 
                          color="teal" 
                          onClick={clearMonthFilter}
                        >
                          Clear Month Filter
                        </Button>
                      )}
                    </Group>

                    <Box style={{ height: 380, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={monthlyTrendData}
                          margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
                          onClick={(state) => {
                            if (state && state.activePayload && state.activePayload.length > 0) {
                              handleMonthBarClick(state.activePayload[0].payload);
                            }
                          }}
                        >
                          <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tick={{ cursor: 'pointer' }} />
                          <YAxis stroke="#9CA3AF" fontSize={11} />
                          {trendMonthlyAvg > 0 && (
                            <ReferenceLine y={trendMonthlyAvg} stroke="#F87171" strokeDasharray="3 3" label={{ position: 'top', value: `Avg: $${trendMonthlyAvg.toFixed(0)}`, fill: '#F87171', fontSize: 11 }} />
                          )}
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#18181B', border: '1px solid #27272A', borderRadius: 6 }}
                            formatter={(value, name, item) => {
                              const monthKey = item?.payload?.monthKey || (item?.payload?.name ? dayjs(item.payload.name, 'MMM YYYY').format('YYYY-MM') : null);
                              const isSelected = monthKey === activeMonthKey;
                              const formatted = value < 0 ? `-$${Math.abs(value).toFixed(2)}` : `$${Number(value).toFixed(2)}`;
                              return [formatted, isSelected ? 'Active Filter (Click to reset)' : 'Spent (Click to filter)'];
                            }}
                          />
                          <Bar 
                            isAnimationActive={false} 
                            dataKey="value" 
                            radius={[4, 4, 0, 0]}
                            minPointSize={3}
                            onClick={handleMonthBarClick}
                            style={{ cursor: 'pointer' }}
                          >
                            {monthlyTrendData.map((entry, index) => {
                              const isSelected = entry.monthKey === activeMonthKey;
                              return (
                                <Cell 
                                  key={`month-cell-${index}`} 
                                  fill={isSelected ? '#38BDF8' : ACCENT_COLOR} 
                                  stroke={isSelected ? '#FFFFFF' : 'none'}
                                  strokeWidth={isSelected ? 1.5 : 0}
                                />
                              );
                            })}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Paper>
                </Grid.Col>
              </Grid>
            </Stack>
          )}

          {/* VIEW: PRODUCTS & INVENTORY (BUSINESS MODE) */}
          {view === 'inventory' && (
            <Stack gap="xl">
              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>ACTIVE SKUs / PRODUCTS</Text>
                  <Text size="xl" fw={800} mt="xs">{businessStats.activeProductsCount}</Text>
                  <Text size="xs" c="dimmed" mt={4}>{businessStats.totalUnitsInStock} total units in stock</Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>INVENTORY COST VALUE</Text>
                  <Text size="xl" fw={800} c="cyan.4" mt="xs">
                    ${businessStats.inventoryCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>Capital tied in current stock</Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>RETAIL / SALE VALUE</Text>
                  <Text size="xl" fw={800} c="teal.4" mt="xs">
                    ${businessStats.inventoryRetailValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    Est. gross profit: ${(businessStats.inventoryRetailValue - businessStats.inventoryCostValue).toFixed(2)}
                  </Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>LOW STOCK ALERTS</Text>
                  <Text size="xl" fw={800} c={businessStats.lowStockCount > 0 ? 'orange.4' : 'green.4'} mt="xs">
                    {businessStats.lowStockCount}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>At or below reorder threshold</Text>
                </Paper>
              </SimpleGrid>

              {/* Add / Edit Product Form */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" mb="md">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="cyan" size="sm">
                      <IconPackage size="1rem" />
                    </ThemeIcon>
                    <Title order={4}>{editingProduct ? 'Edit Product / SKU' : 'Add Inventory Product'}</Title>
                  </Group>
                  {productForm.selling_price > 0 && (
                    <Badge color="teal" variant="light">
                      Unit Margin: ${(Number(productForm.selling_price || 0) - Number(productForm.cost_price || 0)).toFixed(2)} (
                      {(((Number(productForm.selling_price || 0) - Number(productForm.cost_price || 0)) / Number(productForm.selling_price)) * 100).toFixed(1)}%)
                    </Badge>
                  )}
                </Group>
                <Grid>
                  {settings.skuEnabled && (
                    <Grid.Col span={{ base: 6, md: 2 }}>
                      <TextInput
                        label="SKU / Code"
                        placeholder="e.g. HW-101"
                        value={productForm.sku}
                        onChange={e => setProductForm({ ...productForm, sku: e.target.value })}
                      />
                    </Grid.Col>
                  )}
                  <Grid.Col span={{ base: 12, md: settings.skuEnabled ? 4 : 6 }}>
                    <TextInput
                      label="Product Name"
                      placeholder="e.g. USB-C Power Module, Repair Kit"
                      required
                      value={productForm.name}
                      onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <TextInput
                      label="Category"
                      placeholder="e.g. Hardware, Parts, Merch"
                      value={productForm.category}
                      onChange={e => setProductForm({ ...productForm, category: e.target.value })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <Select
                      label="Listing Channel / State"
                      data={[
                        { label: 'In Inventory (Unlisted)', value: 'Inventory' },
                        { label: 'Facebook Marketplace', value: 'Facebook' },
                        { label: 'eBay', value: 'eBay' },
                        { label: 'Craigslist', value: 'Craigslist' }
                      ]}
                      value={productForm.listing_channel || 'Inventory'}
                      onChange={val => setProductForm({ ...productForm, listing_channel: val || 'Inventory' })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <Select
                      label="Tested Status"
                      data={[
                        { label: 'Works (Verified)', value: 'Works' },
                        { label: 'Untested', value: 'Untested' },
                        { label: 'Needs Repair', value: 'Needs Repair' },
                        { label: 'For Parts / Salvage', value: 'For Parts' }
                      ]}
                      value={productForm.tested_status || 'Untested'}
                      onChange={val => setProductForm({ ...productForm, tested_status: val || 'Untested' })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <TextInput
                      label="Source Location / Origin"
                      placeholder="e.g. Helaman, Shady Cove, Ashland, Yard Sale"
                      value={productForm.source_location || ''}
                      onChange={e => setProductForm({ ...productForm, source_location: e.target.value })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <NumberInput
                      label="Unit Cost (COGS)"
                      prefix="$"
                      decimalScale={2}
                      min={0}
                      value={productForm.cost_price}
                      onChange={val => setProductForm({ ...productForm, cost_price: val })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <NumberInput
                      label="Selling Price"
                      prefix="$"
                      decimalScale={2}
                      min={0}
                      value={productForm.selling_price}
                      onChange={val => setProductForm({ ...productForm, selling_price: val })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 2 }}>
                    <NumberInput
                      label="Stock Qty"
                      min={0}
                      value={productForm.stock_quantity}
                      onChange={val => setProductForm({ ...productForm, stock_quantity: val })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 2 }}>
                    <NumberInput
                      label="Reorder Threshold"
                      min={0}
                      value={productForm.reorder_threshold}
                      onChange={val => setProductForm({ ...productForm, reorder_threshold: val })}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 12, md: 8 }}>
                    <TextInput
                      label="Description / Specs / Bin Notes"
                      placeholder="e.g. Windows 98, 800w, 3 prong power, VGA, DVI"
                      value={productForm.description}
                      onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      {editingProduct && (
                        <Button
                          variant="default"
                          onClick={() => {
                            setEditingProduct(null);
                            setProductForm({ sku: '', name: '', description: '', category: 'Hardware & Electronics', cost_price: '', selling_price: '', stock_quantity: 1, reorder_threshold: 5, tested_status: 'Untested', source_location: '', listing_channel: 'Inventory' });
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                      <Button color="teal" onClick={handleProductSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        {editingProduct ? 'UPDATE PRODUCT' : 'ADD PRODUCT'}
                      </Button>
                    </Group>
                  </Grid.Col>
                </Grid>
              </Paper>

              {/* Inventory Table */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="sm">
                  <Title order={4}>Inventory Catalog &amp; Stock Levels</Title>
                  <Group gap="sm" wrap="wrap">
                    <TextInput
                      size="xs"
                      placeholder="Search SKU, name, category, source..."
                      leftSection={<IconSearch size="0.9rem" />}
                      value={invSearch}
                      onChange={e => setInvSearch(e.target.value)}
                      style={{ minWidth: 220 }}
                    />
                    <Switch
                      size="xs"
                      color="orange"
                      label="Low stock only"
                      checked={invLowStockOnly}
                      onChange={e => setInvLowStockOnly(e.currentTarget.checked)}
                    />
                  </Group>
                </Group>

                <ScrollArea type="auto">
                  <Table
                    striped
                    highlightOnHover
                    withTableBorder
                    styles={{
                      table: { backgroundColor: 'var(--app-bg-elevated)' },
                      th: { backgroundColor: 'var(--app-bg-surface)', color: '#FFFFFF', padding: '8px 12px' },
                      td: { padding: '8px 12px', borderColor: 'var(--app-border-subtle)' }
                    }}
                  >
                    <Table.Thead>
                      <Table.Tr>
                        {settings.skuEnabled && <Table.Th>SKU</Table.Th>}
                        <Table.Th>Product / Specs</Table.Th>
                        <Table.Th>State / Channel</Table.Th>
                        <Table.Th>Tested</Table.Th>
                        <Table.Th>Source</Table.Th>
                        <Table.Th style={{ textAlign: 'right' }}>Unit Cost</Table.Th>
                        <Table.Th style={{ textAlign: 'right' }}>Sale Price</Table.Th>
                        <Table.Th style={{ textAlign: 'center' }}>Stock Qty</Table.Th>
                        <Table.Th style={{ textAlign: 'center' }}>Status</Table.Th>
                        <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {products
                        .filter(p => p.is_active !== false)
                        .filter(p => {
                          if (invLowStockOnly && (p.stock_quantity || 0) > (p.reorder_threshold ?? 5)) return false;
                          if (!invSearch.trim()) return true;
                          const q = invSearch.toLowerCase().trim();
                          return (
                            (settings.skuEnabled && (p.sku || '').toLowerCase().includes(q)) ||
                            (p.name || '').toLowerCase().includes(q) ||
                            (p.category || '').toLowerCase().includes(q) ||
                            (p.source_location || '').toLowerCase().includes(q) ||
                            (p.description || '').toLowerCase().includes(q)
                          );
                        })
                        .map(p => {
                          const cost = Number(p.cost_price || 0);
                          const sell = Number(p.selling_price || 0);
                          const qty = Number(p.stock_quantity || 0);
                          const threshold = Number(p.reorder_threshold ?? 5);
                          const isOut = qty <= 0;
                          const isLow = !isOut && qty <= threshold;

                          return (
                            <Table.Tr key={p.id}>
                              {settings.skuEnabled && (
                                <Table.Td ff="monospace" style={{ fontSize: '0.78rem' }}>{p.sku || '—'}</Table.Td>
                              )}
                              <Table.Td>
                                <Text size="sm" fw={600}>{p.name}</Text>
                                {p.description && <Text size="xs" c="dimmed">{p.description}</Text>}
                              </Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="light" color={p.listing_channel?.toLowerCase().includes('facebook') ? 'blue' : (p.listing_channel?.toLowerCase().includes('ebay') ? 'grape' : 'gray')}>
                                  {p.listing_channel || 'Inventory'}
                                </Badge>
                              </Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="light" color={p.tested_status === 'Works' ? 'teal' : (p.tested_status === 'Needs Repair' ? 'orange' : 'gray')}>
                                  {p.tested_status || 'Untested'}
                                </Badge>
                              </Table.Td>
                              <Table.Td style={{ fontSize: '0.8rem', color: '#9CA3AF' }}>
                                {p.source_location || '—'}
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right' }}>${cost.toFixed(2)}</Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 600 }}>${sell.toFixed(2)}</Table.Td>
                              <Table.Td style={{ textAlign: 'center' }}>
                                <Group gap={6} justify="center" wrap="nowrap">
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="gray"
                                    disabled={qty <= 0}
                                    onClick={() => handleQuickAdjustStock(p, -1)}
                                    title="Decrement stock by 1"
                                  >
                                    -1
                                  </Button>
                                  <Text fw={700} ff="monospace" size="sm" style={{ minWidth: 28, textAlign: 'center' }}>
                                    {qty}
                                  </Text>
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="teal"
                                    onClick={() => handleQuickAdjustStock(p, 1)}
                                    title="Increment stock by 1"
                                  >
                                    +1
                                  </Button>
                                </Group>
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'center' }}>
                                {isOut ? (
                                  <Badge size="xs" color="red" variant="filled">OUT OF STOCK</Badge>
                                ) : isLow ? (
                                  <Badge size="xs" color="orange" variant="light">LOW STOCK (≤{threshold})</Badge>
                                ) : (
                                  <Badge size="xs" color="green" variant="light">IN STOCK</Badge>
                                )}
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right' }}>
                                <Group gap={4} justify="flex-end" wrap="nowrap">
                                  <ActionIcon
                                    variant="subtle"
                                    color="blue"
                                    size="sm"
                                    title="Edit product"
                                    onClick={() => {
                                      setEditingProduct(p);
                                      setProductForm({
                                        sku: p.sku || '',
                                        name: p.name || '',
                                        description: p.description || '',
                                        category: p.category || 'Hardware & Electronics',
                                        cost_price: p.cost_price ?? 0,
                                        selling_price: p.selling_price ?? 0,
                                        stock_quantity: p.stock_quantity ?? 0,
                                        reorder_threshold: p.reorder_threshold ?? 5,
                                        tested_status: p.tested_status || 'Untested',
                                        source_location: p.source_location || '',
                                        listing_channel: p.listing_channel || 'Inventory'
                                      });
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                  >
                                    <IconPencil size="1rem" />
                                  </ActionIcon>
                                  <ActionIcon
                                    variant="subtle"
                                    color="red"
                                    size="sm"
                                    title="Archive product"
                                    onClick={() => handleDeleteProduct(p.id)}
                                  >
                                    <IconTrash size="1rem" />
                                  </ActionIcon>
                                </Group>
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                      {products.filter(p => p.is_active !== false).length === 0 && (
                        <Table.Tr>
                          <Table.Td colSpan={9} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                            No inventory products added yet. Use the form above to add your first SKU.
                          </Table.Td>
                        </Table.Tr>
                      )}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>
              </Paper>
            </Stack>
          )}

          {/* VIEW: DEDICATED BUDGET POOLS */}
          {view === 'pools' && isBusinessMode && (() => {
            const activePools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
              ? settings.budgetPools
              : DEFAULT_BUDGET_POOLS;

            const totalPercentage = activePools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
            const baseAmount = poolBaseMode === 'revenue'
              ? (businessStats?.revenue || 0)
              : poolBaseMode === 'cash'
                ? Math.max(0, businessStats?.netCashBalance || 0)
                : poolBaseMode === 'available'
                  ? Math.max(0, businessStats?.operatingCash || 0)
                  : (parseFloat(poolSimAmount) || 0);

            const poolChartData = activePools.map(p => ({
              name: p.name,
              percentage: Number(p.percentage) || 0,
              value: Number(p.percentage) || 0,
              estimated: (baseAmount * (Number(p.percentage) || 0)) / 100,
              color: POOL_COLOR_MAP[p.color] || '#14B8A6',
              colorKey: p.color || 'teal',
              description: p.description || ''
            }));

            // Enriched live pool data matching businessStats
            const livePools = activePools.map(p => {
              const found = businessStats?.pools?.find(bp => bp.name.toLowerCase() === p.name.toLowerCase());
              const isSavingsPool = found ? found.isSavingsPool : (p.type === 'savings' || (p.type !== 'budget' && (p.name.toLowerCase().includes('tax') || p.name.toLowerCase().includes('reserve') || p.name.toLowerCase().includes('saving'))));
              const allocated = found ? found.allocated : ((businessStats?.revenue || 0) * (p.percentage || 0)) / 100;
              const currentSaved = found ? found.currentSaved : ((Math.max(0, businessStats?.netCashBalance || 0) * (p.percentage || 0)) / 100);
              const spent = found ? found.spent : 0;
              const balance = found ? found.balance : (isSavingsPool ? currentSaved : (allocated - spent));
              const percentUsed = found ? found.percentUsed : (allocated > 0 ? (spent / allocated) * 100 : 0);
              const estimated = (baseAmount * (Number(p.percentage) || 0)) / 100;
              return {
                ...p,
                type: isSavingsPool ? 'savings' : 'budget',
                isSavingsPool,
                allocated,
                currentSaved,
                spent,
                balance,
                percentUsed: Math.min(100, Math.round(percentUsed)),
                isOverBudget: balance < 0,
                estimated
              };
            });

            return (
              <Stack gap="xl">
                {/* Top Banner & Header */}
                <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                    <Box>
                      <Group gap="xs" align="center" mb={4}>
                        <IconChartPie size="1.4rem" color="#14B8A6" />
                        <Title order={3}>Department Budget Pools</Title>
                        <Badge size="sm" color={totalPercentage === 100 ? 'teal' : (totalPercentage > 100 ? 'red' : 'yellow')} variant="light">
                          {totalPercentage}% ALLOCATED
                        </Badge>
                      </Group>
                      <Text size="sm" c="dimmed">
                        Department allocation percentages that automatically partition your company's cash balance into live operating budgets and protected reserves.
                      </Text>
                    </Box>
                    <Button
                      leftSection={<IconPlus size="0.9rem" />}
                      color="teal"
                      size="sm"
                      onClick={() => setAddPoolModalOpened(true)}
                    >
                      ADD BUDGET POOL
                    </Button>
                  </Group>

                  {/* Dynamic Income / Cash Simulator Control */}
                  <Divider my="md" style={{ borderColor: 'var(--app-border)' }} />
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                      <Box>
                        <Text size="xs" fw={700} c="dimmed" style={{ letterSpacing: '0.05em' }}>
                          BUDGET ESTIMATION BASE & INCOME SIMULATOR
                        </Text>
                        <Text size="xs" c="dimmed">
                          Switch between a simulated cash amount or your live balance to see instant category budget allocations.
                        </Text>
                      </Box>
                      <SegmentedControl
                        size="xs"
                        value={poolBaseMode}
                        onChange={setPoolBaseMode}
                        data={[
                          { label: 'Simulate Cash ($)', value: 'sim' },
                          { label: `Actual Revenue ($${(businessStats?.revenue || 0).toFixed(0)})`, value: 'revenue' },
                          { label: `Net Cash ($${(businessStats?.netCashBalance || 0).toFixed(0)})`, value: 'cash' },
                          { label: `Available Funds ($${(businessStats?.operatingCash || 0).toFixed(0)})`, value: 'available' },
                        ]}
                      />
                    </Group>

                    {poolBaseMode === 'sim' && (
                      <Group gap="sm" align="center" wrap="wrap" mt="xs">
                        <NumberInput
                          size="sm"
                          label="Simulated Income Amount"
                          prefix="$"
                          min={0}
                          decimalScale={2}
                          value={poolSimAmount}
                          onChange={val => setPoolSimAmount(val || 0)}
                          style={{ width: 180 }}
                        />
                        <Box mt={22}>
                          <Group gap="xs">
                            <Text size="xs" c="dimmed">Quick presets:</Text>
                            {[100, 250, 500, 1000, 2500].map(amt => (
                              <Button
                                key={amt}
                                size="compact-xs"
                                variant={poolSimAmount === amt ? 'filled' : 'subtle'}
                                color="teal"
                                onClick={() => setPoolSimAmount(amt)}
                              >
                                ${amt}
                              </Button>
                            ))}
                          </Group>
                        </Box>
                      </Group>
                    )}
                  </Stack>
                </Paper>

                {/* Centerpiece: Pie Chart & Budget Estimation Breakdown */}
                <Grid gutter="md">
                  {/* Left: Recharts Pie Chart */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Group justify="space-between" align="center" mb="md">
                        <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                          BUDGET POOL DISTRIBUTION
                        </Text>
                        <Badge size="xs" variant="outline" color="cyan">
                          {poolChartData.length} Active Categories
                        </Badge>
                      </Group>
                      
                      <Box style={{ height: 320, width: '100%', position: 'relative' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              isAnimationActive={false}
                              data={poolChartData}
                              innerRadius={70}
                              outerRadius={115}
                              paddingAngle={3}
                              dataKey="percentage"
                              nameKey="name"
                            >
                              {poolChartData.map((entry, index) => (
                                <Cell key={`pool-cell-${index}`} fill={entry.color} stroke="var(--app-bg-surface)" strokeWidth={2} />
                              ))}
                            </Pie>
                            <Tooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <Paper p="xs" withBorder style={{ backgroundColor: '#18181B', borderColor: '#27272A', minWidth: 160 }}>
                                      <Text size="xs" fw={700} c="white">{data.name}</Text>
                                      <Text size="xs" c="dimmed">{data.percentage}% target pool</Text>
                                      <Text size="sm" fw={800} c="teal.4" style={{ fontFamily: 'monospace' }}>
                                        ${data.estimated.toFixed(2)} estimated budget
                                      </Text>
                                    </Paper>
                                  );
                                }
                                return null;
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        {/* Centered Donut Metric */}
                        <Box style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          textAlign: 'center',
                          pointerEvents: 'none'
                        }}>
                          <Text size="xs" c="dimmed" fw={600} style={{ letterSpacing: '0.04em' }}>BASE</Text>
                          <Text size="lg" fw={800} style={{ fontFamily: 'monospace', lineHeight: 1.1 }}>
                            ${baseAmount.toFixed(0)}
                          </Text>
                          <Text size="10px" c="teal.4" fw={700}>{totalPercentage}% ALLOCATED</Text>
                        </Box>
                      </Box>

                      <Group gap="xs" justify="center" mt="sm" wrap="wrap">
                        {poolChartData.map(p => (
                          <Badge key={p.name} size="xs" color={p.colorKey} variant="light">
                            {p.name}: {p.percentage}% (${p.estimated.toFixed(2)})
                          </Badge>
                        ))}
                      </Group>
                    </Paper>
                  </Grid.Col>

                  {/* Right: Category Budget Estimates Summary */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Group justify="space-between" align="center" mb="xs">
                        <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                          ESTIMATED BUDGET BY CATEGORY
                        </Text>
                        <Text size="xs" c="teal.4" fw={600} style={{ fontFamily: 'monospace' }}>
                          Base: ${baseAmount.toFixed(2)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed" mb="md">
                        For every <strong>${baseAmount.toFixed(2)}</strong> of income, this is the exact budget allocated to each category:
                      </Text>

                      <Stack gap="sm">
                        {livePools.map((pool) => (
                          <Paper key={pool.name} p="xs" withBorder style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderColor: 'var(--app-border)' }}>
                            <Group justify="space-between" align="center">
                              <Group gap="xs">
                                <Box style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: POOL_COLOR_MAP[pool.color] || '#14B8A6' }} />
                                <Box>
                                  <Text size="sm" fw={600}>{pool.name}</Text>
                                  <Text size="xs" c="dimmed">{pool.description || 'Dedicated pool category'}</Text>
                                </Box>
                              </Group>
                              <Box style={{ textAlign: 'right' }}>
                                <Text size="md" fw={800} c="teal.4" style={{ fontFamily: 'monospace' }}>
                                  ${pool.estimated.toFixed(2)}
                                </Text>
                                <Badge size="xs" color={pool.color} variant="subtle">
                                  {pool.percentage}% of income
                                </Badge>
                              </Box>
                            </Group>
                          </Paper>
                        ))}

                        {totalPercentage !== 100 && (
                          <Alert
                            size="xs"
                            color={totalPercentage > 100 ? 'red' : 'yellow'}
                            variant="light"
                            title={totalPercentage > 100 ? 'Over-Allocated Pools' : 'Unallocated Buffer'}
                          >
                            {totalPercentage > 100
                              ? `Total percentage is ${totalPercentage}%. Adjust your pools so they total 100% or less.`
                              : `${100 - totalPercentage}% ($${((baseAmount * (100 - totalPercentage)) / 100).toFixed(2)}) is unallocated and acts as an unreserved cash cushion.`}
                          </Alert>
                        )}
                      </Stack>
                    </Paper>
                  </Grid.Col>
                </Grid>

                {/* Pool Cards & Performance Grid */}
                <Box>
                  <Group justify="space-between" align="center" mb="md">
                    <Box>
                      <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                        POOL MANAGEMENT & LIVE SPEND TRACKING
                      </Text>
                      <Text size="xs" c="dimmed">
                        Adjust allocation percentages in real-time and log transactions directly to specific pools.
                      </Text>
                    </Box>
                  </Group>

                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {livePools.map((pool, idx) => {
                      const isPayEmp = pool.name.toLowerCase().includes('employee') || pool.name.toLowerCase().includes('draw');
                      return (
                        <Paper
                          key={pool.name}
                          p="md"
                          withBorder
                          style={{
                            backgroundColor: 'var(--app-bg-surface)',
                            borderColor: pool.isOverBudget ? '#EF4444' : 'var(--app-border)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <Box>
                            <Group justify="space-between" align="flex-start" mb="xs">
                              <Group gap="xs">
                                <Box style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: POOL_COLOR_MAP[pool.color] || '#14B8A6', marginTop: 3 }} />
                                <Box>
                                  <Group gap={6} align="center">
                                    <Text fw={700} size="sm">{pool.name}</Text>
                                    <Badge size="xs" color={pool.isSavingsPool ? "orange" : "cyan"} variant="light">
                                      {pool.isSavingsPool ? "SAVINGS RESERVE" : "BUDGET"}
                                    </Badge>
                                  </Group>
                                  <Text size="xs" c="dimmed">{pool.description}</Text>
                                </Box>
                              </Group>
                              <Group gap={4} align="center">
                                <NumberInput
                                  size="xs"
                                  min={0}
                                  max={100}
                                  suffix="%"
                                  value={pool.percentage}
                                  onChange={val => handleUpdateBudgetPool(idx, 'percentage', Number(val) || 0)}
                                  style={{ width: 68 }}
                                />
                                <ActionIcon
                                  size="xs"
                                  variant="subtle"
                                  color="red"
                                  disabled={livePools.length <= 1}
                                  onClick={() => handleRemoveBudgetPool(idx)}
                                  title="Remove pool"
                                >
                                  <IconTrash size="0.8rem" />
                                </ActionIcon>
                              </Group>
                            </Group>

                            {/* Highlighted Estimated Budget */}
                            <Paper p="xs" my="xs" withBorder style={{ backgroundColor: pool.isSavingsPool ? 'rgba(249, 115, 22, 0.08)' : 'rgba(0,0,0,0.2)', borderColor: pool.isSavingsPool ? '#F97316' : 'var(--app-border)' }}>
                              <Text size="10px" fw={700} c={pool.isSavingsPool ? "orange.4" : "dimmed"} style={{ letterSpacing: '0.04em' }}>
                                {pool.isSavingsPool ? `AUTOMATED CASH SET-ASIDE ($${baseAmount.toFixed(0)} BASE)` : `ESTIMATED BUDGET ($${baseAmount.toFixed(0)} BASE)`}
                              </Text>
                              <Text size="lg" fw={800} c={pool.isSavingsPool ? "orange.4" : "teal.4"} style={{ fontFamily: 'monospace' }}>
                                ${pool.estimated.toFixed(2)}
                              </Text>
                              {pool.isSavingsPool && (
                                <Text size="10px" c="dimmed">
                                  Automatically routes cash from sales into protected reserves
                                </Text>
                              )}
                            </Paper>

                            {/* Real Spend Metrics */}
                            <Stack gap={4} my="xs">
                              <Group justify="space-between">
                                <Text size="xs" c="dimmed">{pool.isSavingsPool ? 'Cash Set-Aside:' : 'Current Cash Budget:'}</Text>
                                <Text size="xs" fw={700} c={pool.isSavingsPool ? 'orange.4' : 'teal.4'} style={{ fontFamily: 'monospace' }}>${pool.allocated.toFixed(2)}</Text>
                              </Group>
                              <Group justify="space-between">
                                <Text size="xs" c="dimmed">{pool.isSavingsPool ? 'Taxes / Disbursements Paid:' : 'Actual Spent:'}</Text>
                                <Text size="xs" fw={600} style={{ fontFamily: 'monospace' }}>${pool.spent.toFixed(2)}</Text>
                              </Group>
                              <Group justify="space-between">
                                <Text size="xs" c="dimmed">{pool.isSavingsPool ? 'Protected Reserve Balance:' : 'Available Budget:'}</Text>
                                <Text size="xs" fw={700} c={pool.isOverBudget ? 'red.4' : (pool.isSavingsPool ? 'orange.4' : 'green.4')} style={{ fontFamily: 'monospace' }}>
                                  ${pool.balance.toFixed(2)}
                                </Text>
                              </Group>
                            </Stack>

                            <Progress
                              value={pool.percentUsed}
                              color={pool.isOverBudget ? 'red' : (pool.isSavingsPool ? 'orange' : pool.color || 'teal')}
                              size="sm"
                              radius="xl"
                              mt="xs"
                            />
                            <Text size="10px" c="dimmed" mt={4} style={{ textAlign: 'right' }}>
                              {pool.percentUsed}% of revenue allocation {pool.isSavingsPool ? 'disbursed' : 'spent'}
                            </Text>
                          </Box>

                          <Button
                            size="xs"
                            variant="light"
                            color={pool.isSavingsPool ? 'orange' : (pool.color || 'teal')}
                            mt="md"
                            fullWidth
                            leftSection={<IconPlus size="0.75rem" />}
                            onClick={() => {
                              setEditingId(null);
                              const defaultEmp = employeeOptions[0] || 'User 1';
                              setForm(prev => ({
                                ...prev,
                                transaction_type: pool.isSavingsPool ? 'expense' : (isPayEmp ? 'pay_employee' : 'expense'),
                                department: pool.name,
                                category: pool.isSavingsPool ? pool.name : (isPayEmp ? 'Pay Employee' : pool.name),
                                user: isPayEmp ? defaultEmp : prev.user,
                                to_party: isPayEmp ? defaultEmp : prev.to_party,
                                amount: '',
                                description: pool.isSavingsPool ? `Disbursement / tax payment from ${pool.name}` : (isPayEmp ? `Pay ${defaultEmp}` : '')
                              }));
                              if (!opened) toggleForm();
                            }}
                          >
                            {pool.isSavingsPool ? '+ Pay Taxes / Disburse' : (isPayEmp ? '+ Pay Employee' : '+ Log Expense')}
                          </Button>
                        </Paper>
                      );
                    })}
                  </SimpleGrid>
                </Box>

                {/* Add Dedicated Budget Pool Modal */}
                <Modal
                  opened={addPoolModalOpened}
                  onClose={() => setAddPoolModalOpened(false)}
                  title={<Text fw={700} size="sm">Add Dedicated Budget Pool</Text>}
                  centered
                >
                  <Stack gap="sm">
                    <TextInput
                      label="Pool / Category Name"
                      placeholder="e.g. Shipping & Packaging, Equipment, R&D"
                      required
                      value={newPoolForm.name}
                      onChange={e => setNewPoolForm({ ...newPoolForm, name: e.target.value })}
                    />
                    <Select
                      label="Pool Classification"
                      description="Choose whether this pool acts as an operating spending budget or an automated cash reserve"
                      data={[
                        { value: 'budget', label: 'Budget Pool (Spending allowance for operational expenses, marketing, parts)' },
                        { value: 'savings', label: 'Savings Pool (Cash automatically set aside and saved from income)' }
                      ]}
                      value={newPoolForm.type || 'budget'}
                      onChange={val => setNewPoolForm({ ...newPoolForm, type: val || 'budget' })}
                    />
                    <NumberInput
                      label="Allocation Percentage (%)"
                      description="Portion of incoming income/cash reserved for this pool"
                      required
                      min={1}
                      max={100}
                      suffix="%"
                      value={newPoolForm.percentage}
                      onChange={val => setNewPoolForm({ ...newPoolForm, percentage: Number(val) || 0 })}
                    />
                    <Select
                      label="Color Tag"
                      data={Object.keys(POOL_COLOR_MAP).map(k => ({ value: k, label: k.charAt(0).toUpperCase() + k.slice(1) }))}
                      value={newPoolForm.color}
                      onChange={val => setNewPoolForm({ ...newPoolForm, color: val || 'teal' })}
                    />
                    <TextInput
                      label="Description (Optional)"
                      placeholder="e.g. Boxes, tape, labels, and postage fees"
                      value={newPoolForm.description}
                      onChange={e => setNewPoolForm({ ...newPoolForm, description: e.target.value })}
                    />
                    <Group justify="flex-end" mt="md">
                      <Button variant="default" onClick={() => setAddPoolModalOpened(false)}>
                        Cancel
                      </Button>
                      <Button color="teal" onClick={handleAddBudgetPool} disabled={!newPoolForm.name.trim()}>
                        Add Budget Pool
                      </Button>
                    </Group>
                  </Stack>
                </Modal>
              </Stack>
            );
          })()}

          {/* VIEW: TRENDS & NECESSITY ANALYTICS */}
          {view === 'trends' && (
            <Stack gap="xl">
              {/* Monthly Cashflow Comparison */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="md">
                  {isBusinessMode ? 'Monthly Revenue vs. Operating & Inventory Spend' : 'Monthly Income vs. Spending Comparison'}
                </Title>
                <Box style={{ height: 320, width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                      <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                      <YAxis stroke="#9CA3AF" fontSize={12} />
                      <Tooltip content={<CustomMonthlyTooltip />} />
                      <Legend />
                      <Bar dataKey="NetIncome" fill="#22C55E" name={isBusinessMode ? "Revenue" : "Income"} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="TotalSpending" fill="#EF4444" name={isBusinessMode ? "Total Spend & COGS" : "Spending"} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>

              {/* Business Mode Department Breakdown vs Personal Mode Necessity Table */}
              {isBusinessMode ? (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md">
                    <div>
                      <Group gap="xs">
                        <ThemeIcon variant="light" color="cyan" size="sm">
                          <IconBriefcase size="1rem" />
                        </ThemeIcon>
                        <Title order={4}>Department &amp; Category Profit/Spend Breakdown</Title>
                      </Group>
                      <Text size="xs" c="dimmed">Revenue inflow vs. COGS and operating expenses by department</Text>
                    </div>
                    <Badge variant="light" color="cyan" size="sm">
                      {filteredTransactions.length} Transactions
                    </Badge>
                  </Group>

                  <ScrollArea type="auto">
                    <Table
                      striped
                      highlightOnHover
                      withTableBorder
                      withColumnBorders
                      styles={{
                        table: { backgroundColor: 'var(--app-bg-elevated)' },
                        th: { backgroundColor: 'var(--app-bg-surface)', color: '#FFFFFF', fontSize: '0.78rem', padding: '8px 10px', borderBottom: '1px solid #2E2E33' },
                        td: { fontSize: '0.78rem', padding: '8px 10px', borderColor: 'var(--app-border-subtle)' }
                      }}
                    >
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Department / Category</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Sales Count</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Expense Count</Table.Th>
                          <Table.Th style={{ textAlign: 'right', color: '#4ADE80' }}>Revenue (+)</Table.Th>
                          <Table.Th style={{ textAlign: 'right', color: '#F87171' }}>Spend / COGS (-)</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Net Contribution</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {businessStats.departmentRows.map(row => (
                          <Table.Tr key={row.department}>
                            <Table.Td style={{ fontWeight: 600 }}>{row.department}</Table.Td>
                            <Table.Td style={{ textAlign: 'right' }}>{row.salesCount || '—'}</Table.Td>
                            <Table.Td style={{ textAlign: 'right' }}>{row.expenseCount || '—'}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', color: row.revenue > 0 ? '#4ADE80' : '#777', fontWeight: 600 }}>
                              ${row.revenue.toFixed(2)}
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'right', color: row.spend > 0 ? '#F87171' : '#777', fontWeight: 600 }}>
                              ${row.spend.toFixed(2)}
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: row.net >= 0 ? '#22C55E' : '#F87171' }}>
                              {row.net >= 0 ? '+' : ''}${row.net.toFixed(2)}
                            </Table.Td>
                          </Table.Tr>
                        ))}
                        {businessStats.departmentRows.length === 0 && (
                          <Table.Tr>
                            <Table.Td colSpan={6} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                              No business transactions found matching current filters.
                            </Table.Td>
                          </Table.Tr>
                        )}
                      </Table.Tbody>
                    </Table>
                  </ScrollArea>
                </Paper>
              ) : (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md">
                    <div>
                      <Group gap="xs">
                        <ThemeIcon variant="light" color="teal" size="sm">
                          <IconScale size="1rem" />
                        </ThemeIcon>
                        <Title order={4}>Category Necessity & Consistency</Title>
                      </Group>
                      <Text size="xs" c="dimmed">Purchase distribution across 1★ to 5★ ratings</Text>
                    </div>
                    <Badge variant="light" color="teal" size="sm">
                      {necessityTotals.count} Total Purchases
                    </Badge>
                  </Group>

                  <ScrollArea type="auto">
                    <Table 
                      striped 
                      highlightOnHover 
                      withTableBorder 
                      withColumnBorders
                      styles={{
                        table: { backgroundColor: 'var(--app-bg-elevated)' },
                        th: { backgroundColor: 'var(--app-bg-surface)', color: '#FFFFFF', fontSize: '0.78rem', padding: '8px 10px', borderBottom: '1px solid #2E2E33' },
                        td: { fontSize: '0.78rem', padding: '8px 10px', borderColor: 'var(--app-border-subtle)' }
                      }}
                    >
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th style={{ cursor: 'pointer' }} onClick={() => handleNecessitySort('category')}>
                            Category {necessitySort.key === 'category' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'center', color: '#F87171', cursor: 'pointer' }} onClick={() => handleNecessitySort('star1')} title="1 Star - Luxury / Discretionary">
                            1★ {necessitySort.key === 'star1' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'center', color: '#FB923C', cursor: 'pointer' }} onClick={() => handleNecessitySort('star2')}>
                            2★ {necessitySort.key === 'star2' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'center', color: '#FACC15', cursor: 'pointer' }} onClick={() => handleNecessitySort('star3')}>
                            3★ {necessitySort.key === 'star3' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'center', color: '#4ADE80', cursor: 'pointer' }} onClick={() => handleNecessitySort('star4')}>
                            4★ {necessitySort.key === 'star4' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'center', color: '#22C55E', cursor: 'pointer' }} onClick={() => handleNecessitySort('star5')} title="5 Stars - Fixed / Critical">
                            5★ {necessitySort.key === 'star5' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'right', cursor: 'pointer' }} onClick={() => handleNecessitySort('count')}>
                            Count {necessitySort.key === 'count' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'right', cursor: 'pointer' }} onClick={() => handleNecessitySort('avg')}>
                            Avg ★ {necessitySort.key === 'avg' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                          <Table.Th style={{ textAlign: 'right', cursor: 'pointer' }} onClick={() => handleNecessitySort('avgAmount')}>
                            Avg $ {necessitySort.key === 'avgAmount' ? (necessitySort.direction === 'asc' ? '▲' : '▼') : ''}
                          </Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {sortedNecessityRows.map(row => (
                          <Table.Tr key={row.category}>
                            <Table.Td style={{ fontWeight: 600 }}>
                              <Group gap={6} wrap="nowrap">
                                <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getCategoryColor(row.category) }} />
                                <Text size="xs">{row.category}</Text>
                              </Group>
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'center', color: row.star1 > 0 ? '#F87171' : '#555' }}>{row.star1 || '-'}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', color: row.star2 > 0 ? '#FB923C' : '#555' }}>{row.star2 || '-'}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', color: row.star3 > 0 ? '#FACC15' : '#555' }}>{row.star3 || '-'}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', color: row.star4 > 0 ? '#4ADE80' : '#555' }}>{row.star4 || '-'}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', color: row.star5 > 0 ? '#22C55E' : '#555' }}>{row.star5 || '-'}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 600 }}>{row.count}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: row.avg >= 4 ? '#22C55E' : row.avg >= 3 ? '#FACC15' : '#FB923C' }}>
                              {row.avg.toFixed(1)} ★
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'right' }}>${row.avgAmount.toFixed(2)}</Table.Td>
                          </Table.Tr>
                        ))}
                        {sortedNecessityRows.length === 0 && (
                          <Table.Tr>
                            <Table.Td colSpan={9} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                              No transactions found matching current filters.
                            </Table.Td>
                          </Table.Tr>
                        )}
                      </Table.Tbody>
                      {sortedNecessityRows.length > 0 && (
                        <Table.Tfoot style={{ backgroundColor: '#18181B', borderTop: '2px solid #2E2E33' }}>
                          <Table.Tr>
                            <Table.Td style={{ fontWeight: 700 }}>Total / Overall Avg</Table.Td>
                            <Table.Td style={{ textAlign: 'center', fontWeight: 700, color: '#F87171' }}>{necessityTotals.star1}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', fontWeight: 700, color: '#FB923C' }}>{necessityTotals.star2}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', fontWeight: 700, color: '#FACC15' }}>{necessityTotals.star3}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', fontWeight: 700, color: '#4ADE80' }}>{necessityTotals.star4}</Table.Td>
                            <Table.Td style={{ textAlign: 'center', fontWeight: 700, color: '#22C55E' }}>{necessityTotals.star5}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700 }}>{necessityTotals.count}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: '#2DD4BF' }}>{necessityTotals.avgStar.toFixed(1)} ★</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700 }}>${necessityTotals.avgAmount.toFixed(2)}</Table.Td>
                          </Table.Tr>
                        </Table.Tfoot>
                      )}
                    </Table>
                  </ScrollArea>
                </Paper>
              )}
            </Stack>
          )}

          {/* VIEW: INCOME & CASHFLOW */}
          {view === 'cashflow' && (
            <Stack gap="xl">
              <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>{isBusinessMode ? 'TOTAL REVENUE' : 'TOTAL INCOME'}</Text>
                  <Text size="xl" fw={800} c="teal.4" mt="xs">
                    ${incomeStats.grossIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    {isBusinessMode ? "Logged sales & revenue" : (settings.tithingEnabled ? "Inferred via charitable giving" : "Logged income & baselines")}
                  </Text>
                </Paper>

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>{isBusinessMode ? 'TOTAL OPERATING & COGS' : 'TOTAL LIVING EXPENSES'}</Text>
                  <Text size="xl" fw={800} c="orange.4" mt="xs">
                    ${incomeStats.livingSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c={incomeStats.netIncome > 0 && (incomeStats.livingSpent / incomeStats.netIncome) <= 1 ? "green.4" : "red.4"} mt={4} fw={600}>
                    {incomeStats.netIncome > 0 ? ((incomeStats.livingSpent / incomeStats.netIncome) * 100).toFixed(1) : '0.0'}% of {isBusinessMode ? 'Revenue' : 'Net Income'}
                  </Text>
                </Paper>

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>NET CASHFLOW / SURPLUS</Text>
                  <Text size="xl" fw={800} c={incomeStats.netSavings >= 0 ? "green.4" : "red.4"} mt="xs">
                    ${incomeStats.netSavings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>Remaining after expenses</Text>
                </Paper>

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>{isBusinessMode ? 'NET MARGIN RATE' : 'SAVINGS RATE'}</Text>
                  <Text size="xl" fw={800} c={incomeStats.savingsRate >= 20 ? "green.4" : "teal.4"} mt="xs">
                    {incomeStats.savingsRate.toFixed(1)}%
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>{isBusinessMode ? 'Net margin on revenue' : 'Percent of income saved'}</Text>
                </Paper>
              </SimpleGrid>

              {/* Optional Giving / Tithing Planner if enabled */}
              {!isBusinessMode && settings.tithingEnabled && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Title order={4} mb="xs">Giving & Income Inference Model</Title>
                  <Text size="xs" c="dimmed" mb="md">
                    Calculates gross income and take-home net based on charitable contributions and percentage donations.
                  </Text>
                  <Grid>
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <NumberInput
                        label="Monthly Donation / Giving Amount"
                        prefix="$"
                        placeholder="Enter donation amount"
                        value={plannerTithing}
                        onChange={val => {
                          setPlannerTithing(val);
                          setPlannerGrossIncome(val ? (val * 10).toFixed(2) : '');
                        }}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <NumberInput
                        label="Inferred Gross Income (10% Model)"
                        prefix="$"
                        value={plannerGrossIncome}
                        onChange={val => {
                          setPlannerGrossIncome(val);
                          setPlannerTithing(val ? (val * 0.1).toFixed(2) : '');
                        }}
                      />
                    </Grid.Col>
                  </Grid>
                </Paper>
              )}

              {/* Reimbursed Transactions Table (Personal Mode Only) */}
              {!isBusinessMode && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" mb="md">
                    <Title order={4}>Reimbursed Expenses Log</Title>
                    <Badge variant="light" color="teal">{reimbursedTransactions.length} Reimbursed Items</Badge>
                  </Group>
                  <ScrollArea type="auto">
                    <Table striped highlightOnHover>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Description</Table.Th>
                          <Table.Th>Category</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Gross Amount</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Reimbursement</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Net Cost</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {reimbursedTransactions.map(t => {
                          const netCost = Math.max(0, t.amount - (t.reimbursement_amount || 0));
                          return (
                            <Table.Tr key={t.id}>
                              <Table.Td>{t.date}</Table.Td>
                              <Table.Td fw={600}>{t.description}</Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="outline" color={getCategoryColor(t.category)}>
                                  {t.category}
                                </Badge>
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right' }}>${t.amount.toFixed(2)}</Table.Td>
                              <Table.Td style={{ textAlign: 'right', color: '#22C55E', fontWeight: 600 }}>
                                +${(t.reimbursement_amount || 0).toFixed(2)}
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 700 }}>
                                ${netCost.toFixed(2)}
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                        {reimbursedTransactions.length === 0 && (
                          <Table.Tr>
                            <Table.Td colSpan={6} style={{ textAlign: 'center', color: '#777', padding: '16px' }}>
                              No reimbursed transactions found.
                            </Table.Td>
                          </Table.Tr>
                        )}
                      </Table.Tbody>
                    </Table>
                  </ScrollArea>
                </Paper>
              )}
            </Stack>
          )}

          {/* VIEW: PURCHASE / TRANSACTIONS LOG */}
          {view === 'log' && (
            <Stack gap="md">
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="sm">
                  <Group align="center" gap="xs">
                    <Title order={4}>{isBusinessMode ? 'Business Transactions Log' : 'Purchase Log'}</Title>
                    {activeMonthKey && (
                      <Badge 
                        variant="light" 
                        color="cyan" 
                        size="sm"
                        style={{ cursor: 'pointer' }}
                        rightSection={<IconX size={11} style={{ display: 'block' }} />}
                        onClick={clearMonthFilter}
                      >
                        Filtered to {dayjs(activeMonthKey, 'YYYY-MM').format('MMM YYYY')}
                      </Badge>
                    )}
                  </Group>
                  <Group align="center" gap="xs" style={{ flex: 1, justifyContent: 'flex-end' }} wrap="wrap">
                    <TextInput
                      placeholder={isBusinessMode ? "Search description, vendor, customer, invoice, SKU..." : "Search description, category, user, notes..."}
                      leftSection={<IconSearch size="1rem" />}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      style={{ minWidth: 200, flex: 1 }}
                    />
                    <Select
                      size="xs"
                      value={
                        sortConfig.key === 'amount' && sortConfig.direction === 'desc' ? 'amount-desc' :
                        sortConfig.key === 'amount' && sortConfig.direction === 'asc' ? 'amount-asc' :
                        sortConfig.key === 'date' && sortConfig.direction === 'asc' ? 'date-asc' :
                        sortConfig.key === 'date' && sortConfig.direction === 'desc' ? 'date-desc' :
                        sortConfig.key === 'is_reimbursed' && sortConfig.direction === 'desc' ? 'reimbursed-desc' :
                        sortConfig.key === 'is_reimbursed' && sortConfig.direction === 'asc' ? 'reimbursed-asc' :
                        'date-desc'
                      }
                      onChange={(val) => {
                        if (val === 'amount-desc') setSortConfig({ key: 'amount', direction: 'desc' });
                        else if (val === 'amount-asc') setSortConfig({ key: 'amount', direction: 'asc' });
                        else if (val === 'date-asc') setSortConfig({ key: 'date', direction: 'asc' });
                        else if (val === 'date-desc') setSortConfig({ key: 'date', direction: 'desc' });
                        else if (val === 'reimbursed-desc') setSortConfig({ key: 'is_reimbursed', direction: 'desc' });
                        else if (val === 'reimbursed-asc') setSortConfig({ key: 'is_reimbursed', direction: 'asc' });
                      }}
                      data={[
                        { label: 'Date (Newest First)', value: 'date-desc' },
                        { label: 'Date (Oldest First)', value: 'date-asc' },
                        { label: 'Amount (High to Low $$$ → $)', value: 'amount-desc' },
                        { label: 'Amount (Low to High $ → $$$)', value: 'amount-asc' },
                        { label: 'Reimbursed (Reimbursed First)', value: 'reimbursed-desc' },
                        { label: 'Reimbursed (Not Reimbursed First)', value: 'reimbursed-asc' }
                      ]}
                      styles={{ input: { backgroundColor: 'var(--app-bg-elevated)', border: '1px solid #27272A' } }}
                    />
                    <Button 
                      variant="outline" 
                      color="teal" 
                      size="sm" 
                      leftSection={<IconDownload size="1rem" />}
                      onClick={handleExportJSON}
                      title="Download complete JSON backup including configs and all records"
                    >
                      BACKUP (JSON)
                    </Button>
                    <Button 
                      variant="outline" 
                      color="cyan" 
                      size="sm" 
                      leftSection={<IconUpload size="1rem" />}
                      onClick={() => document.getElementById('log-json-import').click()}
                      title="Restore complete JSON backup"
                    >
                      RESTORE (JSON)
                    </Button>
                    <input
                      type="file"
                      id="log-json-import"
                      style={{ display: 'none' }}
                      accept=".json"
                      onChange={handleImportJSON}
                    />
                    <Button 
                      variant="subtle" 
                      color="gray" 
                      size="sm" 
                      leftSection={<IconDownload size="1rem" />}
                      onClick={handleExportCSV}
                      title="Export transactions table as CSV spreadsheet"
                    >
                      CSV
                    </Button>
                    <Button
                      color="green.8"
                      size="sm"
                      leftSection={<IconPlus size="1rem" />}
                      onClick={() => {
                        setEditingId(null);
                        toggleForm();
                      }}
                    >
                      {isBusinessMode ? 'LOG TRANSACTION' : 'LOG EXPENSE'}
                    </Button>
                  </Group>
                </Group>

                <ScrollArea type="auto">
                  <Table 
                    striped 
                    highlightOnHover 
                    withTableBorder
                    styles={{
                      table: { backgroundColor: 'var(--app-bg-elevated)' },
                      th: { backgroundColor: 'var(--app-bg-surface)', color: '#FFFFFF', padding: '8px 12px' },
                      td: { padding: '8px 12px', borderColor: 'var(--app-border-subtle)' }
                    }}
                  >
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Date</Table.Th>
                        {isBusinessMode && <Table.Th>Type</Table.Th>}
                        <Table.Th>Description</Table.Th>
                        {isBusinessMode && <Table.Th>Party / Customer / SKU</Table.Th>}
                        {isBusinessMode && <Table.Th>Channel / Location</Table.Th>}
                        {isBusinessMode && <Table.Th style={{ textAlign: 'right' }}>Miles</Table.Th>}
                        <Table.Th style={{ textAlign: 'right' }}>Amount</Table.Th>
                        <Table.Th>{isBusinessMode ? 'Budget Pool' : 'Category'}</Table.Th>
                        {isBusinessMode && <Table.Th style={{ textAlign: 'center' }}>Funding / Reimbursement</Table.Th>}
                        {!isBusinessMode && <Table.Th>Method</Table.Th>}
                        {settings.multiUserEnabled && <Table.Th>Member</Table.Th>}
                        {!isBusinessMode && <Table.Th style={{ textAlign: 'center' }}>Rating</Table.Th>}
                        <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {paginatedTransactions.map(t => {
                        const txType = (t.transaction_type || 'expense').toLowerCase();
                        const linkedProd = t.inventory_item_id ? products.find(p => p.id === Number(t.inventory_item_id)) : null;
                        const isRevenue = txType === 'sale' || (t.category || '').toLowerCase() === 'income' || (t.category || '').toLowerCase() === 'sales / revenue';

                        return (
                          <Table.Tr key={t.id}>
                            <Table.Td style={{ whiteSpace: 'nowrap' }}>{t.date}</Table.Td>
                            {isBusinessMode && (
                              <Table.Td>
                                <Badge
                                  size="xs"
                                  variant="light"
                                  color={
                                    txType === 'sale' ? 'green' :
                                    txType === 'restock' ? 'cyan' :
                                    (txType === 'pay_employee' || txType === 'owner_draw') ? 'teal' :
                                    txType === 'transfer' ? 'gray' : 'orange'
                                  }
                                >
                                  {(txType === 'pay_employee' || txType === 'owner_draw') ? 'PAY EMPLOYEE' : txType.replace('_', ' ').toUpperCase()}
                                </Badge>
                              </Table.Td>
                            )}
                            <Table.Td>
                              <Text size="sm" fw={600}>{t.description}</Text>
                              {t.notes && <Text size="xs" c="dimmed">{t.notes}</Text>}
                              {t.nextcloud_file_url && (
                                <Text
                                  size="xs"
                                  component="a"
                                  href={t.nextcloud_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  c="cyan.4"
                                  style={{ textDecoration: 'underline', display: 'block', marginTop: 2 }}
                                >
                                  Open Receipt File
                                </Text>
                              )}
                              {t.nextcloud_file_path && !t.nextcloud_file_url && (
                                <Badge size="xs" variant="outline" color="gray" mt={2}>
                                  {t.nextcloud_file_path}
                                </Badge>
                              )}
                            </Table.Td>
                            {isBusinessMode && (
                              <Table.Td>
                                <Stack gap={2}>
                                  {(t.to_party || t.from_party) && (
                                    <Text size="xs" c="gray.3">
                                      {t.from_party ? `From: ${t.from_party}` : ''}{t.from_party && t.to_party ? ' → ' : ''}{t.to_party ? `To: ${t.to_party}` : ''}
                                    </Text>
                                  )}
                                  {(t.customer || t.invoice_ref) && (
                                    <Text size="xs" c="dimmed">
                                      {t.customer ? `Customer: ${t.customer}` : ''}{t.customer && t.invoice_ref ? ' · ' : ''}{t.invoice_ref ? `Ref: ${t.invoice_ref}` : ''}
                                    </Text>
                                  )}
                                  {linkedProd && (
                                    <Badge size="xs" variant="outline" color="cyan" style={{ width: 'fit-content' }}>
                                      {linkedProd.sku ? `[${linkedProd.sku}] ` : ''}{linkedProd.name} ({txType === 'sale' ? '-' : '+'}{t.inventory_quantity || 0})
                                    </Badge>
                                  )}
                                  {!t.to_party && !t.from_party && !t.customer && !t.invoice_ref && !linkedProd && (
                                    <Text size="xs" c="dimmed">—</Text>
                                  )}
                                </Stack>
                              </Table.Td>
                            )}
                            {isBusinessMode && (
                              <Table.Td>
                                {t.location ? (
                                  <Badge size="xs" variant="light" color={t.location.toLowerCase().includes('facebook') ? 'blue' : (t.location.toLowerCase().includes('craigslist') ? 'grape' : 'gray')}>
                                    {t.location}
                                  </Badge>
                                ) : (
                                  <Text size="xs" c="dimmed">—</Text>
                                )}
                              </Table.Td>
                            )}
                            {isBusinessMode && (
                              <Table.Td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                                {parseFloat(t.miles || 0) > 0 ? (
                                  <Text size="xs" c="cyan.4" fw={700}>{parseFloat(t.miles).toFixed(1)} mi</Text>
                                ) : (
                                  <Text size="xs" c="dimmed">—</Text>
                                )}
                              </Table.Td>
                            )}
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: isRevenue ? '#4ADE80' : undefined }}>
                              {isRevenue ? '+' : ''}${t.amount.toFixed(2)}
                            </Table.Td>
                            <Table.Td>
                              {isBusinessMode && isRevenue ? (
                                <Badge size="xs" variant="light" color="teal">
                                  N/A (Auto-Allocated)
                                </Badge>
                              ) : (
                                <Badge size="xs" variant="outline" color={getCategoryColor(t.department || t.category)}>
                                  {t.department || t.category}
                                </Badge>
                              )}
                            </Table.Td>
                            {isBusinessMode && (
                              <Table.Td style={{ textAlign: 'center' }}>
                                {(t.method || '').toLowerCase().includes('reimbur') ? (
                                  t.is_reimbursed ? (
                                    <Badge 
                                      size="xs" 
                                      color="teal" 
                                      variant="light"
                                      style={{ cursor: 'pointer' }}
                                      title="Click to toggle to pending reimbursement"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                          const payload = { ...t, is_reimbursed: false, reimbursement_amount: 0.0 };
                                          await performSave('transactions', 'budgetstar_transactions', payload, t.id, true);
                                          fetchTransactions();
                                        } catch (err) {
                                          console.error(err);
                                        }
                                      }}
                                    >
                                      REIMBURSED
                                    </Badge>
                                  ) : (
                                    <Badge 
                                      size="xs" 
                                      color="orange" 
                                      variant="outline"
                                      style={{ cursor: 'pointer' }}
                                      title="Click to mark as reimbursed to employee"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                          const payload = { ...t, is_reimbursed: true, reimbursement_amount: t.amount };
                                          await performSave('transactions', 'budgetstar_transactions', payload, t.id, true);
                                          fetchTransactions();
                                        } catch (err) {
                                          console.error(err);
                                        }
                                      }}
                                    >
                                      PENDING
                                    </Badge>
                                  )
                                ) : isRevenue ? (
                                  <Text size="xs" c="dimmed">—</Text>
                                ) : (
                                  <Badge size="xs" color="gray" variant="subtle">{t.method || 'Company Card'}</Badge>
                                )}
                              </Table.Td>
                            )}
                            {!isBusinessMode && <Table.Td style={{ fontSize: '0.8rem' }}>{t.method}</Table.Td>}
                            {settings.multiUserEnabled && (
                              <Table.Td>
                                <Badge size="xs" variant="light" color={getUserColor(t.user)}>
                                  {t.user || 'User 1'}
                                </Badge>
                              </Table.Td>
                            )}
                            {!isBusinessMode && (
                              <Table.Td style={{ textAlign: 'center', color: '#FACC15', fontWeight: 600 }}>
                                {t.necessity}★
                              </Table.Td>
                            )}
                            <Table.Td style={{ textAlign: 'right' }}>
                              <Group gap={4} justify="flex-end">
                                <ActionIcon 
                                  variant="subtle" 
                                  color="blue" 
                                  size="sm"
                                  onClick={() => {
                                    setEditingId(t.id);
                                    setForm({
                                      date: new Date(t.date),
                                      description: t.description,
                                      amount: t.amount,
                                      necessity: t.necessity || 3,
                                      method: t.method,
                                      category: t.category,
                                      user: t.user || 'User 1',
                                      tag: t.tag || '',
                                      notes: t.notes || '',
                                      is_reimbursed: t.is_reimbursed || false,
                                      reimbursement_amount: t.reimbursement_amount || '',
                                      ledger_scope: t.ledger_scope || ledgerScope,
                                      transaction_type: t.transaction_type || 'expense',
                                      to_party: t.to_party || '',
                                      from_party: t.from_party || '',
                                      customer: t.customer || '',
                                      invoice_ref: t.invoice_ref || '',
                                      department: isRevenue ? 'Auto-Allocated' : (t.department || ''),
                                      miles: t.miles !== undefined && t.miles !== null ? t.miles : '',
                                      location: t.location || '',
                                      nextcloud_file_url: t.nextcloud_file_url || '',
                                      nextcloud_file_path: t.nextcloud_file_path || '',
                                      inventory_item_id: t.inventory_item_id || null,
                                      inventory_quantity: t.inventory_quantity || 0
                                    });
                                    if (!opened) toggleForm();
                                  }}
                                >
                                  <IconPencil size="1rem" />
                                </ActionIcon>
                                <ActionIcon 
                                  variant="subtle" 
                                  color="red" 
                                  size="sm"
                                  onClick={() => handleDelete(t.id)}
                                >
                                  <IconTrash size="1rem" />
                                </ActionIcon>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        );
                      })}
                      {sortedTransactions.length === 0 && (
                        <Table.Tr>
                          <Table.Td colSpan={isBusinessMode ? 10 : 8} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                            No transactions found matching search or active filters.
                          </Table.Td>
                        </Table.Tr>
                      )}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>

                {totalPages > 1 && (
                  <Group justify="space-between" mt="md" align="center" wrap="wrap">
                    <Text size="xs" c="dimmed">
                      Showing {((activePage - 1) * PAGE_SIZE) + 1}–{Math.min(activePage * PAGE_SIZE, sortedTransactions.length)} of {sortedTransactions.length} records
                    </Text>
                    <Pagination
                      value={activePage}
                      onChange={setActivePage}
                      total={totalPages}
                      size="sm"
                      color="teal"
                    />
                  </Group>
                )}
              </Paper>
            </Stack>
          )}

          {/* VIEW: PERSONAL BUDGET GOALS */}
          {view === 'goals' && !isBusinessMode && (
            <Stack gap="xl">
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="md">
                  {editingGoal
                    ? (isBusinessMode ? 'Edit Department Budget' : 'Edit Budget Goal')
                    : (isBusinessMode ? 'Set Department or Category Budget' : 'Create Budget Goal')}
                </Title>
                <Grid>
                  <Grid.Col span={{ base: 12, md: editingGoal ? 5 : 6 }}>
                    <MultiSelect
                      label={isBusinessMode ? "Departments / Categories (Select one or multiple)" : "Categories (Select one or multiple)"}
                      data={isBusinessMode
                        ? Array.from(new Set([...(settings.businessDepartments || DEFAULT_BUSINESS_DEPARTMENTS), ...allCategories]))
                        : allCategories}
                      value={goalForm.categories}
                      onChange={val => setGoalForm({...goalForm, categories: val})}
                      searchable
                      clearable
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: editingGoal ? 2 : 3 }}>
                    <NumberInput
                      label={editingGoal ? "Current Target" : "Budget Target"}
                      description={form12MoAvg > 0 ? `12-mo avg: $${form12MoAvg.toFixed(2)}/${goalForm.period === 'week' ? 'wk' : 'mo'}` : undefined}
                      prefix="$"
                      value={goalForm.amount}
                      onChange={val => setGoalForm({...goalForm, amount: val})}
                      min={1}
                      required
                    />
                  </Grid.Col>
                  {editingGoal && (
                    <Grid.Col span={{ base: 6, md: 2.5 }}>
                      <NumberInput
                        label={`Next Month (${dayjs().add(1, 'month').format('MMM YYYY')})`}
                        description={form12MoAvg > 0 ? `12-mo avg: $${form12MoAvg.toFixed(2)}` : "Optional target change"}
                        placeholder="e.g. 50"
                        prefix="$"
                        value={goalForm.next_amount || ''}
                        onChange={val => setGoalForm({
                          ...goalForm,
                          next_amount: val,
                          effective_month: val ? dayjs().add(1, 'month').format('YYYY-MM') : ''
                        })}
                        min={1}
                        clearable
                      />
                    </Grid.Col>
                  )}
                  <Grid.Col span={{ base: 6, md: editingGoal ? 2.5 : 3 }}>
                    <Select
                      label="Timeframe"
                      data={[
                        { label: 'Monthly', value: 'month' },
                        { label: 'Weekly', value: 'week' }
                      ]}
                      value={goalForm.period}
                      onChange={val => setGoalForm({...goalForm, period: val})}
                    />
                  </Grid.Col>
                  {settings.multiUserEnabled && (
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Select
                        label="Assigned Profile"
                        data={[
                          { label: 'Shared / Both', value: 'Shared' },
                          ...settings.users.map(u => ({ label: u.name, value: u.name }))
                        ]}
                        value={goalForm.user}
                        onChange={val => setGoalForm({...goalForm, user: val})}
                      />
                    </Grid.Col>
                  )}
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      {editingGoal && (
                        <Button variant="default" onClick={() => {
                          setEditingGoal(null);
                          setGoalForm({ categories: [allCategories[0] || 'Groceries'], amount: 100, period: 'month', user: selectedUser !== 'All' ? selectedUser : 'Shared', next_amount: '', effective_month: '' });
                        }}>
                          Cancel
                        </Button>
                      )}
                      <Button color="teal" onClick={handleGoalSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        {editingGoal ? 'UPDATE BUDGET' : (isBusinessMode ? 'SAVE DEPARTMENT BUDGET' : 'CREATE GOAL')}
                      </Button>
                    </Group>
                  </Grid.Col>
                </Grid>
              </Paper>

              <Title order={4}>{isBusinessMode ? 'Active Department Budgets' : 'All Active Goals'}</Title>
              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
                {scopedGoals.map(g => {
                  const currentMonth = dayjs().format('YYYY-MM');
                  const isRolledOver = g.effective_month && currentMonth >= g.effective_month && g.next_amount !== null && g.next_amount !== undefined;
                  const activeTarget = isRolledOver ? g.next_amount : g.amount;
                  const hasScheduledChange = !isRolledOver && g.next_amount !== null && g.next_amount !== undefined && g.effective_month && currentMonth < g.effective_month;

                  // 12-month historical avg for this goal
                  const goalCatsLower = parseGoalCategories(g.category).map(c => c.toLowerCase());
                  const gUserLower = (g.user || 'Shared').toLowerCase();
                  const last12MonthsStr = Array.from({ length: 12 }, (_, i) => dayjs().subtract(i + 1, 'month').format('YYYY-MM'));
                  const total12Mo = scopedTransactions
                    .filter(t => {
                      const txnMonth = dayjs(t.date).format('YYYY-MM');
                      if (!last12MonthsStr.includes(txnMonth)) return false;
                      const catLower = (t.category || '').toLowerCase();
                      const deptLower = (t.department || '').toLowerCase();
                      if (!goalCatsLower.includes(catLower) && !goalCatsLower.includes(deptLower)) return false;
                      if (gUserLower === 'shared' || gUserLower === 'both') return true;
                      return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === gUserLower;
                    })
                    .reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0);
                  const historicalAvg = g.period === 'week' ? (total12Mo / 52) : (total12Mo / 12);

                  return (
                    <Paper key={g.id} p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      <Group justify="space-between" align="center" mb="xs">
                        <Text fw={700} size="sm">{g.category}</Text>
                        <Group gap={6}>
                          {hasScheduledChange && (
                            <Badge 
                              size="xs" 
                              variant="light" 
                              color="cyan"
                              styles={{ root: { textTransform: 'none', fontWeight: 600 } }}
                              title={`Target automatically updates to $${g.next_amount.toFixed(2)} on ${dayjs(g.effective_month + '-01').format('MMMM 1, YYYY')}`}
                            >
                              Next: ${g.next_amount.toFixed(2)} ({dayjs(g.effective_month + '-01').format('MMM 1')})
                            </Badge>
                          )}
                          <Badge size="xs" variant="outline" color={getUserColor(g.user)}>{g.user || 'Shared'}</Badge>
                          <Badge size="xs" variant="light">{g.period === 'month' ? 'Monthly' : 'Weekly'}</Badge>
                        </Group>
                      </Group>
                      <Text size="lg" fw={800}>${activeTarget.toFixed(2)} budget</Text>
                      {historicalAvg > 0 && (
                        <Text size="xs" c="dimmed" mb="sm">
                          Past 12-mo avg: ${historicalAvg.toFixed(2)}/{g.period === 'week' ? 'wk' : 'mo'}
                        </Text>
                      )}
                      <Group justify="flex-end" gap="xs" mt={historicalAvg > 0 ? 0 : 'sm'}>
                        <ActionIcon variant="subtle" color="blue" size="sm" onClick={() => {
                          setEditingGoal(g);
                          setGoalForm({
                            categories: parseGoalCategories(g.category),
                            amount: g.amount,
                            period: g.period || 'month',
                            user: g.user || 'Shared',
                            next_amount: g.next_amount !== null && g.next_amount !== undefined ? g.next_amount : '',
                            effective_month: g.effective_month || ''
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}>
                          <IconPencil size="1rem" />
                        </ActionIcon>
                        <ActionIcon variant="subtle" color="red" size="sm" onClick={() => handleDeleteGoal(g.id)}>
                          <IconTrash size="1rem" />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  );
                })}
              </SimpleGrid>
            </Stack>
          )}

          {/* VIEW: RECURRING EXPENSES / SUBSCRIPTIONS */}
          {view === 'recurrings' && (
            <Stack gap="xl">
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="md">
                  {editingRecurring
                    ? 'Edit Recurring Expense'
                    : (isBusinessMode ? 'Add Recurring Business Overhead / SaaS' : 'Add Recurring Subscription')}
                </Title>
                <Grid>
                  <Grid.Col span={{ base: 12, md: 4 }}>
                    <TextInput
                      label="Service / Item Name"
                      placeholder={isBusinessMode ? "e.g. Cloud Hosting, Shopify, Shop Lease" : "e.g. Netflix, Gym, Internet"}
                      value={recurringForm.name}
                      onChange={e => setRecurringForm({...recurringForm, name: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 2 }}>
                    <NumberInput
                      label="Amount"
                      prefix="$"
                      value={recurringForm.amount}
                      onChange={val => setRecurringForm({...recurringForm, amount: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <Select
                      label="Category"
                      data={allCategories}
                      value={recurringForm.category}
                      onChange={val => setRecurringForm({...recurringForm, category: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <TextInput
                      label="Billing Day"
                      placeholder="e.g. 1st, 15th, Friday"
                      value={recurringForm.day || ''}
                      onChange={e => setRecurringForm({...recurringForm, day: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <TextInput
                      label="Notes / Rationale"
                      placeholder="Purpose, terms, or cancellation reminders"
                      value={recurringForm.notes || ''}
                      onChange={e => setRecurringForm({...recurringForm, notes: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      {editingRecurring && (
                        <Button variant="default" onClick={() => {
                          setEditingRecurring(null);
                          setRecurringForm({ name: '', category: 'Subscription', amount: 10, period: 'month', notes: '', day: '1st' });
                        }}>
                          Cancel
                        </Button>
                      )}
                      <Button color="teal" onClick={handleRecurringSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        {editingRecurring ? 'UPDATE RECURRING' : 'SAVE RECURRING'}
                      </Button>
                    </Group>
                  </Grid.Col>
                </Grid>
              </Paper>

              <Group justify="space-between" align="center">
                <Title order={4}>{isBusinessMode ? 'Active Recurring Overhead' : 'Active Subscriptions'}</Title>
                <Badge variant="light" color="teal">
                  Est. ${scopedRecurrings.reduce((acc, r) => acc + (r.amount || 0), 0).toFixed(2)}/month
                </Badge>
              </Group>

              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
                {scopedRecurrings.map(r => (
                  <Paper key={r.id} p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="flex-start" mb="xs">
                      <div>
                        <Text fw={700} size="sm">{r.name}</Text>
                        <Badge size="xs" variant="outline" color={getCategoryColor(r.category)} mt={4}>
                          {r.category}
                        </Badge>
                      </div>
                      <Text fw={800} size="md" c="teal.4">${r.amount.toFixed(2)}/mo</Text>
                    </Group>
                    {r.day && <Text size="xs" c="dimmed">Charge day: {r.day}</Text>}
                    {r.notes && <Text size="xs" c="dimmed" mt={4}>{r.notes}</Text>}
                    <Divider my="sm" color="var(--app-border-subtle)" />
                    <Group justify="flex-end" gap="xs">
                      <ActionIcon variant="subtle" color="blue" size="sm" onClick={() => {
                        setEditingRecurring(r);
                        setRecurringForm({
                          name: r.name,
                          amount: r.amount,
                          category: r.category,
                          period: r.period || 'month',
                          notes: r.notes || '',
                          day: r.day || ''
                        });
                      }}>
                        <IconPencil size="1rem" />
                      </ActionIcon>
                      <ActionIcon variant="subtle" color="red" size="sm" onClick={() => handleDeleteRecurring(r.id)}>
                        <IconTrash size="1rem" />
                      </ActionIcon>
                    </Group>
                  </Paper>
                ))}
              </SimpleGrid>
            </Stack>
          )}

          {/* VIEW: ASSETS & NET WORTH */}
          {settings.assetsEnabled && view === 'assets' && (
            <Stack gap="xl">
              <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>TOTAL ASSET VALUE</Text>
                  <Text size="xl" fw={800} c="teal.4" mt="xs">
                    ${assetTotals.totalCurrent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>Current estimated valuation</Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>PURCHASE COST</Text>
                  <Text size="xl" fw={800} mt="xs">
                    ${assetTotals.totalPurchase.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>Initial acquisition cost</Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>VALUE CHANGE</Text>
                  <Text size="xl" fw={800} c={assetTotals.change >= 0 ? "green.4" : "orange.4"} mt="xs">
                    {assetTotals.change >= 0 ? '+' : ''}${assetTotals.change.toFixed(2)}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>{assetTotals.changePercent.toFixed(1)}% total change</Text>
                </Paper>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>TRACKED ASSETS</Text>
                  <Text size="xl" fw={800} mt="xs">{assets.length}</Text>
                  <Text size="xs" c="dimmed" mt={4}>Physical & electronic items</Text>
                </Paper>
              </SimpleGrid>

              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="md">{editingAsset ? 'Edit Asset' : 'Log New Asset'}</Title>
                <Grid>
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <TextInput
                      label="Asset Name"
                      placeholder="e.g. Workstation PC, Vehicle, Camera"
                      value={assetForm.name}
                      onChange={e => setAssetForm({...assetForm, name: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <NumberInput
                      label="Purchase Price"
                      prefix="$"
                      value={assetForm.purchase_price}
                      onChange={val => setAssetForm({...assetForm, purchase_price: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <NumberInput
                      label="Estimated Current Value"
                      prefix="$"
                      value={assetForm.estimated_value}
                      onChange={val => setAssetForm({...assetForm, estimated_value: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: settings.multiUserEnabled ? 6 : 12 }}>
                    <DateInput
                      firstDayOfWeek={0}
                      label="Purchase Date"
                      value={assetForm.purchase_date}
                      onChange={val => setAssetForm({...assetForm, purchase_date: val})}
                    />
                  </Grid.Col>
                  {settings.multiUserEnabled && (
                    <Grid.Col span={{ base: 6, md: 6 }}>
                      <Select
                        label="Owner / Profile"
                        data={settings.users.map(u => u.name)}
                        value={assetForm.user || 'User 1'}
                        onChange={val => setAssetForm({...assetForm, user: val})}
                      />
                    </Grid.Col>
                  )}
                  <Grid.Col span={12}>
                    <Textarea
                      label="Asset Details / Log"
                      placeholder="Specs, warranty, serial number, or maintenance notes"
                      value={assetForm.description}
                      onChange={e => setAssetForm({...assetForm, description: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      {editingAsset && (
                        <Button variant="default" onClick={() => {
                          setEditingAsset(null);
                          setAssetForm({ name: '', purchase_date: new Date(), purchase_price: '', estimated_value: '', description: '', user: 'User 1', updated_at: new Date() });
                        }}>
                          Cancel
                        </Button>
                      )}
                      <Button color="teal" onClick={handleAssetSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        {editingAsset ? 'UPDATE ASSET' : 'SAVE ASSET'}
                      </Button>
                    </Group>
                  </Grid.Col>
                </Grid>
              </Paper>

              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
                {assets.map(a => (
                  <Paper key={a.id} p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="flex-start" mb="xs">
                      <div>
                        <Text fw={700} size="sm">{a.name}</Text>
                        <Badge size="xs" variant="outline" color={getUserColor(a.user)} mt={4}>
                          {a.user || 'User 1'}
                        </Badge>
                      </div>
                      <Text fw={800} size="md" c="teal.4">${a.estimated_value.toFixed(2)}</Text>
                    </Group>
                    <Text size="xs" c="dimmed">Purchase Cost: ${a.purchase_price.toFixed(2)} ({a.purchase_date})</Text>
                    {a.description && <Text size="xs" c="dimmed" mt={4}>{a.description}</Text>}
                    <Divider my="sm" color="var(--app-border-subtle)" />
                    <Group justify="flex-end" gap="xs">
                      <ActionIcon variant="subtle" color="blue" size="sm" onClick={() => {
                        setEditingAsset(a);
                        setAssetForm({
                          name: a.name,
                          purchase_date: new Date(a.purchase_date),
                          purchase_price: a.purchase_price,
                          estimated_value: a.estimated_value,
                          description: a.description || '',
                          user: a.user || 'User 1',
                          updated_at: new Date()
                        });
                      }}>
                        <IconPencil size="1rem" />
                      </ActionIcon>
                      <ActionIcon variant="subtle" color="red" size="sm" onClick={() => handleDeleteAsset(a.id)}>
                        <IconTrash size="1rem" />
                      </ActionIcon>
                    </Group>
                  </Paper>
                ))}
              </SimpleGrid>
            </Stack>
          )}

          {/* VIEW: SAVINGS (PERSONAL MODE ONLY) */}
          {!isBusinessMode && view === 'savings' && (
            <Stack gap="xl">
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="md">Record Savings Account Balance</Title>
                <Grid>
                  <Grid.Col span={{ base: 12, md: 4 }}>
                    <NumberInput
                      label="Current Balance Amount"
                      prefix="$"
                      value={savingForm.amount}
                      onChange={val => setSavingForm({...savingForm, amount: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    <DateInput
                      firstDayOfWeek={0}
                      label="Update Date"
                      value={savingForm.date}
                      onChange={val => setSavingForm({...savingForm, date: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    <Select
                      label="Savings Account"
                      data={savingsAccounts.map(acc => acc.name)}
                      value={savingForm.account_name}
                      onChange={val => setSavingForm({...savingForm, account_name: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <TextInput
                      label="Notes / Checkpoint Info"
                      placeholder="e.g. End of month checkpoint, dividend reinvestment"
                      value={savingForm.notes || ''}
                      onChange={e => setSavingForm({...savingForm, notes: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      <Button color="teal" onClick={handleSavingSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        RECORD BALANCE
                      </Button>
                    </Group>
                  </Grid.Col>
                </Grid>
              </Paper>

              <Title order={4}>Savings Records History</Title>
              <ScrollArea type="auto">
                <Table striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Account</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Balance</Table.Th>
                      <Table.Th>Notes</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {savings.map(s => (
                      <Table.Tr key={s.id}>
                        <Table.Td>{s.date}</Table.Td>
                        <Table.Td fw={600}>{s.account_name}</Table.Td>
                        <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: '#2DD4BF' }}>
                          ${s.amount.toFixed(2)}
                        </Table.Td>
                        <Table.Td size="xs" c="dimmed">{s.notes || '-'}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          <ActionIcon variant="subtle" color="red" size="sm" onClick={() => handleDeleteSaving(s.id)}>
                            <IconTrash size="1rem" />
                          </ActionIcon>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                    {savings.length === 0 && (
                      <Table.Tr>
                        <Table.Td colSpan={5} style={{ textAlign: 'center', color: '#777', padding: '16px' }}>
                          No savings records recorded.
                        </Table.Td>
                      </Table.Tr>
                    )}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </Stack>
          )}

          {/* VIEW: BUSINESS RESERVES & SAVINGS */}
          {isBusinessMode && view === 'savings' && (() => {
            const savingsPools = businessStats.savingsPools || [];
            const totalReservesSaved = businessStats.totalReservesSaved || 0;
            const operatingCash = businessStats.operatingCash || 0;
            const netCashBalance = businessStats.netCashBalance || 0;
            const savingsRate = businessStats.savingsRate || 0;

            // Find sales transactions to show automatic reserve allocation history
            const salesTransactions = filteredTransactions.filter(t => {
              const txType = (t.transaction_type || '').toLowerCase();
              const catLower = (t.category || '').toLowerCase();
              return txType === 'sale' || catLower === 'income' || catLower === 'sales / revenue';
            });

            return (
              <Stack gap="xl">
                {/* Top Banner & Header */}
                <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                    <Box>
                      <Group gap="xs" align="center" mb={4}>
                        <IconPigMoney size="1.4rem" color="#F97316" />
                        <Title order={3}>Business Reserves & Savings</Title>
                        <Badge size="sm" color="orange" variant="light">
                          ${totalReservesSaved.toFixed(2)} PROTECTED IN RESERVES
                        </Badge>
                      </Group>
                      <Text size="sm" c="dimmed">
                        Automated tax and cash reserve set-asides. Every time sales income is logged or cash is held in the business, your savings percentages automatically route cash into protected reserves (e.g. Taxes & Reserves), keeping it safe from operating spend.
                      </Text>
                    </Box>
                    <Group gap="xs">
                      <Button
                        variant="outline"
                        color="teal"
                        size="sm"
                        leftSection={<IconPlus size="0.9rem" />}
                        onClick={() => {
                          setEditingId(null);
                          setForm(prev => ({
                            ...prev,
                            transaction_type: 'sale',
                            category: 'Income',
                            department: 'Auto-Allocated',
                            amount: '',
                            description: ''
                          }));
                          if (!opened) toggleForm();
                        }}
                      >
                        RECORD INCOME
                      </Button>
                      <Button
                        color="orange"
                        size="sm"
                        leftSection={<IconPigMoney size="0.9rem" />}
                        onClick={() => {
                          setEditingId(null);
                          const taxPool = savingsPools[0]?.name || 'Taxes & Reserves';
                          setForm(prev => ({
                            ...prev,
                            transaction_type: 'expense',
                            department: taxPool,
                            category: taxPool,
                            amount: '',
                            description: 'Tax payment / reserve disbursement'
                          }));
                          if (!opened) toggleForm();
                        }}
                      >
                        PAY TAXES / DISBURSE
                      </Button>
                    </Group>
                  </Group>

                  {/* 4 KPI Metrics */}
                  <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md" mt="lg">
                    <Paper p="md" withBorder style={{ backgroundColor: 'rgba(249, 115, 22, 0.05)', borderColor: '#F97316' }}>
                      <Text size="xs" fw={700} c="orange.4" style={{ letterSpacing: '0.04em' }}>
                        PROTECTED RESERVES (SAVINGS)
                      </Text>
                      <Text size="xl" fw={800} c="orange.4" style={{ fontFamily: 'monospace', lineHeight: 1.2 }}>
                        ${totalReservesSaved.toFixed(2)}
                      </Text>
                      <Text size="11px" c="dimmed" mt={4}>
                        {savingsRate}% of ${netCashBalance.toFixed(2)} cash balance
                      </Text>
                    </Paper>

                    <Paper p="md" withBorder style={{ backgroundColor: 'rgba(45, 212, 191, 0.05)', borderColor: '#2DD4BF' }}>
                      <Text size="xs" fw={700} c="teal.4" style={{ letterSpacing: '0.04em' }}>
                        FREE OPERATING CASH
                      </Text>
                      <Text size="xl" fw={800} c="teal.4" style={{ fontFamily: 'monospace', lineHeight: 1.2 }}>
                        ${operatingCash.toFixed(2)}
                      </Text>
                      <Text size="11px" c="dimmed" mt={4}>
                        Unrestricted operating capital
                      </Text>
                    </Paper>

                    <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      <Text size="xs" fw={700} c="dimmed" style={{ letterSpacing: '0.04em' }}>
                        NET CASH ON HAND
                      </Text>
                      <Text size="xl" fw={800} style={{ fontFamily: 'monospace', lineHeight: 1.2 }}>
                        ${netCashBalance.toFixed(2)}
                      </Text>
                      <Text size="11px" c="dimmed" mt={4}>
                        Total business liquidity
                      </Text>
                    </Paper>

                    <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      <Text size="xs" fw={700} c="dimmed" style={{ letterSpacing: '0.04em' }}>
                        AUTO-SAVINGS RATE
                      </Text>
                      <Text size="xl" fw={800} c="blue.4" style={{ fontFamily: 'monospace', lineHeight: 1.2 }}>
                        {savingsRate}%
                      </Text>
                      <Text size="11px" c="dimmed" mt={4}>
                        Automatically set aside per sale
                      </Text>
                    </Paper>
                  </SimpleGrid>

                  {/* Visual Allocation Split Bar */}
                  <Paper p="sm" mt="md" withBorder style={{ backgroundColor: 'rgba(0,0,0,0.2)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" mb={6}>
                      <Text size="xs" fw={700} style={{ letterSpacing: '0.04em' }}>
                        CASH FLOW PARTITION: SAVINGS RESERVES VS. OPERATING CAPITAL
                      </Text>
                      <Text size="xs" c="dimmed">
                        ${netCashBalance.toFixed(2)} Total Cash
                      </Text>
                    </Group>
                    <Progress.Root size="lg" radius="xl">
                      <Progress.Section value={netCashBalance > 0 ? (totalReservesSaved / netCashBalance) * 100 : 0} color="orange">
                        <Progress.Label>${totalReservesSaved.toFixed(0)} ({savingsRate}%)</Progress.Label>
                      </Progress.Section>
                      <Progress.Section value={netCashBalance > 0 ? (operatingCash / netCashBalance) * 100 : 100} color="teal">
                        <Progress.Label>${operatingCash.toFixed(0)} ({100 - savingsRate}%)</Progress.Label>
                      </Progress.Section>
                    </Progress.Root>
                    <Group justify="space-between" mt={6}>
                      <Group gap="xs">
                        <Box style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#F97316' }} />
                        <Text size="11px" c="dimmed">Taxes & Protected Reserves (${totalReservesSaved.toFixed(2)})</Text>
                      </Group>
                      <Group gap="xs">
                        <Box style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#2DD4BF' }} />
                        <Text size="11px" c="dimmed">Free Operating Capital (${operatingCash.toFixed(2)})</Text>
                      </Group>
                    </Group>
                  </Paper>
                </Paper>

                {/* Savings & Reserve Pools Cards */}
                <Box>
                  <Group justify="space-between" align="center" mb="md">
                    <Box>
                      <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                        ACTIVE SAVINGS & TAX RESERVE POOLS
                      </Text>
                      <Text size="xs" c="dimmed">
                        These pools automatically accumulate cash whenever income is booked, setting it aside from operating spend.
                      </Text>
                    </Box>
                  </Group>

                  <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                    {savingsPools.map((pool) => (
                      <Paper
                        key={pool.name}
                        p="md"
                        withBorder
                        style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: '#F97316' }}
                      >
                        <Group justify="space-between" align="flex-start" mb="sm">
                          <Group gap="xs">
                            <ThemeIcon size="md" color={pool.color || 'orange'} variant="light">
                              <IconPigMoney size="1.2rem" />
                            </ThemeIcon>
                            <Box>
                              <Text fw={700} size="sm">{pool.name}</Text>
                              <Text size="xs" c="dimmed">{pool.description || 'Automated tax & emergency reserve'}</Text>
                            </Box>
                          </Group>
                          <Badge size="xs" color="orange" variant="filled">
                            {pool.percentage}% AUTO-SAVINGS
                          </Badge>
                        </Group>

                        {/* Highlighted Current Saved Reserve */}
                        <Paper p="sm" my="xs" withBorder style={{ backgroundColor: 'rgba(249, 115, 22, 0.08)', borderColor: '#F97316' }}>
                          <Text size="10px" fw={700} c="orange.4" style={{ letterSpacing: '0.04em' }}>
                            CURRENT CASH IN RESERVE
                          </Text>
                          <Group justify="space-between" align="baseline">
                            <Text size="xl" fw={800} c="orange.4" style={{ fontFamily: 'monospace' }}>
                              ${pool.currentSaved.toFixed(2)}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {pool.percentage}% of ${netCashBalance.toFixed(2)} cash on hand
                            </Text>
                          </Group>
                        </Paper>

                        <Stack gap={6} my="xs">
                          <Group justify="space-between">
                            <Text size="xs" c="dimmed">Lifetime Inflow Allocation (from ${businessStats.revenue.toFixed(2)} Revenue):</Text>
                            <Text size="xs" fw={600} style={{ fontFamily: 'monospace' }}>${pool.allocated.toFixed(2)}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="xs" c="dimmed">Taxes / Disbursements Paid Out:</Text>
                            <Text size="xs" fw={600} style={{ fontFamily: 'monospace' }}>${pool.spent.toFixed(2)}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="xs" c="dimmed">Net Protected Reserve Available:</Text>
                            <Text size="xs" fw={700} c="orange.4" style={{ fontFamily: 'monospace' }}>
                              ${pool.currentSaved.toFixed(2)}
                            </Text>
                          </Group>
                        </Stack>

                        <Group gap="xs" mt="md">
                          <Button
                            size="xs"
                            variant="light"
                            color="orange"
                            fullWidth
                            leftSection={<IconPlus size="0.75rem" />}
                            onClick={() => {
                              setEditingId(null);
                              setForm(prev => ({
                                ...prev,
                                transaction_type: 'expense',
                                department: pool.name,
                                category: pool.name,
                                amount: '',
                                description: `Tax payment / ${pool.name} withdrawal`
                              }));
                              if (!opened) toggleForm();
                            }}
                          >
                            + Pay Taxes / Disburse From Reserve
                          </Button>
                        </Group>
                      </Paper>
                    ))}
                    {savingsPools.length === 0 && (
                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="sm" c="dimmed" style={{ textAlign: 'center' }}>
                          No active savings pools configured. Visit the Budget Pools tab to designate a pool as a Savings Reserve.
                        </Text>
                      </Paper>
                    )}
                  </SimpleGrid>
                </Box>

                {/* Automated Reserve Inflow History */}
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md">
                    <Box>
                      <Text fw={700} size="sm" style={{ letterSpacing: '0.04em' }}>
                        AUTOMATED RESERVE INFLOW HISTORY
                      </Text>
                      <Text size="xs" c="dimmed">
                        Every time sales income is booked, money automatically routes into your Taxes & Reserves pool.
                      </Text>
                    </Box>
                    <Badge size="xs" variant="outline" color="orange">
                      {salesTransactions.length} Income Events
                    </Badge>
                  </Group>

                  <ScrollArea type="auto">
                    <Table striped highlightOnHover>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Customer / Description</Table.Th>
                          <Table.Th>Channel</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Sale Amount</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Auto-Reserve ({savingsRate}%)</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Operating Cash</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {salesTransactions.map(t => {
                          const amt = t.amount || 0;
                          const reserveCut = (amt * savingsRate) / 100;
                          const operatingCut = amt - reserveCut;
                          return (
                            <Table.Tr key={t.id}>
                              <Table.Td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{t.date}</Table.Td>
                              <Table.Td>
                                <Text size="xs" fw={600}>{t.customer || t.description || 'Customer Sale'}</Text>
                                {t.customer && t.description && t.customer !== t.description && (
                                  <Text size="10px" c="dimmed">{t.description}</Text>
                                )}
                              </Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="subtle" color="cyan">{t.location || 'Direct'}</Badge>
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'monospace', color: '#10B981' }}>
                                +${amt.toFixed(2)}
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'monospace', color: '#F97316' }}>
                                +${reserveCut.toFixed(2)}
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', color: '#2DD4BF' }}>
                                +${operatingCut.toFixed(2)}
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                        {salesTransactions.length === 0 && (
                          <Table.Tr>
                            <Table.Td colSpan={6} style={{ textAlign: 'center', color: '#777', padding: '16px' }}>
                              No sales income transactions recorded yet.
                            </Table.Td>
                          </Table.Tr>
                        )}
                      </Table.Tbody>
                    </Table>
                  </ScrollArea>
                </Paper>

                {/* Business Bank Savings Accounts (Optional Physical Accounts) */}
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Title order={4} mb="md">Business Bank Savings Checkpoints</Title>
                  <Grid>
                    <Grid.Col span={{ base: 12, md: 4 }}>
                      <NumberInput
                        label="Account Balance Amount"
                        prefix="$"
                        value={savingForm.amount}
                        onChange={val => setSavingForm({...savingForm, amount: val})}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 4 }}>
                      <DateInput
                        firstDayOfWeek={0}
                        label="Update Date"
                        value={savingForm.date}
                        onChange={val => setSavingForm({...savingForm, date: val})}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 4 }}>
                      <Select
                        label="Savings Account"
                        data={savingsAccounts.map(acc => acc.name)}
                        value={savingForm.account_name}
                        onChange={val => setSavingForm({...savingForm, account_name: val})}
                      />
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <TextInput
                        label="Notes / Checkpoint Info"
                        placeholder="e.g. End of month bank balance checkpoint, tax escrow balance"
                        value={savingForm.notes || ''}
                        onChange={e => setSavingForm({...savingForm, notes: e.target.value})}
                      />
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <Group justify="flex-end">
                        <Button color="orange" onClick={handleSavingSubmit} loading={isSubmitting} disabled={isSubmitting}>
                          RECORD BANK BALANCE
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                </Paper>
              </Stack>
            );
          })()}

          {/* VIEW: SETTINGS */}
          {view === 'settings' && (
            <Stack gap="xl">
              {/* Serpilas Beta Program Access (Strictly restricted to allowlisted beta accounts e.g. elric.projects@gmail.com) */}
              {isBetaEligible && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: isBetaActive ? '#14b8a6' : 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" wrap="wrap">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color={isBetaActive ? "teal" : "gray"} size="md">
                        <IconAdjustments size="1.2rem" />
                      </ThemeIcon>
                      <div>
                        <Group gap="xs" align="center">
                          <Title order={4}>Serpilas Beta Channel Access</Title>
                          <Badge color={isBetaActive ? "yellow" : "gray"} variant="light" size="xs">
                            {isBetaActive ? `ACTIVE: v${BETA_VERSION} BETA` : `ACTIVE: v${STABLE_VERSION} STABLE`}
                          </Badge>
                        </Group>
                        <Text size="xs" c="dimmed">
                          Authorized beta account (<Text span ff="monospace" c="gray.3">{userEmail || 'elric.projects@gmail.com'}</Text>). Toggle between the public <code>v{STABLE_VERSION}</code> release and the <code>v{BETA_VERSION}</code> beta build.
                        </Text>
                      </div>
                    </Group>
                    <Switch
                      size="md"
                      color="teal"
                      checked={isBetaActive}
                      onChange={(e) => handleToggleBetaChannel(e.currentTarget.checked)}
                      label={
                        <Text size="xs" fw={700} c={isBetaActive ? "teal.4" : "dimmed"}>
                          {isBetaActive ? `v${BETA_VERSION} Beta Enabled` : `v${STABLE_VERSION} Stable Mode`}
                        </Text>
                      }
                    />
                  </Group>

                  <Divider my="sm" color="var(--app-border-subtle)" />
                  <Group justify="space-between" align="center" wrap="wrap">
                    <div>
                      <Text size="xs" fw={600}>Account Workspace Mode</Text>
                      <Text size="xs" c="dimmed">
                        Switch between Personal Finance and Business Workshop ledgers. Transactions and inventory are strictly isolated.
                      </Text>
                    </div>
                    <SegmentedControl
                      size="xs"
                      radius="sm"
                      value={isBusinessMode ? 'business' : 'personal'}
                      onChange={(val) => handleModeChange(val)}
                      data={[
                        { label: 'Personal Finance', value: 'personal' },
                        { label: 'Business & Inventory', value: 'business' }
                      ]}
                      styles={{
                        root: {
                          backgroundColor: '#18181b',
                          border: '1px solid #27272a'
                        },
                        indicator: {
                          backgroundColor: isBusinessMode ? 'rgba(6, 182, 212, 0.2)' : 'rgba(20, 184, 166, 0.2)',
                          border: isBusinessMode ? '1px solid #06b6d4' : '1px solid #14b8a6'
                        },
                        label: {
                          color: '#f4f4f5',
                          fontWeight: 600,
                          fontSize: '11px'
                        }
                      }}
                    />
                  </Group>
                </Paper>
              )}

              {/* Business Profile & Department Configuration (Only shown when in Beta Business Mode) */}
              {isBetaActive && isBusinessMode && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color="cyan" size="md">
                        <IconBriefcase size="1.2rem" />
                      </ThemeIcon>
                      <div>
                        <Title order={4}>Business &amp; Department Configuration</Title>
                        <Text size="xs" c="dimmed">
                          Configure your business name and operating departments used for budget allocation and spending pace.
                        </Text>
                      </div>
                    </Group>
                    <Badge color="cyan" variant="light" size="sm">BUSINESS WORKSPACE</Badge>
                  </Group>

                  <Divider my="sm" color="var(--app-border-subtle)" />
                  <Grid align="flex-end">
                    <Grid.Col span={{ base: 12, md: 5 }}>
                      <TextInput
                        size="xs"
                        label="Business / Workshop Name"
                        placeholder="e.g. Serpilas Repair & Hardware"
                        value={settings.businessName || ''}
                        onChange={e => {
                          const updated = { ...settings, businessName: e.target.value };
                          setSettings(updated);
                        }}
                        onBlur={() => syncSettingsToCloud(settings)}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 7 }}>
                      <Group gap="xs">
                        <TextInput
                          id="new-department-input"
                          size="xs"
                          label="Business Departments (for Pacing & Allocation)"
                          placeholder="Add department (e.g. R&D, Fulfillment, Events)"
                          style={{ flex: 1 }}
                        />
                        <Button
                          size="xs"
                          color="cyan"
                          mt={18}
                          onClick={() => {
                            const input = document.getElementById('new-department-input');
                            const val = input?.value?.trim();
                            const currentDepts = settings.businessDepartments || DEFAULT_BUSINESS_DEPARTMENTS;
                            if (val && !currentDepts.includes(val)) {
                              const updated = { ...settings, businessDepartments: [...currentDepts, val] };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                              input.value = '';
                            }
                          }}
                        >
                          ADD DEPT
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                  <Group gap="xs" mt="sm" wrap="wrap">
                    {(settings.businessDepartments || DEFAULT_BUSINESS_DEPARTMENTS).map(dept => (
                      <Badge
                        key={dept}
                        variant="outline"
                        color="cyan"
                        size="md"
                        rightSection={
                          <ActionIcon
                            variant="transparent"
                            size="xs"
                            color="red"
                            onClick={() => {
                              const currentDepts = settings.businessDepartments || DEFAULT_BUSINESS_DEPARTMENTS;
                              const updated = {
                                ...settings,
                                businessDepartments: currentDepts.filter(d => d !== dept)
                              };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                            }}
                          >
                            <IconX size="0.75rem" />
                          </ActionIcon>
                        }
                      >
                        {dept}
                      </Badge>
                    ))}
                  </Group>

                  <Divider my="sm" color="var(--app-border-subtle)" />
                  <Group justify="space-between" align="center" wrap="wrap">
                    <div>
                      <Text size="xs" fw={600}>Product SKU / Item Codes</Text>
                      <Text size="xs" c="dimmed">
                        Show SKU input fields and table columns across products and inventory. Turn off for simpler name-only tracking.
                      </Text>
                    </div>
                    <Switch
                      size="sm"
                      color="cyan"
                      checked={Boolean(settings.skuEnabled)}
                      onChange={e => {
                        const updated = { ...settings, skuEnabled: e.currentTarget.checked };
                        setSettings(updated);
                        syncSettingsToCloud(updated);
                      }}
                    />
                  </Group>

                  <Divider my="md" color="var(--app-border-subtle)" />
                  <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-surface)' }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                      <div>
                        <Group gap="xs" align="center">
                          <ThemeIcon variant="light" color="cyan" size="sm">
                            <IconChartPie size="1rem" />
                          </ThemeIcon>
                          <Text size="sm" fw={700}>Dedicated Budget Pools (% Allocation)</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2}>
                          Dedicated budget pools have moved to their own top-level tab with an interactive pie chart, live income budget estimator, and pool editor.
                        </Text>
                      </div>
                      <Button
                        size="xs"
                        variant="light"
                        color="cyan"
                        leftSection={<IconChartPie size="0.85rem" />}
                        onClick={() => setView('pools')}
                      >
                        OPEN BUDGET POOLS TAB
                      </Button>
                    </Group>
                  </Paper>

                  <Divider my="md" color="var(--app-border-subtle)" />
                  <Group justify="space-between" align="center" wrap="wrap">
                    <div>
                      <Text size="sm" fw={700}>Spreadsheet Migration / Import</Text>
                      <Text size="xs" c="dimmed">
                        Instantly import transactions and inventory catalog from the user spreadsheet in Susan inbox (Logs_1794426150860.xlsx).
                      </Text>
                    </div>
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="light"
                        color="cyan"
                        leftSection={<IconUpload size="0.85rem" />}
                        loading={importingSpreadsheet}
                        onClick={() => {
                          if (confirm('Import transactions and products from Susan inbox (Logs_1794426150860.xlsx)? Existing records will be preserved.')) {
                            handleImportSpreadsheet('append');
                          }
                        }}
                      >
                        IMPORT INBOX SPREADSHEET (APPEND)
                      </Button>
                      <Button
                        size="xs"
                        variant="subtle"
                        color="red"
                        loading={importingSpreadsheet}
                        onClick={() => {
                          if (confirm('REPLACE ALL business transactions and products with the spreadsheet data from Susan inbox? This will overwrite existing business records.')) {
                            handleImportSpreadsheet('overwrite');
                          }
                        }}
                      >
                        RESET &amp; OVERWRITE FROM SPREADSHEET
                      </Button>
                    </Group>
                  </Group>
                </Paper>
              )}

              {/* Serpilas AI & Model Context Protocol (MCP) Connection (Beta Channel Only) */}
              {isBetaActive && (
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="teal" size="md">
                      <IconRobot size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Group gap="xs" align="center">
                        <Title order={4}>Serpilas AI &amp; Model Context Protocol (MCP)</Title>
                        <Badge color="yellow" variant="outline" size="xs">BETA</Badge>
                      </Group>
                      <Text size="xs" c="dimmed">
                        Connect Claude Desktop, Cursor, or custom AI agents to query your BudgetStar ledgers, log transactions, manage inventory stock, and inspect your Serpilas account.
                      </Text>
                    </div>
                  </Group>
                  <Badge color="yellow" variant="light" size="sm">MCP BETA</Badge>
                </Group>

                <Divider my="sm" color="var(--app-border-subtle)" />

                {!isSignedIn ? (
                  <Alert color="gray" variant="light">
                    <Group justify="space-between" align="center" wrap="wrap">
                      <Text size="xs">
                        Sign in to your Serpilas Cloud Account to generate personal API tokens (<code>sp_live_...</code>) for MCP connections.
                      </Text>
                      <SignInButton mode="modal">
                        <Button size="xs" color="teal">SIGN IN TO GENERATE KEYS</Button>
                      </SignInButton>
                    </Group>
                  </Alert>
                ) : (
                  <Stack gap="md">
                    <Group align="flex-end" gap="xs" wrap="wrap">
                      <TextInput
                        size="xs"
                        label="New API Key Label"
                        placeholder="e.g. Claude Desktop, Laptop Cursor, Workshop Agent"
                        value={mcpKeyName}
                        onChange={e => setMcpKeyName(e.target.value)}
                        style={{ flex: 1, minWidth: 220 }}
                      />
                      <Button
                        size="xs"
                        color="teal"
                        leftSection={<IconKey size="0.9rem" />}
                        onClick={handleCreateMcpKey}
                        loading={isSubmitting}
                      >
                        GENERATE MCP API KEY
                      </Button>
                    </Group>

                    {newKeySecret && (
                      <Paper p="sm" withBorder style={{ backgroundColor: '#09090B', borderColor: '#14b8a6' }}>
                        <Group justify="space-between" align="center" mb={4}>
                          <Text size="xs" fw={700} c="teal.4">
                            NEW API KEY GENERATED — COPY NOW (SHOWN ONCE)
                          </Text>
                          <Button
                            size="compact-xs"
                            color="teal"
                            variant="light"
                            leftSection={<IconCopy size="0.8rem" />}
                            onClick={() => {
                              navigator.clipboard.writeText(newKeySecret);
                              setDemoNotice("API key copied to clipboard.");
                              setTimeout(() => setDemoNotice(null), 3000);
                            }}
                          >
                            COPY KEY
                          </Button>
                        </Group>
                        <Code block style={{ backgroundColor: '#121212', color: '#A7F3D0', fontSize: '0.8rem', wordBreak: 'break-all' }}>
                          {newKeySecret}
                        </Code>
                      </Paper>
                    )}

                    {mcpKeys.length > 0 && (
                      <ScrollArea type="auto">
                        <Table striped withTableBorder styles={{ td: { fontSize: '0.78rem', padding: '6px 10px' }, th: { fontSize: '0.75rem', padding: '6px 10px' } }}>
                          <Table.Thead>
                            <Table.Tr>
                              <Table.Th>Label</Table.Th>
                              <Table.Th>Key Prefix</Table.Th>
                              <Table.Th>Created</Table.Th>
                              <Table.Th>Last Used</Table.Th>
                              <Table.Th style={{ textAlign: 'right' }}>Action</Table.Th>
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {mcpKeys.map(k => (
                              <Table.Tr key={k.id}>
                                <Table.Td fw={600}>{k.name}</Table.Td>
                                <Table.Td ff="monospace">{k.key_prefix}</Table.Td>
                                <Table.Td>{k.created_at ? dayjs(k.created_at).format('YYYY-MM-DD') : '—'}</Table.Td>
                                <Table.Td>{k.last_used_at ? dayjs(k.last_used_at).format('YYYY-MM-DD HH:mm') : 'Never'}</Table.Td>
                                <Table.Td style={{ textAlign: 'right' }}>
                                  <Button
                                    size="compact-xs"
                                    color="red"
                                    variant="subtle"
                                    onClick={() => handleDeleteMcpKey(k.id)}
                                  >
                                    REVOKE
                                  </Button>
                                </Table.Td>
                              </Table.Tr>
                            ))}
                          </Table.Tbody>
                        </Table>
                      </ScrollArea>
                    )}

                    <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                      <Group justify="space-between" align="center" mb={4}>
                        <Text size="xs" fw={700} c="dimmed">CLAUDE DESKTOP / CURSOR MCP CONFIGURATION</Text>
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          color="teal"
                          leftSection={<IconCopy size="0.8rem" />}
                          onClick={() => {
                            const snippet = JSON.stringify({
                              mcpServers: {
                                serpilas: {
                                  url: "https://budgetstar.serpilas.com/api/mcp/sse",
                                  headers: {
                                    Authorization: `Bearer ${newKeySecret || 'sp_live_YOUR_API_KEY'}`
                                  }
                                }
                              }
                            }, null, 2);
                            navigator.clipboard.writeText(snippet);
                            setDemoNotice("MCP JSON configuration copied to clipboard.");
                            setTimeout(() => setDemoNotice(null), 3000);
                          }}
                        >
                          COPY JSON CONFIG
                        </Button>
                      </Group>
                      <Code block style={{ backgroundColor: '#09090B', color: '#E4E4E7', fontSize: '0.72rem' }}>
{`{
  "mcpServers": {
    "serpilas": {
      "url": "https://budgetstar.serpilas.com/api/mcp/sse",
      "headers": {
        "Authorization": "Bearer ${newKeySecret || 'sp_live_YOUR_API_KEY'}"
      }
    }
  }
}`}
                      </Code>
                      <Text size="xs" c="dimmed" mt={4}>
                        Available AI Tools: <code>budgetstar_get_summary</code>, <code>budgetstar_list_transactions</code>, <code>budgetstar_log_transaction</code>, <code>budgetstar_get_inventory</code>, <code>budgetstar_update_stock</code>, <code>deck_lotus_get_collection</code>, <code>serpilas_account_status</code>.
                      </Text>
                    </Paper>
                  </Stack>
                )}
              </Paper>
              )}

              {/* Nextcloud Receipt & Media Storage Bridge (Coming Soon - Beta Channel Only) */}
              {isBetaActive && (
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', opacity: 0.9 }}>
                <Group justify="space-between" align="center" wrap="wrap">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="gray" size="md">
                      <IconCloud size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Title order={4}>Nextcloud Receipt &amp; Inventory Media Bridge</Title>
                      <Text size="xs" c="dimmed">
                        Link receipts, supplier invoices, and product photos directly from your self-hosted Nextcloud instance via WebDAV.
                      </Text>
                    </div>
                  </Group>
                  <Badge color="gray" variant="outline" size="sm">COMING SOON</Badge>
                </Group>
              </Paper>
              )}

              {/* Serpilas Cloud Sync & 1 GB Storage Quota */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color={isSignedIn ? "teal" : "gray"} size="md">
                      <IconCloud size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Title order={4}>Serpilas Cloud Sync &amp; Storage</Title>
                      <Text size="xs" c="dimmed">
                        {isSignedIn ? "Connected to Serpilas Cloud (Managed by Clerk)" : "Offline Local Mode — Data saved strictly in browser"}
                      </Text>
                    </div>
                  </Group>
                  {isSignedIn ? (
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="subtle"
                        color="orange"
                        leftSection={<IconAlertTriangle size="0.9rem" />}
                        onClick={() => setDisclosureOpened(true)}
                      >
                        HARDWARE &amp; BACKUP NOTICE
                      </Button>
                      <UserButton>
                        <UserButton.MenuItems>
                          <UserButton.Link
                            label="Serpilas Account & Quota"
                            href="https://serpilas.com/account"
                            labelIcon={<IconShieldCheck size={16} />}
                          />
                        </UserButton.MenuItems>
                      </UserButton>
                    </Group>
                  ) : (
                    <SignInButton mode="modal">
                      <Button size="xs" color="teal">
                        SIGN IN TO SYNC
                      </Button>
                    </SignInButton>
                  )}
                </Group>

                <Divider my="sm" color="var(--app-border)" />

                <Stack gap={6}>
                  <Group justify="space-between">
                    <Text size="xs" fw={600} c="dimmed">STORAGE QUOTA (1 GB PER USER)</Text>
                    <Text size="xs" fw={700} c={isSignedIn ? "teal.4" : "dimmed"}>
                      {isSignedIn ? "< 1 MB / 1 GB used (0.01%)" : "0 MB / 1 GB (Offline)"}
                    </Text>
                  </Group>
                  <Progress
                    value={isSignedIn ? 0.1 : 0}
                    color="teal"
                    size="sm"
                    radius="xl"
                    style={{ backgroundColor: 'var(--app-bg-elevated)' }}
                  />
                  <Text size="xs" c="dimmed" mt={4}>
                    Free accounts include 1 GB of cloud sync storage on Susan bare-metal drives. You can export a local <code>.json</code> backup at any time.
                  </Text>
                </Stack>
              </Paper>

              {/* Theme & Appearance Customization (Synced with Account) */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color={settings.accentColor || "teal"} size="md">
                      <IconPalette size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Title order={4}>Theme &amp; Appearance</Title>
                      <Text size="xs" c="dimmed">
                        Personalize your website color scheme, contrast mode, and accent tones.
                      </Text>
                    </div>
                  </Group>
                  <Group gap="xs">
                    {isSignedIn ? (
                      <Badge size="xs" color="teal" variant="light" leftSection={<IconCheck size="0.8rem" />}>
                        Synced to Account
                      </Badge>
                    ) : (
                      <Badge size="xs" color="gray" variant="outline">
                        Saved in Browser (Sign in to sync)
                      </Badge>
                    )}
                    {syncStatus && (
                      <Badge size="xs" color="teal" variant="filled">
                        {syncStatus}
                      </Badge>
                    )}
                  </Group>
                </Group>

                <Divider my="sm" color="var(--app-border-subtle)" />

                {/* Base Themes Grid */}
                <Text size="xs" fw={700} c="dimmed" mb="xs" style={{ letterSpacing: '0.5px' }}>
                  COLOR SCHEME &amp; PALETTE
                </Text>
                <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm" mb="md">
                  {THEME_OPTIONS.map((themeOpt) => {
                    const isSelected = (settings.theme || 'terminal') === themeOpt.id;
                    return (
                      <Paper
                        key={themeOpt.id}
                        p="sm"
                        withBorder
                        className="budgetstar-theme-card"
                        onClick={() => handleThemeChange(themeOpt.id)}
                        style={{
                          backgroundColor: themeOpt.surface,
                          borderColor: isSelected ? activeAccent : themeOpt.border,
                          borderWidth: isSelected ? 2 : 1,
                          position: 'relative',
                          cursor: 'pointer'
                        }}
                      >
                        <Group justify="space-between" align="center" mb={6}>
                          <Group gap={6} align="center">
                            <Box
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: 3,
                                backgroundColor: themeOpt.canvas,
                                border: `1px solid ${themeOpt.border}`
                              }}
                            />
                            <Text fw={700} size="sm" style={{ color: themeOpt.text }}>
                              {themeOpt.name}
                            </Text>
                          </Group>
                          {isSelected ? (
                            <Badge size="xs" color={settings.accentColor || 'teal'} variant="filled">
                              Active
                            </Badge>
                          ) : (
                            <Badge size="xs" variant="outline" style={{ color: themeOpt.text, borderColor: themeOpt.border }}>
                              {themeOpt.tag}
                            </Badge>
                          )}
                        </Group>
                        <Text size="xs" style={{ color: themeOpt.id === 'paper' ? '#52525B' : '#9CA3AF', lineHeight: 1.4 }}>
                          {themeOpt.desc}
                        </Text>
                        <Group gap={4} mt="xs">
                          <Box style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: themeOpt.canvas }} />
                          <Box style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: themeOpt.surface, border: `1px solid ${themeOpt.border}` }} />
                          <Box style={{ width: 14, height: 6, borderRadius: 2, backgroundColor: isSelected ? activeAccent : '#2DD4BF' }} />
                        </Group>
                      </Paper>
                    );
                  })}
                </SimpleGrid>

                {/* Accent Color Swatches */}
                <Divider my="sm" color="var(--app-border-subtle)" />
                <Text size="xs" fw={700} c="dimmed" mb="xs" style={{ letterSpacing: '0.5px' }}>
                  ACCENT TONE &amp; HIGHLIGHTS
                </Text>
                <Group gap="sm" wrap="wrap" mb="xs">
                  {ACCENT_OPTIONS.map((accent) => {
                    const isSelected = (settings.accentColor || 'teal') === accent.id;
                    return (
                      <MantineTooltip key={accent.id} label={accent.name} withArrow position="top">
                        <Box
                          className="budgetstar-accent-swatch"
                          onClick={() => handleAccentChange(accent.id)}
                          style={{
                            backgroundColor: accent.color,
                            boxShadow: isSelected ? `0 0 0 3px var(--app-bg-surface), 0 0 0 5px ${accent.color}` : 'none',
                            transform: isSelected ? 'scale(1.08)' : 'scale(1)'
                          }}
                        >
                          {isSelected && <IconCheck size="1rem" color={accent.id === 'monochrome' ? '#18181b' : '#ffffff'} stroke={3} />}
                        </Box>
                      </MantineTooltip>
                    );
                  })}
                </Group>
                <Text size="xs" c="dimmed" mt={4}>
                  Selected palette and accent are saved locally and synced directly with your Serpilas account.
                </Text>
              </Paper>

              {/* Quick Cache Bypass button */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap">
                  <div>
                    <Title order={4}>Refresh Application Cache</Title>
                    <Text size="xs" c="dimmed">
                      Forces browsers and standalone web apps to clear cache and reload newest assets.
                    </Text>
                  </div>
                  <Button 
                    variant="outline" 
                    color="teal" 
                    leftSection={<IconRefresh size="1rem" />} 
                    loading={isUpdating}
                    onClick={handleForceUpdate}
                  >
                    REFRESH APP CACHE
                  </Button>
                </Group>
              </Paper>

              {/* Feature Modules & Simplified Experience */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group gap="xs" mb="xs">
                  <ThemeIcon variant="light" color="teal" size="sm">
                    <IconAdjustments size="1rem" />
                  </ThemeIcon>
                  <Title order={4}>Feature Modules &amp; Simplicity</Title>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  Toggle optional features on or off to tailor a minimal, distraction-free workflow.
                </Text>

                <Stack gap="md">
                  <Group justify="space-between" align="center">
                    <div style={{ maxWidth: '80%' }}>
                      <Text size="sm" fw={600}>Assets &amp; Net Worth Tracking</Text>
                      <Text size="xs" c="dimmed">
                        Track physical, vehicular, and electronic assets alongside depreciation and estimated total net worth.
                      </Text>
                    </div>
                    <Switch
                      color="teal"
                      checked={Boolean(settings.assetsEnabled)}
                      onChange={e => setSettings({ ...settings, assetsEnabled: e.currentTarget.checked })}
                    />
                  </Group>

                  <Divider color="var(--app-border)" />

                  <Group justify="space-between" align="center">
                    <div style={{ maxWidth: '80%' }}>
                      <Text size="sm" fw={600}>Multiple Users / Household Profiles</Text>
                      <Text size="xs" c="dimmed">
                        Enable multi-member attribution to tag and separate expenses across partners, roommates, or family.
                      </Text>
                    </div>
                    <Switch
                      color="teal"
                      checked={Boolean(settings.multiUserEnabled)}
                      onChange={e => {
                        const enabled = e.currentTarget.checked;
                        const newUsers = enabled && settings.users.length === 1 
                          ? [...settings.users, { name: 'User 2', color: 'pink' }] 
                          : settings.users;
                        setSettings({ ...settings, multiUserEnabled: enabled, users: newUsers });
                      }}
                    />
                  </Group>
                </Stack>
              </Paper>

              {/* Household Profiles Manager */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group gap="xs" mb="xs">
                  <ThemeIcon variant="light" color="cyan" size="sm">
                    <IconUsers size="1rem" />
                  </ThemeIcon>
                  <Title order={4}>{isBusinessMode ? 'Team Members & Staff Profiles' : 'Household Profiles & Members'}</Title>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  {isBusinessMode
                    ? (settings.multiUserEnabled 
                        ? "Configure employee, contractor, and team member profiles used for transaction attribution, payroll, and payouts."
                        : "Operating in solo mode. You can customize your member name and color below. Toggle multiple members above to add staff.")
                    : (settings.multiUserEnabled 
                        ? "Configure the profiles tracked in your budget. You can customize names, add partner/roommate profiles, or reduce to a single user."
                        : "Operating in single-user mode. You can customize your profile name and color below. To track multiple people, toggle Multiple Users above.")}
                </Text>

                <Stack gap="xs" mb="md">
                  {(settings.multiUserEnabled ? settings.users : settings.users.slice(0, 1)).map((u, idx) => (
                    <Group key={idx} justify="space-between" p="xs" style={{ backgroundColor: 'var(--app-bg-elevated)', borderRadius: 6 }}>
                      <Group gap="xs">
                        <Badge color={u.color || 'cyan'} size="sm">{u.name}</Badge>
                        <TextInput
                          size="xs"
                          value={u.name}
                          onChange={e => {
                            const newUsers = [...settings.users];
                            newUsers[idx] = { ...newUsers[idx], name: e.target.value };
                            setSettings({ ...settings, users: newUsers });
                          }}
                        />
                        <Select
                          size="xs"
                          data={['cyan', 'pink', 'blue', 'purple', 'green', 'orange', 'yellow', 'teal']}
                          value={u.color || 'cyan'}
                          onChange={val => {
                            const newUsers = [...settings.users];
                            newUsers[idx] = { ...newUsers[idx], color: val };
                            setSettings({ ...settings, users: newUsers });
                          }}
                          style={{ width: 100 }}
                        />
                      </Group>
                      {settings.multiUserEnabled && settings.users.length > 1 && (
                        <ActionIcon 
                          variant="subtle" 
                          color="red" 
                          size="sm"
                          onClick={() => {
                            const newUsers = settings.users.filter((_, i) => i !== idx);
                            setSettings({ ...settings, users: newUsers });
                            if (selectedUser === u.name) setSelectedUser('All');
                          }}
                        >
                          <IconTrash size="1rem" />
                        </ActionIcon>
                      )}
                    </Group>
                  ))}
                </Stack>

                {settings.multiUserEnabled && (
                  <Button
                    size="xs"
                    variant="light"
                    color="teal"
                    leftSection={<IconPlus size="0.9rem" />}
                    onClick={() => {
                      const newName = isBusinessMode ? `Staff ${settings.users.length + 1}` : `User ${settings.users.length + 1}`;
                      setSettings({
                        ...settings,
                        users: [...settings.users, { name: newName, color: 'blue' }]
                      });
                    }}
                  >
                    {isBusinessMode ? 'ADD TEAM MEMBER' : 'ADD PROFILE'}
                  </Button>
                )}
              </Paper>

              {/* Payment Methods Manager */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group gap="xs" mb="xs">
                  <ThemeIcon variant="light" color="teal" size="sm">
                    <IconCreditCard size="1rem" />
                  </ThemeIcon>
                  <Title order={4}>{isBusinessMode ? 'Business Funding & Payment Methods' : 'Payment Methods'}</Title>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  {isBusinessMode 
                    ? "Manage funding channels for company credit cards, business checking, cash, and employee reimbursement."
                    : "Manage the payment methods available in transaction logs and filter panels."}
                </Text>

                <Group mb="md">
                  <TextInput
                    id="new-payment-method-input"
                    size="xs"
                    placeholder={isBusinessMode ? "e.g. Chase Business, Amex Corporate, Petty Cash" : "e.g. Apple Pay, Chase Sapphire"}
                    style={{ flex: 1, maxWidth: 300 }}
                  />
                  <Button
                    size="xs"
                    color="teal"
                    onClick={() => {
                      const input = document.getElementById('new-payment-method-input');
                      const val = input.value.trim();
                      if (isBusinessMode) {
                        const currentMethods = settings.businessPaymentMethods || DEFAULT_SETTINGS_OBJ.businessPaymentMethods;
                        if (val && !currentMethods.includes(val)) {
                          const updated = { ...settings, businessPaymentMethods: [...currentMethods, val] };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                          input.value = '';
                        }
                      } else {
                        const currentMethods = settings.paymentMethods || DEFAULT_SETTINGS_OBJ.paymentMethods;
                        if (val && !currentMethods.includes(val)) {
                          const updated = { ...settings, paymentMethods: [...currentMethods, val] };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                          input.value = '';
                        }
                      }
                    }}
                  >
                    ADD METHOD
                  </Button>
                </Group>

                <Group gap="xs" wrap="wrap">
                  {(isBusinessMode 
                    ? (settings.businessPaymentMethods || DEFAULT_SETTINGS_OBJ.businessPaymentMethods)
                    : (settings.paymentMethods || DEFAULT_SETTINGS_OBJ.paymentMethods)
                  ).map(m => (
                    <Badge key={m} variant="outline" color="gray" size="md" rightSection={
                      <ActionIcon 
                        variant="transparent" 
                        size="xs" 
                        color="red"
                        onClick={() => {
                          if (isBusinessMode) {
                            const currentMethods = settings.businessPaymentMethods || DEFAULT_SETTINGS_OBJ.businessPaymentMethods;
                            const updated = { ...settings, businessPaymentMethods: currentMethods.filter(x => x !== m) };
                            setSettings(updated);
                            syncSettingsToCloud(updated);
                          } else {
                            const currentMethods = settings.paymentMethods || DEFAULT_SETTINGS_OBJ.paymentMethods;
                            const updated = { ...settings, paymentMethods: currentMethods.filter(x => x !== m) };
                            setSettings(updated);
                            syncSettingsToCloud(updated);
                          }
                        }}
                      >
                        <IconX size="0.75rem" />
                      </ActionIcon>
                    }>
                      {m}
                    </Badge>
                  ))}
                </Group>
              </Paper>

              {/* Spending Categories Manager */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group gap="xs" mb="xs">
                  <ThemeIcon variant="light" color="orange" size="sm">
                    <IconTarget size="1rem" />
                  </ThemeIcon>
                  <Title order={4}>{isBusinessMode ? 'Business Ledger Categories' : 'Personal Spending Categories'}</Title>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  {isBusinessMode
                    ? "Manage categories used in your Business ledger for COGS, operating expenses, sales, and department budgets."
                    : "Manage custom categories available for transaction logging, budget goals, and necessity ratings."}
                </Text>

                <Group mb="md">
                  <TextInput
                    id="new-category-input"
                    size="xs"
                    placeholder={isBusinessMode ? "e.g. Packaging, PCB Prototyping, Freight" : "e.g. Coffee & Snacks, Pet Care"}
                    style={{ flex: 1, maxWidth: 300 }}
                  />
                  <Button
                    size="xs"
                    color="orange"
                    onClick={() => {
                      const input = document.getElementById('new-category-input');
                      const val = input.value.trim();
                      if (isBusinessMode) {
                        const currentCats = settings.businessCategories || DEFAULT_BUSINESS_CATEGORIES;
                        if (val && !currentCats.includes(val)) {
                          const updated = { ...settings, businessCategories: [...currentCats, val] };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                          input.value = '';
                        }
                      } else {
                        const currentCats = settings.customCategories || Object.keys(CATEGORY_COLORS);
                        if (val && !currentCats.includes(val)) {
                          const updated = { ...settings, customCategories: [...currentCats, val] };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                          input.value = '';
                        }
                      }
                    }}
                  >
                    ADD CATEGORY
                  </Button>
                </Group>

                <Group gap="xs" wrap="wrap">
                  {(isBusinessMode
                    ? (settings.businessCategories || DEFAULT_BUSINESS_CATEGORIES)
                    : (settings.customCategories || Object.keys(CATEGORY_COLORS))
                  ).map(c => (
                    <Badge 
                      key={c} 
                      variant="outline" 
                      color="gray" 
                      size="md" 
                      leftSection={
                        <Box style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getCategoryColor(c), marginRight: 4 }} />
                      }
                      rightSection={
                        <ActionIcon 
                          variant="transparent" 
                          size="xs" 
                          color="red"
                          onClick={() => {
                            if (isBusinessMode) {
                              const currentCats = settings.businessCategories || DEFAULT_BUSINESS_CATEGORIES;
                              const updated = { ...settings, businessCategories: currentCats.filter(x => x !== c) };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                            } else {
                              const currentCats = settings.customCategories || Object.keys(CATEGORY_COLORS);
                              const updated = { ...settings, customCategories: currentCats.filter(x => x !== c) };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                            }
                          }}
                        >
                          <IconX size="0.75rem" />
                        </ActionIcon>
                      }
                    >
                      {c}
                    </Badge>
                  ))}
                </Group>
              </Paper>

              {/* Income & Math Settings */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="xs">{isBusinessMode ? "Revenue Baseline & Targets" : "Income & Baseline Settings"}</Title>
                <Grid>
                  <Grid.Col span={{ base: 12, md: isBusinessMode ? 12 : 6 }}>
                    <NumberInput
                      label={isBusinessMode ? "Monthly Revenue Baseline Target" : "Manual Monthly Income Baseline Target"}
                      prefix="$"
                      value={settings.manualIncome}
                      onChange={val => {
                        const updated = { ...settings, manualIncome: String(val || 0) };
                        setSettings(updated);
                        syncSettingsToCloud(updated);
                      }}
                    />
                    <Text size="xs" c="dimmed" mt={4}>
                      {isBusinessMode 
                        ? "Used as an expected monthly revenue target for cashflow pacing and average projections."
                        : "Used for baseline cashflow analysis when no explicit income transactions are entered."}
                    </Text>
                  </Grid.Col>
                  {!isBusinessMode && (
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Checkbox
                        mt="xl"
                        label="Enable Charitable Giving / Tithing Inference Mode"
                        checked={settings.tithingEnabled}
                        onChange={e => {
                          const updated = { ...settings, tithingEnabled: e.currentTarget.checked };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                        }}
                      />
                      <Text size="xs" c="dimmed" mt={4}>
                        Infers gross and take-home income mathematically based on a 10% tithing or giving principle.
                      </Text>
                    </Grid.Col>
                  )}
                </Grid>
              </Paper>

              {/* Sample Data & Database Management */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="xs">Data Management & Full Backups</Title>
                <Text size="xs" c="dimmed" mb="md">
                  Export or restore your complete budget, including all custom household members, card names, custom categories, budget goals, subscriptions, assets, and transactions.
                </Text>
                
                <Paper p="sm" mb="md" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                  <Text fw={700} size="xs" c="teal.4" mb={4}>COMPLETE BACKUP &amp; RESTORE (DATA + CONFIGS)</Text>
                  <Text size="xs" c="dimmed" mb="sm">
                    Downloads a single JSON file with all your personalized settings and transaction records. Perfect for moving your data between devices or keeping safe offline snapshots.
                  </Text>
                  <Group wrap="wrap" gap="xs">
                    <Button 
                      variant="filled" 
                      color="teal" 
                      size="sm" 
                      leftSection={<IconDownload size="1rem" />}
                      onClick={handleExportJSON}
                    >
                      EXPORT ALL DATA &amp; SETTINGS (.JSON)
                    </Button>
                    <Button 
                      variant="outline" 
                      color="cyan" 
                      size="sm" 
                      leftSection={<IconUpload size="1rem" />}
                      onClick={() => document.getElementById('settings-json-import').click()}
                    >
                      RESTORE ALL DATA &amp; SETTINGS (.JSON)
                    </Button>
                    <input
                      type="file"
                      id="settings-json-import"
                      style={{ display: 'none' }}
                      accept=".json"
                      onChange={handleImportJSON}
                    />
                  </Group>
                </Paper>

                <Group wrap="wrap">
                  <Button 
                    color="teal" 
                    size="sm" 
                    variant="light"
                    leftSection={<IconDatabase size="1rem" />}
                    onClick={handleSeedDemoData}
                  >
                    LOAD DEMO DATA
                  </Button>
                  <Button 
                    variant="subtle" 
                    color="gray" 
                    size="sm" 
                    leftSection={<IconDownload size="1rem" />}
                    onClick={handleExportCSV}
                  >
                    EXPORT CSV
                  </Button>
                  <Button 
                    variant="subtle" 
                    color="gray" 
                    size="sm" 
                    leftSection={<IconUpload size="1rem" />}
                    onClick={() => document.getElementById('settings-csv-import').click()}
                  >
                    IMPORT CSV
                  </Button>
                  <input
                    type="file"
                    id="settings-csv-import"
                    style={{ display: 'none' }}
                    accept=".csv"
                    onChange={handleImportCSV}
                  />
                  <Button 
                    variant="subtle" 
                    color="red" 
                    size="sm" 
                    leftSection={<IconTrash size="1rem" />}
                    onClick={handleResetData}
                  >
                    CLEAR ALL DATA
                  </Button>
                </Group>
              </Paper>

              {/* Comprehensive Financial Calculation & Math Guide */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="xs">
                  <Title order={4} style={{ color: ACCENT_COLOR }}>Financial Calculation & Math Guide</Title>
                  <Badge color="teal" variant="light">Documentation</Badge>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  Transparent breakdown of how BudgetStar calculates pacing, monthly averages, and budget limits.
                </Text>

                <Stack gap="md">
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Text fw={700} size="xs" c="teal.4">1. Variable Spending Baseline (B)</Text>
                    <Code block mt={4} style={{ backgroundColor: '#09090B', color: '#A7F3D0', fontSize: '0.75rem' }}>
                      {`Baseline = (Month₁ + Month₂ + Month₃ Variable Spend) / 3\n* Excludes fixed Living/Utilities bills to prevent lump-sum pacing spikes`}
                    </Code>
                    <Text size="xs" c="dimmed" mt={4}>
                      Historical average discretionary spend across past 3 complete calendar months.
                    </Text>
                  </Paper>

                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Text fw={700} size="xs" c="teal.4">2. Daily Pace Limit & Target</Text>
                    <Code block mt={4} style={{ backgroundColor: '#09090B', color: '#A7F3D0', fontSize: '0.75rem' }}>
                      {`Daily Budget Target = Baseline / Total Days in Month\nRemaining Daily Limit = max(0, Baseline - Month-to-Date Variable Spend) / Remaining Days`}
                    </Code>
                    <Text size="xs" c="dimmed" mt={4}>
                      Provides an actionable daily spending ceiling for the remainder of the calendar month.
                    </Text>
                  </Paper>

                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Text fw={700} size="xs" c="teal.4">3. Battery Budget Goals</Text>
                    <Code block mt={4} style={{ backgroundColor: '#09090B', color: '#A7F3D0', fontSize: '0.75rem' }}>
                      {`Battery % = max(0, 100 - (Current Spend / Budget Target) * 100)`}
                    </Code>
                    <Text size="xs" c="dimmed" mt={4}>
                      Starts at 100% on the 1st of the month and shifts color (Green → Lime → Yellow → Orange → Red) as funds deplete.
                    </Text>
                  </Paper>

                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Text fw={700} size="xs" c="teal.4">4. Trailing Periods vs. Completed Months</Text>
                    <Code block mt={4} style={{ backgroundColor: '#09090B', color: '#A7F3D0', fontSize: '0.75rem' }}>
                      {`Trailing Periods (incl. current month): Start = N months ago (1st of month), End = End of Current Month
Completed Periods: Start = N months ago (1st of month), End = End of Previous Calendar Month`}
                    </Code>
                    <Text size="xs" c="dimmed" mt={4}>
                      Distinguishes in-progress partial months from completed 30/31-day calendar months to guarantee reliable historical baselines.
                    </Text>
                  </Paper>
                </Stack>
              </Paper>
            </Stack>
          )}

          {/* VIEW: ABOUT & CHANGELOG */}
          {view === 'info' && (
            <Stack gap="xl">
              <Paper p="xl" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap">
                  <div>
                    <Title order={3} style={{ color: ACCENT_COLOR, letterSpacing: '-0.5px' }}>About &amp; Changelog</Title>
                    <Text size="sm" c="dimmed">Minimalist, distraction-free personal and business finance tracker.</Text>
                  </div>
                  <Group gap="xs">
                    <Badge color={settings.accentColor || "teal"} size="lg" variant="light">
                      {isBetaActive ? `v${BETA_VERSION} Beta` : `v${STABLE_VERSION} Open Source`}
                    </Badge>
                    <Button
                      component="a"
                      href="https://github.com/elricclark1/BudgetStar"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      color="gray"
                      size="xs"
                      leftSection={<IconBrandGithub size="1rem" />}
                    >
                      VIEW ON GITHUB
                    </Button>
                  </Group>
                </Group>

                <Text size="sm" mb="lg" style={{ lineHeight: 1.7 }}>
                  BudgetStar is an independent digital workshop application built by Elric. Designed for self-hosters, solo builders, and families who value distraction-free utility, high legibility, and full ownership of their data.
                </Text>

                <Divider my="md" color="var(--app-border-subtle)" />

                <Title order={4} mb="xs">Operational Transparency</Title>
                <Text size="xs" c="dimmed" mb="xl" style={{ lineHeight: 1.6 }}>
                  BudgetStar is vibe-coded with AI assistance, thoroughly human-tested, and self-hosted on real bare-metal hardware. AI automation enables solo builders to craft durable, high-quality, completely free tools without ads, venture capital, or paywalls.
                </Text>

                <Title order={4} mb="xs">Version History &amp; Changelog</Title>
                <Stack gap="xs">
                  {isBetaActive && (
                    <>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.2b</Text>
                          <Text size="xs" c="teal.4" fw={700}>Current Beta</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Merged Department Budgets and Budget Pools into a single unified &ldquo;Department Budget Pools&rdquo; tab, removing duplicate goal sections from the Business dashboard. Switched Budget Pools to calculate available budgets directly from your live cash balance (e.g. 20% of $300 cash = $60 available budget for Operations &amp; Tools), ensuring pools always match liquid cash on hand. Added Available Funds metric to the main Business Dashboard (calculating net cash balance minus automated savings set-asides) with instant navigation to Reserves &amp; Savings, plus an inline cash partition formula banner. Standardized revenue logging so incoming income automatically designates Department / Budget Pool as N/A (Auto-Allocated Across Pools) to partition across all pools according to target percentages, while business expenses allow selecting and deducting from a specific budget pool. Built dedicated Budget Pools view with live pie chart breakdown and interactive income/cash simulation, re-added dedicated Business Reserves dashboard, replaced owner draws with employee payouts (&ldquo;Pay Employee&rdquo;) with staff selector, added toggleable SKU codes in Settings, and refined employee reimbursement expense reconciliation.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.1b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2}>
                          Scoped the Personal vs. Business workspace onboarding selector exclusively to authenticated Clerk accounts, and added settings array sanitization for legacy cloud accounts.
                        </Text>
                      </Paper>
                    </>
                  )}
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.3.0</Text>
                      <Text size="xs" c={!isBetaActive ? "teal.4" : "dimmed"} fw={!isBetaActive ? 700 : 400}>
                        {!isBetaActive ? "Current Release" : "November 2026"}
                      </Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Added Business &amp; Inventory Mode with strict ledger isolation (Personal vs. Business), Products &amp; SKU inventory management with automated stock adjustment hooks on sales and restocks, rich counterparty transaction fields (To/From, Customer, Invoice Ref, Department), and Department Budget allocation pacing.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.2.4</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Added clickable version indicator under header branding that links directly to the changelog, website Theme &amp; Appearance settings panel with 6 curated Serpilas themes (Matte Charcoal, Deep Obsidian, Matte Graphite, Light Paper, Warm Amber, Muted Sage) and 7 accent styles, and bare-metal account synchronization for user interface preferences.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.2.3</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Layout refactor: removed redundant BudgetStar brand card from the sidebar navigation, establishing the top header as the singular anchor and cleanly aligning primary navigation items.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.2.2</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Automated startup schema migration for multi-tenant <code>user_id</code> columns across goals, transactions, savings, and assets to eliminate SQLite operational errors on existing databases.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.2.1</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Simplified default experience with toggleable modules in Settings: Assets &amp; Net Worth and Multiple Users are now disabled by default. Consolidated category "Giving" to "Gifts" and reset default baseline cashflow income to $0.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.1.0</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Clerk hybrid authentication and multi-device cloud synchronization. Added transparent hardware disclosure modal, 1 GB storage quota enforcement, and live quota meter.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.0.0</Text>
                      <Text size="xs" c="dimmed">September 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Complete generic open-source overhaul. Dynamic household profiles, custom payment methods, multi-category battery goals, real-time search, cashflow analysis, and one-click demo data.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v1.5</Text>
                      <Text size="xs" c="dimmed">September 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Added multi-category goals, category necessity matrix, battery color progression, and charge date tracking.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v1.4</Text>
                      <Text size="xs" c="dimmed">August 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2}>
                      Variable spending isolation from fixed living bills, keyword search in purchase log, and mobile drawer filtering.
                    </Text>
                  </Paper>
                </Stack>
              </Paper>
            </Stack>
          )}

        </Container>
      </AppShell.Main>
    </AppShell>
    </>
  );
}