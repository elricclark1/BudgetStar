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
  PasswordInput,
  Autocomplete,
  NumberInput,
  Select,
  MultiSelect,
  Combobox,
  InputBase,
  CloseButton,
  useCombobox,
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
  Switch,
  Tooltip as MantineTooltip,
  useMantineColorScheme
} from '@mantine/core'
import { DateInput } from '@mantine/dates'
import { useDisclosure, useDebouncedValue, useMediaQuery } from '@mantine/hooks'
import { 
  IconPlus, 
  IconDashboard, 
  IconList, 
  IconSettings, 
  IconDatabase, 
  IconCloud, 
  IconCloudUpload,
  IconFolder,
  IconFile,
  IconPhoto,
  IconPaperclip,
  IconExternalLink,
  IconChevronDown, 
  IconChevronUp, 
  IconChevronLeft,
  IconChevronRight,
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
  IconArrowsSort,
  IconArrowsSplit,
  IconBuildingStore,
  IconChartPie,
  IconBox,
  IconTool,
  IconTag,
  IconEye,
  IconEyeOff,
  IconHeart
} from '@tabler/icons-react'
import axios from 'axios'
import { useAuth, useUser, SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react'
import dayjs from 'dayjs'
import 'dayjs/locale/en'
import isBetween from 'dayjs/plugin/isBetween'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import advancedFormat from 'dayjs/plugin/advancedFormat'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LabelList, ReferenceLine } from 'recharts'

dayjs.extend(isBetween)
dayjs.extend(customParseFormat)
dayjs.extend(advancedFormat)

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
  'Tithing': '#6366F1',        // Indigo
  'Giving': '#84CC16',         // Legacy Giving mapped to Gifts
  'Other': '#6B7280'           // Neutral Gray
};

const getCategoryColor = (cat) => {
  if (!cat) return '#6B7280';
  if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
  const c = cat.toLowerCase();
  if (c.includes('tithing')) return '#6366F1';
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

const parseLocalDate = (val) => {
  if (!val) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return new Date(val.getFullYear(), val.getMonth(), val.getDate(), 12, 0, 0);
  }
  const s = String(val).trim();
  if (!s) return null;
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 12, 0, 0);
  }
  const cleanStr = s.replace(/\b(\d{1,2})(st|nd|rd|th)\b/gi, '$1');
  for (const fmt of ['MMMM D, YYYY', 'MMM D, YYYY', 'MMM D YYYY', 'MMMM D YYYY', 'MM/DD/YYYY', 'M/D/YYYY', 'YYYY/MM/DD']) {
    const parsed = dayjs(cleanStr, fmt, true);
    if (parsed.isValid()) {
      return new Date(parsed.year(), parsed.month(), parsed.date(), 12, 0, 0);
    }
  }
  const fallback = dayjs(cleanStr);
  return fallback.isValid()
    ? new Date(fallback.year(), fallback.month(), fallback.date(), 12, 0, 0)
    : null;
};

const formatLocalDate = (val) => {
  const d = parseLocalDate(val) || new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (val) => {
  if (!val) return '—';
  const d = parseLocalDate(val);
  if (!d) return String(val);
  return dayjs(d).format('MMM Do YYYY');
};

const WEEKDAY_TOKENS = [
  { names: ['sunday', 'sun'], day: 0, label: 'Sunday' },
  { names: ['monday', 'mon'], day: 1, label: 'Monday' },
  { names: ['tuesday', 'tue', 'tues'], day: 2, label: 'Tuesday' },
  { names: ['wednesday', 'wed'], day: 3, label: 'Wednesday' },
  { names: ['thursday', 'thu', 'thur', 'thurs'], day: 4, label: 'Thursday' },
  { names: ['friday', 'fri'], day: 5, label: 'Friday' },
  { names: ['saturday', 'sat'], day: 6, label: 'Saturday' },
];

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const parseRecurringSchedule = (dayStr, period = 'month', anchorDateStr = null) => {
  const cleanPeriod = (period || 'month').toLowerCase().trim();
  const clean = String(dayStr || '').trim().toLowerCase();
  const anchor = parseLocalDate(anchorDateStr) || parseLocalDate(new Date()) || new Date();

  if (cleanPeriod === 'week') {
    for (const w of WEEKDAY_TOKENS) {
      if (w.names.some(n => clean === n || clean.startsWith(n + ' ') || clean.includes('every ' + n))) {
        return { type: 'weekday', value: w.day, label: `Weekly · ${w.label}` };
      }
    }
    if (!clean) {
      const wd = WEEKDAY_TOKENS.find(w => w.day === anchor.getDay());
      return { type: 'weekday', value: anchor.getDay(), label: `Weekly · ${wd ? wd.label : 'Weekly'}` };
    }
    return null;
  }

  if (cleanPeriod === 'year') {
    for (const fmt of ['MMMM D', 'MMM D', 'MMMM D, YYYY', 'MMM D, YYYY', 'YYYY-MM-DD', 'MM/DD', 'M/D', 'MM-DD', 'M-D']) {
      const d = dayjs(String(dayStr || '').trim(), fmt, true);
      if (d.isValid()) {
        return {
          type: 'year_day',
          month: d.month(),
          day: d.date(),
          label: `Yearly · ${MONTH_SHORT_NAMES[d.month()]} ${d.date()}`
        };
      }
    }
    const numMatch = clean.match(/\b([1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\b/);
    if (numMatch) {
      const dom = parseInt(numMatch[1], 10);
      return {
        type: 'year_day',
        month: anchor.getMonth(),
        day: dom,
        label: `Yearly · ${MONTH_SHORT_NAMES[anchor.getMonth()]} ${dom}`
      };
    }
    return {
      type: 'year_day',
      month: anchor.getMonth(),
      day: anchor.getDate(),
      label: `Yearly · ${MONTH_SHORT_NAMES[anchor.getMonth()]} ${anchor.getDate()}`
    };
  }

  if (!clean) return null;
  if (clean.includes('last') || clean === 'eom' || clean.includes('end of month')) {
    return { type: 'last_day', label: 'Monthly · Last day' };
  }
  for (const w of WEEKDAY_TOKENS) {
    if (w.names.some(n => clean === n || clean.startsWith(n + ' ') || clean.includes('every ' + n))) {
      return { type: 'weekday', value: w.day, label: `Weekly · ${w.label}` };
    }
  }
  const numMatch = clean.match(/\b([1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\b/);
  if (numMatch) {
    const dom = parseInt(numMatch[1], 10);
    if (dom >= 1 && dom <= 31) {
      return { type: 'month_day', value: dom, label: `Monthly · Day ${dom}` };
    }
  }
  return null;
};

const doesDateMatchRecurring = (dateObj, schedule) => {
  if (!dateObj || !schedule) return false;
  if (schedule.type === 'weekday') {
    return dateObj.getDay() === schedule.value;
  }
  const lastDayOfMonth = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
  if (schedule.type === 'last_day') {
    return dateObj.getDate() === lastDayOfMonth;
  }
  if (schedule.type === 'month_day') {
    return dateObj.getDate() === Math.min(schedule.value, lastDayOfMonth);
  }
  if (schedule.type === 'year_day') {
    return dateObj.getMonth() === schedule.month && dateObj.getDate() === Math.min(schedule.day, lastDayOfMonth);
  }
  return false;
};

const getNextRecurringDateStr = (rec) => {
  const sched = parseRecurringSchedule(rec?.day, rec?.period, rec?.auto_log_start);
  if (!sched) return null;
  const base = parseLocalDate(new Date()) || new Date();
  const lastLogged = rec?.last_logged_date || '';
  const maxOffset = sched.type === 'year_day' ? 370 : 35;
  for (let offset = 0; offset <= maxOffset; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 12, 0, 0);
    const ds = formatLocalDate(d);
    if (ds <= lastLogged) continue;
    if (doesDateMatchRecurring(d, sched)) return ds;
  }
  return null;
};

const DEFAULT_CATEGORY_NECESSITY_RATINGS = {
  Tithing: 5,
  Rent: 5,
  Fun: 3,
  'Eat out': 3
};

const getDefaultNecessityForCategory = (categoryName, customMap = null) => {
  const clean = String(categoryName || '').trim();
  const lower = clean.toLowerCase();
  if (customMap && typeof customMap === 'object') {
    if (customMap[clean] !== undefined) {
      const n = parseInt(customMap[clean], 10);
      if (n >= 1 && n <= 5) return n;
    }
    const matchedKey = Object.keys(customMap).find(k => k.toLowerCase() === lower);
    if (matchedKey) {
      const n = parseInt(customMap[matchedKey], 10);
      if (n >= 1 && n <= 5) return n;
    }
  }
  if (lower === 'tithing' || lower === 'rent') return 5;
  if (lower === 'fun' || lower === 'eat out') return 3;
  return 4;
};

const STABLE_VERSION = '2.6.0';
const BETA_VERSION = '2.6.0';
const APP_VERSION = STABLE_VERSION;

// Allowlist of Clerk account emails that have access to the Beta channel (v2.4.3b)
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

const DEFAULT_BUSINESS_CATEGORIES = [];

const DEFAULT_BUSINESS_DASHBOARD_CARDS = [
  'revenue',
  'expenses',
  'net_cash',
  'available_funds',
  'miles',
  'inventory_value'
];

const ALL_BUSINESS_DASHBOARD_CARD_OPTIONS = [
  { id: 'revenue', label: 'Gross Revenue', desc: 'Total sales revenue & sales count' },
  { id: 'expenses', label: 'Total Expenses', desc: 'COGS, operating costs & owed reimbursements' },
  { id: 'net_cash', label: 'Net Cash Balance', desc: 'Gross cash on hand (Revenue − Expenses)' },
  { id: 'available_funds', label: 'Available Funds', desc: 'Operating cash minus locked savings reserves' },
  { id: 'miles', label: 'Business Miles', desc: 'Pickup & delivery mileage (IRS deduction)' },
  { id: 'inventory_value', label: 'Inventory Value (Cost)', desc: 'Total cost valuation & units in stock' },
  { id: 'inventory_retail', label: 'Inventory Retail Value', desc: 'Projected retail value & est. profit margin' },
  { id: 'inventory_count', label: 'Inventory Stock Count', desc: 'Active products, units in stock, sold & low-stock alerts' },
  { id: 'tools_count', label: 'Workshop Tools & Equipment', desc: 'Number of tracked tools, total units & tool investment' },
  { id: 'net_profit', label: 'Net Profit & Margin', desc: 'Net profit dollars and profit margin %' },
  { id: 'reserves', label: 'Business Reserves', desc: 'Total cash held in reserve / tax pools' },
  { id: 'pending_reimb', label: 'Pending Reimbursements', desc: 'Unreimbursed out-of-pocket employee expenses' },
  { id: 'payroll', label: 'Employee Payouts', desc: 'Total wages & payouts recorded in period' }
];

const DEFAULT_PERSONAL_DASHBOARD_CARDS = [
  'total_spend',
  'spent_this_month',
  'monthly_pace',
  'avg_month',
  'daily_pace'
];

const ALL_PERSONAL_DASHBOARD_CARD_OPTIONS = [
  { id: 'total_spend', label: 'Total Spend', desc: 'Total spent for selected time period' },
  { id: 'spent_this_month', label: 'Spent This Month', desc: 'Current month-to-date spending' },
  { id: 'monthly_pace', label: 'Monthly Pace', desc: 'Comparison vs 3-month variable spending baseline' },
  { id: 'avg_month', label: 'Avg. / Month', desc: 'Monthly average for selected period' },
  { id: 'daily_pace', label: 'Daily Pace Limit', desc: 'Remaining daily spending ceiling' },
  { id: 'tx_count', label: 'Transactions Logged', desc: 'Number of transactions in selected period' },
  { id: 'recurrings_monthly', label: 'Monthly Subscriptions', desc: 'Estimated monthly recurring commitments' },
  { id: 'savings_total', label: 'Total Savings', desc: 'Combined balance across savings entries' },
  { id: 'assets_value', label: 'Total Asset Value', desc: 'Current valuation across tracked assets' }
];

const DEFAULT_DASHBOARD_SECTIONS = {
  kpi_cards: true,
  pools_or_goals: true,
  spending_chart: true,
  monthly_trend: true,
  recent_transactions: false
};

const THEME_OPTIONS = [
  {
    id: 'dark',
    name: 'Warm Dark',
    desc: 'Warm Charcoal dark surfaces with Paper Off-White text',
    colorScheme: 'dark',
    canvas: '#141413',
    surface: '#1C1C1A',
    border: '#2E2E2A',
    text: '#F2F0EA',
    dimmed: '#A3A096',
    tag: 'Default'
  },
  {
    id: 'deep-dark',
    name: 'Deep Dark',
    desc: 'Near-black matte obsidian surfaces with crisp high-contrast text',
    colorScheme: 'dark',
    canvas: '#070708',
    surface: '#0E0E10',
    border: '#1F1F24',
    text: '#F4F4F5',
    dimmed: '#9CA3AF',
    tag: 'Obsidian'
  },
  {
    id: 'slate-dark',
    name: 'Slate Dark',
    desc: 'Cool matte graphite-slate dark surfaces for late-night legibility',
    colorScheme: 'dark',
    canvas: '#0E1116',
    surface: '#161B22',
    border: '#2A313C',
    text: '#F0F4F8',
    dimmed: '#9AA5B4',
    tag: 'Cool Dark'
  },
  {
    id: 'light',
    name: 'Warm Paper',
    desc: 'High-contrast daylight paper palette with crisp dark ink',
    colorScheme: 'light',
    canvas: '#F5F3EE',
    surface: '#FFFFFF',
    border: '#DCD9D0',
    text: '#1A1A18',
    dimmed: '#57554E',
    tag: 'Light'
  }
];

const ACCENT_OPTIONS = [
  { id: 'blueprint', name: 'Blueprint Sky', color: '#7AA2C4', lightColor: '#356896', mantineColor: 'blueprint' },
  { id: 'sage', name: 'Muted Sage', color: '#84A98C', lightColor: '#3B6E47', mantineColor: 'sage' },
  { id: 'teal', name: 'Deep Teal', color: '#4FD1C5', lightColor: '#0F766E', mantineColor: 'teal' },
  { id: 'violet', name: 'Soft Violet', color: '#A896C8', lightColor: '#634D8E', mantineColor: 'violet' },
  { id: 'gold', name: 'Warm Gold', color: '#C9A86A', lightColor: '#8B6929', mantineColor: 'gold' },
  { id: 'amber', name: 'Burnt Ochre', color: '#D99B52', lightColor: '#9A5B13', mantineColor: 'amber' },
  { id: 'coral', name: 'Muted Coral', color: '#E07A68', lightColor: '#B84330', mantineColor: 'coral' },
  { id: 'rose', name: 'Dusty Rose', color: '#C985A2', lightColor: '#8F3F65', mantineColor: 'rose' },
  { id: 'mono', name: 'Monochrome', color: '#E5E2DC', lightColor: '#1A1A18', mantineColor: 'mono' },
];

const ACCENT_COLOR = "#7AA2C4"; // Blueprint Sky default

const normalizeThemeMode = (val) => {
  if (val === 'light' || val === 'paper') return 'light';
  if (val === 'deep-dark' || val === 'obsidian') return 'deep-dark';
  if (val === 'slate-dark') return 'slate-dark';
  return 'dark';
};

const normalizeAccentId = (val) => {
  if (val === 'blueprint' || val === 'cyan') return 'blueprint';
  if (val === 'sage') return 'sage';
  if (val === 'teal' || val === 'emerald') return 'teal';
  if (val === 'violet' || val === 'indigo') return 'violet';
  if (val === 'gold') return 'gold';
  if (val === 'amber' || val === 'orange') return 'amber';
  if (val === 'coral' || val === 'red' || val === 'rust') return 'coral';
  if (val === 'rose' || val === 'pink') return 'rose';
  if (val === 'mono' || val === 'monochrome') return 'mono';
  return 'blueprint';
};

const readSerpilasThemeCookie = () => {
  try {
    const match = document.cookie.match(/(?:^|;\s*)serpilas_theme=([^;]+)/);
    const localSurface = localStorage.getItem('serpilas_theme_mode');
    const localAccent = localStorage.getItem('serpilas_theme_accent');
    if (match && match[1]) {
      const parsed = JSON.parse(decodeURIComponent(match[1]));
      if (parsed && typeof parsed === 'object') {
        const cookieLight = parsed.mode === 'light';
        const resolvedMode = cookieLight
          ? 'light'
          : (localSurface === 'deep-dark' || localSurface === 'slate-dark' ? localSurface : 'dark');
        const resolvedAccent = ACCENT_OPTIONS.some(a => a.id === localAccent)
          ? localAccent
          : (ACCENT_OPTIONS.some(a => a.id === parsed.accent) ? parsed.accent : 'blueprint');
        return { mode: resolvedMode, accent: resolvedAccent };
      }
    }
    if (localSurface || localAccent) {
      return {
        mode: normalizeThemeMode(localSurface),
        accent: ACCENT_OPTIONS.some(a => a.id === localAccent) ? localAccent : 'blueprint'
      };
    }
  } catch (e) {}
  return null;
};

const writeSerpilasThemeCookie = (mode, accent) => {
  const normMode = normalizeThemeMode(mode);
  const safePolarity = normMode === 'light' ? 'light' : 'dark';
  const safeAccent = ACCENT_OPTIONS.some(a => a.id === accent) ? accent : 'blueprint';
  try {
    localStorage.setItem('serpilas_theme_mode', normMode);
    localStorage.setItem('serpilas_theme_accent', safeAccent);
  } catch (e) {}
  const cookieAccent = ['blueprint', 'sage', 'violet', 'gold', 'mono'].includes(safeAccent) ? safeAccent : 'blueprint';
  const payload = encodeURIComponent(JSON.stringify({ mode: safePolarity, accent: cookieAccent }));
  const isSerpilasDomain = window.location.hostname === 'serpilas.com' || window.location.hostname.endsWith('.serpilas.com');
  const parts = [
    `serpilas_theme=${payload}`,
    'Path=/',
    'Max-Age=31536000',
    'SameSite=Lax'
  ];
  if (isSerpilasDomain) parts.push('Domain=.serpilas.com');
  if (window.location.protocol === 'https:') parts.push('Secure');
  document.cookie = parts.join('; ');
};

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

const CustomMonthlyTooltip = ({ active, payload, label, isBusinessMode = false }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const displayLabel = data.label || label;
    const net = data.NetIncome ?? data.GrossIncome ?? 0;
    const spend = data.TotalSpending || 0;
    const savings = data.Savings ?? (net - spend);
    const spendingRatio = net > 0 ? (spend / net) * 100 : 0;

    return (
      <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border-strong)' }}>
        <Text size="xs" fw={700} c="dimmed" mb={4}>{displayLabel}</Text>
        <Stack gap={2}>
          <Group justify="space-between" gap="lg">
            <Text size="xs" c="green.4">{isBusinessMode ? 'Revenue:' : 'Net Income:'}</Text>
            <Text size="xs" fw={600} c="green.4">${net.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          </Group>
          <Group justify="space-between" gap="lg">
            <Text size="xs" c="red.4">{isBusinessMode ? 'Total Spend & COGS:' : 'Total Spending:'}</Text>
            <Text size="xs" fw={600} c="red.4">${spend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          </Group>
          <Group justify="space-between" gap="lg">
            <Text size="xs" c={savings >= 0 ? 'teal.4' : 'red.4'}>{isBusinessMode ? 'Net Cashflow:' : 'Net Savings:'}</Text>
            <Text size="xs" fw={600} c={savings >= 0 ? 'teal.4' : 'red.4'}>
              {savings < 0 ? '-' : ''}${Math.abs(savings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </Group>
          <Divider my={4} color="var(--app-border)" />
          <Group justify="space-between" gap="lg">
            <Text size="xs" fw={700}>{isBusinessMode ? 'Spend / Revenue Ratio:' : 'Spend / Income Ratio:'}</Text>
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

const normalizeListingChannelLabel = (raw) => {
  const v = String(raw || '').trim();
  const lower = v.toLowerCase();
  if (!v || lower === 'inventory' || lower === 'unlisted' || lower === 'in inventory' || lower === 'in inventory (unlisted)') {
    return 'Inventory';
  }
  if (lower === 'facebook' || lower === 'facebook marketplace') {
    return 'Facebook Marketplace';
  }
  if (lower === 'ebay') {
    return 'eBay';
  }
  if (lower === 'craigslist') {
    return 'Craigslist';
  }
  return v;
};

const getListingChannelBadgeColor = (raw) => {
  const norm = normalizeListingChannelLabel(raw);
  const lower = norm.toLowerCase();
  if (lower === 'inventory') return 'gray';
  if (lower.includes('facebook')) return 'blue';
  if (lower.includes('ebay')) return 'grape';
  if (lower.includes('craigslist')) return 'orange';
  return 'teal';
};

const formatListingChannelDisplay = (raw) => {
  const norm = normalizeListingChannelLabel(raw);
  return norm === 'Inventory' ? 'In Inventory (Unlisted)' : norm;
};

function CreatableDropdown({
  label,
  description,
  placeholder,
  value,
  options = [],
  onChange,
  onAddOption,
  size = 'sm',
  clearable = true,
  addPlaceholder = 'Type to search or + to add...'
}) {
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      setSearch(value || '');
    },
    onDropdownOpen: () => {
      combobox.updateSelectedOptionIndex('active');
    }
  });

  const [search, setSearch] = useState(value || '');

  useEffect(() => {
    setSearch(value || '');
  }, [value]);

  const mergedOptions = useMemo(() => {
    const seen = new Set();
    const out = [];
    const pushUnique = (raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    };
    (options || []).forEach(pushUnique);
    if (value) pushUnique(value);
    return out;
  }, [options, value]);

  const trimmed = search.trim();
  const exactOptionMatch = mergedOptions.some(item => item.toLowerCase() === trimmed.toLowerCase());
  const filteredOptions = exactOptionMatch || !trimmed
    ? mergedOptions
    : mergedOptions.filter(item => item.toLowerCase().includes(trimmed.toLowerCase()));

  const commitValue = (val) => {
    const clean = (val || '').trim();
    if (!clean) return;
    const existing = mergedOptions.find(item => item.toLowerCase() === clean.toLowerCase());
    const finalVal = existing || clean;
    if (!existing && onAddOption) {
      onAddOption(finalVal);
    }
    if (onChange) onChange(finalVal);
    setSearch(finalVal);
    combobox.closeDropdown();
  };

  return (
    <Combobox
      store={combobox}
      withinPortal
      offset={6}
      transitionProps={{ transition: 'pop', duration: 120 }}
      onOptionSubmit={(val) => {
        if (val === '$create') {
          commitValue(trimmed);
        } else {
          if (onChange) onChange(val);
          setSearch(val);
          combobox.closeDropdown();
        }
      }}
    >
      <Combobox.Target>
        <InputBase
          size={size}
          radius="md"
          label={label}
          description={description}
          placeholder={placeholder || addPlaceholder}
          value={search}
          onChange={(e) => {
            combobox.openDropdown();
            combobox.updateSelectedOptionIndex();
            setSearch(e.currentTarget.value);
          }}
          onClick={() => combobox.openDropdown()}
          onFocus={() => combobox.openDropdown()}
          onBlur={() => {
            combobox.closeDropdown();
            setSearch(value || '');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && trimmed && !exactOptionMatch) {
              e.preventDefault();
              commitValue(trimmed);
            } else if (e.key === 'Escape') {
              combobox.closeDropdown();
              setSearch(value || '');
            }
          }}
          rightSection={
            trimmed && !exactOptionMatch ? (
              <ActionIcon
                size="xs"
                variant="filled"
                color="teal"
                title={`Add "${trimmed}"`}
                aria-label={`Add ${trimmed}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitValue(trimmed)}
              >
                <IconPlus size="0.8rem" />
              </ActionIcon>
            ) : (value && clearable) ? (
              <CloseButton
                size="xs"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearch('');
                  if (onChange) onChange('');
                }}
                aria-label={`Clear ${label || 'value'}`}
              />
            ) : mergedOptions.length === 0 ? (
              <IconPlus size="0.85rem" style={{ opacity: 0.7 }} />
            ) : (
              <Combobox.Chevron />
            )
          }
          rightSectionPointerEvents={((value && clearable) || (trimmed && !exactOptionMatch)) ? 'all' : 'none'}
        />
      </Combobox.Target>

      <Combobox.Dropdown>
        <Combobox.Options mah={240} style={{ overflowY: 'auto' }}>
          {filteredOptions.map((item) => {
            const isSelected = value && String(value).toLowerCase() === item.toLowerCase();
            return (
              <Combobox.Option value={item} key={item} active={isSelected}>
                <Group justify="space-between" gap="xs" wrap="nowrap">
                  <Text size={size === 'xs' ? 'xs' : 'sm'} truncate>{item}</Text>
                  {isSelected && <IconCheck size="0.85rem" style={{ flexShrink: 0, color: 'var(--app-accent)' }} />}
                </Group>
              </Combobox.Option>
            );
          })}
          {!exactOptionMatch && trimmed.length > 0 && (
            <Combobox.Option value="$create">
              <Group gap={6} wrap="nowrap">
                <IconPlus size="0.85rem" style={{ color: 'var(--app-accent)', flexShrink: 0 }} />
                <Text size={size === 'xs' ? 'xs' : 'sm'} fw={600} style={{ color: 'var(--app-accent)' }} truncate>
                  Add &ldquo;{trimmed}&rdquo;
                </Text>
              </Group>
            </Combobox.Option>
          )}
          {filteredOptions.length === 0 && trimmed.length === 0 && (
            <Combobox.Empty>
              <Group gap={5} justify="center" wrap="nowrap">
                <IconPlus size="0.78rem" />
                <span>Type and press Enter or + to add</span>
              </Group>
            </Combobox.Empty>
          )}
        </Combobox.Options>
        {filteredOptions.length > 0 && (!trimmed || exactOptionMatch) && (
          <Box
            px="xs"
            py={5}
            style={{
              borderTop: '1px solid var(--app-border-subtle)',
              fontSize: '0.7rem',
              color: 'var(--app-text-dimmed)'
            }}
          >
            <Group gap={4} wrap="nowrap">
              <IconPlus size="0.72rem" style={{ flexShrink: 0 }} />
              <span>Type any new name &amp; press Enter or + to add</span>
            </Group>
          </Box>
        )}
      </Combobox.Dropdown>
    </Combobox>
  );
}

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
  // Nextcloud WebDAV integration state
  const [nextcloudConfig, setNextcloudConfig] = useState({
    configured: false,
    url: '',
    username: '',
    receipts_folder: '/BudgetStar/Receipts',
    has_token: false
  })
  const [nextcloudForm, setNextcloudForm] = useState({
    url: '',
    username: '',
    token: '',
    receipts_folder: '/BudgetStar/Receipts'
  })
  const [ncSaving, setNcSaving] = useState(false)
  const [ncTesting, setNcTesting] = useState(false)
  const [ncTestResult, setNcTestResult] = useState(null)
  const [ncBackingUp, setNcBackingUp] = useState(false)
  const [ncBackupResult, setNcBackupResult] = useState(null)
  const [ncUploading, setNcUploading] = useState(false)
  const [ncBrowserOpen, setNcBrowserOpen] = useState(false)
  const [ncBrowserMode, setNcBrowserMode] = useState('browse') // 'browse' | 'select_tx' | 'select_product' | 'select_tool'
  const [ncBrowserPath, setNcBrowserPath] = useState('/BudgetStar/Receipts')
  const [ncBrowserParent, setNcBrowserParent] = useState(null)
  const [ncBrowserItems, setNcBrowserItems] = useState([])
  const [ncBrowserLoading, setNcBrowserLoading] = useState(false)
  const [ncBrowserError, setNcBrowserError] = useState(null)
  const [ncPreviewOpen, setNcPreviewOpen] = useState(false)
  const [ncPreviewLoading, setNcPreviewLoading] = useState(false)
  const [ncPreviewError, setNcPreviewError] = useState(null)
  const [ncPreviewFile, setNcPreviewFile] = useState(null)
  const ncTxUploadInputRef = useRef(null)
  const ncBrowserUploadInputRef = useRef(null)
  const ncProductUploadInputRef = useRef(null)
  const ncToolUploadInputRef = useRef(null)
  const csvModalFileInputRef = useRef(null)
  const [csvPasteModalOpen, setCsvPasteModalOpen] = useState(false)
  const [csvPasteText, setCsvPasteText] = useState('')
  const [csvPasteSelectedKeys, setCsvPasteSelectedKeys] = useState({})
  const [csvPasteImporting, setCsvPasteImporting] = useState(false)
  const [csvPasteResult, setCsvPasteResult] = useState(null)
  const [invSearch, setInvSearch] = useState('')
  const [invLowStockOnly, setInvLowStockOnly] = useState(false)
  const [invShowSold, setInvShowSold] = useState(false)
  const [invTab, setInvTab] = useState('inventory') // 'inventory' | 'tools'
  const [invStatusFilter, setInvStatusFilter] = useState('all')
  const [invCategoryFilter, setInvCategoryFilter] = useState('all')
  const [invLocationFilter, setInvLocationFilter] = useState('all')
  const [invChannelFilter, setInvChannelFilter] = useState('all')
  const [invStockTypeFilter, setInvStockTypeFilter] = useState('all')
  const [invFiltersOpen, setInvFiltersOpen] = useState(false)
  const [invSortBy, setInvSortBy] = useState('newest')
  const [invSortDir, setInvSortDir] = useState('desc')
  const [productFormOpen, setProductFormOpen] = useState(false)
  const [toolFormOpen, setToolFormOpen] = useState(false)
  const [view, setView] = useState('dashboard') // 'dashboard', 'log', 'inventory', 'pools', 'trends', 'cashflow', 'goals', 'recurrings', 'assets', 'savings', 'settings', 'info'
  const [categoryChartView, setCategoryChartView] = useState('pie') // 'pie' or 'ranking'
  const [incomePieView, setIncomePieView] = useState('pie') // 'pie' or 'ranking'
  const [incomeGroupBy, setIncomeGroupBy] = useState('channel') // 'channel' | 'method' | 'department' | 'category' | 'source' | 'user'
  const [poolSimAmount, setPoolSimAmount] = useState(100)
  const [poolBaseMode, setPoolBaseMode] = useState('sim') // 'sim', 'revenue', 'cash'
  const [poolChartMode, setPoolChartMode] = useState('target') // 'balances' | 'target'
  const [showPoolSimulator, setShowPoolSimulator] = useState(false)
  const [addPoolModalOpened, setAddPoolModalOpened] = useState(false)
  const [poolToDelete, setPoolToDelete] = useState(null)
  const [poolDeleteConfirmText, setPoolDeleteConfirmText] = useState('')
  const [newPoolForm, setNewPoolForm] = useState({ name: '', percentage: 10, color: 'teal', type: 'budget', description: '' })
  const [opened, { toggle: toggleForm }] = useDisclosure(false)
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] = useDisclosure(false)
  const [mobileNavReorder, setMobileNavReorder] = useState(false)
  const isMobileViewport = useMediaQuery('(max-width: 48em)')
  const [draggedTabId, setDraggedTabId] = useState(null)
  const [openSettingsSections, setOpenSettingsSections] = useState([])
  const [filtersOpened, { toggle: toggleFilters, close: closeFilters }] = useDisclosure(false)
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [necessitySort, setNecessitySort] = useState({ key: 'count', direction: 'desc' });
  const [editingId, setEditingId] = useState(null);
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [editingSplitGroupId, setEditingSplitGroupId] = useState(null);
  const [splitItems, setSplitItems] = useState([]);
  const [selectedUser, setSelectedUser] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebouncedValue(searchQuery, 250);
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

  // Standalone offline mode flag: Derived synchronously when signed out so logout never races unauthenticated API calls
  const isStandalone = !isSignedIn && (
    window.location.hostname === 'budgetstar.serpilas.com' ||
    import.meta.env.VITE_STANDALONE === 'true'
  );

  const wasSignedInRef = useRef(false);
  const lastUserIdRef = useRef(null);

  const LOCAL_FINANCIAL_KEYS = [
    'budgetstar_transactions',
    'budgetstar_products',
    'budgetstar_goals',
    'budgetstar_recurrings',
    'budgetstar_assets',
    'budgetstar_savings',
    'budgetstar_savings_accounts',
    'budgetstar_settings',
  ];

  const clearCachedFinancialData = () => {
    LOCAL_FINANCIAL_KEYS.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch (e) {}
    });
  };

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
  const [welcomeOpened, setWelcomeOpened] = useState(false);
  const [serverBetaEligible, setServerBetaEligible] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setServerBetaEligible(false);
      setDisclosureOpened(false);
      return;
    }
    const acknowledged = localStorage.getItem('serpilas_hardware_disclosure_acknowledged');
    if (acknowledged !== 'true') {
      setDisclosureOpened(true);
    }
  }, [isLoaded, isSignedIn, userId]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      if (localStorage.getItem('budgetstar_welcome_seen') !== 'true') {
        setWelcomeOpened(true);
      }
    } catch (e) {}
  }, [isLoaded]);

  const handleDismissWelcome = () => {
    try {
      localStorage.setItem('budgetstar_welcome_seen', 'true');
    } catch (e) {}
    setWelcomeOpened(false);
  };

  const handleAcknowledgeDisclosure = () => {
    localStorage.setItem('serpilas_hardware_disclosure_acknowledged', 'true');
    setDisclosureOpened(false);
  };

  const DEFAULT_TAB_ORDER = [
    'dashboard', 'inventory', 'pools', 'trends', 'cashflow', 'income-tithing', 'log',
    'goals', 'recurrings', 'assets', 'savings', 'settings', 'info'
  ];

  const DEFAULT_SETTINGS_OBJ = {
    appMode: 'personal', // 'personal' or 'business'
    tabOrder: DEFAULT_TAB_ORDER,
    hiddenTabs: [],
    modeOnboarded: false,
    betaEnabled: false, // Must be explicitly eligible / opted in
    isBetaEligible: false,
    businessName: 'My Business',
    businessDepartments: DEFAULT_BUSINESS_DEPARTMENTS,
    businessCategories: DEFAULT_BUSINESS_CATEGORIES,
    budgetPools: DEFAULT_BUDGET_POOLS,
    poolModel: 'envelope', // 'envelope' (default) or 'snapshot'
    skuEnabled: false,
    inventoryLocationsEnabled: false,
    inventoryListingChannelEnabled: false,
    inventoryTestedStatusEnabled: false,
    inventoryCategoriesEnabled: true,
    toolsTabEnabled: false,
    businessMilesEnabled: false,
    invoiceRefEnabled: false,
    users: [
      { name: 'User 1', color: 'cyan' }
    ],
    multiUserEnabled: false,
    assetsEnabled: false,
    necessityRatingsEnabled: true,
    categoryNecessityDefaults: { ...DEFAULT_CATEGORY_NECESSITY_RATINGS },
    incomeTrackingMode: 'manual', // 'none' | 'manual' | 'tithing'
    tithingEnabled: false,
    tithingPercent: 10,
    savingsEnabled: true,
    manualIncome: '0',
    paymentMethods: [],
    businessPaymentMethods: [],
    sourceLocations: [],
    listingChannels: [],
    inventoryCategories: [],
    toolCategories: [],
    toolLocations: [],
    businessLocations: [],
    businessVendors: [],
    businessSources: [],
    customCategories: ['Groceries', 'Eat out', 'Fuel', 'Living/Utilities', 'Subscription', 'Fun', 'Clothing', 'Education', 'Transportation', 'Gifts', 'Personal Care', 'Travel Vacation', 'Income', 'Other'],
    theme: 'dark',
    accentColor: 'blueprint',
    accentColorHex: '#7AA2C4',
    businessDashboardCards: DEFAULT_BUSINESS_DASHBOARD_CARDS,
    personalDashboardCards: DEFAULT_PERSONAL_DASHBOARD_CARDS,
    dashboardSections: { ...DEFAULT_DASHBOARD_SECTIONS },
    customTags: [],
    businessTags: [],
    tagConditions: []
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
    if (!Array.isArray(merged.businessCategories)) {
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
      merged.businessCategories = Array.from(new Set(merged.businessCategories.map(c => {
        if ((c || '').toLowerCase().includes('owner draw')) return 'Pay Employee';
        return String(c || '').trim();
      }).filter(Boolean)));
    }
    merged.poolModel = merged.poolModel === 'snapshot' ? 'snapshot' : 'envelope';
    merged.skuEnabled = Boolean(merged.skuEnabled);
    merged.inventoryLocationsEnabled = Boolean(merged.inventoryLocationsEnabled);
    merged.inventoryListingChannelEnabled = Boolean(merged.inventoryListingChannelEnabled);
    merged.inventoryTestedStatusEnabled = Boolean(merged.inventoryTestedStatusEnabled);
    merged.inventoryCategoriesEnabled = merged.inventoryCategoriesEnabled !== false;
    merged.toolsTabEnabled = Boolean(merged.toolsTabEnabled);
    merged.businessMilesEnabled = Boolean(merged.businessMilesEnabled);
    merged.invoiceRefEnabled = Boolean(merged.invoiceRefEnabled);
    const rawOrder = Array.isArray(merged.tabOrder) ? merged.tabOrder : DEFAULT_TAB_ORDER;
    const validSet = new Set(DEFAULT_TAB_ORDER);
    const dedupedOrder = [];
    rawOrder.forEach(id => {
      if (validSet.has(id) && !dedupedOrder.includes(id)) dedupedOrder.push(id);
    });
    DEFAULT_TAB_ORDER.forEach(id => {
      if (!dedupedOrder.includes(id)) dedupedOrder.push(id);
    });
    merged.tabOrder = dedupedOrder;
    const rawHidden = Array.isArray(merged.hiddenTabs) ? merged.hiddenTabs : [];
    merged.hiddenTabs = Array.from(new Set(
      rawHidden.filter(id => validSet.has(id) && id !== 'dashboard' && id !== 'settings')
    ));
    ['paymentMethods', 'businessPaymentMethods', 'customTags', 'businessTags', 'sourceLocations', 'listingChannels', 'inventoryCategories', 'toolCategories', 'toolLocations', 'businessLocations', 'businessVendors', 'businessSources'].forEach(key => {
      if (!Array.isArray(merged[key])) {
        merged[key] = DEFAULT_SETTINGS_OBJ[key];
      } else {
        merged[key] = Array.from(new Set(merged[key].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
      }
    });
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
    merged.theme = normalizeThemeMode(merged.theme);
    const validBizCards = new Set(ALL_BUSINESS_DASHBOARD_CARD_OPTIONS.map(c => c.id));
    if (!Array.isArray(merged.businessDashboardCards)) {
      merged.businessDashboardCards = [...DEFAULT_BUSINESS_DASHBOARD_CARDS];
    } else {
      merged.businessDashboardCards = Array.from(new Set(merged.businessDashboardCards.filter(id => validBizCards.has(id))));
    }
    const validPersonalCards = new Set(ALL_PERSONAL_DASHBOARD_CARD_OPTIONS.map(c => c.id));
    if (!Array.isArray(merged.personalDashboardCards)) {
      merged.personalDashboardCards = [...DEFAULT_PERSONAL_DASHBOARD_CARDS];
    } else {
      merged.personalDashboardCards = Array.from(new Set(merged.personalDashboardCards.filter(id => validPersonalCards.has(id))));
    }
    merged.dashboardSections = {
      ...DEFAULT_DASHBOARD_SECTIONS,
      ...(merged.dashboardSections && typeof merged.dashboardSections === 'object' ? merged.dashboardSections : {})
    };
    if (!Array.isArray(merged.tagConditions)) {
      merged.tagConditions = [];
    } else {
      merged.tagConditions = merged.tagConditions
        .filter(r => r && typeof r === 'object' && String(r.tag || '').trim())
        .map(r => ({
          id: r.id || `cond_${Math.random().toString(36).slice(2, 9)}`,
          scope: r.scope === 'business' ? 'business' : 'personal',
          tag: String(r.tag).trim(),
          category: r.category ? String(r.category).trim() : '',
          necessity: r.necessity !== '' && r.necessity !== null && r.necessity !== undefined ? Number(r.necessity) : '',
          department: r.department ? String(r.department).trim() : '',
          method: r.method ? String(r.method).trim() : ''
        }));
    }
    merged.accentColor = normalizeAccentId(merged.accentColor);
    const matchedAccent = ACCENT_OPTIONS.find(a => a.id === merged.accentColor) || ACCENT_OPTIONS[0];
    merged.accentColorHex = merged.theme === 'light' ? matchedAccent.lightColor : matchedAccent.color;
    if (merged.manualIncome === undefined || merged.manualIncome === null || merged.manualIncome === '3500') {
      merged.manualIncome = '0';
    }
    if (!parsed.incomeTrackingMode || !['none', 'manual', 'tithing'].includes(parsed.incomeTrackingMode)) {
      merged.incomeTrackingMode = merged.tithingEnabled ? 'tithing' : 'manual';
    }
    merged.tithingEnabled = merged.incomeTrackingMode === 'tithing';
    merged.tithingPercent = 10;
    merged.necessityRatingsEnabled = merged.necessityRatingsEnabled !== false;
    const rawCatRatings = (parsed.categoryNecessityDefaults && typeof parsed.categoryNecessityDefaults === 'object')
      ? parsed.categoryNecessityDefaults
      : {};
    const cleanedCatRatings = { ...DEFAULT_CATEGORY_NECESSITY_RATINGS };
    Object.entries(rawCatRatings).forEach(([k, v]) => {
      const cleanKey = String(k || '').trim();
      const numVal = parseInt(v, 10);
      if (cleanKey && numVal >= 1 && numVal <= 5) {
        cleanedCatRatings[cleanKey] = numVal;
      }
    });
    merged.categoryNecessityDefaults = cleanedCatRatings;
    return merged;
  };

  // Application Settings
  const [settings, setSettings] = useState(() => {
    const cookieTheme = readSerpilasThemeCookie();
    try {
      const saved = localStorage.getItem('budgetstar_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (cookieTheme) {
          const savedNorm = normalizeThemeMode(parsed.theme);
          if (!parsed.theme || (savedNorm === 'light') !== (cookieTheme.mode === 'light')) {
            parsed.theme = cookieTheme.mode;
          }
          if (!parsed.accentColor) {
            parsed.accentColor = cookieTheme.accent;
          }
        }
        return sanitizeSettings(parsed);
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    }
    if (cookieTheme) {
      return sanitizeSettings({ ...DEFAULT_SETTINGS_OBJ, theme: cookieTheme.mode, accentColor: cookieTheme.accent });
    }
    return DEFAULT_SETTINGS_OBJ;
  });

  // Beta eligibility: Strictly restricted to signed-in accounts opted into the Beta program or allowlisted
  const isBetaEligible = Boolean(
    isSignedIn && (
      isEmailInBetaAllowlist ||
      serverBetaEligible ||
      clerkUser?.unsafeMetadata?.beta_opt_in === true
    )
  );
  // Beta active state: requires beta eligibility and active opt-in toggle
  const isBetaActive = Boolean(isBetaEligible && settings.betaEnabled === true);
  const activeAppVersion = isBetaActive ? BETA_VERSION : STABLE_VERSION;

  const isBusinessMode = settings.appMode === 'business';
  const showNecessityRatings = !isBusinessMode && settings.necessityRatingsEnabled !== false;
  const ledgerScope = isBusinessMode ? 'business' : 'personal';

  const isTithingCategory = (cat) => {
    const lower = (cat || '').toLowerCase().trim();
    return lower === 'tithing' || lower === 'giving';
  };

  const isIncomeOrSale = (t) => {
    if (!t) return false;
    const catLower = (t.category || '').toLowerCase().trim();
    const txType = (t.transaction_type || '').toLowerCase().trim();
    return txType === 'sale' || catLower === 'income' || catLower === 'sales / revenue' || catLower === 'sales revenue';
  };

  const isNonExpenseIncome = (t) => {
    if (!t) return false;
    const catLower = (t.category || '').toLowerCase().trim();
    const txType = (t.transaction_type || '').toLowerCase().trim();
    if (isIncomeOrSale(t)) return true;
    if (txType === 'transfer' || catLower === 'internal transfer') return true;
    if (!isBusinessMode && settings.tithingEnabled && isTithingCategory(t.category)) return true;
    return false;
  };

  const activeThemeMode = normalizeThemeMode(settings.theme);
  const currAccentObj = ACCENT_OPTIONS.find(a => a.id === normalizeAccentId(settings.accentColor)) || ACCENT_OPTIONS[0];
  const activeAccent = activeThemeMode === 'light' ? currAccentObj.lightColor : currAccentObj.color;
  const ACCENT_COLOR = activeAccent;

  // Dynamically sync document title and meta version tag with active channel (v2.3.0 vs v2.3.3b)
  useEffect(() => {
    document.title = `BudgetStar v${activeAppVersion} — Serpilas`;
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

  const updateAndSyncSettings = (nextSettingsRaw) => {
    const cleaned = sanitizeSettings(nextSettingsRaw, settings);
    setSettings(cleaned);
    if (!isSignedIn) {
      try {
        localStorage.setItem('budgetstar_settings', JSON.stringify(cleaned));
      } catch (e) {}
    }
    syncSettingsToCloud(cleaned);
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
    if (cleanMode === 'business' && (view === 'goals' || view === 'savings')) {
      if (view === 'savings') setPoolsTab('reserves');
      setView('pools');
    }
    if (cleanMode === 'business' && view === 'cashflow') {
      setView('dashboard');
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
      const accountIsBeta = Boolean(
        isEmailInBetaAllowlist ||
        res.data?.isBetaEligible ||
        clerkUser?.unsafeMetadata?.beta_opt_in === true
      );
      setServerBetaEligible(Boolean(res.data?.isBetaEligible));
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
          return merged;
        });
      } else {
        // Brand-new Clerk account with no cloud settings yet
        if (accountIsBeta && localStorage.getItem(userOnboardedKey) !== 'true') {
          setOnboardingOpened(true);
        } else {
          setOnboardingOpened(false);
        }
        const initialCloudSettings = {
          ...settings,
          userEmail,
          isBetaEligible: accountIsBeta,
          betaEnabled: accountIsBeta
        };
        setSettings(initialCloudSettings);
        await axios.put(`${baseUrl}/api/settings/`, initialCloudSettings, authCfg);
      }
    } catch (err) {
      console.warn("Failed to fetch account settings, falling back to local:", err);
    }
  };

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      fetchSettings();
      fetchMcpKeys();
      fetchNextcloudConfig();
    }
  }, [isSignedIn, isLoaded, userEmail]);

  // Synchronize CSS custom properties, *.serpilas.com cookie, and Mantine color scheme
  useEffect(() => {
    const mode = normalizeThemeMode(settings.theme);
    const accent = normalizeAccentId(settings.accentColor);
    const activeTheme = THEME_OPTIONS.find(t => t.id === mode) || THEME_OPTIONS[0];
    const currAccent = ACCENT_OPTIONS.find(a => a.id === accent) || ACCENT_OPTIONS[0];
    const resolvedHex = mode === 'light' ? currAccent.lightColor : currAccent.color;
    document.documentElement.setAttribute('data-mode', mode);
    document.documentElement.setAttribute('data-accent', accent);
    document.documentElement.style.setProperty('--app-accent', resolvedHex);
    const metaTheme = document.getElementById('metaThemeColor');
    if (metaTheme) metaTheme.setAttribute('content', activeTheme.canvas);
    if (colorScheme !== activeTheme.colorScheme) {
      setColorScheme(activeTheme.colorScheme);
    }
  }, [settings.theme, settings.accentColor]);

  const handleThemeChange = (themeId) => {
    const mode = normalizeThemeMode(themeId);
    const accent = normalizeAccentId(settings.accentColor);
    const activeTheme = THEME_OPTIONS.find(t => t.id === mode) || THEME_OPTIONS[0];
    const currAccent = ACCENT_OPTIONS.find(a => a.id === accent) || ACCENT_OPTIONS[0];
    const resolvedHex = mode === 'light' ? currAccent.lightColor : currAccent.color;
    const newSettings = { ...settings, theme: mode, accentColor: accent, accentColorHex: resolvedHex };
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    writeSerpilasThemeCookie(mode, accent);
    document.documentElement.setAttribute('data-mode', mode);
    document.documentElement.setAttribute('data-accent', accent);
    document.documentElement.style.setProperty('--app-accent', resolvedHex);
    if (colorScheme !== activeTheme.colorScheme) {
      setColorScheme(activeTheme.colorScheme);
    }
    syncSettingsToCloud(newSettings);
  };

  const handleAccentChange = (accentId) => {
    const mode = normalizeThemeMode(settings.theme);
    const accent = normalizeAccentId(accentId);
    const currAccent = ACCENT_OPTIONS.find(a => a.id === accent) || ACCENT_OPTIONS[0];
    const resolvedHex = mode === 'light' ? currAccent.lightColor : currAccent.color;
    const newSettings = { ...settings, theme: mode, accentColor: accent, accentColorHex: resolvedHex };
    setSettings(newSettings);
    localStorage.setItem('budgetstar_settings', JSON.stringify(newSettings));
    writeSerpilasThemeCookie(mode, accent);
    document.documentElement.setAttribute('data-mode', mode);
    document.documentElement.setAttribute('data-accent', accent);
    document.documentElement.style.setProperty('--app-accent', resolvedHex);
    syncSettingsToCloud(newSettings);
  };

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    localStorage.setItem('budgetstar_settings', JSON.stringify(settings));
  }, [settings, isLoaded, isSignedIn]);

  // If Assets, Tithing, or mode-incompatible views are disabled, redirect away to dashboard
  useEffect(() => {
    if (!settings.assetsEnabled && view === 'assets') {
      setView('dashboard');
    }
    if (view === 'income-tithing') {
      setView(!isBusinessMode && settings.incomeTrackingMode !== 'none' ? 'cashflow' : 'dashboard');
    }
    if (!isBusinessMode && settings.incomeTrackingMode === 'none' && view === 'cashflow') {
      setView('dashboard');
    }
    if (!isBusinessMode && (view === 'inventory' || view === 'pools')) {
      setView('dashboard');
    }
    if (isBusinessMode && (view === 'goals' || view === 'savings')) {
      if (view === 'savings') setPoolsTab('reserves');
      setView('pools');
    }
    if (isBusinessMode && view === 'cashflow') {
      setView('dashboard');
    }
    if (Array.isArray(settings.hiddenTabs) && settings.hiddenTabs.includes(view) && view !== 'dashboard' && view !== 'settings') {
      setView('dashboard');
    }
  }, [settings.assetsEnabled, settings.tithingEnabled, settings.hiddenTabs, isBusinessMode, isBetaActive, view]);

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

  const handleSaveBudgetPool = () => {
    if (!newPoolForm.name.trim()) return;
    const currentPools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
      ? [...settings.budgetPools]
      : [...DEFAULT_BUDGET_POOLS];
    const poolType = newPoolForm.type === 'savings' ? 'savings' : 'budget';
    const nextPool = {
      name: newPoolForm.name.trim(),
      percentage: Number(newPoolForm.percentage) || 0,
      color: newPoolForm.color || 'teal',
      type: poolType,
      description: (newPoolForm.description || '').trim()
    };
    let updatedPools;
    if (editingPoolIndex !== null && currentPools[editingPoolIndex]) {
      updatedPools = currentPools.map((p, idx) => (idx === editingPoolIndex ? nextPool : p));
    } else {
      updatedPools = [...currentPools, nextPool];
    }
    const updated = { ...settings, budgetPools: updatedPools };
    setSettings(updated);
    localStorage.setItem('budgetstar_settings', JSON.stringify(updated));
    syncSettingsToCloud(updated);
    setEditingPoolIndex(null);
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
    if (!userName || userName === 'All' || userName === 'Shared' || userName === 'Both') return settings.accentColor || 'blueprint';
    const found = settings.users.find(u => u.name.toLowerCase() === userName.toLowerCase());
    return found?.color || 'blueprint';
  };

  const getTitleColor = () => {
    if (selectedUser === 'All') return 'var(--app-text)';
    const color = getUserColor(selectedUser);
    const colorMap = {
      blueprint: activeAccent,
      cyan: '#22D3EE',
      pink: '#F472B6',
      blue: '#38BDF8',
      purple: '#A855F7',
      green: '#4ADE80',
      orange: '#FB923C',
      yellow: '#FACC15',
      teal: '#2DD4BF'
    };
    return colorMap[color] || activeAccent;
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
        const newItem = { ...payload, id: Date.now() * 1000 + Math.floor(Math.random() * 1000) + items.length };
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
  const filtersInitializedRef = useRef(false);
  const [selectedTag, setSelectedTag] = useState('all');
  useEffect(() => {
    setSelectedTag('all');
  }, [ledgerScope]);
  const [appliedTagRuleNotice, setAppliedTagRuleNotice] = useState('');
  const [conditionForm, setConditionForm] = useState({
    tag: '',
    category: '',
    necessity: '',
    department: '',
    method: ''
  });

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
  const [form, setForm] = useState(() => ({
    date: new Date(),
    description: '',
    amount: '',
    necessity: (settings.appMode === 'business') ? 3 : getDefaultNecessityForCategory('Groceries', settings.categoryNecessityDefaults),
    method: (settings.appMode === 'business')
      ? ((settings.businessPaymentMethods && settings.businessPaymentMethods.find(m => m !== 'Internal')) || '')
      : ((settings.paymentMethods && settings.paymentMethods[0]) || ''),
    category: (settings.appMode === 'business')
      ? ((settings.businessCategories && settings.businessCategories[0]) || '')
      : 'Groceries',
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
  }));

  useEffect(() => {
    if (editingId) return;
    const validList = isBusinessMode
      ? (settings.businessPaymentMethods || [])
      : (settings.paymentMethods || []);
    const preferred = isBusinessMode
      ? (validList.find(m => m !== 'Internal') || '')
      : (validList[0] || '');
    if (form.transaction_type !== 'transfer' && validList.length > 0 && (!form.method || !validList.includes(form.method))) {
      setForm(prev => ({ ...prev, method: preferred }));
    }
    if (isBusinessMode) {
      const bizCats = settings.businessCategories || [];
      if (form.category === 'Groceries' && !bizCats.includes('Groceries')) {
        setForm(prev => ({ ...prev, category: bizCats[0] || '' }));
      }
    } else {
      if (!form.category && !form.amount && !form.description) {
        setForm(prev => ({ ...prev, category: (settings.customCategories && settings.customCategories[0]) || 'Groceries' }));
      }
      const catDefaultStar = getDefaultNecessityForCategory(form.category || 'Groceries', settings.categoryNecessityDefaults);
      if (form.necessity !== catDefaultStar && !form.amount && !form.description) {
        setForm(prev => ({ ...prev, necessity: catDefaultStar }));
      }
    }
  }, [isBusinessMode, settings.paymentMethods, settings.businessPaymentMethods, settings.categoryNecessityDefaults, editingId]);

  // Product / Inventory Form state
  const [productForm, setProductForm] = useState({
    item_type: 'inventory',
    is_stock_item: false,
    sku: '',
    name: '',
    category: '',
    cost_price: '',
    selling_price: '',
    stock_quantity: 1,
    reorder_threshold: 5,
    tested_status: 'Untested',
    source_location: '',
    listing_channel: 'Inventory',
    description: '',
    image_url: '',
    nextcloud_folder_path: ''
  });
  const [editingProduct, setEditingProduct] = useState(null);
  const [toolForm, setToolForm] = useState({
    sku: '',
    name: '',
    category: '',
    cost_price: '',
    stock_quantity: 1,
    source_location: '',
    description: '',
    image_url: '',
    nextcloud_folder_path: ''
  });
  const [editingTool, setEditingTool] = useState(null);
  const [quickProductOpen, setQuickProductOpen] = useState(false);
  const [quickProductSaving, setQuickProductSaving] = useState(false);
  const [quickProductForm, setQuickProductForm] = useState({
    name: '',
    category: '',
    cost_price: '',
    selling_price: '',
    stock_quantity: 0,
    is_stock_item: false,
    tested_status: 'Untested',
    source_location: '',
    listing_channel: 'Inventory',
    sku: ''
  });
  const [catalogListTab, setCatalogListTab] = useState('sourceLocations');
  const [catalogListInput, setCatalogListInput] = useState('');
  const [invFieldsOpen, setInvFieldsOpen] = useState(false);
  const [poolsTab, setPoolsTab] = useState('pools');
  const [editingPoolIndex, setEditingPoolIndex] = useState(null);
  const [quickToolOpen, setQuickToolOpen] = useState(false);
  const [quickToolSaving, setQuickToolSaving] = useState(false);
  const [quickToolForm, setQuickToolForm] = useState({
    name: '',
    category: '',
    cost_price: '',
    stock_quantity: 1,
    source_location: '',
    description: '',
    sku: ''
  });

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
    day: '1st',
    method: 'Cash',
    auto_log: true
  });
  const [editingRecurring, setEditingRecurring] = useState(null);
  const [transactionsLoaded, setTransactionsLoaded] = useState(false);
  const [recurringsLoaded, setRecurringsLoaded] = useState(false);
  const autoLoggingRef = useRef(false);
  const autoLoggedKeysRef = useRef(new Set());

  // Savings form state
  const [newAccountName, setNewAccountName] = useState('');
  const [savingForm, setSavingForm] = useState({
    date: new Date(),
    amount: '',
    notes: '',
    account_name: 'Emergency Fund'
  });
  const [editingSaving, setEditingSaving] = useState(null);

  // Clear in-memory state and cached financial storage on logout or account switch
  useEffect(() => {
    if (!isLoaded) return;

    const clearSessionData = () => {
      clearCachedFinancialData();
      setTransactions([]);
      setProducts([]);
      setGoals([]);
      setRecurrings([]);
      setTransactionsLoaded(false);
      setRecurringsLoaded(false);
      setAssets([]);
      setSavings([]);
      setSavingsAccounts([]);
      setMcpKeys([]);
      setNewKeySecret(null);
      setSelectedCategories([]);
      setSelectedMethods([]);
      setSelectedUser('All');
      setEditingId(null);
      setEditingProduct(null);
      setEditingSaving(null);
      setServerBetaEligible(false);
      setOnboardingOpened(false);
      setView('dashboard');

      const cookieTheme = readSerpilasThemeCookie();
      const preservedMode = cookieTheme ? cookieTheme.mode : normalizeThemeMode(settings.theme);
      const preservedAccent = cookieTheme ? cookieTheme.accent : normalizeAccentId(settings.accentColor);
      setSettings(sanitizeSettings({
        ...DEFAULT_SETTINGS_OBJ,
        theme: preservedMode,
        accentColor: preservedAccent
      }));
    };

    if (!isSignedIn) {
      let hadPriorAuthSession = false;
      try {
        hadPriorAuthSession = localStorage.getItem('budgetstar_session_active') === 'true';
        localStorage.removeItem('budgetstar_session_active');
      } catch (e) {}
      if (wasSignedInRef.current || lastUserIdRef.current !== null || hadPriorAuthSession) {
        clearSessionData();
        wasSignedInRef.current = false;
        lastUserIdRef.current = null;
      }
      fetchTransactions();
      fetchProducts();
      fetchGoals();
      fetchRecurrings();
      fetchAssets();
      fetchSavings();
      fetchSavingsAccounts();
      return;
    }

    if (lastUserIdRef.current && lastUserIdRef.current !== userId) {
      clearSessionData();
    }
    wasSignedInRef.current = true;
    lastUserIdRef.current = userId || null;
    try {
      localStorage.setItem('budgetstar_session_active', 'true');
    } catch (e) {}

    fetchTransactions();
    fetchProducts();
    fetchGoals();
    fetchRecurrings();
    fetchAssets();
    fetchSavings();
    fetchSavingsAccounts();
    fetchMcpKeys();
    fetchNextcloudConfig();
  }, [isSignedIn, isLoaded, isStandalone, userId]);

  const isSampleRecord = (item) => Boolean(item && (item.is_sample === true || item.notes === 'Sample demonstration record'));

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
      const nonSampleLocalData = localData.filter(item => !isSampleRecord(item));

      // Offline-to-Cloud Sync Safeguard: upload non-sample offline products to account if account is empty, then clear local cache
      if (cloudData.length === 0 && nonSampleLocalData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/backup/restore`, { products: nonSampleLocalData }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/products/`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : nonSampleLocalData;
          setProducts(finalData);
          localStorage.removeItem('budgetstar_products');
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline products to cloud:", syncErr);
        }
      }

      setProducts(cloudData);
      if (isSignedIn) localStorage.removeItem('budgetstar_products');
    } catch (error) {
      console.warn("Backend error fetching products:", error);
      setProducts(isSignedIn ? [] : getLocalData('budgetstar_products'));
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

  // --- Nextcloud WebDAV Integration Handlers ---
  const fetchNextcloudConfig = async () => {
    if (isStandalone) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.get(`${baseUrl}/api/nextcloud/config`, authConfig);
      if (res.data) {
        setNextcloudConfig(res.data);
        setNextcloudForm(prev => ({
          url: res.data.url || prev.url || '',
          username: res.data.username || prev.username || '',
          token: '',
          receipts_folder: res.data.receipts_folder || '/BudgetStar/Receipts'
        }));
      }
    } catch (err) {
      console.warn("Could not fetch Nextcloud config:", err);
    }
  };

  const handleSaveNextcloudConfig = async () => {
    if (!nextcloudForm.url.trim() || !nextcloudForm.username.trim()) {
      setNcTestResult({ ok: false, message: 'Server URL and username are required.' });
      return;
    }
    if (!nextcloudConfig.has_token && !nextcloudForm.token.trim()) {
      setNcTestResult({ ok: false, message: 'Enter a Nextcloud App Password before saving.' });
      return;
    }
    setNcSaving(true);
    setNcTestResult(null);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.put(`${baseUrl}/api/nextcloud/config`, {
        url: nextcloudForm.url.trim(),
        username: nextcloudForm.username.trim(),
        token: nextcloudForm.token.trim() || null,
        receipts_folder: nextcloudForm.receipts_folder.trim() || '/BudgetStar/Receipts'
      }, authConfig);
      if (res.data) {
        setNextcloudConfig(res.data);
        setNextcloudForm(prev => ({
          ...prev,
          url: res.data.url || prev.url,
          username: res.data.username || prev.username,
          receipts_folder: res.data.receipts_folder || '/BudgetStar/Receipts',
          token: ''
        }));
        setNcTestResult({ ok: true, message: 'Nextcloud settings saved (App Password encrypted at rest).' });
      }
    } catch (err) {
      setNcTestResult({ ok: false, message: err.response?.data?.detail || err.message });
    } finally {
      setNcSaving(false);
    }
  };

  const handleTestNextcloudConnection = async () => {
    setNcTesting(true);
    setNcTestResult(null);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.post(`${baseUrl}/api/nextcloud/test`, {
        url: nextcloudForm.url.trim() || null,
        username: nextcloudForm.username.trim() || null,
        token: nextcloudForm.token.trim() || null,
        receipts_folder: nextcloudForm.receipts_folder.trim() || '/BudgetStar/Receipts',
        create_folder: true
      }, authConfig);
      setNcTestResult({
        ok: true,
        message: res.data?.message || 'Connected to Nextcloud successfully!'
      });
    } catch (err) {
      setNcTestResult({
        ok: false,
        message: err.response?.data?.detail || err.message
      });
    } finally {
      setNcTesting(false);
    }
  };

  const handleDisconnectNextcloud = async () => {
    if (!confirm('Disconnect Nextcloud and remove your saved server URL, username, and encrypted App Password? (Your files in Nextcloud will not be deleted.)')) return;
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.delete(`${baseUrl}/api/nextcloud/config`, authConfig);
      setNextcloudConfig(res.data || { configured: false, url: '', username: '', receipts_folder: '/BudgetStar/Receipts', has_token: false });
      setNextcloudForm({ url: '', username: '', token: '', receipts_folder: '/BudgetStar/Receipts' });
      setNcTestResult({ ok: true, message: 'Nextcloud disconnected.' });
      setNcBackupResult(null);
    } catch (err) {
      setNcTestResult({ ok: false, message: err.response?.data?.detail || err.message });
    }
  };

  const handleBackupToNextcloud = async () => {
    setNcBackingUp(true);
    setNcBackupResult(null);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.post(`${baseUrl}/api/nextcloud/backup`, {}, authConfig);
      const counts = res.data?.counts || {};
      setNcBackupResult({
        ok: true,
        message: `Saved ${res.data?.name} (${counts.transactions || 0} transactions, ${counts.products || 0} inventory/tools) to ${res.data?.path}`,
        url: res.data?.url || null,
        path: res.data?.path || null
      });
    } catch (err) {
      setNcBackupResult({ ok: false, message: err.response?.data?.detail || err.message });
    } finally {
      setNcBackingUp(false);
    }
  };

  const loadNextcloudFolder = async (folderPath) => {
    setNcBrowserLoading(true);
    setNcBrowserError(null);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const q = folderPath ? `?path=${encodeURIComponent(folderPath)}` : '';
      const res = await axios.get(`${baseUrl}/api/nextcloud/files${q}`, authConfig);
      setNcBrowserPath(res.data?.path || folderPath || '/');
      setNcBrowserParent(res.data?.parent ?? null);
      setNcBrowserItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch (err) {
      setNcBrowserError(err.response?.data?.detail || err.message);
      setNcBrowserItems([]);
    } finally {
      setNcBrowserLoading(false);
    }
  };

  const openNextcloudBrowser = (mode = 'browse', startPath = null) => {
    setNcBrowserMode(mode);
    setNcBrowserOpen(true);
    loadNextcloudFolder(startPath || nextcloudConfig.receipts_folder || '/BudgetStar/Receipts');
  };

  const handleNextcloudFileUpload = async (file, targetFolder = null, prefix = '', onUploaded = null) => {
    if (!file) return;
    setNcUploading(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const fd = new FormData();
      fd.append('file', file);
      if (targetFolder) fd.append('folder', targetFolder);
      if (prefix) fd.append('prefix', prefix);
      const res = await axios.post(`${baseUrl}/api/nextcloud/upload`, fd, {
        ...authConfig,
        headers: {
          ...(authConfig.headers || {}),
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data && onUploaded) {
        onUploaded(res.data);
      }
      return res.data;
    } catch (err) {
      alert('Nextcloud upload failed: ' + (err.response?.data?.detail || err.message));
      return null;
    } finally {
      setNcUploading(false);
    }
  };

  const closeNextcloudPreview = () => {
    if (ncPreviewFile?.blobUrl) {
      try { URL.revokeObjectURL(ncPreviewFile.blobUrl); } catch (e) {}
    }
    setNcPreviewOpen(false);
    setNcPreviewFile(null);
    setNcPreviewError(null);
  };

  const openNextcloudPreview = async (filePath, fileUrl = null, fileName = null) => {
    if (ncPreviewFile?.blobUrl) {
      try { URL.revokeObjectURL(ncPreviewFile.blobUrl); } catch (e) {}
    }
    const cleanName = fileName || (filePath ? filePath.split('/').pop() : 'Receipt');
    setNcPreviewOpen(true);
    setNcPreviewLoading(true);
    setNcPreviewError(null);
    setNcPreviewFile({ path: filePath, name: cleanName, url: fileUrl, contentType: '', blobUrl: null });
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const res = await axios.get(`${baseUrl}/api/nextcloud/preview?path=${encodeURIComponent(filePath)}`, {
        ...authConfig,
        responseType: 'blob'
      });
      const contentType = res.headers?.['content-type'] || res.data?.type || 'application/octet-stream';
      const blobUrl = URL.createObjectURL(res.data);
      setNcPreviewFile({
        path: filePath,
        name: cleanName,
        url: fileUrl,
        contentType,
        blobUrl
      });
    } catch (err) {
      let detail = err.message;
      if (err.response?.data instanceof Blob) {
        try {
          const txt = await err.response.data.text();
          const parsed = JSON.parse(txt);
          if (parsed?.detail) detail = parsed.detail;
        } catch (e) {}
      } else if (err.response?.data?.detail) {
        detail = err.response.data.detail;
      }
      setNcPreviewError(detail);
    } finally {
      setNcPreviewLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    const b = Number(bytes || 0);
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  const fetchTransactions = async () => {
    if (isStandalone) {
      const data = getLocalData('budgetstar_transactions');
      setTransactions(data);
      initializeFilters(data);
      setTransactionsLoaded(true);
      return;
    }
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      const response = await axios.get(`${baseUrl}/api/transactions/?limit=10000`, authConfig);
      const cloudData = Array.isArray(response.data) ? response.data : [];
      const localData = getLocalData('budgetstar_transactions');
      const nonSampleLocalData = localData.filter(item => !isSampleRecord(item));

      // Offline-to-Cloud Sync Safeguard: upload non-sample offline transactions to account if account is empty, then clear local cache
      if (cloudData.length === 0 && nonSampleLocalData.length > 0 && isSignedIn) {
        try {
          await axios.post(`${baseUrl}/api/transactions/bulk_import`, {
            mode: 'append',
            transactions: nonSampleLocalData
          }, authConfig);
          const reFetch = await axios.get(`${baseUrl}/api/transactions/?limit=10000`, authConfig);
          const finalData = Array.isArray(reFetch.data) ? reFetch.data : nonSampleLocalData;
          setTransactions(finalData);
          localStorage.removeItem('budgetstar_transactions');
          initializeFilters(finalData);
          setTransactionsLoaded(true);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline transactions to cloud:", syncErr);
        }
      }

      setTransactions(cloudData);
      if (isSignedIn) localStorage.removeItem('budgetstar_transactions');
      initializeFilters(cloudData);
    } catch (error) {
      console.warn("Backend error fetching transactions:", error);
      const data = isSignedIn ? [] : getLocalData('budgetstar_transactions');
      setTransactions(data);
      initializeFilters(data);
    } finally {
      setTransactionsLoaded(true);
    }
  };

  const initializeFilters = (data) => {
    if (filtersInitializedRef.current) return;
    filtersInitializedRef.current = true;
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
        ...(settings.paymentMethods || []),
        ...(settings.businessPaymentMethods || [])
      ].filter(m => m && String(m).trim().toLowerCase() !== 'internal');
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
          localStorage.removeItem('budgetstar_goals');
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline goals to cloud:", syncErr);
        }
      }

      setGoals(sortGoalsByPerson(cloudData));
      if (isSignedIn) localStorage.removeItem('budgetstar_goals');
    } catch (error) {
      console.warn("Backend error fetching goals:", error);
      setGoals(isSignedIn ? [] : sortGoalsByPerson(getLocalData('budgetstar_goals')));
    }
  };

  const fetchRecurrings = async () => {
    if (isStandalone) {
      setRecurrings(getLocalData('budgetstar_recurrings'));
      setRecurringsLoaded(true);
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
          localStorage.removeItem('budgetstar_recurrings');
          setRecurringsLoaded(true);
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline recurrings to cloud:", syncErr);
        }
      }

      setRecurrings(cloudData);
      if (isSignedIn) localStorage.removeItem('budgetstar_recurrings');
    } catch (error) {
      console.warn("Backend error fetching recurrings:", error);
      setRecurrings(isSignedIn ? [] : getLocalData('budgetstar_recurrings'));
    } finally {
      setRecurringsLoaded(true);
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
          localStorage.removeItem('budgetstar_assets');
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline assets to cloud:", syncErr);
        }
      }

      setAssets(cloudData);
      if (isSignedIn) localStorage.removeItem('budgetstar_assets');
    } catch (error) {
      console.warn("Backend error fetching assets:", error);
      setAssets(isSignedIn ? [] : getLocalData('budgetstar_assets'));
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
          localStorage.removeItem('budgetstar_savings');
          return;
        } catch (syncErr) {
          console.warn("Failed to auto-migrate offline savings to cloud:", syncErr);
        }
      }

      setSavings(cloudData);
      if (isSignedIn) localStorage.removeItem('budgetstar_savings');
    } catch (error) {
      console.warn("Backend error fetching savings:", error);
      setSavings(isSignedIn ? [] : getLocalData('budgetstar_savings'));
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
      if (isSignedIn) localStorage.removeItem('budgetstar_savings_accounts');
    } catch (error) {
      console.warn("Backend error fetching savings accounts:", error);
      const accs = isSignedIn ? [] : getLocalData('budgetstar_savings_accounts', [
        { id: 1, name: 'Emergency Fund', user: 'User 1' },
        { id: 2, name: 'Checking Account', user: 'User 1' },
        { id: 3, name: 'High-Yield Savings', user: 'User 1' }
      ]);
      setSavingsAccounts(accs);
    }
  };

  // Product & Tool CRUD Handlers (strictly separated)
  const getBlankProductForm = () => ({
    item_type: 'inventory',
    is_stock_item: false,
    sku: '',
    name: '',
    category: '',
    cost_price: '',
    selling_price: '',
    stock_quantity: 1,
    reorder_threshold: 5,
    tested_status: 'Untested',
    source_location: '',
    listing_channel: 'Inventory',
    description: '',
    image_url: '',
    nextcloud_folder_path: ''
  });

  const getBlankToolForm = () => ({
    sku: '',
    name: '',
    category: '',
    cost_price: '',
    stock_quantity: 1,
    source_location: '',
    description: '',
    image_url: '',
    nextcloud_folder_path: ''
  });

  const handleProductSubmit = async () => {
    if (isSubmitting) return;
    if (!productForm.name || productForm.name.trim() === '') return;
    setIsSubmitting(true);
    try {
      const isStockItem = Boolean(productForm.is_stock_item);
      const payload = {
        item_type: 'inventory',
        is_stock_item: isStockItem,
        sku: (productForm.sku || '').trim() || null,
        name: productForm.name.trim(),
        category: (productForm.category || '').trim() || '',
        cost_price: parseFloat(productForm.cost_price) || 0,
        selling_price: parseFloat(productForm.selling_price) || 0,
        stock_quantity: Math.max(0, parseInt(productForm.stock_quantity, 10) || 0),
        reorder_threshold: isStockItem ? (parseInt(productForm.reorder_threshold, 10) >= 0 ? parseInt(productForm.reorder_threshold, 10) : 5) : 0,
        tested_status: productForm.tested_status || 'Untested',
        source_location: (productForm.source_location || '').trim() || null,
        listing_channel: normalizeListingChannelLabel(productForm.listing_channel),
        description: (productForm.description || '').trim() || null,
        image_url: (productForm.image_url || '').trim() || null,
        nextcloud_folder_path: (productForm.nextcloud_folder_path || '').trim() || null,
        is_active: true
      };

      await performSave('products', 'budgetstar_products', payload, editingProduct?.id, !!editingProduct);

      setProductForm(getBlankProductForm());
      setEditingProduct(null);
      setProductFormOpen(false);
      fetchProducts();
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToolSubmit = async () => {
    if (isSubmitting) return;
    if (!toolForm.name || toolForm.name.trim() === '') return;
    setIsSubmitting(true);
    try {
      const payload = {
        item_type: 'tool',
        is_stock_item: false,
        sku: (toolForm.sku || '').trim() || null,
        name: toolForm.name.trim(),
        category: (toolForm.category || '').trim(),
        cost_price: parseFloat(toolForm.cost_price) || 0,
        selling_price: 0,
        stock_quantity: Math.max(0, parseInt(toolForm.stock_quantity, 10) || 0),
        reorder_threshold: 0,
        tested_status: 'Working',
        source_location: (toolForm.source_location || '').trim() || null,
        listing_channel: null,
        description: (toolForm.description || '').trim() || null,
        image_url: (toolForm.image_url || '').trim() || null,
        nextcloud_folder_path: (toolForm.nextcloud_folder_path || '').trim() || null,
        is_active: true
      };

      await performSave('products', 'budgetstar_products', payload, editingTool?.id, !!editingTool);

      setToolForm(getBlankToolForm());
      setEditingTool(null);
      setToolFormOpen(false);
      fetchProducts();
    } catch (error) {
      console.error("Error saving tool:", error);
      alert("Failed to save tool: " + (error.response?.data?.detail || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickCreateProduct = async () => {
    if (quickProductSaving || !quickProductForm.name?.trim()) return;
    setQuickProductSaving(true);
    try {
      const isStockItem = Boolean(quickProductForm.is_stock_item);
      const payload = {
        item_type: 'inventory',
        is_stock_item: isStockItem,
        sku: (quickProductForm.sku || '').trim() || null,
        name: quickProductForm.name.trim(),
        category: (quickProductForm.category || '').trim() || '',
        cost_price: parseFloat(quickProductForm.cost_price) || 0,
        selling_price: parseFloat(quickProductForm.selling_price) || 0,
        stock_quantity: parseInt(quickProductForm.stock_quantity, 10) || 0,
        reorder_threshold: isStockItem ? 5 : 0,
        tested_status: quickProductForm.tested_status || 'Untested',
        source_location: (quickProductForm.source_location || '').trim() || null,
        listing_channel: normalizeListingChannelLabel(quickProductForm.listing_channel),
        description: null,
        is_active: true
      };
      const res = await performSave('products', 'budgetstar_products', payload, null, false);
      const created = isStandalone ? res?.data?.[0] : res?.data;
      await fetchProducts();
      if (created?.id) {
        const qty = Math.max(1, Number(form.inventory_quantity) || 1);
        let autoAmt = form.amount;
        if (form.transaction_type === 'sale' && created.selling_price > 0) {
          autoAmt = Number((created.selling_price * qty).toFixed(2));
        } else if (form.transaction_type === 'restock' && created.cost_price > 0) {
          autoAmt = Number((created.cost_price * qty).toFixed(2));
        } else if (form.transaction_type === 'expense' && (!autoAmt || parseFloat(autoAmt) <= 0) && created.cost_price > 0) {
          autoAmt = Number((created.cost_price * Math.max(1, Number(created.stock_quantity) || 1)).toFixed(2));
        }
        setForm(prev => ({
          ...prev,
          inventory_item_id: created.id,
          inventory_quantity: form.transaction_type === 'expense' ? Math.max(1, Number(created.stock_quantity) || 1) : qty,
          amount: autoAmt,
          description: prev.description || (form.transaction_type === 'expense' ? created.name : `${prev.transaction_type === 'sale' ? 'Sale' : 'Restock'}: ${created.name}`)
        }));
      }
      setQuickProductForm({
        name: '',
        category: '',
        cost_price: '',
        selling_price: '',
        stock_quantity: 0,
        is_stock_item: false,
        tested_status: 'Untested',
        source_location: '',
        listing_channel: 'Inventory',
        sku: ''
      });
      setQuickProductOpen(false);
    } catch (error) {
      console.error("Error quick-creating product:", error);
      alert("Failed to create product: " + (error.response?.data?.detail || error.message));
    } finally {
      setQuickProductSaving(false);
    }
  };

  const handleQuickCreateTool = async () => {
    if (quickToolSaving || !quickToolForm.name?.trim()) return null;
    setQuickToolSaving(true);
    try {
      const qty = Math.max(1, parseInt(quickToolForm.stock_quantity, 10) || 1);
      const costVal = parseFloat(quickToolForm.cost_price) || 0;
      const payload = {
        item_type: 'tool',
        is_stock_item: false,
        sku: (quickToolForm.sku || '').trim() || null,
        name: quickToolForm.name.trim(),
        category: (quickToolForm.category || '').trim(),
        cost_price: costVal,
        selling_price: 0,
        stock_quantity: qty,
        reorder_threshold: 0,
        tested_status: 'Working',
        source_location: (quickToolForm.source_location || '').trim() || null,
        listing_channel: null,
        description: (quickToolForm.description || '').trim() || null,
        is_active: true
      };
      const res = await performSave('products', 'budgetstar_products', payload, null, false);
      const created = isStandalone ? res?.data?.[0] : res?.data;
      await fetchProducts();
      if (created?.id) {
        const autoAmt = (form.amount === '' || form.amount === null || Number(form.amount) <= 0) && costVal > 0
          ? Number((costVal * qty).toFixed(2))
          : form.amount;
        setForm(prev => ({
          ...prev,
          inventory_item_id: created.id,
          inventory_quantity: qty,
          amount: autoAmt,
          description: prev.description?.trim() ? prev.description : created.name
        }));
      }
      setQuickToolForm({
        name: '',
        category: '',
        cost_price: '',
        stock_quantity: 1,
        source_location: '',
        description: '',
        sku: ''
      });
      setQuickToolOpen(false);
      return created || null;
    } catch (error) {
      console.error("Error quick-creating tool:", error);
      alert("Failed to create tool: " + (error.response?.data?.detail || error.message));
      return null;
    } finally {
      setQuickToolSaving(false);
    }
  };

  const handleToggleStockItem = async (product) => {
    const nextVal = !Boolean(product.is_stock_item);
    const nextThreshold = nextVal ? (Number(product.reorder_threshold) > 0 ? Number(product.reorder_threshold) : 5) : 0;
    setProducts(prev => prev.map(p => (
      String(p.id) === String(product.id)
        ? { ...p, is_stock_item: nextVal, reorder_threshold: nextThreshold }
        : p
    )));
    if (isStandalone) {
      const items = getLocalData('budgetstar_products');
      const idx = items.findIndex(p => String(p.id) === String(product.id));
      if (idx !== -1) {
        items[idx].is_stock_item = nextVal;
        items[idx].reorder_threshold = nextThreshold;
        setLocalData('budgetstar_products', items);
      }
      return;
    }
    try {
      await performSave('products', 'budgetstar_products', {
        is_stock_item: nextVal,
        reorder_threshold: nextThreshold
      }, product.id, true);
      fetchProducts();
    } catch (error) {
      console.error("Error toggling stock item flag:", error);
      fetchProducts();
    }
  };

  const handleDeleteProduct = async (id, itemType = 'inventory') => {
    const label = itemType === 'tool' ? 'tool / equipment item' : 'inventory product';
    if (confirm(`Archive / remove this ${label}? Historical transactions linked to it will remain intact.`)) {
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

  // Split Transaction Helpers
  const createDefaultSplitRows = (baseCategory, baseDepartment) => {
    const cats = isBusinessMode
      ? (settings.businessCategories || []).filter(c => c !== 'Pay Employee' && c !== 'Internal Transfer')
      : (settings.customCategories || DEFAULT_SETTINGS_OBJ.customCategories).filter(c => c !== 'Income' && c !== 'Tithing');
    const firstCat = baseCategory || cats[0] || (isBusinessMode ? '' : 'Groceries');
    const secondCat = cats.find(c => c !== firstCat && ['Gifts', 'Fun', 'Eat out', 'Workshop Tools', 'Operating Expenses', 'Shipping & Packaging'].includes(c))
      || cats.find(c => c !== firstCat)
      || firstCat;
    const pools = settings.budgetPools || DEFAULT_BUDGET_POOLS;
    const firstPool = baseDepartment || pools[0]?.name || 'Inventory & Parts';
    const secondPool = pools.find(p => p.name !== firstPool && p.type !== 'savings')?.name || firstPool;
    return [
      {
        id: `sp_${Date.now()}_1`,
        category: firstCat,
        department: isBusinessMode ? firstPool : '',
        amount: '',
        label: '',
        necessity: isBusinessMode ? 3 : getDefaultNecessityForCategory(firstCat, settings.categoryNecessityDefaults)
      },
      {
        id: `sp_${Date.now()}_2`,
        category: secondCat,
        department: isBusinessMode ? secondPool : '',
        amount: '',
        label: '',
        necessity: isBusinessMode ? 3 : getDefaultNecessityForCategory(secondCat, settings.categoryNecessityDefaults)
      }
    ];
  };

  const computePoolAllocationsJson = (amtNum, targetDept) => {
    if (targetDept === 'General Fund') return '{}';
    const allocMap = {};
    if (!targetDept || targetDept === 'Auto-Allocated') {
      const activePoolsList = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
        ? settings.budgetPools
        : DEFAULT_BUDGET_POOLS;
      const totalCents = Math.round(amtNum * 100);
      const totalPct = activePoolsList.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
      const poolCents = activePoolsList.map(p => {
        const pct = Number(p.percentage) || 0;
        const baseCents = totalPct > 0 ? Math.floor((totalCents * pct) / totalPct) : 0;
        return { name: p.name, pct, cents: baseCents };
      });
      const remainderCents = totalCents - poolCents.reduce((sum, p) => sum + p.cents, 0);
      if (remainderCents > 0 && poolCents.length > 0) {
        const eligible = poolCents.filter(p => p.pct > 0);
        const targets = (eligible.length > 0 ? eligible : poolCents).slice().sort((a, b) => a.pct - b.pct);
        for (let i = 0; i < remainderCents; i++) {
          targets[i % targets.length].cents += 1;
        }
      }
      poolCents.forEach(p => {
        allocMap[p.name] = Number((p.cents / 100).toFixed(2));
      });
    } else {
      allocMap[targetDept] = Number(amtNum.toFixed(2));
    }
    return JSON.stringify(allocMap);
  };

  const resetTransactionFormState = () => {
    setAppliedTagRuleNotice('');
    setForm({
      date: new Date(),
      description: '',
      amount: '',
      necessity: (settings.appMode === 'business') ? 3 : getDefaultNecessityForCategory('Groceries', settings.categoryNecessityDefaults),
      method: isBusinessMode
        ? ((settings.businessPaymentMethods && settings.businessPaymentMethods.find(m => m !== 'Internal')) || '')
        : ((settings.paymentMethods && settings.paymentMethods[0]) || ''),
      category: isBusinessMode
        ? ((settings.businessCategories && settings.businessCategories[0]) || '')
        : 'Groceries',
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
    setIsSplitMode(false);
    setEditingSplitGroupId(null);
    setSplitItems([]);
    setQuickProductOpen(false);
    setQuickToolOpen(false);
  };

  const handleEditSplitGroup = (groupId) => {
    const groupRows = transactions
      .filter(tx => tx.split_group_id === groupId)
      .sort((a, b) => Number(a.id) - Number(b.id));
    if (groupRows.length === 0) return;

    const first = groupRows[0];
    const totalAmt = Number(groupRows.reduce((s, r) => s + (Number(r.amount) || 0), 0).toFixed(2));
    const totalMiles = Number(groupRows.reduce((s, r) => s + (Number(r.miles) || 0), 0).toFixed(1));
    const totalReimb = Number(groupRows.reduce((s, r) => s + (Number(r.reimbursement_amount) || 0), 0).toFixed(2));

    // Extract shared base description if items follow "Base — Label" format
    const sep = ' — ';
    const baseParts = groupRows.map(r => (r.description || '').split(sep)[0].trim());
    const sharedBase = baseParts.every(p => p && p === baseParts[0]) ? baseParts[0] : (first.description || '');

    setEditingId(null);
    setEditingSplitGroupId(groupId);
    setIsSplitMode(true);
    setForm({
      date: parseLocalDate(first.date) || new Date(),
      description: sharedBase,
      amount: totalAmt,
      necessity: first.necessity || 3,
      method: first.method || '',
      category: first.category || (isBusinessMode ? '' : 'Groceries'),
      user: first.user || settings.users[0]?.name || 'User 1',
      tag: first.tag || '',
      notes: first.notes || '',
      is_reimbursed: Boolean(first.is_reimbursed),
      reimbursement_amount: totalReimb || '',
      ledger_scope: first.ledger_scope || ledgerScope,
      transaction_type: first.transaction_type || 'expense',
      to_party: first.to_party || '',
      from_party: first.from_party || '',
      customer: first.customer || '',
      invoice_ref: first.invoice_ref || '',
      department: first.department || '',
      miles: totalMiles > 0 ? totalMiles : '',
      location: first.location || '',
      nextcloud_file_url: first.nextcloud_file_url || '',
      nextcloud_file_path: first.nextcloud_file_path || '',
      inventory_item_id: null,
      inventory_quantity: 0,
      unit_cost_at_sale: 0
    });
    setSplitItems(groupRows.map((r, idx) => {
      const parts = (r.description || '').split(sep);
      const extractedLabel = parts.length > 1 && parts[0].trim() === sharedBase
        ? parts.slice(1).join(sep).trim()
        : (r.description !== sharedBase ? (r.description || '') : '');
      return {
        id: `sp_edit_${r.id}_${idx}`,
        category: r.category || (isBusinessMode ? '' : 'Groceries'),
        department: r.department || (isBusinessMode ? ((first.transaction_type === 'sale') ? 'Auto-Allocated' : (settings.budgetPools?.[0]?.name || 'Marketing & Ads')) : ''),
        amount: Number(r.amount || 0),
        label: extractedLabel,
        necessity: r.necessity || 3
      };
    }));
    if (!opened) toggleForm();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSplitGroup = async (groupId) => {
    const count = transactions.filter(t => t.split_group_id === groupId).length;
    if (!confirm(`Delete all ${count} linked lines in this split receipt?`)) return;
    setTransactions(prev => prev.filter(t => t.split_group_id !== groupId));
    try {
      if (isStandalone) {
        const nextLocal = getLocalData('budgetstar_transactions').filter(t => t.split_group_id !== groupId);
        setLocalData('budgetstar_transactions', nextLocal);
      } else {
        const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
        const authConfig = await getAuthConfig();
        await axios.delete(`${baseUrl}/api/transactions/split/${encodeURIComponent(groupId)}`, authConfig);
      }
      if (editingSplitGroupId === groupId) {
        resetTransactionFormState();
        if (opened) toggleForm();
      }
      fetchTransactions();
      if (isBusinessMode) fetchProducts();
    } catch (error) {
      console.error("Error deleting split group:", error);
      alert("Failed to delete split receipt: " + (error.response?.data?.detail || error.message));
      fetchTransactions();
    }
  };

  // Transaction CRUD Handlers
  const handleSubmit = async () => {
    if (isSubmitting) return;
    const txTypePrecheck = isBusinessMode ? (form.transaction_type || 'expense') : (form.category === 'Income' ? 'sale' : 'expense');

    // Handle Split Receipt submission (Personal & Business)
    if (isSplitMode) {
      const cleanBaseDesc = (form.description || '').trim();
      if (!cleanBaseDesc) {
        alert("Please enter a receipt / store description.");
        return;
      }
      const validRows = splitItems
        .map(row => ({
          ...row,
          numAmt: parseFloat(row.amount)
        }))
        .filter(row => !isNaN(row.numAmt) && row.numAmt > 0);

      const minRequired = editingSplitGroupId ? 1 : 2;
      if (validRows.length < minRequired) {
        alert(`Please enter at least ${minRequired} split lines with amounts greater than $0.00.`);
        return;
      }

      const splitSumCents = validRows.reduce((s, r) => s + Math.round(r.numAmt * 100), 0);
      const targetTotalNum = parseFloat(form.amount);
      if (form.amount !== '' && form.amount !== null && !isNaN(targetTotalNum) && targetTotalNum > 0) {
        const targetCents = Math.round(targetTotalNum * 100);
        if (Math.abs(splitSumCents - targetCents) > 0) {
          const diff = ((targetCents - splitSumCents) / 100).toFixed(2);
          alert(`Split lines total $${(splitSumCents / 100).toFixed(2)}, which doesn't match the Receipt Total of $${(targetCents / 100).toFixed(2)} (${Number(diff) > 0 ? `$${diff} remaining` : `over by $${Math.abs(Number(diff)).toFixed(2)}`}).`);
          return;
        }
      }

      setIsSubmitting(true);
      try {
        const txType = isBusinessMode ? (form.transaction_type || 'expense') : 'expense';
        const totalReceiptAmt = splitSumCents / 100;
        const parsedReimbTotal = parseFloat(form.reimbursement_amount) || 0;
        const isEmpReimb = isBusinessMode && (form.method || '').toLowerCase().includes('reimbur');
        const groupId = editingSplitGroupId || `split_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const payloads = validRows.map((row, idx) => {
          const amt = Number(row.numAmt.toFixed(2));
          const label = (row.label || '').trim();
          const rowDesc = label ? `${cleanBaseDesc} — ${label}` : cleanBaseDesc;
          const rowDept = isBusinessMode
            ? (txType === 'sale' ? (row.department || 'Auto-Allocated') : (row.department || row.category || null))
            : null;
          const rowPoolAlloc = (isBusinessMode && txType === 'sale')
            ? computePoolAllocationsJson(amt, rowDept || 'Auto-Allocated')
            : null;
          let rowReimbAmt = 0;
          if (isBusinessMode) {
            rowReimbAmt = (isEmpReimb && form.is_reimbursed) ? amt : 0;
          } else if (form.is_reimbursed && totalReceiptAmt > 0 && parsedReimbTotal > 0) {
            rowReimbAmt = Number(((amt / totalReceiptAmt) * parsedReimbTotal).toFixed(2));
          }
          return {
            date: formatLocalDate(form.date || new Date()),
            description: rowDesc,
            amount: amt,
            necessity: isBusinessMode ? 3 : parseInt(row.necessity || getDefaultNecessityForCategory(row.category, settings.categoryNecessityDefaults) || 3, 10),
            method: form.method || '',
            category: row.category || (isBusinessMode ? 'Operations' : 'Other'),
            user: form.user || settings.users[0]?.name || 'User 1',
            tag: form.tag || null,
            notes: form.notes || null,
            is_reimbursed: isBusinessMode ? (isEmpReimb ? Boolean(form.is_reimbursed) : false) : Boolean(form.is_reimbursed),
            reimbursement_amount: rowReimbAmt,
            ledger_scope: ledgerScope,
            transaction_type: txType,
            to_party: isBusinessMode && txType !== 'sale' ? (form.to_party || null) : null,
            from_party: null,
            customer: isBusinessMode && txType === 'sale' ? (form.customer || null) : null,
            invoice_ref: isBusinessMode ? (form.invoice_ref || null) : null,
            department: rowDept,
            // Only attach miles to the first line so business mileage is never multiplied across split items
            miles: isBusinessMode && idx === 0 ? (parseFloat(form.miles) || 0.0) : 0.0,
            location: isBusinessMode ? (form.location || null) : null,
            nextcloud_file_url: form.nextcloud_file_url || null,
            nextcloud_file_path: form.nextcloud_file_path || null,
            pool_allocations: rowPoolAlloc,
            inventory_item_id: null,
            inventory_quantity: 0,
            unit_cost_at_sale: 0,
            split_group_id: validRows.length >= 2 ? groupId : null
          };
        });

        if (isStandalone) {
          const existingLocal = getLocalData('budgetstar_transactions');
          const filteredLocal = editingSplitGroupId
            ? existingLocal.filter(t => t.split_group_id !== editingSplitGroupId)
            : existingLocal;
          const nowBase = Date.now();
          const createdLocal = payloads.map((p, idx) => ({ ...p, id: nowBase + idx }));
          const nextLocal = [...createdLocal, ...filteredLocal];
          setLocalData('budgetstar_transactions', nextLocal);
          setTransactions(nextLocal);
        } else {
          const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
          const authConfig = await getAuthConfig();
          if (editingSplitGroupId) {
            await axios.put(`${baseUrl}/api/transactions/split/${encodeURIComponent(editingSplitGroupId)}`, { items: payloads }, authConfig);
          } else {
            await axios.post(`${baseUrl}/api/transactions/split`, { items: payloads }, authConfig);
          }
        }

        resetTransactionFormState();
        if (opened) toggleForm();
        fetchTransactions();
        if (isBusinessMode) fetchProducts();
      } catch (error) {
        console.error("Error saving split transaction:", error);
        alert("Failed to save split transaction: " + (error.response?.data?.detail || error.message));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const numericAmt = parseFloat(form.amount);
    if (form.amount === '' || form.amount === null || isNaN(numericAmt) || numericAmt <= 0) {
      alert("Please enter a valid amount greater than 0.");
      return;
    }
    if (txTypePrecheck === 'transfer') {
      if (!form.from_party || !form.department) {
        alert("Please select both a Transfer From Pool and Transfer To Pool.");
        return;
      }
      if (form.from_party === form.department) {
        alert("Transfer From Pool and Transfer To Pool must be different.");
        return;
      }
    }
    const cleanDescription = (form.description || '').trim() ||
      (txTypePrecheck === 'transfer' ? `Transfer: ${form.from_party} -> ${form.department}` : '');
    if (!cleanDescription) {
      alert("Please enter a transaction description.");
      return;
    }
    setIsSubmitting(true);
    try {
      const txType = isBusinessMode ? (form.transaction_type || 'expense') : (form.category === 'Income' ? 'sale' : 'expense');
      let linkedProdId = form.inventory_item_id ? parseInt(form.inventory_item_id) : null;
      let linkedProd = linkedProdId ? products.find(p => Number(p.id) === linkedProdId) : null;
      let invQty = linkedProdId ? (parseInt(form.inventory_quantity) || 1) : 0;

      // Auto-create & link a new Workshop Tool if the quick-create panel is filled out on a Business Expense
      if (isBusinessMode && txType === 'expense' && !linkedProdId && quickToolOpen && quickToolForm.name?.trim()) {
        const toolQty = Math.max(1, parseInt(quickToolForm.stock_quantity, 10) || 1);
        const toolCost = quickToolForm.cost_price !== '' && quickToolForm.cost_price !== null
          ? (parseFloat(quickToolForm.cost_price) || 0)
          : (parseFloat(form.amount) || 0);
        const toolPayload = {
          item_type: 'tool',
          is_stock_item: false,
          sku: (quickToolForm.sku || '').trim() || null,
          name: quickToolForm.name.trim(),
          category: (quickToolForm.category || '').trim(),
          cost_price: toolCost,
          selling_price: 0,
          stock_quantity: toolQty,
          reorder_threshold: 0,
          tested_status: 'Working',
          source_location: (quickToolForm.source_location || '').trim() || null,
          listing_channel: null,
          description: (quickToolForm.description || '').trim() || null,
          is_active: true
        };
        const toolRes = await performSave('products', 'budgetstar_products', toolPayload, null, false);
        const createdTool = isStandalone ? toolRes?.data?.[0] : toolRes?.data;
        if (createdTool?.id) {
          linkedProdId = createdTool.id;
          linkedProd = createdTool;
          invQty = toolQty;
        }
        setQuickToolOpen(false);
      }

      // Auto-create & link a new Inventory Product if the quick-create panel is filled out on a Business Expense
      if (isBusinessMode && txType === 'expense' && !linkedProdId && quickProductOpen && quickProductForm.name?.trim()) {
        const prodQty = Math.max(1, parseInt(quickProductForm.stock_quantity, 10) || 1);
        const prodCost = quickProductForm.cost_price !== '' && quickProductForm.cost_price !== null
          ? (parseFloat(quickProductForm.cost_price) || 0)
          : (parseFloat(form.amount) || 0);
        const isStockItem = Boolean(quickProductForm.is_stock_item);
        const prodPayload = {
          item_type: 'inventory',
          is_stock_item: isStockItem,
          sku: (quickProductForm.sku || '').trim() || null,
          name: quickProductForm.name.trim(),
          category: (quickProductForm.category || '').trim() || '',
          cost_price: prodCost,
          selling_price: parseFloat(quickProductForm.selling_price) || 0,
          stock_quantity: prodQty,
          reorder_threshold: isStockItem ? 5 : 0,
          tested_status: quickProductForm.tested_status || 'Untested',
          source_location: (quickProductForm.source_location || '').trim() || null,
          listing_channel: normalizeListingChannelLabel(quickProductForm.listing_channel),
          description: null,
          is_active: true
        };
        const prodRes = await performSave('products', 'budgetstar_products', prodPayload, null, false);
        const createdProd = isStandalone ? prodRes?.data?.[0] : prodRes?.data;
        if (createdProd?.id) {
          linkedProdId = createdProd.id;
          linkedProd = createdProd;
          invQty = prodQty;
        }
        setQuickProductOpen(false);
      }

      // Validate local stock before submitting sale
      if (isBusinessMode && txType === 'sale' && linkedProd && !editingId) {
        if ((linkedProd.stock_quantity || 0) < invQty) {
          setIsSubmitting(false);
          return alert(`Insufficient stock for "${linkedProd.name}". Available: ${linkedProd.stock_quantity}, requested: ${invQty}.`);
        }
      }

      let poolAllocationsJson = null;
      if (isBusinessMode && txType === 'sale') {
        const existingTx = editingId ? transactions.find(tx => String(tx.id) === String(editingId)) : null;
        const amtNum = parseFloat(form.amount) || 0;
        const targetDept = form.department || 'Auto-Allocated';
        const sameAmount = existingTx && Math.abs((parseFloat(existingTx.amount) || 0) - amtNum) < 0.005;
        const sameDept = existingTx && (existingTx.department || 'Auto-Allocated') === targetDept;

        if (existingTx?.pool_allocations && sameAmount && sameDept) {
          poolAllocationsJson = existingTx.pool_allocations;
        } else if (targetDept === 'General Fund') {
          poolAllocationsJson = '{}';
        } else {
          const allocMap = {};
          if (!targetDept || targetDept === 'Auto-Allocated') {
            const activePoolsList = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
              ? settings.budgetPools
              : DEFAULT_BUDGET_POOLS;
            const totalCents = Math.round(amtNum * 100);
            const totalPct = activePoolsList.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
            const poolCents = activePoolsList.map(p => {
              const pct = Number(p.percentage) || 0;
              const baseCents = totalPct > 0 ? Math.floor((totalCents * pct) / totalPct) : 0;
              return { name: p.name, pct, cents: baseCents };
            });
            let remainderCents = totalCents - poolCents.reduce((sum, p) => sum + p.cents, 0);
            if (remainderCents > 0 && poolCents.length > 0) {
              const eligible = poolCents.filter(p => p.pct > 0);
              const targets = (eligible.length > 0 ? eligible : poolCents)
                .slice()
                .sort((a, b) => a.pct - b.pct);
              for (let i = 0; i < remainderCents; i++) {
                targets[i % targets.length].cents += 1;
              }
            }
            poolCents.forEach(p => {
              allocMap[p.name] = Number((p.cents / 100).toFixed(2));
            });
          } else {
            allocMap[targetDept] = Number(amtNum.toFixed(2));
          }
          poolAllocationsJson = JSON.stringify(allocMap);
        }
      }

      const payload = {
        date: formatLocalDate(form.date || new Date()),
        description: cleanDescription,
        amount: parseFloat(form.amount),
        necessity: isBusinessMode ? 3 : parseInt(form.necessity || 3),
        method: form.method || (txType === 'transfer' ? 'Internal' : ''),
        category: txType === 'transfer' ? (form.category || 'Internal Transfer') : form.category,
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
        to_party: isBusinessMode && txType !== 'transfer' ? (form.to_party || null) : null,
        from_party: isBusinessMode && txType === 'transfer' ? (form.from_party || null) : null,
        customer: isBusinessMode && txType === 'sale' ? (form.customer || null) : null,
        invoice_ref: isBusinessMode ? (form.invoice_ref || null) : null,
        department: isBusinessMode ? (txType === 'sale' ? (form.department || 'Auto-Allocated') : (form.department || form.category || null)) : null,
        miles: isBusinessMode ? (parseFloat(form.miles) || 0.0) : 0.0,
        location: isBusinessMode ? (form.location || null) : null,
        nextcloud_file_url: form.nextcloud_file_url || null,
        nextcloud_file_path: form.nextcloud_file_path || null,
        pool_allocations: poolAllocationsJson,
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

      resetTransactionFormState();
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
  const handleImportSpreadsheet = async (mode = 'append', file = null) => {
    if (importingSpreadsheet) return;
    setImportingSpreadsheet(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '');
      const authConfig = await getAuthConfig();
      let body = null;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        body = formData;
      }
      const res = await axios.post(`${baseUrl}/api/business/import-spreadsheet?mode=${mode}`, body, authConfig);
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
        categories: [allCategories[0] || (isBusinessMode ? '' : 'Groceries')].filter(Boolean),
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

  // Recurring Auto-Log Engine (runs when data loads or recurrings change)
  useEffect(() => {
    if (!transactionsLoaded || !recurringsLoaded || autoLoggingRef.current) return;
    if (!Array.isArray(recurrings) || recurrings.length === 0) return;

    const todayLocal = parseLocalDate(new Date()) || new Date();
    const todayStr = formatLocalDate(todayLocal);
    const minWindowDate = dayjs(todayLocal).subtract(60, 'day').format('YYYY-MM-DD');

    const pendingWork = [];
    for (const r of recurrings) {
      if (r.auto_log === false) continue;
      const sched = parseRecurringSchedule(r.day, r.period, r.auto_log_start);
      if (!sched) continue;

      const startStr = r.auto_log_start || todayStr;
      const lowerStr = startStr > minWindowDate ? startStr : minWindowDate;
      if (lowerStr > todayStr) continue;

      const lowerDate = parseLocalDate(lowerStr);
      if (!lowerDate) continue;

      const dueDates = [];
      let cursor = new Date(lowerDate.getFullYear(), lowerDate.getMonth(), lowerDate.getDate(), 12, 0, 0);
      while (formatLocalDate(cursor) <= todayStr) {
        const ds = formatLocalDate(cursor);
        if ((!r.last_logged_date || ds > r.last_logged_date) && doesDateMatchRecurring(cursor, sched)) {
          dueDates.push(ds);
        }
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1, 12, 0, 0);
      }

      if (dueDates.length > 0) {
        pendingWork.push({ rec: r, dueDates, startStr });
      }
    }

    if (pendingWork.length === 0) return;

    autoLoggingRef.current = true;
    (async () => {
      let postedCount = 0;
      const postedLabels = [];
      try {
        for (const { rec, dueDates, startStr } of pendingWork) {
          const scope = (rec.ledger_scope || 'personal').toLowerCase().trim();
          const fallbackMethod = scope === 'business'
            ? ((settings.businessPaymentMethods && settings.businessPaymentMethods[0]) || '')
            : ((settings.paymentMethods && settings.paymentMethods[0]) || '');
          const payMethod = rec.method || fallbackMethod;

          let latestLogged = rec.last_logged_date || '';
          for (const ds of dueDates) {
            const memKey = `${rec.id}|${ds}`;
            if (autoLoggedKeysRef.current.has(memKey)) continue;
            autoLoggedKeysRef.current.add(memKey);

            const alreadyExists = transactions.some(t =>
              (t.ledger_scope || 'personal') === scope &&
              t.date === ds &&
              (
                (t.notes && t.notes.includes(`[Auto-Subscription #${rec.id}]`)) ||
                ((t.description || '').toLowerCase() === (rec.name || '').toLowerCase() && Math.abs((parseFloat(t.amount) || 0) - (parseFloat(rec.amount) || 0)) < 0.01)
              )
            );

            if (!alreadyExists) {
              const autoTag = `[Auto-Subscription #${rec.id}]`;
              const txPayload = {
                date: ds,
                description: rec.name,
                amount: parseFloat(rec.amount) || 0,
                necessity: getDefaultNecessityForCategory(rec.category, settings.categoryNecessityDefaults),
                method: payMethod,
                category: rec.category || 'Subscription',
                user: rec.user || settings.users?.[0]?.name || 'User 1',
                notes: rec.notes ? `${rec.notes} ${autoTag}` : autoTag,
                is_reimbursed: false,
                reimbursement_amount: 0,
                ledger_scope: scope,
                transaction_type: 'expense',
                department: scope === 'business' ? (rec.category || 'Operations') : null,
                miles: 0.0
              };
              await performSave('transactions', 'budgetstar_transactions', txPayload);
              postedCount++;
              postedLabels.push(`${rec.name} ($${Number(rec.amount || 0).toFixed(2)})`);
            }
            if (!latestLogged || ds > latestLogged) latestLogged = ds;
          }

          if (latestLogged && (latestLogged !== (rec.last_logged_date || '') || !rec.auto_log_start)) {
            const recUpdate = {
              name: rec.name,
              amount: parseFloat(rec.amount) || 0,
              category: rec.category,
              period: rec.period || 'month',
              notes: rec.notes || null,
              day: rec.day || null,
              method: rec.method || fallbackMethod,
              auto_log: rec.auto_log !== false,
              auto_log_start: startStr,
              last_logged_date: latestLogged,
              user: rec.user || settings.users?.[0]?.name || 'User 1',
              ledger_scope: scope
            };
            await performSave('recurrings', 'budgetstar_recurrings', recUpdate, rec.id, true);
          }
        }

        if (postedCount > 0) {
          await fetchTransactions();
          await fetchRecurrings();
          setDemoNotice(`Auto-logged ${postedCount} recurring transaction${postedCount === 1 ? '' : 's'}: ${postedLabels.slice(0, 3).join(', ')}${postedLabels.length > 3 ? '...' : ''}`);
          setTimeout(() => setDemoNotice(null), 5000);
        } else {
          await fetchRecurrings();
        }
      } catch (err) {
        console.error("Failed to auto-log recurring subscriptions:", err);
      } finally {
        autoLoggingRef.current = false;
      }
    })();
  }, [transactionsLoaded, recurringsLoaded, recurrings, isStandalone, isSignedIn]);

  // Recurring CRUD Handlers
  const handleRecurringSubmit = async () => {
    if (isSubmitting) return;
    if (!recurringForm.name || !recurringForm.amount) return;
    setIsSubmitting(true);
    try {
      const todayStr = formatLocalDate(new Date());
      const defaultMethod = isBusinessMode
        ? ((settings.businessPaymentMethods && settings.businessPaymentMethods[0]) || '')
        : ((settings.paymentMethods && settings.paymentMethods[0]) || '');
      const payload = {
        name: recurringForm.name.trim(),
        amount: parseFloat(recurringForm.amount),
        category: recurringForm.category,
        period: recurringForm.period || 'month',
        notes: recurringForm.notes || null,
        day: recurringForm.day ? String(recurringForm.day).trim() : null,
        method: recurringForm.method || defaultMethod,
        auto_log: recurringForm.auto_log !== false,
        auto_log_start: editingRecurring?.auto_log_start || todayStr,
        last_logged_date: editingRecurring?.last_logged_date || null,
        user: settings.users?.[0]?.name || 'User 1',
        ledger_scope: ledgerScope
      };

      await performSave('recurrings', 'budgetstar_recurrings', payload, editingRecurring?.id, !!editingRecurring);

      setRecurringForm({
        name: '',
        category: isBusinessMode ? 'Operations' : 'Subscription',
        amount: 10,
        period: 'month',
        notes: '',
        day: '1st',
        method: defaultMethod,
        auto_log: true
      });
      setEditingRecurring(null);
      await fetchRecurrings();
    } catch (error) {
      console.error("Error saving recurring subscription:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogRecurringNow = async (r) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const todayStr = formatLocalDate(new Date());
      const scope = (r.ledger_scope || ledgerScope).toLowerCase().trim();
      const defaultMethod = scope === 'business'
        ? ((settings.businessPaymentMethods && settings.businessPaymentMethods[0]) || '')
        : ((settings.paymentMethods && settings.paymentMethods[0]) || '');
      const txPayload = {
        date: todayStr,
        description: r.name,
        amount: parseFloat(r.amount) || 0,
        necessity: getDefaultNecessityForCategory(r.category, settings.categoryNecessityDefaults),
        method: r.method || defaultMethod,
        category: r.category || 'Subscription',
        user: r.user || settings.users?.[0]?.name || 'User 1',
        notes: r.notes ? `${r.notes} [Subscription]` : `[Subscription]`,
        is_reimbursed: false,
        reimbursement_amount: 0,
        ledger_scope: scope,
        transaction_type: 'expense',
        department: scope === 'business' ? (r.category || 'Operations') : null,
        miles: 0.0
      };
      await performSave('transactions', 'budgetstar_transactions', txPayload);
      await fetchTransactions();
      setDemoNotice(`Logged "${r.name}" ($${Number(r.amount || 0).toFixed(2)}) via ${txPayload.method} for ${todayStr}.`);
      setTimeout(() => setDemoNotice(null), 4000);
    } catch (err) {
      console.error("Error logging recurring payment now:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRecurring = async (id) => {
    if (confirm('Delete this recurring subscription?')) {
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
        purchase_date: formatLocalDate(assetForm.purchase_date),
        updated_at: formatLocalDate(assetForm.updated_at),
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
        date: formatLocalDate(savingForm.date),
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
            { id: 101, item_type: 'inventory', is_stock_item: true, sku: 'SSD-NVME-1TB', name: '1TB NVMe Gen4 SSD Upgrade Kit', category: 'Parts & Materials', cost_price: 52.00, selling_price: 95.00, stock_quantity: 14, reorder_threshold: 5, description: 'High-speed M.2 SSD for laptop refurbishing', is_active: true, is_sample: true },
            { id: 102, item_type: 'inventory', is_stock_item: true, sku: 'BAT-TP-T480', name: 'Replacement ThinkPad Extended Battery', category: 'Parts & Materials', cost_price: 28.50, selling_price: 65.00, stock_quantity: 8, reorder_threshold: 4, description: '72Wh external hot-swap Li-Ion battery', is_active: true, is_sample: true },
            { id: 103, item_type: 'inventory', is_stock_item: true, sku: 'CBL-USBC-100W', name: 'Braided 100W USB-C PD Workshop Cable', category: 'Accessories', cost_price: 4.20, selling_price: 15.00, stock_quantity: 3, reorder_threshold: 6, description: '2-meter silicone braided power cable', is_active: true, is_sample: true },
            { id: 104, item_type: 'tool', is_stock_item: false, sku: 'TL-IFIXIT-PRO', name: 'iFixit Pro Tech Toolkit', category: 'Hand Tools', cost_price: 74.95, selling_price: 0, stock_quantity: 1, reorder_threshold: 0, tested_status: 'Working', source_location: 'Workbench', description: '64-bit precision driver set, spudgers & anti-static wrist strap', is_active: true, is_sample: true },
            { id: 105, item_type: 'tool', is_stock_item: false, sku: 'TL-HAKKO-888D', name: 'Hakko FX-888D Soldering Station', category: 'Soldering & Electronics', cost_price: 119.00, selling_price: 0, stock_quantity: 1, reorder_threshold: 0, tested_status: 'Working', source_location: 'Workbench', description: 'Digital 70W soldering station with brass tip cleaner', is_active: true, is_sample: true }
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
            notes: 'Sample demonstration record',
            is_sample: true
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
  const csvEscape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const normalizeCsvDate = (raw) => {
    const s = (raw || '').trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const slashYMD = s.match(/^(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})/);
    if (slashYMD) {
      return `${slashYMD[1]}-${slashYMD[2].padStart(2, '0')}-${slashYMD[3].padStart(2, '0')}`;
    }
    const mdy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (mdy) {
      const yr = mdy[3].length === 2 ? `20${mdy[3]}` : mdy[3];
      return `${yr}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
    }
    const parsed = dayjs(s);
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : '';
  };

  const handleExportCSV = () => {
    if (scopedTransactions.length === 0) return alert("No transactions in current ledger to export.");
    const headers = ["Date", "Scope", "Type", "Description", "Amount", "Category", "Tag", "Department", "ToParty", "FromParty", "Customer", "InvoiceRef", "Method", "User", "Necessity", "Notes", "Reimbursed", "ReimbursementAmount"];
    const rows = scopedTransactions.map(t => [
      csvEscape(t.date),
      csvEscape(t.ledger_scope || 'personal'),
      csvEscape(t.transaction_type || 'expense'),
      csvEscape(t.description || ''),
      t.amount,
      csvEscape(t.category || ''),
      csvEscape(t.tag || ''),
      csvEscape(t.department || ''),
      csvEscape(t.to_party || ''),
      csvEscape(t.from_party || ''),
      csvEscape(t.customer || ''),
      csvEscape(t.invoice_ref || ''),
      csvEscape(t.method || ''),
      csvEscape(t.user || 'User 1'),
      t.necessity ?? 3,
      csvEscape(t.notes || ''),
      t.is_reimbursed ? 1 : 0,
      t.reimbursement_amount || 0
    ]);
    const csvStr = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `budgetstar_${ledgerScope}_transactions_${dayjs().format('YYYY-MM-DD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseCsvLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = String(event.target.result || '').replace(/^\uFEFF/, '');
        const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length <= 1) return alert("CSV file appears to be empty.");

        const rawHeaders = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
        const hasNamedHeaders = rawHeaders.includes('date') && (rawHeaders.includes('description') || rawHeaders.includes('memo') || rawHeaders.includes('merchant')) && rawHeaders.includes('amount');
        const col = (nameList, fallbackIdx) => {
          if (!hasNamedHeaders) return fallbackIdx;
          for (const name of nameList) {
            const idx = rawHeaders.indexOf(name);
            if (idx !== -1) return idx;
          }
          return -1;
        };

        const defaultImportMethod = isBusinessMode
          ? (settings.businessPaymentMethods?.[0] || '')
          : (settings.paymentMethods?.[0] || '');

        let imported = 0;
        let skipped = 0;
        const rowErrors = [];
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          const getVal = (nameList, fallbackIdx, defVal = '') => {
            const idx = col(nameList, fallbackIdx);
            return (idx >= 0 && idx < parts.length && parts[idx] !== '') ? parts[idx] : defVal;
          };

          const rawDateVal = getVal(['date'], 0);
          const dateVal = normalizeCsvDate(rawDateVal);
          const descVal = getVal(['description', 'memo', 'merchant'], 1);
          const amtRaw = getVal(['amount'], 2).replace(/[$,\s]/g, '');
          const parsedAmt = parseFloat(amtRaw);

          if (!dateVal || !descVal || isNaN(parsedAmt)) {
            skipped++;
            continue;
          }

          let categoryVal = getVal(['category'], 3, '');
          const tagVal = getVal(['tag', 'tags', 'subcategory'], -1, '') || '';
          const explicitType = getVal(['type', 'transactiontype'], -1, '').toLowerCase();
          const reimbRaw = getVal(['reimbursed', 'isreimbursed'], 8, '0').toLowerCase();
          const rowScopeRaw = (getVal(['scope', 'ledgerscope'], -1, ledgerScope) || ledgerScope).toLowerCase();
          const rowScope = rowScopeRaw === 'business' ? 'business' : 'personal';
          let deptVal = getVal(['department', 'pool', 'budgetpool'], -1, '') || null;
          let methodVal = getVal(['method', 'paymentmethod', 'account'], 4, '');
          let necessityVal = parseInt(getVal(['necessity', 'rating'], 6, ''), 10);

          // Apply matching Tag Condition (Auto-Fill Rule) if tag matches
          if (tagVal && Array.isArray(settings.tagConditions)) {
            const rule = settings.tagConditions.find(
              r => (r.scope || 'personal') === rowScope && (r.tag || '').trim().toLowerCase() === tagVal.trim().toLowerCase()
            );
            if (rule) {
              if (rule.category && (!categoryVal || ['miscellaneous', 'other'].includes(categoryVal.toLowerCase()))) {
                categoryVal = rule.category;
              }
              if (rowScope === 'personal' && rule.necessity !== '' && rule.necessity !== null && rule.necessity !== undefined && (isNaN(necessityVal) || necessityVal <= 0)) {
                necessityVal = Math.min(5, Math.max(1, Number(rule.necessity)));
              }
              if (rowScope === 'business' && rule.department && !deptVal) {
                deptVal = rule.department;
              }
              if (rule.method && !methodVal) {
                methodVal = rule.method;
              }
            }
          }

          if (!categoryVal) {
            categoryVal = rowScope === 'business' ? 'Operations' : 'Other';
          }
          if (!methodVal) {
            methodVal = defaultImportMethod;
          }
          if (isNaN(necessityVal) || necessityVal < 1 || necessityVal > 5) {
            necessityVal = getDefaultNecessityForCategory(categoryVal, settings.categoryNecessityDefaults);
          }

          const catLower = categoryVal.toLowerCase();
          const txType = explicitType || ((catLower === 'income' || catLower === 'sales / revenue' || catLower === 'sales revenue') ? 'sale' : 'expense');

          const payload = {
            date: dateVal,
            description: descVal,
            amount: Math.abs(parsedAmt),
            category: categoryVal,
            tag: tagVal || null,
            transaction_type: txType,
            department: deptVal,
            to_party: getVal(['toparty', 'vendor', 'payee'], -1, '') || null,
            from_party: getVal(['fromparty'], -1, '') || null,
            customer: getVal(['customer', 'client'], -1, '') || null,
            invoice_ref: getVal(['invoiceref', 'invoice'], -1, '') || null,
            method: methodVal,
            user: getVal(['user', 'member'], 5, settings.users?.[0]?.name || 'User 1'),
            necessity: necessityVal,
            notes: getVal(['notes', 'note'], 7, '') || null,
            is_reimbursed: reimbRaw === '1' || reimbRaw === 'true' || reimbRaw === 'yes',
            reimbursement_amount: parseFloat(getVal(['reimbursementamount'], 9, '0').replace(/[$,\s]/g, '')) || 0,
            ledger_scope: rowScope
          };
          try {
            await performSave('transactions', 'budgetstar_transactions', payload);
            imported++;
          } catch (rowErr) {
            skipped++;
            rowErrors.push(`Row ${i + 1}: ${rowErr.response?.data?.detail || rowErr.message}`);
          }
        }
        await fetchTransactions();
        const summaryMsg = `Added ${imported} transaction${imported === 1 ? '' : 's'} (existing transactions were kept).`
          + (skipped > 0 ? `\nSkipped ${skipped} invalid/failed row${skipped === 1 ? '' : 's'}.` : '')
          + (rowErrors.length > 0 ? `\nFirst error: ${rowErrors[0]}` : '');
        alert(summaryMsg);
      } catch (err) {
        console.error("CSV import error:", err);
        alert("Failed to parse CSV file: " + (err.message || "Unknown error"));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Smart Plain-Text / LLM CSV Parser & Preview (v2.5.6b Beta)
  const parseCsvTextForPreview = (rawText) => {
    const cleaned = String(rawText || '').replace(/^\uFEFF/, '').trim();
    if (!cleaned) return { rows: [], skippedCount: 0 };

    // Extract markdown ```csv ... ``` or ``` ... ``` block if present
    let csvBlock = cleaned;
    const fenceMatch = cleaned.match(/```(?:csv|txt|text)?\s*\r?\n([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1] && fenceMatch[1].trim()) {
      csvBlock = fenceMatch[1].trim();
    }

    const allLines = csvBlock
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.startsWith('```'));

    if (allLines.length === 0) return { rows: [], skippedCount: 0 };

    // Locate header line (skips conversational intro lines from ChatGPT/Claude/Gemini)
    let headerIdx = -1;
    let rawHeaders = [];
    for (let i = 0; i < allLines.length; i++) {
      const cols = parseCsvLine(allLines[i]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      if (cols.includes('date') && cols.includes('amount') && (cols.includes('description') || cols.includes('memo') || cols.includes('merchant'))) {
        headerIdx = i;
        rawHeaders = cols;
        break;
      }
    }

    const hasNamedHeaders = headerIdx !== -1;
    const startIdx = hasNamedHeaders ? headerIdx + 1 : 0;
    const col = (nameList, fallbackIdx) => {
      if (!hasNamedHeaders) return fallbackIdx;
      for (const name of nameList) {
        const idx = rawHeaders.indexOf(name);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const defaultImportMethod = isBusinessMode
      ? (settings.businessPaymentMethods?.[0] || '')
      : (settings.paymentMethods?.[0] || '');

    const rows = [];
    let skippedCount = 0;

    for (let i = startIdx; i < allLines.length; i++) {
      const parts = parseCsvLine(allLines[i]);
      if (parts.length < 3) {
        skippedCount++;
        continue;
      }
      const getVal = (nameList, fallbackIdx, defVal = '') => {
        const idx = col(nameList, fallbackIdx);
        return (idx >= 0 && idx < parts.length && parts[idx] !== '') ? parts[idx] : defVal;
      };

      const rawDateVal = getVal(['date'], 0);
      const dateVal = normalizeCsvDate(rawDateVal);
      const descVal = getVal(['description', 'memo', 'merchant'], 1);
      const amtRaw = getVal(['amount'], 2).replace(/[$,\s]/g, '');
      const parsedAmt = parseFloat(amtRaw);

      if (!dateVal || !descVal || isNaN(parsedAmt)) {
        skippedCount++;
        continue;
      }

      let categoryVal = getVal(['category'], 3, '');
      const tagVal = getVal(['tag', 'tags', 'subcategory'], -1, '') || '';
      const explicitType = getVal(['type', 'transactiontype'], -1, '').toLowerCase();
      const rowScopeRaw = (getVal(['scope', 'ledgerscope'], -1, ledgerScope) || ledgerScope).toLowerCase();
      const rowScope = rowScopeRaw === 'business' ? 'business' : 'personal';
      let deptVal = getVal(['department', 'pool', 'budgetpool'], -1, '') || null;
      let methodVal = getVal(['method', 'paymentmethod', 'account'], 4, '');
      let necessityVal = parseInt(getVal(['necessity', 'rating'], 6, ''), 10);
      let ruleApplied = false;

      // Apply matching Tag Condition (Auto-Fill Rule) if tag matches
      if (tagVal && Array.isArray(settings.tagConditions)) {
        const rule = settings.tagConditions.find(
          r => (r.scope || 'personal') === rowScope && (r.tag || '').trim().toLowerCase() === tagVal.trim().toLowerCase()
        );
        if (rule) {
          if (rule.category && (!categoryVal || ['miscellaneous', 'other'].includes(categoryVal.toLowerCase()))) {
            categoryVal = rule.category;
            ruleApplied = true;
          }
          if (rowScope === 'personal' && rule.necessity !== '' && rule.necessity !== null && rule.necessity !== undefined && (isNaN(necessityVal) || necessityVal <= 0)) {
            necessityVal = Math.min(5, Math.max(1, Number(rule.necessity)));
            ruleApplied = true;
          }
          if (rowScope === 'business' && rule.department && !deptVal) {
            deptVal = rule.department;
            ruleApplied = true;
          }
          if (rule.method && !methodVal) {
            methodVal = rule.method;
            ruleApplied = true;
          }
        }
      }

      if (!categoryVal) {
        categoryVal = rowScope === 'business' ? 'Operations' : 'Other';
      }
      if (!methodVal) {
        methodVal = defaultImportMethod;
      }
      if (isNaN(necessityVal) || necessityVal < 1 || necessityVal > 5) {
        necessityVal = getDefaultNecessityForCategory(categoryVal, settings.categoryNecessityDefaults);
      }

      const catLower = categoryVal.toLowerCase();
      const txType = explicitType || ((catLower === 'income' || catLower === 'sales / revenue' || catLower === 'sales revenue') ? 'sale' : 'expense');
      const reimbRaw = getVal(['reimbursed', 'isreimbursed'], 8, '0').toLowerCase();
      const absAmt = Math.abs(parsedAmt);

      // Duplicate check against existing transactions in the same scope
      const descNorm = descVal.trim().toLowerCase();
      let isPossibleDuplicate = false;
      let isExactDuplicate = false;
      for (const existing of transactions) {
        if ((existing.ledger_scope || 'personal').toLowerCase() !== rowScope) continue;
        if (existing.date === dateVal && Math.abs((Number(existing.amount) || 0) - absAmt) < 0.01) {
          isPossibleDuplicate = true;
          if ((existing.description || '').trim().toLowerCase() === descNorm) {
            isExactDuplicate = true;
            break;
          }
        }
      }

      rows.push({
        key: `${i}_${dateVal}_${absAmt}_${descVal.slice(0, 20)}`,
        lineNumber: i + 1,
        isPossibleDuplicate,
        isExactDuplicate,
        ruleApplied,
        payload: {
          date: dateVal,
          description: descVal,
          amount: absAmt,
          category: categoryVal,
          tag: tagVal || null,
          transaction_type: txType,
          department: deptVal,
          to_party: getVal(['toparty', 'vendor', 'payee'], -1, '') || null,
          from_party: getVal(['fromparty'], -1, '') || null,
          customer: getVal(['customer', 'client'], -1, '') || null,
          invoice_ref: getVal(['invoiceref', 'invoice'], -1, '') || null,
          method: methodVal,
          user: getVal(['user', 'member'], 5, settings.users?.[0]?.name || 'User 1'),
          necessity: necessityVal,
          notes: getVal(['notes', 'note'], 7, '') || null,
          is_reimbursed: reimbRaw === '1' || reimbRaw === 'true' || reimbRaw === 'yes',
          reimbursement_amount: parseFloat(getVal(['reimbursementamount'], 9, '0').replace(/[$,\s]/g, '')) || 0,
          ledger_scope: rowScope
        }
      });
    }

    return { rows, skippedCount };
  };

  const csvPastePreview = useMemo(
    () => parseCsvTextForPreview(csvPasteText),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [csvPasteText, ledgerScope, isBusinessMode, transactions, settings.tagConditions, settings.paymentMethods, settings.businessPaymentMethods, settings.users, settings.categoryNecessityDefaults]
  );

  useEffect(() => {
    const nextSel = {};
    csvPastePreview.rows.forEach(r => {
      nextSel[r.key] = !r.isExactDuplicate;
    });
    setCsvPasteSelectedKeys(nextSel);
  }, [csvPastePreview]);

  const openPasteCsvModal = () => {
    setCsvPasteResult(null);
    setCsvPasteModalOpen(true);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setCsvPasteText(clip);
        setCsvPasteResult(null);
      }
    } catch {
      setCsvPasteResult({ ok: false, message: 'Clipboard access was blocked by the browser. Press Ctrl+V / Cmd+V directly in the text box below.' });
    }
  };

  const handleConfirmPasteCsvImport = async () => {
    if (csvPasteImporting) return;
    const selectedRows = csvPastePreview.rows.filter(r => csvPasteSelectedKeys[r.key]);
    if (selectedRows.length === 0) return;

    setCsvPasteImporting(true);
    setCsvPasteResult(null);
    let imported = 0;
    let failed = 0;
    let firstErr = '';

    try {
      for (const row of selectedRows) {
        try {
          await performSave('transactions', 'budgetstar_transactions', row.payload);
          imported++;
        } catch (err) {
          failed++;
          if (!firstErr) firstErr = err.response?.data?.detail || err.message;
        }
      }
      await fetchTransactions();
      if (failed === 0) {
        setDemoNotice(`Added ${imported} transaction${imported === 1 ? '' : 's'} from pasted CSV (existing transactions kept).`);
        setTimeout(() => setDemoNotice(null), 5000);
        setCsvPasteText('');
        setCsvPasteModalOpen(false);
      } else {
        setCsvPasteResult({
          ok: imported > 0,
          message: `Added ${imported} transaction${imported === 1 ? '' : 's'}, ${failed} failed. ${firstErr ? `First error: ${firstErr}` : ''}`
        });
      }
    } finally {
      setCsvPasteImporting(false);
    }
  };

  // Full Backup & Restore Handlers (JSON: Configurations + Database Records)
  const handleExportJSON = () => {
    const backupData = {
      version: activeAppVersion,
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
      const selectedMethodsLower = new Set(selectedMethods.map(m => String(m).trim().toLowerCase()));
      result = result.filter(t =>
        t.transaction_type === 'transfer' ||
        (t.method || '').trim().toLowerCase() === 'internal' ||
        selectedMethodsLower.has((t.method || '').trim().toLowerCase())
      );
    }

    if (selectedTag && selectedTag !== 'all') {
      const targetTag = selectedTag.toLowerCase();
      result = result.filter(t => (t.tag || '').trim().toLowerCase() === targetTag);
    }

    if (debouncedSearchQuery.trim()) {
      const q = debouncedSearchQuery.toLowerCase().trim();
      result = result.filter(t => {
        return (
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.tag || '').toLowerCase().includes(q) ||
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
  }, [scopedTransactions, period, startDate, endDate, selectedUser, selectedCategories, selectedMethods, selectedTag, isBetaActive, debouncedSearchQuery, settings.users]);

  // Sorted transactions for Purchase Log view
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

  // Statistical calculations (Top 5 overview cards)
  const stats = useMemo(() => {
    // Exclude income, sales, and (when Tithing mode is active) Tithing transactions from expense statistics
    const nonIncomeTxns = filteredTransactions.filter(t => !isNonExpenseIncome(t));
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
      if (isNonExpenseIncome(t)) return false;
      const inMonth = dayjs(t.date).format('YYYY-MM') === currentMonthStr;
      if (!inMonth) return false;
      if (selectedUser && selectedUser !== 'All') {
        return (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase();
      }
      return true;
    });

    const spentThisMonth = currentMonthTxns.reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);

    const isExcludedFromPace = (cat) => {
      if (isLivingOrUtilityCategory(cat)) return true;
      if (!isBusinessMode && settings.tithingEnabled && isTithingCategory(cat)) {
        return true;
      }
      return false;
    };

    // Variable spending (excluding fixed Living/Utilities and, when active, Tithing)
    const paceSpentThisMonth = currentMonthTxns
      .filter(t => !isExcludedFromPace(t.category))
      .reduce((acc, t) => acc + (t.amount - (t.reimbursement_amount || 0)), 0);

    // 3-Month Variable Baseline
    const pastMonths = [1, 2, 3].map(m => now.subtract(m, 'month').format('YYYY-MM'));
    const pastMonthsVariableSpend = pastMonths.map(mStr => {
      return scopedTransactions
        .filter(t => {
          if (isNonExpenseIncome(t)) return false;
          if (dayjs(t.date).format('YYYY-MM') !== mStr) return false;
          if (isExcludedFromPace(t.category)) return false;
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
  }, [filteredTransactions, scopedTransactions, selectedUser, settings.users, isBusinessMode, settings.tithingEnabled]);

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
    const poolDirectIncomeMap = {};
    const poolSnapshotIncomeMap = {};
    const poolTransferInMap = {};
    const poolTransferOutMap = {};
    activePools.forEach(p => {
      const pl = p.name.toLowerCase();
      poolSpendMap[pl] = 0;
      poolDirectIncomeMap[pl] = 0;
      poolSnapshotIncomeMap[pl] = 0;
      poolTransferInMap[pl] = 0;
      poolTransferOutMap[pl] = 0;
    });
    let autoAllocatedRevenue = 0;
    let totalDirectIncome = 0;

    const matchPoolKey = (deptName) => {
      const deptLower = (deptName || '').toLowerCase();
      if (!deptLower || deptLower === 'general fund' || deptLower === 'unallocated') return null;
      for (const pool of activePools) {
        const pl = pool.name.toLowerCase();
        if (deptLower === pl || deptLower.includes(pl) || pl.includes(deptLower)) {
          return pl;
        }
      }
      if (deptLower.includes('ad') || deptLower.includes('craigslist') || deptLower.includes('market')) {
        return activePools.find(p => p.name.toLowerCase().includes('market'))?.name?.toLowerCase() || null;
      }
      if (deptLower.includes('part') || deptLower.includes('cogs') || deptLower.includes('restock') || deptLower.includes('hardw') || deptLower.includes('inv')) {
        return activePools.find(p => p.name.toLowerCase().includes('inv') || p.name.toLowerCase().includes('part'))?.name?.toLowerCase() || null;
      }
      if (deptLower.includes('employee') || deptLower.includes('payroll') || deptLower.includes('wage') || deptLower.includes('draw') || deptLower.includes('profit')) {
        return activePools.find(p => p.name.toLowerCase().includes('employee') || p.name.toLowerCase().includes('draw') || p.name.toLowerCase().includes('profit'))?.name?.toLowerCase() || null;
      }
      if (deptLower.includes('tax') || deptLower.includes('reserve') || deptLower.includes('saving')) {
        return activePools.find(p => p.name.toLowerCase().includes('tax') || p.name.toLowerCase().includes('reserve') || p.name.toLowerCase().includes('saving'))?.name?.toLowerCase() || null;
      }
      return activePools.find(p => p.name.toLowerCase().includes('oper') || p.name.toLowerCase().includes('tool'))?.name?.toLowerCase() || null;
    };

    filteredTransactions.forEach(t => {
      const amt = t.amount || 0;
      const fullAmt = t.amount || 0;
      const txType = (t.transaction_type || 'expense').toLowerCase();
      const catLower = (t.category || '').toLowerCase();
      const isRevenue = isIncomeOrSale(t);
      const rawDept = (t.department || '').trim();
      const isAutoAllocatedRevenue = isRevenue && (!rawDept || rawDept === 'Auto-Allocated' || rawDept === 'Revenue (Auto-Allocated)');
      const dept = isAutoAllocatedRevenue ? 'Revenue (Auto-Allocated)' : (rawDept || t.category || 'Operations & Tools');
      const miles = parseFloat(t.miles || 0) || 0;
      totalMiles += miles;

      const isEmpReimb = (t.method || '').toLowerCase().includes('reimbur');
      if (isEmpReimb && !t.is_reimbursed && (txType === 'expense' || txType === 'restock') && fullAmt > 0) {
        pendingReimbursements += fullAmt;
      }

      if (!deptMap[dept]) {
        deptMap[dept] = { department: dept, salesCount: 0, expenseCount: 0, revenue: 0, spend: 0 };
      }

      if (isRevenue) {
        revenue += fullAmt;
        salesCount += 1;
        deptMap[dept].salesCount += 1;
        deptMap[dept].revenue += fullAmt;
        // Inventory purchases are already expensed as cash COGS when bought; do not double-deduct unit_cost_at_sale on sale.
        let parsedSnapshot = null;
        if (t.pool_allocations) {
          try {
            const obj = typeof t.pool_allocations === 'string' ? JSON.parse(t.pool_allocations) : t.pool_allocations;
            if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
              parsedSnapshot = obj;
            }
          } catch (e) {}
        }
        if (parsedSnapshot) {
          Object.entries(parsedSnapshot).forEach(([pName, pAmt]) => {
            const num = Number(pAmt) || 0;
            if (num <= 0) return;
            const matchedPoolKey = matchPoolKey(pName);
            if (matchedPoolKey) {
              poolSnapshotIncomeMap[matchedPoolKey] = (poolSnapshotIncomeMap[matchedPoolKey] || 0) + num;
              totalDirectIncome += num;
            }
          });
        } else if (isAutoAllocatedRevenue) {
          autoAllocatedRevenue += fullAmt;
        } else {
          const matchedPoolKey = matchPoolKey(dept);
          if (matchedPoolKey) {
            poolDirectIncomeMap[matchedPoolKey] = (poolDirectIncomeMap[matchedPoolKey] || 0) + fullAmt;
            totalDirectIncome += fullAmt;
          } else if (dept.toLowerCase() !== 'general fund' && dept.toLowerCase() !== 'unallocated') {
            autoAllocatedRevenue += fullAmt;
          }
        }
      } else if (txType === 'transfer') {
        // Internal pool-to-pool transfers do not alter COGS, payroll, or operating expenses
      } else if (txType === 'restock' || catLower.includes('inventory') || catLower.includes('cogs')) {
        cogs += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      } else if (txType === 'pay_employee' || txType === 'owner_draw' || catLower.includes('pay employee') || catLower.includes('employee') || catLower.includes('owner draw')) {
        payrollSpend += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      } else {
        operatingExpenses += amt;
        deptMap[dept].expenseCount += 1;
        deptMap[dept].spend += amt;
      }

      // Track spend & pool-to-pool transfers against dedicated budget pools
      if (txType === 'transfer') {
        const fromKey = matchPoolKey(t.from_party);
        const toKey = matchPoolKey(t.department || t.to_party);
        if (fromKey) poolTransferOutMap[fromKey] = (poolTransferOutMap[fromKey] || 0) + amt;
        if (toKey) poolTransferInMap[toKey] = (poolTransferInMap[toKey] || 0) + amt;
      } else if (!isRevenue && txType !== 'transfer') {
        const matchedSpendKey = matchPoolKey(dept);
        if (matchedSpendKey) {
          poolSpendMap[matchedSpendKey] = (poolSpendMap[matchedSpendKey] || 0) + amt;
        }
      }
    });

    const totalExpenses = cogs + operatingExpenses + payrollSpend;
    const netCashBalance = revenue - totalExpenses;
    const netProfit = revenue - cogs - operatingExpenses;
    const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    // Build enriched pools (True Envelope by default, or Cash Snapshot if selected)
    const useSnapshotModel = settings.poolModel === 'snapshot';
    const poolableNetCash = Math.max(0, netCashBalance - totalDirectIncome);
    const totalPoolPct = activePools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
    const pools = activePools.map(pool => {
      const isSavingsPool = pool.type === 'savings' || 
        (pool.type !== 'budget' && (
          pool.name.toLowerCase().includes('tax') || 
          pool.name.toLowerCase().includes('reserve') || 
          pool.name.toLowerCase().includes('saving')
        ));
      const poolType = isSavingsPool ? 'savings' : 'budget';
      const pct = Number(pool.percentage) || 0;
      const pl = pool.name.toLowerCase();
      const spent = poolSpendMap[pl] || 0;
      const directIncome = poolDirectIncomeMap[pl] || 0;
      const snapshotIncome = poolSnapshotIncomeMap[pl] || 0;
      const transferIn = poolTransferInMap[pl] || 0;
      const transferOut = poolTransferOutMap[pl] || 0;

      // Auto-allocated share comes from auto-allocated revenue (envelope) or poolable net cash (snapshot);
      // locked-in snapshots and direct income route their exact amounts into the selected pool.
      const revenueAllocated = snapshotIncome + (totalPoolPct > 0 ? (autoAllocatedRevenue * pct) / totalPoolPct : 0) + directIncome;
      const snapshotAllocated = snapshotIncome + (totalPoolPct > 0 ? (poolableNetCash * pct) / totalPoolPct : 0) + directIncome;
      const allocated = useSnapshotModel ? snapshotAllocated : revenueAllocated;
      const balance = useSnapshotModel ? snapshotAllocated : (revenueAllocated + transferIn - spent - transferOut);
      const currentSaved = Math.max(0, balance);
      const totalInflows = useSnapshotModel ? allocated : (allocated + transferIn);
      const totalOutflows = useSnapshotModel ? spent : (spent + transferOut);
      const percentUsed = totalInflows > 0 ? (totalOutflows / totalInflows) * 100 : (totalOutflows > 0 ? 100 : 0);
      return {
        ...pool,
        type: poolType,
        isSavingsPool,
        allocated,
        revenueAllocated,
        cashAllocated: snapshotAllocated,
        directIncome,
        transferIn,
        transferOut,
        currentSaved,
        spent,
        balance,
        percentUsed: Math.min(100, Math.round(percentUsed)),
        isOverBudget: balance < 0
      };
    });

    const savingsPools = pools.filter(p => p.isSavingsPool);
    const budgetPools = pools.filter(p => !p.isSavingsPool);
    const totalReservesSaved = savingsPools.reduce((sum, p) => sum + Math.max(0, p.balance || 0), 0);
    const operatingCash = Math.max(0, netCashBalance - totalReservesSaved);
    const savingsRate = savingsPools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);

    const activeProducts = products.filter(p => p.is_active !== false);
    const forSaleProducts = activeProducts.filter(p => (p.item_type || 'inventory') !== 'tool');
    const toolProducts = activeProducts.filter(p => (p.item_type || 'inventory') === 'tool');

    const inventoryCostValue = forSaleProducts.reduce((acc, p) => acc + ((p.cost_price || 0) * Math.max(0, p.stock_quantity || 0)), 0);
    const inventoryRetailValue = forSaleProducts.reduce((acc, p) => acc + ((p.selling_price || 0) * Math.max(0, p.stock_quantity || 0)), 0);
    const lowStockCount = forSaleProducts.filter(p => Boolean(p.is_stock_item) && (p.stock_quantity || 0) <= (p.reorder_threshold ?? 5)).length;
    const totalUnitsInStock = forSaleProducts.reduce((acc, p) => acc + Math.max(0, p.stock_quantity || 0), 0);
    const inStockProductsCount = forSaleProducts.filter(p => (p.stock_quantity || 0) > 0).length;
    const soldProductsCount = forSaleProducts.filter(p => (p.stock_quantity || 0) <= 0).length;

    const toolsCostValue = toolProducts.reduce((acc, p) => acc + ((p.cost_price || 0) * Math.max(0, p.stock_quantity || 0)), 0);
    const toolsTotalUnits = toolProducts.reduce((acc, p) => acc + Math.max(0, p.stock_quantity || 0), 0);
    const toolsWorkingCount = toolProducts.filter(p => {
      const s = (p.tested_status || 'Working').toLowerCase();
      return s === 'working' || s === 'works' || s === 'good';
    }).length;
    const toolsNeedsRepairCount = toolProducts.filter(p => {
      const s = (p.tested_status || '').toLowerCase();
      return s === 'needs repair' || s === 'out of service' || s === 'for parts';
    }).length;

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
      activeProductsCount: inStockProductsCount,
      totalForSaleCatalogCount: forSaleProducts.length,
      soldProductsCount,
      toolsCount: toolProducts.length,
      toolsTotalUnits,
      toolsCostValue,
      toolsWorkingCount,
      toolsNeedsRepairCount,
      departmentRows
    };
  }, [filteredTransactions, products, settings.budgetPools, settings.poolModel]);

  // Income & Cashflow Stats
  const incomeStats = useMemo(() => {
    let filteredForIncome = getFilteredTransactions(scopedTransactions, period, startDate, endDate);
    if (selectedUser && selectedUser !== 'All') {
      filteredForIncome = filteredForIncome.filter(t => (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase());
    }
    if (selectedMethods.length > 0) {
      filteredForIncome = filteredForIncome.filter(t => selectedMethods.includes(t.method));
    }
    if (selectedTag && selectedTag !== 'all') {
      const targetTag = selectedTag.toLowerCase();
      filteredForIncome = filteredForIncome.filter(t => (t.tag || '').trim().toLowerCase() === targetTag);
    }
    filteredForIncome = filteredForIncome.filter(t => {
      const txType = (t.transaction_type || '').toLowerCase().trim();
      const catLower = (t.category || '').toLowerCase().trim();
      return txType !== 'transfer' && catLower !== 'internal transfer';
    });

    const tithingPct = 10;
    const tithingPaid = (!isBusinessMode && settings.tithingEnabled)
      ? filteredForIncome
        .filter(t => isTithingCategory(t.category))
        .reduce((acc, t) => acc + t.amount, 0)
      : 0;

    let grossIncome, netIncome;
    if (!isBusinessMode && settings.incomeTrackingMode === 'none') {
      grossIncome = 0;
      netIncome = 0;
    } else if (!isBusinessMode && settings.tithingEnabled) {
      grossIncome = tithingPaid * (100 / tithingPct);
      netIncome = grossIncome - tithingPaid;
    } else {
      const loggedIncome = filteredForIncome
        .filter(t => isIncomeOrSale(t))
        .reduce((acc, t) => acc + t.amount, 0);

      const monthsSet = new Set(filteredForIncome.map(t => dayjs(t.date).format('YYYY-MM')));
      const numMonths = Math.max(1, monthsSet.size);

      grossIncome = loggedIncome > 0 ? loggedIncome : (!isBusinessMode ? (parseFloat(settings.manualIncome) || 0) * numMonths : 0);
      netIncome = grossIncome;
    }

    const totalSpent = filteredForIncome
      .filter(t => {
        if (isNonExpenseIncome(t)) return false;
        if (selectedCategories.length > 0 && !selectedCategories.includes(t.category)) return false;
        return true;
      })
      .reduce((acc, t) => acc + (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0))), 0);

    const livingSpent = totalSpent;
    const netSavings = netIncome - livingSpent;
    const incomeBase = (!isBusinessMode && settings.tithingEnabled) ? grossIncome : netIncome;
    const savingsRate = incomeBase > 0 ? (netSavings / incomeBase) * 100 : 0;

    return {
      tithingPaid,
      tithingPct,
      grossIncome,
      netIncome,
      totalSpent,
      livingSpent,
      netSavings,
      savingsRate
    };
  }, [scopedTransactions, isBusinessMode, period, startDate, endDate, selectedUser, selectedCategories, selectedMethods, selectedTag, isBetaActive, settings.tithingEnabled, settings.incomeTrackingMode, settings.manualIncome, settings.users]);

  // Monthly Cash Flow Chart Data
  const monthlyIncomeSpendingData = useMemo(() => {
    const months = {};
    const tithingPct = 10;
    let filtered = getFilteredTransactions(scopedTransactions, period, startDate, endDate);
    if (selectedUser && selectedUser !== 'All') {
      filtered = filtered.filter(t => (t.user || settings.users[0]?.name || 'User 1').toLowerCase() === selectedUser.toLowerCase());
    }
    if (selectedMethods.length > 0) {
      filtered = filtered.filter(t => selectedMethods.includes(t.method));
    }
    if (selectedTag && selectedTag !== 'all') {
      const targetTag = selectedTag.toLowerCase();
      filtered = filtered.filter(t => (t.tag || '').trim().toLowerCase() === targetTag);
    }

    filtered.forEach(t => {
      const txType = (t.transaction_type || '').toLowerCase().trim();
      const catLower = (t.category || '').toLowerCase().trim();
      if (txType === 'transfer' || catLower === 'internal transfer') return;

      const month = dayjs(t.date).format('YYYY-MM');
      if (!months[month]) {
        months[month] = { name: month, label: dayjs(t.date).format('MMM YYYY'), Income: 0, TotalSpending: 0, Giving: 0 };
      }

      if (isIncomeOrSale(t)) {
        months[month].Income += t.amount;
      } else if (isTithingCategory(t.category)) {
        months[month].Giving += t.amount;
        if (isBusinessMode || !settings.tithingEnabled) {
          if (selectedCategories.length === 0 || selectedCategories.includes(t.category)) {
            months[month].TotalSpending += (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0)));
          }
        }
      } else {
        if (selectedCategories.length > 0 && !selectedCategories.includes(t.category)) return;
        months[month].TotalSpending += (isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0)));
      }
    });

    return Object.values(months).map(m => {
      let gross = m.Income;
      let net = gross;
      if (!isBusinessMode && settings.incomeTrackingMode === 'none') {
        gross = 0;
        net = 0;
      } else if (!isBusinessMode && settings.tithingEnabled) {
        gross = m.Giving * (100 / tithingPct);
        net = gross - m.Giving;
      } else if (gross === 0 && !isBusinessMode) {
        gross = parseFloat(settings.manualIncome) || 0;
        net = gross;
      }
      const livingSpend = Math.max(0, m.TotalSpending);
      const netSavings = net - livingSpend;
      const savedPositive = Math.max(0, netSavings);
      return {
        ...m,
        Tithing: parseFloat(m.Giving.toFixed(2)),
        LivingSpend: parseFloat(livingSpend.toFixed(2)),
        GrossIncome: parseFloat(gross.toFixed(2)),
        NetIncome: parseFloat(net.toFixed(2)),
        TotalSpending: parseFloat(livingSpend.toFixed(2)),
        Savings: parseFloat(netSavings.toFixed(2)),
        SavedPositive: parseFloat(savedPositive.toFixed(2))
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [scopedTransactions, isBusinessMode, period, startDate, endDate, selectedUser, selectedCategories, selectedMethods, selectedTag, isBetaActive, settings.tithingEnabled, settings.incomeTrackingMode, settings.manualIncome, settings.users]);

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
      if (isNonExpenseIncome(t)) return;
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
  }, [filteredTransactions, scopedTransactions, activeMonthKey, selectedUser, selectedCategories, selectedMethods, settings.users, isBusinessMode, settings.tithingEnabled]);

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
      if (isNonExpenseIncome(t)) return;
      const cat = t.category || 'Other';
      const effectiveAmt = isBusinessMode ? t.amount : (t.amount - (t.reimbursement_amount || 0));
      categoryTotals[cat] = (categoryTotals[cat] || 0) + effectiveAmt;
    });

    const pieData = Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value: Math.max(0, value)
    })).filter(d => d.value > 0);

    return { pieData };
  }, [filteredTransactions, isBusinessMode, settings.tithingEnabled]);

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

  // Income / Revenue Pie & Ranking Data (for Averages & Trends)
  const INCOME_PIE_PALETTE = ['#14B8A6', '#3B82F6', '#22C55E', '#A855F7', '#F59E0B', '#06B6D4', '#EC4899', '#84CC16', '#F97316', '#6366F1'];

  const incomePieData = useMemo(() => {
    const bucketTotals = {};
    const canonicalLabels = {};
    const normalizeLabel = (raw, fallback) => {
      const clean = String(raw || '').trim();
      if (!clean) return fallback;
      const lower = clean.toLowerCase();
      if (lower === 'ebay') return 'eBay';
      if (lower === 'fb' || lower === 'facebook' || lower === 'facebook marketplace') return 'Facebook Marketplace';
      if (lower === 'craigslist') return 'Craigslist';
      if (!canonicalLabels[lower]) {
        canonicalLabels[lower] = clean.charAt(0).toUpperCase() + clean.slice(1);
      }
      return canonicalLabels[lower];
    };

    const effectiveGroup = isBusinessMode
      ? (['channel', 'method', 'department', 'category'].includes(incomeGroupBy) ? incomeGroupBy : 'channel')
      : (['source', 'method', 'user'].includes(incomeGroupBy) ? incomeGroupBy : 'source');

    filteredTransactions.forEach(t => {
      const amt = Number(t.amount || 0);
      if (amt <= 0) return;
      if (!isIncomeOrSale(t)) return;

      let key;
      if (isBusinessMode) {
        if (effectiveGroup === 'channel') {
          key = normalizeLabel(t.location, 'Unspecified Channel');
        } else if (effectiveGroup === 'method') {
          key = normalizeLabel(t.method, 'Unspecified Method');
        } else if (effectiveGroup === 'department') {
          key = normalizeLabel(t.department, 'Auto-Allocated');
        } else {
          key = normalizeLabel(t.category, 'Sales Revenue');
        }
      } else {
        if (effectiveGroup === 'method') {
          key = normalizeLabel(t.method, 'Unspecified Method');
        } else if (effectiveGroup === 'user') {
          key = normalizeLabel(t.user, settings.users?.[0]?.name || 'User 1');
        } else {
          key = normalizeLabel(t.description, 'Income');
        }
      }
      bucketTotals[key] = (bucketTotals[key] || 0) + amt;
    });

    return Object.entries(bucketTotals)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .filter(d => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, isBusinessMode, incomeGroupBy, settings.users]);

  const incomeRankingData = useMemo(() => {
    const total = incomePieData.reduce((acc, curr) => acc + curr.value, 0);
    return incomePieData.map(item => ({
      ...item,
      amount: item.value,
      value: total > 0 ? (item.value / total) * 100 : 0
    }));
  }, [incomePieData]);

  const incomePieTotal = useMemo(
    () => incomePieData.reduce((acc, curr) => acc + curr.value, 0),
    [incomePieData]
  );

  // Necessity Matrix & Distribution Data
  const necessityData = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    filteredTransactions.forEach(t => {
      if (isNonExpenseIncome(t)) return;
      const n = t.necessity || 3;
      counts[n] = (counts[n] || 0) + 1;
    });

    const distData = Object.entries(counts).map(([name, value]) => ({
      name: parseInt(name),
      value
    })).filter(d => d.value > 0);

    return { distData };
  }, [filteredTransactions, isBusinessMode, settings.tithingEnabled]);

  // Category Necessity Spreadsheet Data
  const necessityRows = useMemo(() => {
    const catMap = {};
    filteredTransactions.forEach(t => {
      if (isNonExpenseIncome(t)) return;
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
  }, [filteredTransactions, isBusinessMode, settings.tithingEnabled]);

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
  }, [filteredTransactions, isBusinessMode, settings.tithingEnabled]);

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
      ? (settings.businessCategories || [])
      : (settings.customCategories || Object.keys(CATEGORY_COLORS));
    const extra = (!isBusinessMode && settings.tithingEnabled) ? ['Tithing'] : [];
    const set = new Set([...list, ...extra, ...scopedTransactions.map(t => t.category)].filter(Boolean));
    return Array.from(set);
  }, [isBusinessMode, settings.businessCategories, settings.customCategories, settings.tithingEnabled, scopedTransactions]);

  const allMethods = useMemo(() => {
    const defaultList = isBusinessMode 
      ? (settings.businessPaymentMethods || [])
      : (settings.paymentMethods || []);
    const seen = new Set();
    const out = [];
    [...defaultList, ...scopedTransactions.map(t => t.method)].forEach(raw => {
      const clean = String(raw || '').trim();
      if (!clean || clean.toLowerCase() === 'internal') return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    });
    return out;
  }, [isBusinessMode, settings.businessPaymentMethods, settings.paymentMethods, scopedTransactions]);

  const allTags = useMemo(() => {
    const baseList = isBusinessMode
      ? (settings.businessTags || [])
      : (settings.customTags || []);
    const set = new Set([
      ...baseList,
      ...scopedTransactions.map(t => (t.tag || '').trim())
    ].filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [isBusinessMode, settings.businessTags, settings.customTags, scopedTransactions]);

  const handleSelectTransactionTag = (rawTag) => {
    const cleanTag = (rawTag || '').trim();
    const updates = { tag: cleanTag };
    let notice = '';

    if (cleanTag && Array.isArray(settings.tagConditions)) {
      const rule = settings.tagConditions.find(
        r => (r.scope || 'personal') === ledgerScope && (r.tag || '').trim().toLowerCase() === cleanTag.toLowerCase()
      );
      if (rule) {
        const appliedParts = [];
        if (rule.category) {
          updates.category = rule.category;
          appliedParts.push(`Category → ${rule.category}`);
        }
        if (!isBusinessMode && rule.necessity !== '' && rule.necessity !== null && rule.necessity !== undefined) {
          const stars = Math.min(5, Math.max(1, Number(rule.necessity)));
          if (!Number.isNaN(stars)) {
            updates.necessity = stars;
            appliedParts.push(`${stars}★`);
          }
        }
        if (isBusinessMode && rule.department) {
          updates.department = rule.department;
          appliedParts.push(`Pool → ${rule.department}`);
        }
        if (rule.method) {
          updates.method = rule.method;
          appliedParts.push(`Method → ${rule.method}`);
        }
        if (appliedParts.length > 0) {
          notice = `Applied condition: ${appliedParts.join(' · ')}`;
        }
      }
    }

    setAppliedTagRuleNotice(notice);
    setForm(prev => ({ ...prev, ...updates }));
  };

  const prevAllMethodsRef = useRef(new Set(allMethods));
  useEffect(() => {
    const prevSet = prevAllMethodsRef.current;
    const newlyAdded = allMethods.filter(m => !prevSet.has(m));
    if (newlyAdded.length > 0) {
      setSelectedMethods(prev => (prev.length > 0 ? Array.from(new Set([...prev, ...newlyAdded])) : prev));
    }
    prevAllMethodsRef.current = new Set(allMethods);
  }, [allMethods]);

  const prevAllCategoriesRef = useRef(new Set(allCategories));
  useEffect(() => {
    const prevSet = prevAllCategoriesRef.current;
    const newlyAdded = allCategories.filter(c => !prevSet.has(c));
    if (newlyAdded.length > 0) {
      setSelectedCategories(prev => (prev.length > 0 ? Array.from(new Set([...prev, ...newlyAdded])) : prev));
    }
    prevAllCategoriesRef.current = new Set(allCategories);
  }, [allCategories]);

  const handleAddSettingOption = (settingKey, newValue) => {
    const clean = (newValue || '').trim();
    if (!clean) return;
    const current = Array.isArray(settings[settingKey]) ? settings[settingKey] : (DEFAULT_SETTINGS_OBJ[settingKey] || []);
    if (current.some(v => String(v).toLowerCase() === clean.toLowerCase())) return;
    updateAndSyncSettings({ ...settings, [settingKey]: [...current, clean] });
    if (settingKey === 'paymentMethods' || settingKey === 'businessPaymentMethods') {
      setSelectedMethods(prev => (prev.includes(clean) ? prev : [...prev, clean]));
    }
    if (settingKey === 'customCategories' || settingKey === 'businessCategories') {
      setSelectedCategories(prev => (prev.includes(clean) ? prev : [...prev, clean]));
    }
  };

  const handleRemoveSettingOption = (settingKey, valueToRemove) => {
    const clean = (valueToRemove || '').trim();
    if (!clean) return;
    const current = Array.isArray(settings[settingKey]) ? settings[settingKey] : (DEFAULT_SETTINGS_OBJ[settingKey] || []);
    const next = current.filter(v => String(v).toLowerCase() !== clean.toLowerCase());
    updateAndSyncSettings({ ...settings, [settingKey]: next });
  };

  const allSourceLocations = useMemo(() => {
    const base = Array.isArray(settings.sourceLocations) ? settings.sourceLocations : DEFAULT_SETTINGS_OBJ.sourceLocations;
    const seen = new Set();
    const out = [];
    [
      ...base,
      ...products.filter(p => (p.item_type || 'inventory') !== 'tool').map(p => p.source_location)
    ].forEach(raw => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    });
    return out;
  }, [settings.sourceLocations, products]);

  const allListingChannels = useMemo(() => {
    const base = Array.isArray(settings.listingChannels) ? settings.listingChannels : [];
    const legacyLocs = Array.isArray(settings.businessLocations) ? settings.businessLocations : [];
    const seen = new Set();
    const out = [];
    const pushChannel = (raw) => {
      const clean = normalizeListingChannelLabel(raw);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    };
    pushChannel('Inventory');
    [
      ...base,
      ...legacyLocs,
      ...products.filter(p => (p.item_type || 'inventory') !== 'tool').map(p => p.listing_channel),
      ...scopedTransactions.map(t => t.location)
    ].forEach(raw => {
      if (raw && String(raw).trim()) pushChannel(raw);
    });
    return out;
  }, [settings.listingChannels, settings.businessLocations, products, scopedTransactions]);

  const allTransactionChannels = useMemo(() => (
    allListingChannels.filter(ch => ch.toLowerCase() !== 'inventory')
  ), [allListingChannels]);

  const allInventoryCategories = useMemo(() => {
    const base = Array.isArray(settings.inventoryCategories) ? settings.inventoryCategories : DEFAULT_SETTINGS_OBJ.inventoryCategories;
    const seen = new Set();
    const out = [];
    [
      ...base,
      ...products.filter(p => (p.item_type || 'inventory') !== 'tool').map(p => p.category)
    ].forEach(raw => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    });
    return out;
  }, [settings.inventoryCategories, products]);

  const allToolCategories = useMemo(() => {
    const base = Array.isArray(settings.toolCategories) ? settings.toolCategories : DEFAULT_SETTINGS_OBJ.toolCategories;
    return Array.from(new Set([
      ...base,
      ...products.filter(p => (p.item_type || 'inventory') === 'tool').map(p => p.category)
    ].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
  }, [settings.toolCategories, products]);

  const allToolLocations = useMemo(() => {
    const base = Array.isArray(settings.toolLocations) ? settings.toolLocations : DEFAULT_SETTINGS_OBJ.toolLocations;
    return Array.from(new Set([
      ...base,
      ...products.filter(p => (p.item_type || 'inventory') === 'tool').map(p => p.source_location)
    ].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
  }, [settings.toolLocations, products]);

  const forSaleProductsList = useMemo(() => (
    products.filter(p => p.is_active !== false && (p.item_type || 'inventory') !== 'tool')
  ), [products]);

  const forSaleProductMap = useMemo(() => {
    const m = {};
    forSaleProductsList.forEach(p => { m[String(p.id)] = p; });
    return m;
  }, [forSaleProductsList]);

  const toolItemsList = useMemo(() => (
    products.filter(p => p.is_active !== false && (p.item_type || 'inventory') === 'tool')
  ), [products]);

  const toolItemsMap = useMemo(() => {
    const m = {};
    toolItemsList.forEach(p => { m[String(p.id)] = p; });
    return m;
  }, [toolItemsList]);

  const allBusinessLocations = useMemo(() => {
    const base = Array.isArray(settings.businessLocations) ? settings.businessLocations : DEFAULT_SETTINGS_OBJ.businessLocations;
    return Array.from(new Set([...base, ...scopedTransactions.map(t => t.location)].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
  }, [settings.businessLocations, scopedTransactions]);

  const allBusinessVendors = useMemo(() => {
    const base = Array.isArray(settings.businessVendors) ? settings.businessVendors : DEFAULT_SETTINGS_OBJ.businessVendors;
    return Array.from(new Set([...base, ...scopedTransactions.map(t => t.to_party)].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
  }, [settings.businessVendors, scopedTransactions]);

  const allBusinessSources = useMemo(() => {
    const base = Array.isArray(settings.businessSources) ? settings.businessSources : DEFAULT_SETTINGS_OBJ.businessSources;
    return Array.from(new Set([...base, ...scopedTransactions.map(t => t.from_party)].filter(Boolean).map(v => String(v).trim()).filter(Boolean)));
  }, [settings.businessSources, scopedTransactions]);

  const employeeOptions = useMemo(() => {
    const list = [
      ...settings.users.map(u => u.name),
      ...scopedTransactions.filter(t => (t.category || '').toLowerCase().includes('employee') || (t.transaction_type || '').toLowerCase().includes('employee')).map(t => t.user || t.to_party)
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [settings.users, scopedTransactions]);

  const splitGroupsMap = useMemo(() => {
    const map = {};
    scopedTransactions.forEach(t => {
      if (!t.split_group_id) return;
      if (!map[t.split_group_id]) {
        map[t.split_group_id] = { items: [], total: 0 };
      }
      map[t.split_group_id].items.push(t);
      map[t.split_group_id].total += Number(t.amount || 0);
    });
    Object.values(map).forEach(g => {
      g.items.sort((a, b) => Number(a.id) - Number(b.id));
      g.count = g.items.length;
      g.indexById = {};
      g.items.forEach((item, i) => {
        g.indexById[item.id] = i + 1;
      });
    });
    return map;
  }, [scopedTransactions]);

  // Navigation items & ordering helpers (shared by sidebar & Settings)
  const navItemsMap = {
    dashboard: {
      id: 'dashboard',
      visible: true,
      label: 'Dashboard',
      icon: <IconDashboard size="1.1rem" />,
    },
    inventory: {
      id: 'inventory',
      visible: isBusinessMode,
      label: settings.toolsTabEnabled ? 'Inventory & Tools' : 'Inventory',
      icon: <IconPackage size="1.1rem" />,
      rightSection: businessStats.lowStockCount > 0 ? (
        <Badge size="xs" color="orange" variant="filled">{businessStats.lowStockCount}</Badge>
      ) : null,
    },
    pools: {
      id: 'pools',
      visible: isBusinessMode,
      label: 'Budget Pools & Reserves',
      icon: <IconChartPie size="1.1rem" />,
      rightSection: isBusinessMode && businessStats?.totalReservesSaved > 0 ? (
        <Badge size="xs" color="orange" variant="light">
          ${businessStats.totalReservesSaved.toFixed(0)}
        </Badge>
      ) : null,
    },
    trends: {
      id: 'trends',
      visible: true,
      label: 'Averages & Trends',
      icon: <IconChartHistogram size="1.1rem" />,
    },
    cashflow: {
      id: 'cashflow',
      visible: !isBusinessMode && settings.incomeTrackingMode !== 'none',
      label: settings.tithingEnabled || settings.incomeTrackingMode === 'tithing' ? 'Income & Tithing' : 'Income & Cashflow',
      icon: <IconCoin size="1.1rem" />,
    },
    'income-tithing': {
      id: 'income-tithing',
      visible: false,
      label: 'Income & Tithing',
      icon: <IconScale size="1.1rem" />,
    },
    log: {
      id: 'log',
      visible: true,
      label: isBusinessMode ? 'Transactions Log' : 'Purchase Log',
      icon: <IconList size="1.1rem" />,
    },
    goals: {
      id: 'goals',
      visible: !isBusinessMode,
      label: 'Budget Goals',
      icon: <IconTarget size="1.1rem" />,
    },
    recurrings: {
      id: 'recurrings',
      visible: true,
      label: isBusinessMode ? 'Recurring Overhead' : 'Subscriptions',
      icon: <IconRepeat size="1.1rem" />,
    },
    assets: {
      id: 'assets',
      visible: Boolean(settings.assetsEnabled),
      label: 'Assets & Net Worth',
      icon: <IconCar size="1.1rem" />,
    },
    savings: {
      id: 'savings',
      visible: !isBusinessMode && settings.savingsEnabled,
      label: 'Savings',
      icon: <IconPigMoney size="1.1rem" />,
    },
    settings: {
      id: 'settings',
      visible: true,
      label: 'Settings',
      icon: <IconSettings size="1.1rem" />,
    },
    info: {
      id: 'info',
      visible: true,
      label: 'About & Changelog',
      icon: <IconInfoCircle size="1.1rem" />,
    },
  };

  const LOCKED_VISIBLE_TABS = new Set(['dashboard', 'settings']);
  const hiddenTabsSet = new Set(
    (Array.isArray(settings.hiddenTabs) ? settings.hiddenTabs : []).filter(id => !LOCKED_VISIBLE_TABS.has(id))
  );
  const currentTabOrder = Array.isArray(settings.tabOrder) && settings.tabOrder.length > 0
    ? settings.tabOrder
    : DEFAULT_TAB_ORDER;
  const orderedConfigurableItems = currentTabOrder
    .map(id => navItemsMap[id])
    .filter(item => item && item.visible);
  const orderedVisibleItems = orderedConfigurableItems.filter(item => !hiddenTabsSet.has(item.id));

  const toggleHideTab = (tabId) => {
    if (!tabId || LOCKED_VISIBLE_TABS.has(tabId)) return;
    const current = Array.isArray(settings.hiddenTabs) ? settings.hiddenTabs : [];
    const nextHidden = current.includes(tabId)
      ? current.filter(id => id !== tabId)
      : [...current, tabId];
    if (nextHidden.includes(tabId) && view === tabId) {
      setView('dashboard');
    }
    updateAndSyncSettings({ ...settings, hiddenTabs: nextHidden });
  };

  const reorderTabs = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    const next = [...currentTabOrder];
    const fromIdx = next.indexOf(fromId);
    const toIdx = next.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateAndSyncSettings({ ...settings, tabOrder: next });
  };

  const moveVisibleTab = (visibleIdx, direction, sourceList = orderedVisibleItems) => {
    const targetVisibleIdx = visibleIdx + direction;
    if (targetVisibleIdx < 0 || targetVisibleIdx >= sourceList.length) return;
    const fromId = sourceList[visibleIdx].id;
    const toId = sourceList[targetVisibleIdx].id;
    const next = [...currentTabOrder];
    const fromIdx = next.indexOf(fromId);
    const toIdx = next.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    next[fromIdx] = toId;
    next[toIdx] = fromId;
    updateAndSyncSettings({ ...settings, tabOrder: next });
  };

  // Sidebar Filter Component
  const FilterContent = ({ isMobile = false }) => {
    return (
    <Stack gap="xs">
      {!isMobile && (
        <>
          {isMobileViewport ? (
            <Stack gap={6}>
              <Group justify="space-between" align="center">
                <Text size="xs" fw={700} c="dimmed">NAVIGATION</Text>
                <Button
                  variant={mobileNavReorder ? 'light' : 'subtle'}
                  size="compact-xs"
                  color={mobileNavReorder ? (settings.accentColor || 'blueprint') : 'gray'}
                  onClick={() => setMobileNavReorder(v => !v)}
                >
                  {mobileNavReorder ? 'Done' : 'Reorder'}
                </Button>
              </Group>
              <SimpleGrid cols={2} spacing={6}>
                {orderedVisibleItems.map((item, idx) => (
                  mobileNavReorder ? (
                    <Paper
                      key={item.id}
                      p={6}
                      withBorder
                      style={{
                        backgroundColor: 'var(--app-bg-elevated)',
                        borderColor: 'var(--app-border-strong)',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 4,
                        minHeight: 42,
                        minWidth: 0
                      }}
                    >
                      <Group gap={6} wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                        <Box style={{ color: 'var(--app-text-dimmed)', display: 'flex', flexShrink: 0 }}>
                          {item.icon}
                        </Box>
                        <Text size="xs" fw={600} lineClamp={2} style={{ lineHeight: 1.15 }}>
                          {item.label}
                        </Text>
                      </Group>
                      <Group gap={2} wrap="nowrap" style={{ flexShrink: 0 }}>
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          color="gray"
                          disabled={idx === 0}
                          onClick={() => moveVisibleTab(idx, -1)}
                          aria-label={`Move ${item.label} earlier`}
                        >
                          <IconChevronLeft size="0.85rem" />
                        </ActionIcon>
                        <ActionIcon
                          size="xs"
                          variant="subtle"
                          color="gray"
                          disabled={idx === orderedVisibleItems.length - 1}
                          onClick={() => moveVisibleTab(idx, 1)}
                          aria-label={`Move ${item.label} later`}
                        >
                          <IconChevronRight size="0.85rem" />
                        </ActionIcon>
                      </Group>
                    </Paper>
                  ) : (
                    <NavLink
                      key={item.id}
                      label={item.label}
                      leftSection={item.icon}
                      rightSection={item.rightSection}
                      active={view === item.id}
                      onClick={() => {
                        setView(item.id);
                        if (mobileOpened) {
                          setMobileNavReorder(false);
                          closeMobile();
                        }
                      }}
                      styles={{
                        root: {
                          minHeight: 42,
                          padding: '6px 8px',
                          backgroundColor: 'var(--app-bg-elevated)',
                          border: '1px solid var(--app-border-subtle)',
                          minWidth: 0
                        },
                        section: {
                          marginInlineEnd: 6
                        },
                        label: {
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          lineHeight: 1.18
                        }
                      }}
                    />
                  )
                ))}
              </SimpleGrid>
            </Stack>
          ) : (
            <Stack gap={2}>
              {orderedVisibleItems.map((item) => (
                <NavLink
                  key={item.id}
                  label={item.label}
                  leftSection={item.icon}
                  rightSection={item.rightSection}
                  active={view === item.id}
                  onClick={() => {
                    setView(item.id);
                    if (mobileOpened) closeMobile();
                  }}
                  styles={{ label: { fontWeight: 600 } }}
                />
              ))}
            </Stack>
          )}
          <Divider my="xs" color="var(--app-border)" />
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
              root: { backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' },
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
        <SimpleGrid cols={isMobileViewport ? 2 : 1} spacing="xs" mt="xs">
          <DateInput
            firstDayOfWeek={0}
            size="xs"
            label="From"
            placeholder="Start date"
            value={startDate}
            onChange={setStartDate}
            dateParser={parseLocalDate}
            valueFormat="MMM Do YYYY"
            preserveTime={false}
            clearable
          />
          <DateInput
            firstDayOfWeek={0}
            size="xs"
            label="To"
            placeholder="End date"
            value={endDate}
            onChange={setEndDate}
            dateParser={parseLocalDate}
            valueFormat="MMM Do YYYY"
            preserveTime={false}
            clearable
          />
        </SimpleGrid>
      )}

      {/* Category Filters */}
      {(() => {
        const activeCatCount = allCategories.filter(c => selectedCategories.includes(c)).length;
        const isCatFiltered = selectedCategories.length > 0 && activeCatCount < allCategories.length;
        return (
          <>
            <Group justify="space-between" align="center" mt="xs">
              <Group gap={6} align="center">
                <Text size="xs" fw={700} c="dimmed">CATEGORIES</Text>
                {isCatFiltered && (
                  <Badge size="xs" variant="light" color="teal">{activeCatCount}/{allCategories.length}</Badge>
                )}
              </Group>
              <Group gap={6}>
                <Button
                  variant="subtle"
                  size="compact-xs"
                  color="teal"
                  onClick={() => setSelectedCategories(allCategories)}
                >
                  All
                </Button>
                <Button
                  variant="subtle"
                  size="compact-xs"
                  color="gray"
                  onClick={() => setSelectedCategories([])}
                >
                  Clear
                </Button>
              </Group>
            </Group>

            <ScrollArea.Autosize mah={isMobileViewport ? 220 : 185} type="auto">
              {isMobileViewport ? (
                <SimpleGrid cols={2} spacing={6}>
                  {allCategories.map(c => (
                    <Checkbox
                      key={c}
                      size="xs"
                      label={
                        <Group gap={5} wrap="nowrap">
                          <Box style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: getCategoryColor(c), flexShrink: 0 }} />
                          <Text size="xs" truncate>{c}</Text>
                        </Group>
                      }
                      checked={selectedCategories.includes(c)}
                      onChange={e => {
                        if (e.currentTarget.checked) {
                          setSelectedCategories(prev => (prev.includes(c) ? prev : [...prev, c]));
                        } else {
                          setSelectedCategories(prev => prev.filter(x => x !== c));
                        }
                      }}
                    />
                  ))}
                </SimpleGrid>
              ) : (
                <Stack gap={4}>
                  {allCategories.map(c => (
                    <Group key={c} justify="space-between" wrap="nowrap" gap={4}>
                      <Checkbox
                        size="xs"
                        style={{ minWidth: 0, flex: 1 }}
                        label={
                          <Group gap={5} wrap="nowrap">
                            <Box style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: getCategoryColor(c), flexShrink: 0 }} />
                            <Text size="xs" truncate>{c}</Text>
                          </Group>
                        }
                        checked={selectedCategories.includes(c)}
                        onChange={e => {
                          if (e.currentTarget.checked) {
                            setSelectedCategories(prev => (prev.includes(c) ? prev : [...prev, c]));
                          } else {
                            setSelectedCategories(prev => prev.filter(x => x !== c));
                          }
                        }}
                      />
                      <Text
                        size="10px"
                        c="dimmed"
                        style={{ cursor: 'pointer', flexShrink: 0 }}
                        title={`Show only ${c}`}
                        onClick={() => setSelectedCategories([c])}
                      >
                        only
                      </Text>
                    </Group>
                  ))}
                </Stack>
              )}
            </ScrollArea.Autosize>
          </>
        );
      })()}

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
            Clear
          </Button>
        </Group>
      </Group>

      <ScrollArea.Autosize mah={isMobileViewport ? 200 : 160} type="auto">
        {isMobileViewport ? (
          <SimpleGrid cols={2} spacing={6}>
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
          </SimpleGrid>
        ) : (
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
        )}
      </ScrollArea.Autosize>
    </Stack>
    );
  };

  const renderIncomeBreakdownCard = () => (
    <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
      <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
        <div>
          <Group gap="xs" align="center">
            <ThemeIcon variant="light" color="teal" size="sm">
              <IconChartPie size="1rem" />
            </ThemeIcon>
            <Title order={4}>{isBusinessMode ? 'Revenue Breakdown' : 'Income Breakdown'}</Title>
            {incomePieTotal > 0 && (
              <Badge size="sm" variant="light" color="teal">
                ${incomePieTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Badge>
            )}
          </Group>
          <Text size="xs" c="dimmed" mt={2}>
            {isBusinessMode
              ? 'Distribution of logged sales & revenue across channels, funding methods, or allocations'
              : 'Distribution of logged income across sources, payment methods, or members'}
          </Text>
        </div>
        <Group gap="xs" wrap="wrap">
          <Select
            size="xs"
            style={{ width: 155 }}
            value={
              isBusinessMode
                ? (['channel', 'method', 'department', 'category'].includes(incomeGroupBy) ? incomeGroupBy : 'channel')
                : (['source', 'method', 'user'].includes(incomeGroupBy) ? incomeGroupBy : 'source')
            }
            onChange={val => setIncomeGroupBy(val || (isBusinessMode ? 'channel' : 'source'))}
            data={isBusinessMode ? [
              { label: 'By Channel', value: 'channel' },
              { label: 'By Payment Method', value: 'method' },
              { label: 'By Allocation', value: 'department' },
              { label: 'By Category', value: 'category' }
            ] : [
              { label: 'By Source', value: 'source' },
              { label: 'By Payment Method', value: 'method' },
              { label: 'By Member', value: 'user' }
            ]}
          />
          <SegmentedControl
            size="xs"
            data={[
              { label: 'Pie Chart', value: 'pie' },
              { label: 'Rankings', value: 'ranking' }
            ]}
            value={incomePieView}
            onChange={setIncomePieView}
            styles={{
              root: { backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' },
              indicator: { backgroundColor: ACCENT_COLOR }
            }}
          />
        </Group>
      </Group>

      {incomePieData.length === 0 ? (
        <Box py="xl" style={{ textAlign: 'center' }}>
          <Text size="sm" c="dimmed">
            No {isBusinessMode ? 'sales or revenue' : 'income'} transactions found for the selected filters.
          </Text>
        </Box>
      ) : (
        <Box style={{ height: isMobileViewport ? 280 : 340, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            {incomePieView === 'pie' ? (
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={incomePieData}
                  innerRadius={isMobileViewport ? '40%' : 55}
                  outerRadius={isMobileViewport ? '68%' : 110}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={renderCustomizedLabel}
                >
                  {incomePieData.map((entry, index) => (
                    <Cell
                      key={`income-cell-${index}`}
                      fill={INCOME_PIE_PALETTE[index % INCOME_PIE_PALETTE.length]}
                      stroke="var(--app-bg-surface)"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                  itemStyle={{ color: 'var(--app-text)' }}
                  labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
                  formatter={(value) => {
                    const pct = incomePieTotal > 0 ? ((Number(value) / incomePieTotal) * 100).toFixed(1) : '0.0';
                    return [`$${Number(value).toFixed(2)} (${pct}%)`, isBusinessMode ? 'Revenue' : 'Income'];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
              </PieChart>
            ) : (
              <BarChart layout="vertical" data={incomeRankingData} margin={{ top: 10, right: isMobileViewport ? 36 : 40, left: isMobileViewport ? 0 : 20, bottom: 5 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" stroke="#9CA3AF" fontSize={isMobileViewport ? 11 : 12} tickLine={false} axisLine={false} width={isMobileViewport ? 95 : 130} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                  itemStyle={{ color: 'var(--app-text)' }}
                  labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
                  formatter={(value, name, props) => [`$${props.payload.amount.toFixed(2)} (${value.toFixed(1)}%)`, isBusinessMode ? 'Revenue' : 'Income']}
                />
                <Bar isAnimationActive={false} dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
                  {incomeRankingData.map((entry, index) => (
                    <Cell key={`income-rank-${index}`} fill={INCOME_PIE_PALETTE[index % INCOME_PIE_PALETTE.length]} />
                  ))}
                  <LabelList dataKey="value" position="right" formatter={(v) => `${v.toFixed(1)}%`} fill="#9CA3AF" fontSize={11} />
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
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
          content: { backgroundColor: 'var(--app-bg-surface)', border: '1px solid var(--app-border-strong)', color: 'var(--app-text)' },
          header: { backgroundColor: 'var(--app-bg-surface)', borderBottom: '1px solid var(--app-border)' }
        }}
      >
        <Stack gap="md" py="xs">
          <Text size="sm" style={{ color: 'var(--app-text)', lineHeight: 1.6 }}>
            You have connected a <strong>Serpilas Cloud Account</strong> to sync your BudgetStar data across devices. While cloud sync is 100% free, we believe in total honesty about how it works under the hood.
          </Text>

          <Paper p="sm" radius="md" style={{ backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' }}>
            <Stack gap="xs">
              <Text size="xs" fw={700} c="orange.4" style={{ letterSpacing: '0.05em' }}>
                THE HARDWARE REALITY
              </Text>
              <Text size="xs" style={{ color: 'var(--app-text-dimmed)', lineHeight: 1.5 }}>
                Serpilas does not run in a hyperscale enterprise data center. It is hosted on self-hosted desktop hardware (<em>Susan</em> and <em>Lenny</em>) with minimal RAID configuration.
              </Text>
              <Text size="xs" style={{ color: 'var(--app-text-dimmed)', lineHeight: 1.5 }}>
                Because consumer hardware can experience drive failure, power flickers, or physical wear over time, <strong>data integrity and 100% permanence cannot be insured</strong> against hardware loss.
              </Text>
            </Stack>
          </Paper>

          <Paper p="sm" radius="md" style={{ backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' }}>
            <Stack gap="xs">
              <Text size="xs" fw={700} style={{ color: 'var(--app-accent)', letterSpacing: '0.05em' }}>
                OUR STRONG RECOMMENDATION: KEEP YOUR OWN BACKUPS
              </Text>
              <Text size="xs" style={{ color: 'var(--app-text-dimmed)', lineHeight: 1.5 }}>
                BudgetStar gives you full ownership of your records. You can download a complete, unencrypted <code>.json</code> backup of your entire budgeting database at any time. We strongly urge you to save an occasional local copy to your computer or phone so your financial records remain safe no matter what happens to our physical hardware.
              </Text>
            </Stack>
          </Paper>

          <Group justify="space-between" mt="sm">
            <Button
              variant="outline"
              color={settings.accentColor || 'blueprint'}
              size="xs"
              leftSection={<IconDownload size="0.9rem" />}
              onClick={handleExportJSON}
            >
              Download backup (.json)
            </Button>
            <Button
              color={settings.accentColor || 'blueprint'}
              size="xs"
              onClick={handleAcknowledgeDisclosure}
            >
              I understand &amp; enable sync
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* First-Time Setup / Mode Selector Modal (Only when signing up with a Clerk account) */}
      <Modal
        opened={Boolean(isSignedIn && onboardingOpened)}
        onClose={() => {}}
        withCloseButton={false}
        closeOnClickOutside={false}
        closeOnEscape={false}
        title={
          <Group gap="xs">
            <ThemeIcon color={settings.accentColor || 'blueprint'} variant="light" size="md">
              <IconWallet size="1.1rem" />
            </ThemeIcon>
            <Text fw={700} size="sm" style={{ letterSpacing: '0.02em' }}>
              Choose your account setup
            </Text>
          </Group>
        }
        centered
        size="lg"
        overlayProps={{ backgroundOpacity: 0.75, blur: 4 }}
        styles={{
          content: { backgroundColor: 'var(--app-bg-surface)', border: '1px solid var(--app-border-strong)', color: 'var(--app-text)' },
          header: { backgroundColor: 'var(--app-bg-surface)', borderBottom: '1px solid var(--app-border)' }
        }}
      >
        <Stack gap="md" py="xs">
          <Text size="sm" style={{ color: 'var(--app-text-dimmed)', lineHeight: 1.55 }}>
            Select how you want to configure your BudgetStar account. Choose either the Personal Finance interface or the Business &amp; Inventory workspace.
          </Text>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Paper
              p="md"
              radius="md"
              withBorder
              style={{
                backgroundColor: !isBusinessMode ? 'var(--app-accent-soft)' : 'var(--app-bg-inset)',
                borderColor: !isBusinessMode ? 'var(--app-accent-border)' : 'var(--app-border)',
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
                backgroundColor: isBusinessMode ? 'var(--app-accent-soft)' : 'var(--app-bg-inset)',
                borderColor: isBusinessMode ? 'var(--app-accent-border)' : 'var(--app-border)',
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

      {/* First-Visit Welcome Modal */}
      <Modal
        opened={Boolean(welcomeOpened && !disclosureOpened && !(isSignedIn && onboardingOpened))}
        onClose={handleDismissWelcome}
        title={
          <Group gap="xs">
            <ThemeIcon color={settings.accentColor || 'blueprint'} variant="light" size="md">
              <IconWallet size="1.1rem" />
            </ThemeIcon>
            <Text fw={700} size="md">
              Welcome to BudgetStar
            </Text>
          </Group>
        }
        centered
        size="md"
        overlayProps={{ backgroundOpacity: 0.72, blur: 4 }}
        styles={{
          content: { backgroundColor: 'var(--app-bg-surface)', border: '1px solid var(--app-border-strong)', color: 'var(--app-text)' },
          header: { backgroundColor: 'var(--app-bg-surface)', borderBottom: '1px solid var(--app-border)' }
        }}
      >
        <Stack gap="md" py="xs">
          <Stack gap="xs">
            <Text size="sm" style={{ color: 'var(--app-text)', lineHeight: 1.55 }}>
              <strong>Private &amp; offline-first:</strong> Your numbers stay in your browser with no account, ads, or bank logins required.
            </Text>
            <Text size="sm" style={{ color: 'var(--app-text)', lineHeight: 1.55 }}>
              <strong>Back up or sync:</strong> Export a <Code>.json</Code> backup anytime in Settings, or sign in with an optional Serpilas Account to sync across devices.
            </Text>
            <Text size="sm" style={{ color: 'var(--app-text-dimmed)', lineHeight: 1.55 }}>
              <strong>Want the details?</strong> Check{' '}
              <Text
                span
                fw={600}
                style={{ color: 'var(--app-accent)', cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => {
                  handleDismissWelcome();
                  setView('info');
                }}
              >
                About &amp; Changelog
              </Text>{' '}
              anytime for how daily pacing, calculations, and updates work.
            </Text>
          </Stack>

          <Group grow gap="sm" mt="xs">
            <Button
              variant="light"
              color={settings.accentColor || 'blueprint'}
              onClick={() => {
                handleDismissWelcome();
                handleSeedDemoData();
              }}
            >
              Load sample data
            </Button>
            <Button
              color={settings.accentColor || 'blueprint'}
              onClick={handleDismissWelcome}
            >
              Start fresh
            </Button>
          </Group>
        </Stack>
      </Modal>

      <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 240,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened }
      }}
      padding={{ base: 'xs', sm: 'md' }}
      styles={{
        main: { backgroundColor: 'var(--app-bg-canvas)', color: 'var(--app-text)', minHeight: '100vh' },
        navbar: { backgroundColor: 'var(--app-bg-navbar)', borderRight: '1px solid var(--app-border-subtle)' },
        header: { backgroundColor: 'var(--app-bg-header)', borderBottom: '1px solid var(--app-border-subtle)' }
      }}
    >
      <AppShell.Header
        px={{ base: 'xs', sm: 'md' }}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, overflow: 'hidden' }}
      >
        <Group gap={{ base: 6, sm: 'sm' }} wrap="nowrap" style={{ minWidth: 0, flexShrink: 1 }}>
          <Burger
            opened={mobileOpened}
            onClick={toggleMobile}
            hiddenFrom="sm"
            size="sm"
            color="var(--app-text)"
            style={{ flexShrink: 0 }}
            aria-label="Toggle navigation"
          />
          <Group 
            gap={6}
            wrap="nowrap"
            style={{ userSelect: 'none', minWidth: 0 }}
            align="center"
          >
            <ThemeIcon 
              variant="light" 
              color={settings.accentColor || "blueprint"} 
              size="md"
              visibleFrom="xs"
              style={{ cursor: 'pointer', flexShrink: 0 }}
              onClick={() => {
                if (settings.multiUserEnabled) cycleUser();
                setView('dashboard');
                if (mobileOpened) closeMobile();
              }}
              title={settings.multiUserEnabled ? "Tap to view dashboard / cycle profile" : "BudgetStar Dashboard"}
            >
              {isBusinessMode ? <IconBriefcase size="1.2rem" /> : <IconWallet size="1.2rem" />}
            </ThemeIcon>
            <Box style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, minWidth: 0 }}>
              <Group gap={6} align="center" wrap="nowrap" style={{ minWidth: 0 }}>
                <Text
                  component="a"
                  href="https://serpilas.com"
                  size="sm"
                  fw={500}
                  visibleFrom="sm"
                  style={{ color: 'var(--app-text-dimmed)', textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                  Serpilas /
                </Text>
                <Title 
                  order={3} 
                  style={{ 
                    color: getTitleColor(), 
                    transition: 'color 0.2s ease', 
                    letterSpacing: '-0.5px',
                    cursor: 'pointer',
                    lineHeight: 1.15,
                    fontSize: isMobileViewport ? '1.1rem' : undefined,
                    whiteSpace: 'nowrap'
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
                    visibleFrom="sm"
                    style={{ userSelect: 'none', flexShrink: 0 }}
                  >
                    {settings.businessName || 'BUSINESS'}
                  </Badge>
                )}
              </Group>
              <Group gap={4} align="center" wrap="nowrap" style={{ minWidth: 0 }}>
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
                    width: 'fit-content',
                    flexShrink: 0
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
                {isBusinessMode && (
                  <Text
                    size="10px"
                    fw={700}
                    c="cyan.4"
                    hiddenFrom="sm"
                    truncate
                    style={{ maxWidth: 95, lineHeight: 1, userSelect: 'none' }}
                  >
                    · {settings.businessName || 'BUSINESS'}
                  </Text>
                )}
              </Group>
            </Box>
          </Group>
        </Group>

        <Group gap={{ base: 6, sm: 'xs' }} wrap="nowrap" style={{ flexShrink: 0 }}>
          <ActionIcon
            component="a"
            href="https://github.com/elricclark1/BudgetStar"
            target="_blank"
            rel="noopener noreferrer"
            variant="subtle"
            color="gray"
            size="md"
            visibleFrom="sm"
            title="Open Source on GitHub"
            aria-label="Open Source on GitHub"
          >
            <IconBrandGithub size="1.2rem" />
          </ActionIcon>
          {settings.multiUserEnabled && (
            <Badge 
              variant="light" 
              size="md"
              visibleFrom="sm"
              color={getUserColor(selectedUser)}
              onClick={cycleUser}
              style={{ cursor: 'pointer', userSelect: 'none', flexShrink: 0 }}
            >
              {selectedUser === 'All' ? 'Shared (All)' : selectedUser}
            </Badge>
          )}
          <Button
            size="xs"
            px={isMobileViewport ? 10 : undefined}
            color={settings.accentColor || 'blueprint'}
            leftSection={<IconPlus size="0.9rem" />}
            onClick={() => {
              if (editingId || editingSplitGroupId || isSplitMode) {
                resetTransactionFormState();
              }
              toggleForm();
            }}
            style={{ flexShrink: 0 }}
          >
            {isMobileViewport ? 'Log' : 'Log transaction'}
          </Button>

          <SignedOut>
            <SignInButton mode="modal">
              <Button
                size="xs"
                variant="default"
                style={{
                  backgroundColor: 'var(--app-bg-elevated)',
                  borderColor: 'var(--app-border-strong)',
                  color: 'var(--app-text)',
                  fontSize: '12px',
                  fontWeight: 600,
                  paddingLeft: isMobileViewport ? 8 : 10,
                  paddingRight: isMobileViewport ? 8 : 10,
                  flexShrink: 0
                }}
              >
                {isMobileViewport ? 'Sync' : 'Sync account'}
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
              <Group justify="space-between" mb="sm" wrap="wrap" gap="xs">
                <Group gap="xs" wrap="wrap">
                  <Text fw={700} size="sm">
                    {editingSplitGroupId
                      ? 'Edit Split Receipt'
                      : (editingId
                        ? 'Edit Transaction'
                        : (isBusinessMode ? 'Log Business Transaction' : 'Log New Transaction'))}
                  </Text>
                  <Badge size="xs" variant="light" color={isBusinessMode ? 'cyan' : 'teal'}>
                    {isBusinessMode ? 'BUSINESS LEDGER' : 'PERSONAL LEDGER'}
                  </Badge>
                  {isSplitMode && (
                    <Badge size="xs" variant="light" color="violet" leftSection={<IconArrowsSplit size="0.7rem" />}>
                      SPLIT RECEIPT
                    </Badge>
                  )}
                </Group>
                <Group gap="sm" wrap="nowrap">
                  {!editingId && (!isBusinessMode || form.transaction_type === 'expense' || form.transaction_type === 'sale') && (
                    <Switch
                      size="xs"
                      color="violet"
                      label="Split across categories"
                      checked={isSplitMode}
                      onChange={(e) => {
                        const checked = e.currentTarget.checked;
                        setIsSplitMode(checked);
                        if (checked && splitItems.length < 2) {
                          setSplitItems(createDefaultSplitRows(form.category, form.department));
                        }
                        if (checked) {
                          setQuickProductOpen(false);
                        }
                      }}
                    />
                  )}
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    onClick={() => {
                      resetTransactionFormState();
                      toggleForm();
                    }}
                  >
                    <IconX size="1rem" />
                  </ActionIcon>
                </Group>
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
                          const nextType = val || 'expense';
                          const updates = { transaction_type: nextType };
                          if (nextType !== 'sale' && nextType !== 'restock') {
                            updates.inventory_item_id = null;
                            updates.inventory_quantity = 0;
                            setQuickProductOpen(false);
                          }
                          if (nextType !== 'expense') {
                            setQuickToolOpen(false);
                          }
                          if (nextType === 'expense' && form.inventory_item_id) {
                            const prevLinked = products.find(p => Number(p.id) === Number(form.inventory_item_id));
                            if (prevLinked && (prevLinked.item_type || 'inventory') !== 'tool') {
                              updates.inventory_item_id = null;
                              updates.inventory_quantity = 0;
                            }
                          }
                          if ((nextType === 'sale' || nextType === 'restock') && form.inventory_item_id) {
                            const prevLinked = products.find(p => Number(p.id) === Number(form.inventory_item_id));
                            if (prevLinked && (prevLinked.item_type || 'inventory') === 'tool') {
                              updates.inventory_item_id = null;
                              updates.inventory_quantity = 0;
                            }
                          }
                          if (nextType !== 'expense' && nextType !== 'sale' && isSplitMode) {
                            setIsSplitMode(false);
                          }
                          if (nextType === 'transfer') {
                            updates.method = 'Internal';
                            updates.category = 'Internal Transfer';
                            const poolList = settings.budgetPools || DEFAULT_BUDGET_POOLS;
                            if (!form.from_party && poolList.length > 0) {
                              updates.from_party = poolList[0].name;
                            }
                            if ((!form.department || form.department === 'Auto-Allocated' || form.department === 'Pay Employee' || form.department === (updates.from_party || form.from_party)) && poolList.length > 1) {
                              const fallbackTo = poolList.find(p => p.name !== (updates.from_party || form.from_party));
                              if (fallbackTo) updates.department = fallbackTo.name;
                            }
                          } else if (form.method === 'Internal') {
                            updates.method = (settings.businessPaymentMethods && settings.businessPaymentMethods.find(m => m !== 'Internal')) || '';
                          }
                          if (nextType === 'sale') {
                            updates.category = 'Sales Revenue';
                            updates.department = 'Auto-Allocated';
                          } else if (nextType === 'restock') {
                            updates.category = 'Parts & Materials';
                            updates.department = 'Inventory & Parts';
                          } else if (nextType === 'pay_employee') {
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
                              updates.category = 'Operations';
                            }
                          }
                          setForm({ ...form, ...updates });
                        }}
                      />
                    </Grid.Col>
                    {form.transaction_type === 'transfer' && (
                      <Grid.Col span={{ base: 6, md: 3 }}>
                        <Select
                          label="Transfer From Pool"
                          placeholder="Select source pool"
                          data={(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => ({
                            value: p.name,
                            label: `${p.name} (${p.percentage}%)`
                          }))}
                          value={form.from_party || null}
                          onChange={val => setForm({ ...form, from_party: val || '' })}
                          searchable
                          clearable
                          description="Pool to move funds out of"
                        />
                      </Grid.Col>
                    )}
                    {!isSplitMode && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      {form.transaction_type === 'sale' ? (
                        <Select
                          label="Income Allocation"
                          placeholder="Choose how to allocate income"
                          data={[
                            { value: 'Auto-Allocated', label: 'Auto-Split Across Pools' },
                            { value: 'General Fund', label: 'General Fund (Unallocated Cash)' },
                            ...(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => ({
                              value: p.name,
                              label: `Custom: Direct to ${p.name}`
                            }))
                          ]}
                          value={form.department || 'Auto-Allocated'}
                          onChange={val => setForm({ ...form, department: val || 'Auto-Allocated' })}
                          searchable
                          description={
                            !form.department || form.department === 'Auto-Allocated'
                              ? 'Splits automatically by your pool %'
                              : `Routes 100% directly to ${form.department}`
                          }
                        />
                      ) : (
                        <Select
                          label={form.transaction_type === 'transfer' ? 'Transfer To Pool' : 'Deduct from Budget Pool'}
                          placeholder="Select budget pool"
                          data={[
                            ...(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => ({
                              value: p.name,
                              label: `${p.name} (${p.percentage}%)`
                            })),
                            ...(form.transaction_type !== 'transfer' ? [{ value: 'General Fund', label: 'General Fund (Unallocated Cash)' }] : [])
                          ]}
                          value={form.department || null}
                          onChange={val => setForm({ ...form, department: val || '' })}
                          searchable
                          clearable
                          description={form.transaction_type === 'transfer' ? 'Destination pool receiving funds' : 'Pool budget to deduct this expense from'}
                        />
                      )}
                    </Grid.Col>
                    )}
                    {nextcloudConfig.configured && (
                      <Grid.Col span={12}>
                        <Group align="flex-end" gap="xs" wrap="nowrap">
                          <TextInput
                            style={{ flex: 1 }}
                            size="sm"
                            label="Nextcloud Receipt (Optional)"
                            placeholder="Upload receipt or browse Nextcloud"
                            value={form.nextcloud_file_path || form.nextcloud_file_url || ''}
                            rightSection={(form.nextcloud_file_path || form.nextcloud_file_url) ? (
                              <CloseButton
                                size="xs"
                                onClick={() => setForm({ ...form, nextcloud_file_url: '', nextcloud_file_path: '' })}
                                aria-label="Clear receipt"
                              />
                            ) : null}
                            onChange={e => {
                              const v = e.target.value;
                              if (v.startsWith('http')) {
                                setForm({ ...form, nextcloud_file_url: v, nextcloud_file_path: '' });
                              } else {
                                setForm({ ...form, nextcloud_file_path: v, nextcloud_file_url: '' });
                              }
                            }}
                          />
                          <Button
                            size="sm"
                            variant="light"
                            color="cyan"
                            loading={ncUploading}
                            leftSection={<IconCloudUpload size="0.9rem" />}
                            onClick={() => ncTxUploadInputRef.current?.click()}
                          >
                            Upload
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            leftSection={<IconFolder size="0.9rem" />}
                            onClick={() => openNextcloudBrowser('select_tx')}
                          >
                            Browse
                          </Button>
                          {form.nextcloud_file_path && (
                            <ActionIcon
                              size="lg"
                              variant="subtle"
                              color="teal"
                              onClick={() => openNextcloudPreview(form.nextcloud_file_path, form.nextcloud_file_url)}
                              title="Preview attached receipt"
                            >
                              <IconEye size="1rem" />
                            </ActionIcon>
                          )}
                        </Group>
                      </Grid.Col>
                    )}
                  </>
                )}
                {!isSplitMode && isBusinessMode && form.transaction_type === 'sale' && parseFloat(form.amount) > 0 && (
                  <Grid.Col span={12}>
                    <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      {!form.department || form.department === 'Auto-Allocated' ? (
                        <>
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
                        </>
                      ) : (
                        <>
                          <Text size="xs" fw={700} c="green.4" mb={4} style={{ letterSpacing: '0.04em' }}>
                            CUSTOM DIRECT INCOME ALLOCATION (${parseFloat(form.amount).toFixed(2)} REVENUE)
                          </Text>
                          <Group gap="xs" wrap="wrap" align="center">
                            <Badge size="xs" color="green" variant="filled">
                              100% → {form.department}: ${parseFloat(form.amount).toFixed(2)} • DIRECT TO POOL
                            </Badge>
                            <Text size="xs" c="dimmed">
                              Bypasses automatic percentage split and routes this full amount directly to {form.department}.
                            </Text>
                          </Group>
                        </>
                      )}
                    </Paper>
                  </Grid.Col>
                )}
                <Grid.Col span={{ base: 12, md: isBusinessMode ? 6 : 4 }}>
                  <TextInput 
                    label={isSplitMode ? 'Store / Receipt Description' : 'Description'} 
                    placeholder={isSplitMode
                      ? (isBusinessMode ? 'e.g. Home Depot Supply Run, Best Buy Order' : 'e.g. Target Run, Costco, Walmart')
                      : (isBusinessMode ? 'e.g. Client order #104, PCB fabrication batch, Server hosting' : 'e.g. Grocery trip, Coffee, Rent')}
                    value={form.description} 
                    onChange={e => setForm({...form, description: e.target.value})} 
                  />
                </Grid.Col>
                <Grid.Col span={{ base: 6, md: 4 }}>
                  <NumberInput 
                    label={isSplitMode ? 'Total Receipt Amount (optional)' : 'Amount'} 
                    placeholder={isSplitMode ? 'Auto-sums splits if blank' : undefined}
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
                    onChange={date => setForm({...form, date: parseLocalDate(date)})} 
                    dateParser={parseLocalDate}
                    valueFormat="MMM Do YYYY"
                    preserveTime={false}
                  />
                </Grid.Col>
                {!isSplitMode && !(isBusinessMode && form.transaction_type === 'transfer') && (
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    {isBusinessMode ? (
                      <CreatableDropdown
                        label="Category"
                        placeholder="Type or click + to add category"
                        addPlaceholder="e.g. Parts & Materials, Shipping, Sales Revenue"
                        value={form.category || ''}
                        options={allCategories}
                        onChange={val => {
                          const updates = { category: val };
                          if (val === 'Pay Employee') {
                            updates.transaction_type = 'pay_employee';
                            updates.department = 'Pay Employee';
                            updates.inventory_item_id = null;
                            updates.inventory_quantity = 0;
                            const defaultEmp = employeeOptions[0] || 'User 1';
                            updates.user = defaultEmp;
                            updates.to_party = defaultEmp;
                            if (!form.description || form.description === 'Owner Draw') {
                              updates.description = `Pay ${defaultEmp}`;
                            }
                          } else if (val === 'Sales Revenue' || val === 'Income') {
                            updates.transaction_type = 'sale';
                            if (!form.department || form.department === 'Pay Employee') {
                              updates.department = 'Auto-Allocated';
                            }
                          } else if ((val === 'Parts & Materials' || val === 'Inventory / COGS') && form.transaction_type !== 'sale') {
                            if (form.department === 'Auto-Allocated') updates.department = 'Inventory & Parts';
                          }
                          setForm({...form, ...updates});
                        }}
                        onAddOption={val => handleAddSettingOption('businessCategories', val)}
                      />
                    ) : (
                      <CreatableDropdown
                        label="Category"
                        placeholder="Select or + add category"
                        addPlaceholder="e.g. Coffee & Snacks, Pet Care"
                        value={form.category || ''}
                        options={allCategories}
                        clearable={false}
                        onChange={val => {
                          const nextCat = val || 'Other';
                          const updates = { category: nextCat };
                          if (!editingId) {
                            updates.necessity = getDefaultNecessityForCategory(nextCat, settings.categoryNecessityDefaults);
                          }
                          setForm({...form, ...updates});
                        }}
                        onAddOption={val => handleAddSettingOption('customCategories', val)}
                      />
                    )}
                  </Grid.Col>
                )}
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
                {!(isBusinessMode && form.transaction_type === 'transfer') && (
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    <CreatableDropdown
                      label="Payment Method / Account"
                      placeholder="Type or click + to add payment method"
                      addPlaceholder={isBusinessMode ? "e.g. Company Credit Card, Business Checking" : "e.g. Credit Card, Debit Card, Cash"}
                      value={form.method || ''}
                      options={allMethods}
                      onChange={val => setForm({...form, method: val})}
                      onAddOption={val => handleAddSettingOption(isBusinessMode ? 'businessPaymentMethods' : 'paymentMethods', val)}
                    />
                  </Grid.Col>
                )}
                {!(isBusinessMode && form.transaction_type === 'transfer') && (
                  <Grid.Col span={{ base: 6, md: 4 }}>
                    <CreatableDropdown
                      label="Tag (Sub-Category)"
                      placeholder="Type or + to add tag (e.g. Decoration)"
                      addPlaceholder="Type tag name and press + or Enter"
                      value={form.tag || ''}
                      options={allTags}
                      onChange={val => handleSelectTransactionTag(val)}
                      onAddOption={val => handleAddSettingOption(isBusinessMode ? 'businessTags' : 'customTags', val)}
                    />
                    {appliedTagRuleNotice && (
                      <Text size="xs" c="teal.4" mt={3} fw={600}>
                        ✓ {appliedTagRuleNotice}
                      </Text>
                    )}
                  </Grid.Col>
                )}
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
                    {form.transaction_type !== 'transfer' && form.transaction_type !== 'sale' && form.transaction_type !== 'pay_employee' && form.category !== 'Pay Employee' && (
                      <Grid.Col span={{ base: 6, md: 3 }}>
                        <CreatableDropdown
                          label="To (Vendor / Payee)"
                          placeholder="Select or add vendor"
                          addPlaceholder="e.g. Mouser, DigiKey, USPS"
                          value={form.to_party || ''}
                          options={allBusinessVendors}
                          onChange={val => setForm({ ...form, to_party: val })}
                          onAddOption={val => handleAddSettingOption('businessVendors', val)}
                        />
                      </Grid.Col>
                    )}
                    {form.transaction_type === 'sale' && (
                      <Grid.Col span={{ base: 6, md: 3 }}>
                        <TextInput
                          label="Customer / Client"
                          placeholder="e.g. Walk-in Customer, Acme Co."
                          value={form.customer || ''}
                          onChange={e => setForm({ ...form, customer: e.target.value })}
                        />
                      </Grid.Col>
                    )}
                    {form.transaction_type !== 'transfer' && form.transaction_type !== 'pay_employee' && form.category !== 'Pay Employee' && (
                      <>
                        <Grid.Col span={{ base: 6, md: 3 }}>
                          <CreatableDropdown
                            label="Channel"
                            placeholder="Select or + add channel"
                            addPlaceholder="e.g. eBay, Facebook Marketplace, Local Store"
                            value={form.location || ''}
                            options={allTransactionChannels}
                            onChange={val => setForm({ ...form, location: val })}
                            onAddOption={val => handleAddSettingOption('listingChannels', val)}
                          />
                        </Grid.Col>
                        {settings.businessMilesEnabled && (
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
                        )}
                      </>
                    )}
                    {form.transaction_type !== 'transfer' && (
                      <>
                        {settings.invoiceRefEnabled && (
                          <Grid.Col span={{ base: 6, md: 3 }}>
                            <TextInput
                              label="Invoice / Order Ref #"
                              placeholder="e.g. INV-1042, PO-88"
                              value={form.invoice_ref || ''}
                              onChange={e => setForm({ ...form, invoice_ref: e.target.value })}
                            />
                          </Grid.Col>
                        )}
                        <Grid.Col span={{ base: 12, md: 6 }}>
                          <Group align="flex-end" gap="xs" wrap="nowrap">
                            <TextInput
                              style={{ flex: 1 }}
                              label="Nextcloud Receipt / Invoice"
                              placeholder={nextcloudConfig.configured ? 'Upload, browse Nextcloud, or paste link' : 'e.g. https://nextcloud.serpilas.com/f/... or Receipt.pdf'}
                              value={form.nextcloud_file_path || form.nextcloud_file_url || ''}
                              rightSection={(form.nextcloud_file_path || form.nextcloud_file_url) ? (
                                <CloseButton
                                  size="xs"
                                  onClick={() => setForm({ ...form, nextcloud_file_url: '', nextcloud_file_path: '' })}
                                  aria-label="Clear receipt"
                                />
                              ) : null}
                              onChange={e => {
                                const v = e.target.value;
                                if (v.startsWith('http')) {
                                  setForm({ ...form, nextcloud_file_url: v, nextcloud_file_path: '' });
                                } else {
                                  setForm({ ...form, nextcloud_file_path: v, nextcloud_file_url: '' });
                                }
                              }}
                            />
                            {nextcloudConfig.configured && (
                              <>
                                <Button
                                  size="sm"
                                  variant="light"
                                  color="cyan"
                                  loading={ncUploading}
                                  leftSection={<IconCloudUpload size="0.9rem" />}
                                  onClick={() => ncTxUploadInputRef.current?.click()}
                                  title="Upload receipt image or PDF directly to Nextcloud"
                                >
                                  Upload
                                </Button>
                                <Button
                                  size="sm"
                                  variant="default"
                                  leftSection={<IconFolder size="0.9rem" />}
                                  onClick={() => openNextcloudBrowser('select_tx')}
                                  title="Pick an existing file from Nextcloud"
                                >
                                  Browse
                                </Button>
                                {form.nextcloud_file_path && (
                                  <ActionIcon
                                    size="lg"
                                    variant="subtle"
                                    color="teal"
                                    onClick={() => openNextcloudPreview(form.nextcloud_file_path, form.nextcloud_file_url)}
                                    title="Preview attached receipt"
                                  >
                                    <IconEye size="1rem" />
                                  </ActionIcon>
                                )}
                              </>
                            )}
                          </Group>
                          {!nextcloudConfig.configured && (
                            <Text size="xs" c="dimmed" mt={3}>
                              Want 1-click uploads? Configure Nextcloud in{' '}
                              <Text
                                span
                                c="cyan.4"
                                style={{ cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => {
                                  setOpenSettingsSections(prev => prev.includes('data-backups') ? prev : [...prev, 'data-backups']);
                                  setView('settings');
                                }}
                              >
                                Settings → Data, Import &amp; Backups
                              </Text>.
                            </Text>
                          )}
                        </Grid.Col>
                      </>
                    )}
                    {!isSplitMode && form.transaction_type === 'expense' && (
                      <Grid.Col span={{ base: 12, md: 6 }}>
                        <Group align="flex-end" gap="xs" wrap="nowrap">
                          {settings.toolsTabEnabled && (
                            <>
                              <Select
                                style={{ flex: 1 }}
                                label="Link to Workshop Tool (Optional)"
                                placeholder="Optional — link existing tool or create new"
                                clearable
                                searchable
                                data={toolItemsList.map(t => ({
                                  value: String(t.id),
                                  label: `${settings.skuEnabled && t.sku ? `[${t.sku}] ` : ''}${t.name}`
                                }))}
                                renderOption={({ option, checked }) => {
                                  const tl = toolItemsMap[option.value];
                                  if (!tl) return option.label;
                                  return (
                                    <Group justify="space-between" align="center" gap="xs" wrap="nowrap" style={{ width: '100%' }}>
                                      <Box style={{ minWidth: 0, flex: 1 }}>
                                        <Group gap={6} wrap="nowrap">
                                          <IconTool size="0.8rem" style={{ color: 'var(--mantine-color-teal-4)', flexShrink: 0 }} />
                                          <Text size="sm" fw={checked ? 600 : 500} truncate>{tl.name}</Text>
                                        </Group>
                                        <Text size="xs" c="dimmed" truncate>
                                          {[
                                            tl.category || null,
                                            tl.source_location || null,
                                            Number(tl.cost_price || 0) > 0 ? `$${Number(tl.cost_price).toFixed(2)}` : null
                                          ].filter(Boolean).join(' · ') || 'Workshop Tool'}
                                        </Text>
                                      </Box>
                                      <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
                                        <Badge size="xs" variant="light" color="teal">
                                          {Number(tl.stock_quantity || 0)} owned
                                        </Badge>
                                        {checked && <IconCheck size="0.85rem" style={{ color: 'var(--app-accent)' }} />}
                                      </Group>
                                    </Group>
                                  );
                                }}
                                value={form.inventory_item_id && toolItemsMap[String(form.inventory_item_id)] ? String(form.inventory_item_id) : null}
                                onChange={val => {
                                  const toolId = val ? Number(val) : null;
                                  const tl = toolId ? toolItemsMap[String(toolId)] : null;
                                  setForm({
                                    ...form,
                                    inventory_item_id: toolId,
                                    inventory_quantity: toolId ? 1 : 0,
                                    description: form.description || (tl ? tl.name : '')
                                  });
                                  if (toolId) setQuickToolOpen(false);
                                }}
                              />
                              <Button
                                variant={quickToolOpen ? 'filled' : 'light'}
                                color="teal"
                                size="sm"
                                leftSection={<IconTool size="0.9rem" />}
                                onClick={() => {
                                  if (!quickToolOpen) {
                                    setQuickProductOpen(false);
                                    setQuickToolForm({
                                      name: form.description || '',
                                      category: '',
                                      cost_price: parseFloat(form.amount) > 0 ? parseFloat(form.amount) : '',
                                      stock_quantity: 1,
                                      source_location: '',
                                      description: '',
                                      sku: ''
                                    });
                                  }
                                  setQuickToolOpen(o => !o);
                                }}
                              >
                                New Tool
                              </Button>
                            </>
                          )}
                          <Button
                            variant={quickProductOpen ? 'filled' : 'light'}
                            color="cyan"
                            size="sm"
                            leftSection={<IconPlus size="0.9rem" />}
                            onClick={() => {
                              if (!quickProductOpen) {
                                setQuickToolOpen(false);
                                setQuickProductForm({
                                  name: form.description || '',
                                  category: '',
                                  cost_price: parseFloat(form.amount) > 0 ? parseFloat(form.amount) : '',
                                  selling_price: '',
                                  stock_quantity: 1,
                                  is_stock_item: false,
                                  tested_status: 'Untested',
                                  source_location: '',
                                  listing_channel: 'Inventory',
                                  sku: ''
                                });
                              }
                              setQuickProductOpen(o => !o);
                            }}
                          >
                            New Product
                          </Button>
                        </Group>
                      </Grid.Col>
                    )}
                    {!isSplitMode && form.transaction_type === 'expense' && form.inventory_item_id && forSaleProductMap[String(form.inventory_item_id)] && (
                      <Grid.Col span={12}>
                        <Group gap="xs">
                          <Badge
                            color="cyan"
                            variant="light"
                            size="md"
                            rightSection={
                              <ActionIcon
                                size="xs"
                                variant="transparent"
                                color="cyan"
                                onClick={() => setForm({ ...form, inventory_item_id: null, inventory_quantity: 0 })}
                              >
                                <IconX size="0.7rem" />
                              </ActionIcon>
                            }
                          >
                            Linked Inventory Product: {forSaleProductMap[String(form.inventory_item_id)].name} (Qty: {forSaleProductMap[String(form.inventory_item_id)].stock_quantity || 1})
                          </Badge>
                        </Group>
                      </Grid.Col>
                    )}
                    {!isSplitMode && form.transaction_type === 'expense' && quickToolOpen && (
                      <Grid.Col span={12}>
                        <Paper p="sm" withBorder style={{ backgroundColor: 'rgba(20, 184, 166, 0.05)', borderColor: 'var(--mantine-color-teal-8)' }}>
                          <Group justify="space-between" align="center" mb="xs">
                            <Group gap={6}>
                              <IconTool size="0.9rem" style={{ color: 'var(--mantine-color-teal-4)' }} />
                              <Text size="xs" fw={700} c="teal.4" style={{ letterSpacing: '0.04em' }}>
                                QUICK-CREATE &amp; AUTO-LINK WORKSHOP TOOL
                              </Text>
                            </Group>
                            <ActionIcon size="xs" variant="subtle" color="gray" onClick={() => setQuickToolOpen(false)}>
                              <IconX size="0.85rem" />
                            </ActionIcon>
                          </Group>
                          <Grid gutter="xs">
                            <Grid.Col span={{ base: 12, sm: 5 }}>
                              <TextInput
                                size="xs"
                                label="Tool Name"
                                placeholder="e.g. Universal Laptop Charger, Fluke Multimeter"
                                required
                                value={quickToolForm.name}
                                onChange={e => setQuickToolForm({ ...quickToolForm, name: e.target.value })}
                              />
                            </Grid.Col>
                            {settings.inventoryCategoriesEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <CreatableDropdown
                                size="xs"
                                label="Category"
                                placeholder="Type or + to add"
                                value={quickToolForm.category}
                                options={allToolCategories}
                                onChange={val => setQuickToolForm({ ...quickToolForm, category: val || '' })}
                                onAddOption={val => handleAddSettingOption('toolCategories', val)}
                              />
                            </Grid.Col>
                            )}
                            <Grid.Col span={{ base: 6, sm: 2 }}>
                              <NumberInput
                                size="xs"
                                label="Purchase Cost"
                                prefix="$"
                                decimalScale={2}
                                min={0}
                                value={quickToolForm.cost_price}
                                onChange={val => setQuickToolForm({ ...quickToolForm, cost_price: val })}
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 2 }}>
                              <NumberInput
                                size="xs"
                                label="Qty Owned"
                                min={1}
                                value={quickToolForm.stock_quantity}
                                onChange={val => setQuickToolForm({ ...quickToolForm, stock_quantity: val })}
                              />
                            </Grid.Col>
                            {settings.inventoryLocationsEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <CreatableDropdown
                                size="xs"
                                label="Storage Location"
                                placeholder="Type or + to add"
                                addPlaceholder="e.g. Workbench, Garage"
                                value={quickToolForm.source_location || ''}
                                options={allToolLocations}
                                onChange={val => setQuickToolForm({ ...quickToolForm, source_location: val })}
                                onAddOption={val => handleAddSettingOption('toolLocations', val)}
                              />
                            </Grid.Col>
                            )}
                            {settings.skuEnabled && (
                              <Grid.Col span={{ base: 6, sm: 2 }}>
                                <TextInput
                                  size="xs"
                                  label="Asset Tag"
                                  placeholder="Optional"
                                  value={quickToolForm.sku}
                                  onChange={e => setQuickToolForm({ ...quickToolForm, sku: e.target.value })}
                                />
                              </Grid.Col>
                            )}
                            <Grid.Col span={{ base: 12, sm: settings.skuEnabled ? 4 : 6 }}>
                              <TextInput
                                size="xs"
                                label="Notes / Specs (optional)"
                                placeholder="e.g. 90W multi-tip adapter, warranty"
                                value={quickToolForm.description}
                                onChange={e => setQuickToolForm({ ...quickToolForm, description: e.target.value })}
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: 3 }} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                              <Button
                                size="xs"
                                color="teal"
                                loading={quickToolSaving}
                                disabled={!quickToolForm.name?.trim()}
                                onClick={handleQuickCreateTool}
                                fullWidth
                              >
                                Create &amp; Link Tool
                              </Button>
                            </Grid.Col>
                          </Grid>
                        </Paper>
                      </Grid.Col>
                    )}
                    {!isSplitMode && (form.transaction_type === 'sale' || form.transaction_type === 'restock') && (
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Group align="flex-end" gap="xs" wrap="nowrap">
                        <Select
                          style={{ flex: 1 }}
                          label="Link to Inventory Item (Sale / Restock)"
                          placeholder="Optional — select inventory product"
                          clearable
                          searchable
                          data={forSaleProductsList
                            .filter(p => {
                              if (form.transaction_type === 'sale') {
                                return (p.stock_quantity || 0) > 0 || String(p.id) === String(form.inventory_item_id || '');
                              }
                              return true;
                            })
                            .map(p => ({
                              value: String(p.id),
                              label: `${settings.skuEnabled && p.sku ? `[${p.sku}] ` : ''}${p.name}`
                            }))}
                          renderOption={({ option, checked }) => {
                            const prod = forSaleProductMap[option.value];
                            if (!prod) return option.label;
                            const qty = Number(prod.stock_quantity || 0);
                            const isStock = Boolean(prod.is_stock_item);
                            const threshold = Number(prod.reorder_threshold ?? 5);
                            const stockColor = qty <= 0 ? (isStock ? 'red' : 'gray') : (isStock && qty <= threshold ? 'orange' : 'teal');
                            const stockLabel = qty <= 0
                              ? (isStock ? 'Sold out' : 'Sold')
                              : (isStock ? `${qty} in stock` : (qty === 1 ? '1 available' : `${qty} available`));
                            return (
                              <Group justify="space-between" align="center" gap="xs" wrap="nowrap" style={{ width: '100%' }}>
                                <Box style={{ minWidth: 0, flex: 1 }}>
                                  <Group gap={6} wrap="nowrap">
                                    {settings.skuEnabled && prod.sku && (
                                      <Badge size="xs" variant="outline" color="gray" ff="monospace" style={{ flexShrink: 0 }}>
                                        {prod.sku}
                                      </Badge>
                                    )}
                                    <Text size="sm" fw={checked ? 600 : 500} truncate>{prod.name}</Text>
                                    {isStock && (
                                      <Badge size="xs" variant="dot" color="cyan" style={{ flexShrink: 0 }}>Stock</Badge>
                                    )}
                                  </Group>
                                  <Text size="xs" c="dimmed" truncate>
                                    Cost ${Number(prod.cost_price || 0).toFixed(2)} · Sell ${Number(prod.selling_price || 0).toFixed(2)}
                                    {prod.category ? ` · ${prod.category}` : ''}
                                  </Text>
                                </Box>
                                <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
                                  <Badge size="xs" variant="light" color={stockColor}>
                                    {stockLabel}
                                  </Badge>
                                  {checked && <IconCheck size="0.85rem" style={{ color: 'var(--app-accent)' }} />}
                                </Group>
                              </Group>
                            );
                          }}
                          value={form.inventory_item_id ? String(form.inventory_item_id) : null}
                          onChange={val => {
                            const prodId = val ? Number(val) : null;
                            const prod = forSaleProductsList.find(p => p.id === prodId);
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
                        <Button
                          variant={quickProductOpen ? 'filled' : 'light'}
                          color="teal"
                          size="sm"
                          leftSection={<IconPlus size="0.9rem" />}
                          onClick={() => {
                              if (!quickProductOpen) {
                                setQuickProductForm({
                                  name: form.description || '',
                                  category: '',
                                  cost_price: parseFloat(form.amount) > 0 ? parseFloat(form.amount) : '',
                                  selling_price: '',
                                  stock_quantity: form.transaction_type === 'restock' ? 0 : 1,
                                  is_stock_item: form.transaction_type === 'restock',
                                  tested_status: 'Untested',
                                  source_location: '',
                                  listing_channel: 'Inventory',
                                  sku: ''
                                });
                              }
                            setQuickProductOpen(o => !o);
                          }}
                        >
                          New Product
                        </Button>
                      </Group>
                    </Grid.Col>
                    )}
                    {!isSplitMode && (form.transaction_type === 'sale' || form.transaction_type === 'restock' || form.transaction_type === 'expense') && quickProductOpen && (
                      <Grid.Col span={12}>
                        <Paper p="sm" withBorder style={{ backgroundColor: 'rgba(20, 184, 166, 0.05)', borderColor: 'var(--mantine-color-teal-8)' }}>
                          <Group justify="space-between" align="center" mb="xs">
                            <Text size="xs" fw={700} c="teal.4" style={{ letterSpacing: '0.04em' }}>
                              QUICK-CREATE INVENTORY PRODUCT
                            </Text>
                            <ActionIcon size="xs" variant="subtle" color="gray" onClick={() => setQuickProductOpen(false)}>
                              <IconX size="0.85rem" />
                            </ActionIcon>
                          </Group>
                          <Grid gutter="xs">
                            <Grid.Col span={{ base: 12, sm: 5 }}>
                              <TextInput
                                size="xs"
                                label="Product Name"
                                placeholder="e.g. Dell OptiPlex 7070 SFF"
                                required
                                value={quickProductForm.name}
                                onChange={e => setQuickProductForm({ ...quickProductForm, name: e.target.value })}
                              />
                            </Grid.Col>
                            {settings.inventoryCategoriesEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <CreatableDropdown
                                size="xs"
                                label="Category"
                                placeholder="Select or + add category"
                                addPlaceholder="e.g. Hardware & Electronics, Parts"
                                value={quickProductForm.category || ''}
                                options={allInventoryCategories}
                                onChange={val => setQuickProductForm({ ...quickProductForm, category: val || 'Hardware & Electronics' })}
                                onAddOption={val => handleAddSettingOption('inventoryCategories', val)}
                              />
                            </Grid.Col>
                            )}
                            <Grid.Col span={{ base: 6, sm: 2 }}>
                              <NumberInput
                                size="xs"
                                label="Unit Cost"
                                prefix="$"
                                decimalScale={2}
                                min={0}
                                value={quickProductForm.cost_price}
                                onChange={val => setQuickProductForm({ ...quickProductForm, cost_price: val })}
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 2 }}>
                              <NumberInput
                                size="xs"
                                label="Sell Price"
                                prefix="$"
                                decimalScale={2}
                                min={0}
                                value={quickProductForm.selling_price}
                                onChange={val => setQuickProductForm({ ...quickProductForm, selling_price: val })}
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 2 }}>
                              <NumberInput
                                size="xs"
                                label="Initial Stock"
                                min={0}
                                value={quickProductForm.stock_quantity}
                                onChange={val => setQuickProductForm({ ...quickProductForm, stock_quantity: val })}
                                description={form.transaction_type === 'restock' ? '0 recommended (restock adds qty)' : undefined}
                              />
                            </Grid.Col>
                            {settings.inventoryTestedStatusEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <Select
                                size="xs"
                                label="Tested Status"
                                data={['Works', 'Untested', 'Needs Repair', 'For Parts']}
                                value={quickProductForm.tested_status}
                                onChange={val => setQuickProductForm({ ...quickProductForm, tested_status: val || 'Untested' })}
                              />
                            </Grid.Col>
                            )}
                            {settings.inventoryLocationsEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <CreatableDropdown
                                size="xs"
                                label="Physical Location"
                                placeholder="Select or + add spot"
                                addPlaceholder="e.g. Central Point, Shelf A, Garage"
                                value={quickProductForm.source_location || ''}
                                options={allSourceLocations}
                                onChange={val => setQuickProductForm({ ...quickProductForm, source_location: val })}
                                onAddOption={val => handleAddSettingOption('sourceLocations', val)}
                              />
                            </Grid.Col>
                            )}
                            {settings.inventoryListingChannelEnabled !== false && (
                            <Grid.Col span={{ base: 6, sm: 3 }}>
                              <CreatableDropdown
                                size="xs"
                                label="Listing Channel"
                                placeholder="Select or + add channel"
                                addPlaceholder="e.g. Inventory, eBay, Facebook"
                                value={quickProductForm.listing_channel || 'Inventory'}
                                options={allListingChannels}
                                clearable={false}
                                onChange={val => setQuickProductForm({ ...quickProductForm, listing_channel: val || 'Inventory' })}
                                onAddOption={val => handleAddSettingOption('listingChannels', val)}
                              />
                            </Grid.Col>
                            )}
                            {settings.skuEnabled && (
                              <Grid.Col span={{ base: 6, sm: 2 }}>
                                <TextInput
                                  size="xs"
                                  label="SKU"
                                  placeholder="Optional"
                                  value={quickProductForm.sku}
                                  onChange={e => setQuickProductForm({ ...quickProductForm, sku: e.target.value })}
                                />
                              </Grid.Col>
                            )}
                            <Grid.Col span={{ base: 6, sm: 3 }} style={{ display: 'flex', alignItems: 'center' }}>
                              <Switch
                                size="xs"
                                color="cyan"
                                label="Stock item (restockable)"
                                checked={Boolean(quickProductForm.is_stock_item)}
                                onChange={e => setQuickProductForm({ ...quickProductForm, is_stock_item: e.currentTarget.checked })}
                              />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: settings.skuEnabled ? 3 : 5 }} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                              <Button
                                size="xs"
                                color="teal"
                                loading={quickProductSaving}
                                disabled={!quickProductForm.name?.trim()}
                                onClick={handleQuickCreateProduct}
                                fullWidth
                              >
                                Create & Link
                              </Button>
                            </Grid.Col>
                          </Grid>
                        </Paper>
                      </Grid.Col>
                    )}
                    {!isSplitMode && (form.transaction_type === 'sale' || form.transaction_type === 'restock') && form.inventory_item_id && (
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
                ) : (!isSplitMode && showNecessityRatings && form.category !== 'Income') ? (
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
                ) : null}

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
                ) : (form.category !== 'Income') && (
                  <>
                    <Grid.Col span={{ base: 6, md: 4 }} style={{ display: 'flex', alignItems: 'center', paddingTop: '1.4rem' }}>
                      <Checkbox 
                        label="Reimbursed Transaction?" 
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
                    {nextcloudConfig.configured && (
                      <Grid.Col span={12}>
                        <Group align="flex-end" gap="xs" wrap="nowrap">
                          <TextInput
                            style={{ flex: 1 }}
                            size="sm"
                            label="Nextcloud Receipt (Optional)"
                            placeholder="Upload receipt or browse Nextcloud"
                            value={form.nextcloud_file_path || form.nextcloud_file_url || ''}
                            rightSection={(form.nextcloud_file_path || form.nextcloud_file_url) ? (
                              <CloseButton
                                size="xs"
                                onClick={() => setForm({ ...form, nextcloud_file_url: '', nextcloud_file_path: '' })}
                                aria-label="Clear receipt"
                              />
                            ) : null}
                            onChange={e => {
                              const v = e.target.value;
                              if (v.startsWith('http')) {
                                setForm({ ...form, nextcloud_file_url: v, nextcloud_file_path: '' });
                              } else {
                                setForm({ ...form, nextcloud_file_path: v, nextcloud_file_url: '' });
                              }
                            }}
                          />
                          <Button
                            size="sm"
                            variant="light"
                            color="cyan"
                            loading={ncUploading}
                            leftSection={<IconCloudUpload size="0.9rem" />}
                            onClick={() => ncTxUploadInputRef.current?.click()}
                          >
                            Upload
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            leftSection={<IconFolder size="0.9rem" />}
                            onClick={() => openNextcloudBrowser('select_tx')}
                          >
                            Browse
                          </Button>
                          {form.nextcloud_file_path && (
                            <ActionIcon
                              size="lg"
                              variant="subtle"
                              color="teal"
                              onClick={() => openNextcloudPreview(form.nextcloud_file_path, form.nextcloud_file_url)}
                              title="Preview attached receipt"
                            >
                              <IconEye size="1rem" />
                            </ActionIcon>
                          )}
                        </Group>
                      </Grid.Col>
                    )}
                  </>
                )}
                {isSplitMode && (() => {
                  const splitSumCents = splitItems.reduce((s, r) => {
                    const n = parseFloat(r.amount);
                    return s + (!isNaN(n) && n > 0 ? Math.round(n * 100) : 0);
                  }, 0);
                  const splitSum = splitSumCents / 100;
                  const targetNum = parseFloat(form.amount);
                  const hasTarget = form.amount !== '' && form.amount !== null && !isNaN(targetNum) && targetNum > 0;
                  const diffCents = hasTarget ? (Math.round(targetNum * 100) - splitSumCents) : 0;
                  const diff = diffCents / 100;
                  const splitCats = allCategories.filter(c => c !== 'Pay Employee' && c !== 'Internal Transfer' && (isBusinessMode || c !== 'Income'));
                  const bizPoolsList = settings.budgetPools || DEFAULT_BUDGET_POOLS;
                  const poolSelectOptions = form.transaction_type === 'sale'
                    ? [
                        { value: 'Auto-Allocated', label: 'Auto-Split Across Pools' },
                        { value: 'General Fund', label: 'General Fund' },
                        ...bizPoolsList.map(p => ({ value: p.name, label: `Direct: ${p.name}` }))
                      ]
                    : [
                        ...bizPoolsList.map(p => ({ value: p.name, label: `${p.name} (${p.percentage}%)` })),
                        { value: 'General Fund', label: 'General Fund' }
                      ];

                  const fillRemaining = () => {
                    if (!hasTarget || diffCents <= 0 || splitItems.length === 0) return;
                    const targetIdx = splitItems.findIndex(r => r.amount === '' || r.amount === null || Number(r.amount) === 0);
                    const idx = targetIdx !== -1 ? targetIdx : splitItems.length - 1;
                    const existingCents = Math.round((parseFloat(splitItems[idx].amount) || 0) * 100);
                    const nextVal = Number(((existingCents + diffCents) / 100).toFixed(2));
                    setSplitItems(prev => prev.map((item, i) => i === idx ? { ...item, amount: nextVal } : item));
                  };

                  return (
                    <Grid.Col span={12}>
                      <Paper p="sm" radius="md" withBorder style={{ backgroundColor: 'var(--app-bg-inset)', borderColor: 'var(--app-border-strong)' }}>
                        <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                          <Group gap="xs" wrap="wrap">
                            <ThemeIcon size="xs" variant="light" color="violet">
                              <IconArrowsSplit size="0.8rem" />
                            </ThemeIcon>
                            <Text size="xs" fw={700} style={{ letterSpacing: '0.04em' }}>
                              SPLIT BREAKDOWN ({splitItems.length} ITEMS)
                            </Text>
                            {hasTarget ? (
                              diffCents === 0 ? (
                                <Badge size="xs" color="teal" variant="light">
                                  Balanced · ${splitSum.toFixed(2)} / ${targetNum.toFixed(2)}
                                </Badge>
                              ) : diffCents > 0 ? (
                                <Badge size="xs" color="orange" variant="light">
                                  Remaining: ${diff.toFixed(2)}
                                </Badge>
                              ) : (
                                <Badge size="xs" color="red" variant="light">
                                  Over by ${Math.abs(diff).toFixed(2)}
                                </Badge>
                              )
                            ) : (
                              <Badge size="xs" color="teal" variant="light">
                                Receipt Total: ${splitSum.toFixed(2)}
                              </Badge>
                            )}
                          </Group>
                          <Group gap="xs">
                            {hasTarget && diffCents > 0 && (
                              <Button size="compact-xs" variant="light" color="orange" onClick={fillRemaining}>
                                Fill remaining (${diff.toFixed(2)})
                              </Button>
                            )}
                            <Button
                              size="compact-xs"
                              variant="light"
                              color="violet"
                              leftSection={<IconPlus size="0.8rem" />}
                              onClick={() => {
                                const usedCats = new Set(splitItems.map(r => r.category));
                                const nextCat = splitCats.find(c => !usedCats.has(c)) || splitCats[0] || (isBusinessMode ? '' : 'Other');
                                const defaultPool = form.transaction_type === 'sale'
                                  ? 'Auto-Allocated'
                                  : (bizPoolsList[0]?.name || 'Operations & Tools');
                                setSplitItems(prev => [
                                  ...prev,
                                  {
                                    id: `sp_${Date.now()}_${prev.length + 1}`,
                                    category: nextCat,
                                    department: isBusinessMode ? defaultPool : '',
                                    amount: '',
                                    label: '',
                                    necessity: isBusinessMode ? 3 : getDefaultNecessityForCategory(nextCat, settings.categoryNecessityDefaults)
                                  }
                                ]);
                              }}
                            >
                              Add Split
                            </Button>
                          </Group>
                        </Group>

                        <Stack gap="xs">
                          {splitItems.map((row, idx) => (
                            <Paper key={row.id} p="xs" radius="sm" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                              <Grid gutter="xs" align="flex-end">
                                <Grid.Col span={{ base: 6, sm: isBusinessMode ? 3 : 4 }}>
                                  {isBusinessMode ? (
                                    <CreatableDropdown
                                      size="xs"
                                      label={idx === 0 ? 'Category' : undefined}
                                      placeholder="Type or + to add"
                                      addPlaceholder="e.g. Parts & Materials, Shipping"
                                      value={row.category || ''}
                                      options={splitCats}
                                      onChange={(val) => {
                                        const nextCat = val || '';
                                        setSplitItems(prev => prev.map((it, i) => i === idx ? {
                                          ...it,
                                          category: nextCat,
                                          necessity: 3
                                        } : it));
                                      }}
                                      onAddOption={val => handleAddSettingOption('businessCategories', val)}
                                    />
                                  ) : (
                                    <CreatableDropdown
                                      size="xs"
                                      label={idx === 0 ? 'Category' : undefined}
                                      placeholder="Select or + add"
                                      addPlaceholder="e.g. Groceries, Fun"
                                      value={row.category || ''}
                                      options={splitCats}
                                      clearable={false}
                                      onChange={(val) => {
                                        const nextCat = val || splitCats[0] || 'Other';
                                        setSplitItems(prev => prev.map((it, i) => i === idx ? {
                                          ...it,
                                          category: nextCat,
                                          necessity: getDefaultNecessityForCategory(nextCat, settings.categoryNecessityDefaults)
                                        } : it));
                                      }}
                                      onAddOption={val => handleAddSettingOption('customCategories', val)}
                                    />
                                  )}
                                </Grid.Col>
                                {isBusinessMode && (
                                  <Grid.Col span={{ base: 6, sm: 3 }}>
                                    <Select
                                      size="xs"
                                      label={idx === 0 ? (form.transaction_type === 'sale' ? 'Allocation' : 'Budget Pool') : undefined}
                                      placeholder="Budget pool"
                                      data={poolSelectOptions}
                                      value={row.department || (form.transaction_type === 'sale' ? 'Auto-Allocated' : null)}
                                      searchable
                                      onChange={(val) => {
                                        setSplitItems(prev => prev.map((it, i) => i === idx ? { ...it, department: val || '' } : it));
                                      }}
                                    />
                                  </Grid.Col>
                                )}
                                <Grid.Col span={{ base: 6, sm: 2 }}>
                                  <NumberInput
                                    size="xs"
                                    label={idx === 0 ? 'Amount' : undefined}
                                    placeholder="0.00"
                                    prefix="$"
                                    decimalScale={2}
                                    min={0}
                                    value={row.amount}
                                    onChange={(val) => {
                                      setSplitItems(prev => prev.map((it, i) => i === idx ? { ...it, amount: val } : it));
                                    }}
                                  />
                                </Grid.Col>
                                <Grid.Col span={{ base: isBusinessMode ? 10 : (showNecessityRatings ? 6 : 10), sm: isBusinessMode ? 3 : (showNecessityRatings ? 3 : 5) }}>
                                  <TextInput
                                    size="xs"
                                    label={idx === 0 ? 'Item / Label (optional)' : undefined}
                                    placeholder={isBusinessMode ? 'e.g. Soldering flux, USB cables' : 'e.g. Birthday gift, Snacks'}
                                    value={row.label}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setSplitItems(prev => prev.map((it, i) => i === idx ? { ...it, label: val } : it));
                                    }}
                                  />
                                </Grid.Col>
                                {!isBusinessMode && showNecessityRatings && (
                                  <Grid.Col span={{ base: 4, sm: 2 }}>
                                    <Select
                                      size="xs"
                                      label={idx === 0 ? 'Rating' : undefined}
                                      data={[
                                        { value: '1', label: '1★' },
                                        { value: '2', label: '2★' },
                                        { value: '3', label: '3★' },
                                        { value: '4', label: '4★' },
                                        { value: '5', label: '5★' }
                                      ]}
                                      value={String(row.necessity || 3)}
                                      onChange={(val) => {
                                        setSplitItems(prev => prev.map((it, i) => i === idx ? { ...it, necessity: parseInt(val || '3', 10) } : it));
                                      }}
                                    />
                                  </Grid.Col>
                                )}
                                <Grid.Col span={{ base: 2, sm: 1 }} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                  <ActionIcon
                                    size="sm"
                                    variant="subtle"
                                    color="red"
                                    disabled={splitItems.length <= (editingSplitGroupId ? 1 : 2)}
                                    onClick={() => setSplitItems(prev => prev.filter((_, i) => i !== idx))}
                                    title="Remove split line"
                                    aria-label="Remove split line"
                                  >
                                    <IconX size="0.9rem" />
                                  </ActionIcon>
                                </Grid.Col>
                              </Grid>
                            </Paper>
                          ))}
                        </Stack>
                      </Paper>
                    </Grid.Col>
                  );
                })()}

                <Grid.Col span={12}>
                  <Textarea 
                    label="Notes / Context" 
                    placeholder={isBusinessMode ? "Line items, serial numbers, shipping tracking, or tax notes" : "Context, details, or split items"} 
                    value={form.notes || ''} 
                    onChange={e => setForm({...form, notes: e.target.value})} 
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Group justify={editingSplitGroupId ? 'space-between' : 'flex-end'} wrap="wrap" gap="xs">
                    {editingSplitGroupId && (
                      <Button
                        variant="subtle"
                        color="red"
                        size="sm"
                        leftSection={<IconTrash size="0.9rem" />}
                        onClick={() => handleDeleteSplitGroup(editingSplitGroupId)}
                        disabled={isSubmitting}
                      >
                        Delete Entire Split
                      </Button>
                    )}
                    <Group gap="xs">
                      <Button
                        variant="default"
                        onClick={() => {
                          resetTransactionFormState();
                          toggleForm();
                        }}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button color={isSplitMode ? 'violet' : 'green.8'} onClick={handleSubmit} loading={isSubmitting} disabled={isSubmitting}>
                        {isSplitMode
                          ? (editingSplitGroupId
                              ? `UPDATE SPLIT (${splitItems.filter(r => parseFloat(r.amount) > 0).length})`
                              : `SAVE SPLIT (${splitItems.filter(r => parseFloat(r.amount) > 0).length})`)
                          : (editingId ? 'UPDATE TRANSACTION' : 'SAVE TRANSACTION')}
                      </Button>
                    </Group>
                  </Group>
                </Grid.Col>
              </Grid>
            </Paper>
          </Collapse>

          {/* VIEW: DASHBOARD */}
          {view === 'dashboard' && (() => {
            const dashSections = { ...DEFAULT_DASHBOARD_SECTIONS, ...(settings.dashboardSections || {}) };
            const activeBizCardIds = Array.isArray(settings.businessDashboardCards)
              ? settings.businessDashboardCards
              : DEFAULT_BUSINESS_DASHBOARD_CARDS;
            const activePersonalCardIds = Array.isArray(settings.personalDashboardCards)
              ? settings.personalDashboardCards
              : DEFAULT_PERSONAL_DASHBOARD_CARDS;
            const activeCardIds = isBusinessMode ? activeBizCardIds : activePersonalCardIds;
            const mdCardCols = activeCardIds.length <= 4
              ? Math.max(1, activeCardIds.length)
              : (activeCardIds.length === 5 ? 5 : (activeCardIds.length === 6 ? 6 : 4));

            const monthlyRecurringsTotal = (scopedRecurrings || []).reduce((sum, r) => {
              const amt = Number(r.amount) || 0;
              const p = (r.period || 'month').toLowerCase();
              if (p === 'year' || p === 'annual' || p === 'yearly') return sum + amt / 12;
              if (p === 'week' || p === 'weekly') return sum + amt * 4.33;
              return sum + amt;
            }, 0);
            const totalSavingsBalance = (savings || []).reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
            const totalAssetsValue = (assets || []).reduce((sum, a) => sum + (Number(a.current_value ?? a.purchase_price) || 0), 0);

            const renderBusinessKpiCard = (cardId) => {
              const cardStyle = { backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 };
              switch (cardId) {
                case 'revenue':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>GROSS REVENUE</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="teal.4" style={{ wordBreak: 'break-word' }}>
                        ${businessStats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">{businessStats.salesCount} sales logged</Text>
                    </Paper>
                  );
                case 'expenses':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>TOTAL EXPENSES</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} style={{ wordBreak: 'break-word' }}>
                        ${businessStats.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        COGS: ${businessStats.cogs.toFixed(2)} · Ops: ${businessStats.operatingExpenses.toFixed(2)}
                        {businessStats.pendingReimbursements > 0 ? ` · Owed to employee: $${businessStats.pendingReimbursements.toFixed(2)}` : ''}
                      </Text>
                    </Paper>
                  );
                case 'net_cash':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>NET CASH BALANCE</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.netCashBalance >= 0 ? 'green.4' : 'red.4'} style={{ wordBreak: 'break-word' }}>
                        {businessStats.netCashBalance < 0 ? '-' : ''}${Math.abs(businessStats.netCashBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">Gross cash on hand (Rev − Exp)</Text>
                    </Paper>
                  );
                case 'available_funds':
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setPoolsTab('reserves'); setView('pools'); }}
                      title="View Budget Pools & Reserves"
                    >
                      <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                        <Text size="xs" c="dimmed" fw={700}>AVAILABLE FUNDS</Text>
                        {businessStats.totalReservesSaved > 0 && (
                          <Badge size="xs" color="orange" variant="light">-${businessStats.totalReservesSaved.toFixed(0)} IN SAVINGS</Badge>
                        )}
                      </Group>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.operatingCash >= 0 ? 'teal.4' : 'red.4'} style={{ wordBreak: 'break-word' }}>
                        {businessStats.operatingCash < 0 ? '-' : ''}${Math.abs(businessStats.operatingCash).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        Net cash minus ${businessStats.totalReservesSaved.toFixed(2)} in savings
                      </Text>
                    </Paper>
                  );
                case 'miles':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>BUSINESS MILES</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="cyan.4" style={{ wordBreak: 'break-word' }}>
                        {businessStats.totalMiles.toFixed(1)} mi
                      </Text>
                      <Text size="xs" c="dimmed">Pickup &amp; delivery travel (IRS deduction)</Text>
                    </Paper>
                  );
                case 'inventory_value':
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setInvTab('inventory'); setView('inventory'); }}
                    >
                      <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                        <Text size="xs" c="dimmed" fw={700}>INVENTORY VALUE</Text>
                        {businessStats.lowStockCount > 0 && (
                          <Badge size="xs" color="orange" variant="light">{businessStats.lowStockCount} LOW</Badge>
                        )}
                      </Group>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="indigo.4" style={{ wordBreak: 'break-word' }}>
                        ${businessStats.inventoryCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {businessStats.totalUnitsInStock} units ({businessStats.activeProductsCount} products)
                      </Text>
                    </Paper>
                  );
                case 'inventory_retail': {
                  const estMargin = businessStats.inventoryRetailValue - businessStats.inventoryCostValue;
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setInvTab('inventory'); setView('inventory'); }}
                    >
                      <Text size="xs" c="dimmed" fw={700}>INVENTORY RETAIL</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="violet.4" style={{ wordBreak: 'break-word' }}>
                        ${businessStats.inventoryRetailValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        Est. profit: ${estMargin.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                    </Paper>
                  );
                }
                case 'inventory_count':
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setInvTab('inventory'); setView('inventory'); }}
                    >
                      <Group justify="space-between" align="center" wrap="wrap" gap={4}>
                        <Text size="xs" c="dimmed" fw={700}>INVENTORY COUNT</Text>
                        {businessStats.lowStockCount > 0 && (
                          <Badge size="xs" color="orange" variant="light">{businessStats.lowStockCount} LOW</Badge>
                        )}
                      </Group>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="blue.4" style={{ wordBreak: 'break-word' }}>
                        {businessStats.totalUnitsInStock} units
                      </Text>
                      <Text size="xs" c="dimmed">
                        {businessStats.activeProductsCount} active · {businessStats.soldProductsCount} sold
                      </Text>
                    </Paper>
                  );
                case 'tools_count':
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setInvTab('tools'); setView('inventory'); }}
                      title="Open Tools & Equipment"
                    >
                      <Text size="xs" c="dimmed" fw={700}>WORKSHOP TOOLS</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="teal.4" style={{ wordBreak: 'break-word' }}>
                        {businessStats.toolsCount} {businessStats.toolsCount === 1 ? 'tool' : 'tools'}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {businessStats.toolsTotalUnits} units · ${businessStats.toolsCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} invested
                      </Text>
                    </Paper>
                  );
                case 'net_profit':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>NET PROFIT</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.netProfit >= 0 ? 'green.4' : 'red.4'} style={{ wordBreak: 'break-word' }}>
                        {businessStats.netProfit < 0 ? '-' : ''}${Math.abs(businessStats.netProfit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {businessStats.revenue > 0 ? `${businessStats.profitMargin.toFixed(1)}% profit margin` : 'No revenue in period'}
                      </Text>
                    </Paper>
                  );
                case 'reserves':
                  return (
                    <Paper
                      key={cardId}
                      p={{ base: 'sm', sm: 'md' }}
                      withBorder
                      style={{ ...cardStyle, cursor: 'pointer' }}
                      onClick={() => { setPoolsTab('reserves'); setView('pools'); }}
                    >
                      <Text size="xs" c="dimmed" fw={700}>BUSINESS RESERVES</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="orange.4" style={{ wordBreak: 'break-word' }}>
                        ${businessStats.totalReservesSaved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">{businessStats.savingsRate}% allocated to reserve pools</Text>
                    </Paper>
                  );
                case 'pending_reimb':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>PENDING REIMB.</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={businessStats.pendingReimbursements > 0 ? 'yellow.4' : 'dimmed'} style={{ wordBreak: 'break-word' }}>
                        ${businessStats.pendingReimbursements.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">Owed to employees</Text>
                    </Paper>
                  );
                case 'payroll':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>EMPLOYEE PAYOUTS</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="grape.4" style={{ wordBreak: 'break-word' }}>
                        ${businessStats.payrollSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">Wages &amp; draws in period</Text>
                    </Paper>
                  );
                default:
                  return null;
              }
            };

            const renderPersonalKpiCard = (cardId) => {
              const cardStyle = { backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 };
              switch (cardId) {
                case 'total_spend':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>TOTAL SPEND</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} style={{ wordBreak: 'break-word' }}>
                        ${stats.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">total spent for selected time period</Text>
                    </Paper>
                  );
                case 'spent_this_month':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>SPENT THIS MONTH</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} style={{ wordBreak: 'break-word' }}>
                        ${stats.spentThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">current month to date</Text>
                    </Paper>
                  );
                case 'monthly_pace':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>MONTHLY PACE</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={stats.past3MonthsAvg > 0 ? (stats.pacePercent <= 100 ? "green.4" : "red.4") : "dimmed"} style={{ wordBreak: 'break-word' }}>
                        {stats.past3MonthsAvg > 0 ? `${stats.pacePercent.toFixed(0)}%` : '—'}
                      </Text>
                      <Text size="xs" c="dimmed" title="Comparison against past 3-month variable spending baseline">
                        {stats.past3MonthsAvg > 0 ? `vs 3-mo pace ($${stats.past3MonthsAvg.toFixed(0)}/mo)` : 'no baseline yet'}
                      </Text>
                    </Paper>
                  );
                case 'avg_month':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>AVG. / MONTH</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} style={{ wordBreak: 'break-word' }}>
                        ${stats.monthlyAvg.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">monthly avg for selected period</Text>
                    </Paper>
                  );
                case 'daily_pace':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={cardStyle}>
                      <Text size="xs" c="dimmed" fw={700}>DAILY PACE LIMIT</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c={stats.past3MonthsAvg > 0 ? (stats.maxDailyRemaining >= stats.actualDailyAvg ? "green.4" : "red.4") : "dimmed"} style={{ wordBreak: 'break-word' }}>
                        {stats.past3MonthsAvg > 0 ? `$${stats.maxDailyRemaining.toFixed(2)}/d` : '—'}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {stats.past3MonthsAvg > 0
                          ? `Actual: $${stats.actualDailyAvg.toFixed(2)}/day`
                          : (stats.actualDailyAvg > 0 ? `Actual: $${stats.actualDailyAvg.toFixed(2)}/day` : 'no baseline yet')}
                      </Text>
                    </Paper>
                  );
                case 'tx_count':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={{ ...cardStyle, cursor: 'pointer' }} onClick={() => setView('log')}>
                      <Text size="xs" c="dimmed" fw={700}>TRANSACTIONS</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="cyan.4" style={{ wordBreak: 'break-word' }}>
                        {filteredTransactions.length}
                      </Text>
                      <Text size="xs" c="dimmed">logged in selected period</Text>
                    </Paper>
                  );
                case 'recurrings_monthly':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={{ ...cardStyle, cursor: 'pointer' }} onClick={() => setView('recurrings')}>
                      <Text size="xs" c="dimmed" fw={700}>SUBSCRIPTIONS</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="violet.4" style={{ wordBreak: 'break-word' }}>
                        ${monthlyRecurringsTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo
                      </Text>
                      <Text size="xs" c="dimmed">{(scopedRecurrings || []).length} recurring bills</Text>
                    </Paper>
                  );
                case 'savings_total':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={{ ...cardStyle, cursor: 'pointer' }} onClick={() => setView('savings')}>
                      <Text size="xs" c="dimmed" fw={700}>TOTAL SAVINGS</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="teal.4" style={{ wordBreak: 'break-word' }}>
                        ${totalSavingsBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">{(savings || []).length} savings entries</Text>
                    </Paper>
                  );
                case 'assets_value':
                  return (
                    <Paper key={cardId} p={{ base: 'sm', sm: 'md' }} withBorder style={{ ...cardStyle, cursor: 'pointer' }} onClick={() => setView('assets')}>
                      <Text size="xs" c="dimmed" fw={700}>ASSET VALUE</Text>
                      <Text fz={{ base: '1.15rem', sm: '1.5rem', md: '1.8rem' }} fw={800} my={4} c="indigo.4" style={{ wordBreak: 'break-word' }}>
                        ${totalAssetsValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                      <Text size="xs" c="dimmed">{(assets || []).length} tracked assets</Text>
                    </Paper>
                  );
                default:
                  return null;
              }
            };

            const showSpendingChart = dashSections.spending_chart !== false;
            const showMonthlyTrend = dashSections.monthly_trend !== false;

            return (
            <Stack gap="xl">
              <Group justify="flex-end" mb={-12}>
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="gray"
                  leftSection={<IconAdjustments size="0.85rem" />}
                  onClick={() => {
                    setOpenSettingsSections(prev => prev.includes('display') ? prev : [...prev, 'display']);
                    setView('settings');
                  }}
                >
                  Customize Dashboard
                </Button>
              </Group>

              {/* Customizable KPI Metrics Overview */}
              {dashSections.kpi_cards !== false && activeCardIds.length > 0 && (
                <SimpleGrid cols={{ base: 2, sm: 3, md: mdCardCols }} spacing={{ base: 'xs', sm: 'md' }}>
                  {activeCardIds.map(id => (isBusinessMode ? renderBusinessKpiCard(id) : renderPersonalKpiCard(id)))}
                </SimpleGrid>
              )}

              {/* Business Mode Dedicated Income Allocation & Budget Pools */}
              {isBusinessMode && dashSections.pools_or_goals !== false && (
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
                        variant="subtle"
                        color="cyan"
                        leftSection={<IconChartPie size="0.85rem" />}
                        onClick={() => { setPoolsTab('pools'); setView('pools'); }}
                      >
                        VIEW BUDGET POOLS &amp; RESERVES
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
                          <Text size="xs" c="dimmed">
                            {settings.poolModel === 'snapshot' ? `Savings Set-Aside (${businessStats.savingsRate}%):` : 'Savings Reserves (Locked):'}
                          </Text>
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
                        onClick={() => { setPoolsTab('reserves'); setView('pools'); }}
                      >
                        ${businessStats.operatingCash.toFixed(2)} AVAILABLE OPERATING CAPITAL
                      </Badge>
                    </Group>
                  </Paper>

                  <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 5 }} spacing="xs">
                    {businessStats.pools.map(pool => (
                      <Paper
                        key={pool.name}
                        p="xs"
                        radius="md"
                        withBorder
                        style={{
                          backgroundColor: 'var(--app-bg-elevated)',
                          borderColor: pool.isOverBudget ? '#F87171' : 'var(--app-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 8
                        }}
                      >
                        <div>
                          <Group justify="space-between" align="center" gap={6} wrap="nowrap">
                            <Text size="xs" fw={700} truncate style={{ textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                              {pool.name}
                            </Text>
                            <Badge size="xs" color={pool.color} variant="filled" style={{ flexShrink: 0 }}>
                              {pool.percentage}%
                            </Badge>
                          </Group>

                          <Box mt={8}>
                            <Text size="10px" c="dimmed" fw={700} style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              {pool.isSavingsPool ? 'Cash in Reserve' : 'Available Budget'}
                            </Text>
                            <Text
                              fz={{ base: '1.35rem', sm: '1.5rem' }}
                              fw={800}
                              ff="monospace"
                              mt={2}
                              c={pool.isSavingsPool ? 'orange.4' : (pool.balance >= 0 ? 'teal.4' : 'red.4')}
                            >
                              ${pool.balance.toFixed(2)}
                            </Text>
                          </Box>
                        </div>

                        <Button
                          size="xs"
                          variant="subtle"
                          color={pool.isSavingsPool ? 'orange' : pool.color}
                          fullWidth
                          leftSection={<IconPlus size="0.8rem" />}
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
                          {pool.isSavingsPool ? 'Pay Taxes / Disburse' : ((pool.name.toLowerCase().includes('employee') || pool.name.toLowerCase().includes('draw')) ? 'Pay Employee' : 'Log Expense')}
                        </Button>
                      </Paper>
                    ))}
                  </SimpleGrid>
                </Paper>
              )}

              {/* Personal Category Battery Goals */}
              {!isBusinessMode && dashSections.pools_or_goals !== false && (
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
                        if (!goalCategoriesLower.includes('tithing') && !isBusinessMode && settings.tithingEnabled && isTithingCategory(t.category)) return false;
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
                              {settings.multiUserEnabled && (
                                <Badge size="xs" variant="outline" color={getUserColor(g.user)}>
                                  {g.user || 'Shared'}
                                </Badge>
                              )}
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
              {(showSpendingChart || showMonthlyTrend) && (
              <Grid>
                {showSpendingChart && (
                <Grid.Col span={{ base: 12, md: showMonthlyTrend ? 6 : 12 }}>
                  <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', minHeight: isMobileViewport ? undefined : 480 }}>
                    <Group justify="space-between" mb="md" align="center" wrap="wrap" gap="xs">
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
                          root: { backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' },
                          indicator: { backgroundColor: ACCENT_COLOR }
                        }}
                      />
                    </Group>

                    <Box style={{ height: isMobileViewport ? 280 : 380, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        {categoryChartView === 'pie' ? (
                          <PieChart>
                            <Pie
                              isAnimationActive={false}
                              data={chartData.pieData}
                              innerRadius={isMobileViewport ? '40%' : 55}
                              outerRadius={isMobileViewport ? '68%' : 115}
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
                              contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                              itemStyle={{ color: 'var(--app-text)' }}
                              labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
                              formatter={(value) => `$${Number(value).toFixed(2)}`}
                            />
                            <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
                          </PieChart>
                        ) : (
                          <BarChart layout="vertical" data={rankingData} margin={{ top: 10, right: isMobileViewport ? 32 : 30, left: isMobileViewport ? 0 : 20, bottom: 5 }}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" stroke="#9CA3AF" fontSize={isMobileViewport ? 11 : 12} tickLine={false} axisLine={false} width={isMobileViewport ? 82 : 100} />
                            <Tooltip
                              contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                              itemStyle={{ color: 'var(--app-text)' }}
                              labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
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
                )}

                {showMonthlyTrend && (
                <Grid.Col span={{ base: 12, md: showSpendingChart ? 6 : 12 }}>
                  <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', minHeight: isMobileViewport ? undefined : 480 }}>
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

                    <Box style={{ height: isMobileViewport ? 280 : 380, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={monthlyTrendData}
                          margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}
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
                            contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                            itemStyle={{ color: 'var(--app-text)' }}
                            labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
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
                )}
              </Grid>
              )}

              {/* Optional Recent Transactions Quick Widget */}
              {dashSections.recent_transactions && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="sm" wrap="wrap" gap="xs">
                    <Title order={4}>Recent Transactions</Title>
                    <Button size="xs" variant="subtle" color="teal" onClick={() => setView('log')}>
                      View Full Log
                    </Button>
                  </Group>
                  {filteredTransactions.length === 0 ? (
                    <Text size="sm" c="dimmed">No transactions in the selected time period.</Text>
                  ) : (
                    <ScrollArea type="auto">
                      <Table striped withTableBorder styles={{ td: { fontSize: '0.82rem', padding: '6px 10px' }, th: { fontSize: '0.75rem', padding: '6px 10px' } }}>
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>Date</Table.Th>
                            <Table.Th>Description</Table.Th>
                            <Table.Th>Category</Table.Th>
                            <Table.Th style={{ textAlign: 'right' }}>Amount</Table.Th>
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {filteredTransactions.slice(0, 8).map(t => (
                            <Table.Tr key={t.id}>
                              <Table.Td>{formatDisplayDate(t.date)}</Table.Td>
                              <Table.Td fw={500}>{t.description}</Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="light" color="gray">{t.category || '—'}</Badge>
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: (t.transaction_type === 'sale' || (t.category || '').toLowerCase() === 'income') ? '#2DD4BF' : undefined }}>
                                {(t.transaction_type === 'sale' || (t.category || '').toLowerCase() === 'income') ? '+' : ''}${Number(t.amount || 0).toFixed(2)}
                              </Table.Td>
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      </Table>
                    </ScrollArea>
                  )}
                </Paper>
              )}
            </Stack>
            );
          })()}

          {/* VIEW: INVENTORY & TOOLS (BUSINESS MODE) */}
          {view === 'inventory' && (() => {
            const showToolsTab = Boolean(settings.toolsTabEnabled);
            const isToolsTab = showToolsTab && invTab === 'tools';

            const activeItemsForTab = products
              .filter(p => p.is_active !== false)
              .filter(p => isToolsTab
                ? (p.item_type || 'inventory') === 'tool'
                : (p.item_type || 'inventory') !== 'tool'
              );

            // Dynamic filter options built strictly from actual items in this tab (no default bloat)
            const tabCategoryValues = Array.from(new Set(
              activeItemsForTab.map(p => (p.category || '').trim()).filter(Boolean)
            )).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
            const hasUncategorized = activeItemsForTab.some(p => !(p.category || '').trim());
            const tabCategoryOptions = [
              { label: 'All Categories', value: 'all' },
              ...tabCategoryValues.map(v => ({ label: v, value: v })),
              ...(hasUncategorized ? [{ label: 'Uncategorized', value: '__none__' }] : [])
            ];

            const tabLocationValues = Array.from(new Set(
              activeItemsForTab.map(p => (p.source_location || '').trim()).filter(Boolean)
            )).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
            const hasNoLocation = activeItemsForTab.some(p => !(p.source_location || '').trim());
            const tabLocationOptions = [
              { label: 'All Locations', value: 'all' },
              ...tabLocationValues.map(v => ({ label: v, value: v })),
              ...(hasNoLocation ? [{ label: 'No Location', value: '__none__' }] : [])
            ];

            const tabChannelValues = Array.from(new Set(
              activeItemsForTab.map(p => normalizeListingChannelLabel(p.listing_channel)).filter(Boolean)
            )).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
            const tabChannelOptions = [
              { label: 'All Listing Channels', value: 'all' },
              ...tabChannelValues.map(v => ({ label: formatListingChannelDisplay(v), value: v }))
            ];

            const showInvCategories = settings.inventoryCategoriesEnabled !== false;
            const showInvLocations = Boolean(settings.inventoryLocationsEnabled);
            const showInvChannels = Boolean(settings.inventoryListingChannelEnabled);
            const showInvTested = Boolean(settings.inventoryTestedStatusEnabled);

            const invSortOptions = isToolsTab
              ? [
                  { label: 'Recently Added', value: 'newest' },
                  { label: 'Tool Name', value: 'name' },
                  ...(showInvCategories ? [{ label: 'Category', value: 'category' }] : []),
                  ...(showInvLocations ? [{ label: 'Storage Location', value: 'location' }] : []),
                  { label: 'Purchase Cost', value: 'cost' },
                  { label: 'Qty Owned', value: 'qty' },
                  ...(settings.skuEnabled ? [{ label: 'Asset Code', value: 'sku' }] : [])
                ]
              : [
                  { label: 'Recently Added', value: 'newest' },
                  { label: 'Item Name', value: 'name' },
                  ...(showInvCategories ? [{ label: 'Category', value: 'category' }] : []),
                  ...(showInvChannels ? [{ label: 'Listing Channel', value: 'channel' }] : []),
                  ...(showInvTested ? [{ label: 'Tested Status', value: 'tested' }] : []),
                  ...(showInvLocations ? [{ label: 'Physical Location', value: 'location' }] : []),
                  { label: 'Unit Cost', value: 'cost' },
                  { label: 'Sale Price', value: 'price' },
                  { label: 'Unit Margin ($)', value: 'margin' },
                  { label: 'Stock Qty', value: 'qty' },
                  ...(settings.skuEnabled ? [{ label: 'SKU', value: 'sku' }] : [])
                ];

            const numericSortFields = new Set(['newest', 'cost', 'price', 'margin', 'qty']);
            const handleSelectInvSort = (field) => {
              const nextField = field || 'newest';
              setInvSortBy(nextField);
              setInvSortDir(numericSortFields.has(nextField) ? 'desc' : 'asc');
            };
            const handleToggleInvSort = (field) => {
              if (invSortBy === field) {
                setInvSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
              } else {
                setInvSortBy(field);
                setInvSortDir(numericSortFields.has(field) ? 'desc' : 'asc');
              }
            };

            const activeFilterCount = [
              showInvCategories && invCategoryFilter !== 'all',
              showInvLocations && invLocationFilter !== 'all',
              !isToolsTab && showInvChannels && invChannelFilter !== 'all',
              !isToolsTab && showInvTested && invStatusFilter !== 'all',
              invStockTypeFilter !== 'all',
              !isToolsTab && invLowStockOnly,
              !isToolsTab && invShowSold
            ].filter(Boolean).length;

            const hasAnyFilterOrSearch = activeFilterCount > 0 || invSearch.trim().length > 0;
            const resetInvFilters = () => {
              setInvSearch('');
              setInvCategoryFilter('all');
              setInvLocationFilter('all');
              setInvChannelFilter('all');
              setInvStatusFilter('all');
              setInvStockTypeFilter('all');
              setInvLowStockOnly(false);
              setInvShowSold(false);
            };

            const filteredItems = activeItemsForTab.filter(p => {
              const qty = Number(p.stock_quantity || 0);
              const isStock = Boolean(p.is_stock_item);
              if (!isToolsTab) {
                if (invStockTypeFilter === 'out_of_stock') {
                  if (qty > 0) return false;
                } else if (invStockTypeFilter === 'in_stock') {
                  if (qty <= 0) return false;
                } else if (invLowStockOnly) {
                  if (!isStock || qty > (p.reorder_threshold ?? 5)) return false;
                } else if (!invShowSold && qty <= 0) {
                  return false;
                }
                if (invStockTypeFilter === 'stock' && !isStock) return false;
                if (invStockTypeFilter === 'oneoff' && isStock) return false;
                if (showInvTested && invStatusFilter !== 'all') {
                  const statusVal = (p.tested_status || 'Untested').toLowerCase();
                  if (statusVal !== invStatusFilter.toLowerCase()) return false;
                }
                if (showInvChannels && invChannelFilter !== 'all') {
                  const chVal = normalizeListingChannelLabel(p.listing_channel).toLowerCase();
                  if (chVal !== invChannelFilter.toLowerCase()) return false;
                }
              } else {
                if (invStockTypeFilter === 'in_stock' && qty <= 0) return false;
                if (invStockTypeFilter === 'out_of_stock' && qty > 0) return false;
              }

              if (showInvCategories && invCategoryFilter !== 'all') {
                const catVal = (p.category || '').trim();
                if (invCategoryFilter === '__none__') {
                  if (catVal) return false;
                } else if (catVal.toLowerCase() !== invCategoryFilter.toLowerCase()) {
                  return false;
                }
              }
              if (showInvLocations && invLocationFilter !== 'all') {
                const locVal = (p.source_location || '').trim();
                if (invLocationFilter === '__none__') {
                  if (locVal) return false;
                } else if (locVal.toLowerCase() !== invLocationFilter.toLowerCase()) {
                  return false;
                }
              }

              if (!invSearch.trim()) return true;
              const q = invSearch.toLowerCase().trim();
              return (
                (settings.skuEnabled && (p.sku || '').toLowerCase().includes(q)) ||
                (p.name || '').toLowerCase().includes(q) ||
                (p.category || '').toLowerCase().includes(q) ||
                (p.source_location || '').toLowerCase().includes(q) ||
                (p.listing_channel || '').toLowerCase().includes(q) ||
                (p.description || '').toLowerCase().includes(q)
              );
            });

            const sortedItems = [...filteredItems].sort((a, b) => {
                  const dir = invSortDir === 'asc' ? 1 : -1;
                  const strCmp = (va, vb) =>
                    String(va || '').localeCompare(String(vb || ''), undefined, { numeric: true, sensitivity: 'base' });
                  let cmp = 0;
                  switch (invSortBy) {
                    case 'name':
                      cmp = strCmp(a.name, b.name);
                      break;
                    case 'sku':
                      cmp = strCmp(a.sku, b.sku);
                      break;
                    case 'category':
                      cmp = strCmp(a.category, b.category);
                      break;
                    case 'channel':
                      cmp = strCmp(normalizeListingChannelLabel(a.listing_channel), normalizeListingChannelLabel(b.listing_channel));
                      break;
                    case 'tested':
                      cmp = strCmp(a.tested_status || 'Untested', b.tested_status || 'Untested');
                      break;
                    case 'location':
                      cmp = strCmp(a.source_location, b.source_location);
                      break;
                    case 'cost':
                      cmp = (Number(a.cost_price || 0) - Number(b.cost_price || 0));
                      break;
                    case 'price':
                      cmp = (Number(a.selling_price || 0) - Number(b.selling_price || 0));
                      break;
                    case 'margin':
                      cmp = ((Number(a.selling_price || 0) - Number(a.cost_price || 0)) - (Number(b.selling_price || 0) - Number(b.cost_price || 0)));
                      break;
                    case 'qty':
                      cmp = (Number(a.stock_quantity || 0) - Number(b.stock_quantity || 0));
                      break;
                    case 'newest':
                    default:
                      cmp = (Number(a.id || 0) - Number(b.id || 0));
                      break;
                  }
                  if (cmp !== 0) return cmp * dir;
                  return strCmp(a.name, b.name);
                });

            const renderSortableTh = (label, field, align = 'left') => {
              const isActive = invSortBy === field;
              const justify = align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start';
              return (
                <Table.Th
                  onClick={() => handleToggleInvSort(field)}
                  style={{
                    cursor: 'pointer',
                    userSelect: 'none',
                    textAlign: align,
                    whiteSpace: 'nowrap'
                  }}
                  title={`Sort by ${label}`}
                >
                  <Group gap={4} justify={justify} wrap="nowrap">
                    <span style={{ color: isActive ? 'var(--app-accent)' : undefined }}>{label}</span>
                    {isActive ? (
                      invSortDir === 'asc'
                        ? <IconChevronUp size="0.82rem" style={{ color: 'var(--app-accent)', flexShrink: 0 }} />
                        : <IconChevronDown size="0.82rem" style={{ color: 'var(--app-accent)', flexShrink: 0 }} />
                    ) : (
                      <IconArrowsSort size="0.78rem" style={{ opacity: 0.4, flexShrink: 0 }} />
                    )}
                  </Group>
                </Table.Th>
              );
            };

            const statusBadgeColor = (status, forTool = false) => {
              const s = (status || '').toLowerCase();
              if (s === 'works' || s === 'working' || s === 'good') return 'teal';
              if (s === 'needs repair') return 'orange';
              if (s === 'loaned out') return 'blue';
              if (s === 'out of service' || s === 'for parts') return 'red';
              return forTool ? 'teal' : 'gray';
            };

            const tableColCount = isToolsTab
              ? (4 + (settings.skuEnabled ? 1 : 0) + (showInvCategories ? 1 : 0) + (showInvLocations ? 1 : 0))
              : (6 + (settings.skuEnabled ? 1 : 0) + (showInvChannels ? 1 : 0) + (showInvTested ? 1 : 0) + (showInvLocations ? 1 : 0));

            const toggleInventoryField = (settingKey, checked) => {
              const updated = { ...settings, [settingKey]: checked };
              updateAndSyncSettings(updated);
              if (!checked) {
                if (settingKey === 'toolsTabEnabled') {
                  setInvTab('inventory');
                  setToolFormOpen(false);
                }
                if (settingKey === 'inventoryLocationsEnabled') {
                  setInvLocationFilter('all');
                  if (invSortBy === 'location') setInvSortBy('newest');
                }
                if (settingKey === 'inventoryListingChannelEnabled') {
                  setInvChannelFilter('all');
                  if (invSortBy === 'channel') setInvSortBy('newest');
                }
                if (settingKey === 'inventoryTestedStatusEnabled') {
                  setInvStatusFilter('all');
                  if (invSortBy === 'tested') setInvSortBy('newest');
                }
                if (settingKey === 'inventoryCategoriesEnabled') {
                  setInvCategoryFilter('all');
                  if (invSortBy === 'category') setInvSortBy('newest');
                }
                if (settingKey === 'skuEnabled' && invSortBy === 'sku') {
                  setInvSortBy('newest');
                }
              }
            };

            return (
            <Stack gap="lg">
              {/* Top Sub-Tab Switcher & Primary Action */}
              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                {showToolsTab ? (
                  <SegmentedControl
                    size="sm"
                    radius="md"
                    value={invTab}
                    onChange={(nextTab) => {
                      setInvTab(nextTab);
                      setInvStatusFilter('all');
                      setInvCategoryFilter('all');
                      setInvLocationFilter('all');
                      setInvChannelFilter('all');
                      setInvStockTypeFilter('all');
                      setInvLowStockOnly(false);
                      if (nextTab === 'tools' && ['channel', 'tested', 'price', 'margin'].includes(invSortBy)) {
                        setInvSortBy('newest');
                        setInvSortDir('desc');
                      }
                      setEditingProduct(null);
                      setEditingTool(null);
                      setProductForm(getBlankProductForm());
                      setToolForm(getBlankToolForm());
                      setProductFormOpen(false);
                      setToolFormOpen(false);
                    }}
                    data={[
                      {
                        value: 'inventory',
                        label: (
                          <Group gap={6} wrap="nowrap" justify="center">
                            <IconPackage size="0.95rem" />
                            <span>Inventory</span>
                            <Badge size="xs" variant="light" color="cyan" radius="sm">
                              {businessStats.activeProductsCount}
                            </Badge>
                          </Group>
                        )
                      },
                      {
                        value: 'tools',
                        label: (
                          <Group gap={6} wrap="nowrap" justify="center">
                            <IconTool size="0.95rem" />
                            <span>Tools &amp; Equipment</span>
                            <Badge size="xs" variant="light" color="teal" radius="sm">
                              {businessStats.toolsCount}
                            </Badge>
                          </Group>
                        )
                      }
                    ]}
                  />
                ) : (
                  <Group gap="xs" align="center">
                    <ThemeIcon variant="light" color="cyan" size="md">
                      <IconPackage size="1.1rem" />
                    </ThemeIcon>
                    <Title order={3}>Inventory</Title>
                    <Badge size="sm" variant="light" color="cyan" radius="sm">
                      {businessStats.activeProductsCount} {businessStats.activeProductsCount === 1 ? 'item' : 'items'}
                    </Badge>
                  </Group>
                )}
                <Group gap="xs" wrap="wrap">
                  <Button
                    size="sm"
                    radius="md"
                    variant={invFieldsOpen ? 'light' : 'default'}
                    color={invFieldsOpen ? 'cyan' : 'gray'}
                    leftSection={<IconAdjustments size="0.9rem" />}
                    onClick={() => setInvFieldsOpen(o => !o)}
                    title="Show or hide optional Inventory & Tools fields for your business workflow"
                  >
                    Fields
                  </Button>
                  {isToolsTab ? (
                    <Button
                      size="sm"
                      radius="md"
                      color={toolFormOpen && !editingTool ? 'gray' : 'teal'}
                      variant={toolFormOpen && !editingTool ? 'light' : 'filled'}
                      leftSection={toolFormOpen && !editingTool ? <IconX size="0.95rem" /> : <IconPlus size="0.95rem" />}
                      onClick={() => {
                        if (toolFormOpen && !editingTool) {
                          setToolFormOpen(false);
                        } else {
                          setEditingTool(null);
                          setToolForm(getBlankToolForm());
                          setToolFormOpen(true);
                        }
                      }}
                    >
                      {toolFormOpen && !editingTool ? 'Close Form' : 'Add Tool'}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      radius="md"
                      color={productFormOpen && !editingProduct ? 'gray' : (settings.accentColor || 'blueprint')}
                      variant={productFormOpen && !editingProduct ? 'light' : 'filled'}
                      leftSection={productFormOpen && !editingProduct ? <IconX size="0.95rem" /> : <IconPlus size="0.95rem" />}
                      onClick={() => {
                        if (productFormOpen && !editingProduct) {
                          setProductFormOpen(false);
                        } else {
                          setEditingProduct(null);
                          setProductForm(getBlankProductForm());
                          setProductFormOpen(true);
                        }
                      }}
                    >
                      {productFormOpen && !editingProduct ? 'Close Form' : 'Add Item'}
                    </Button>
                  )}
                </Group>
              </Group>

              {/* Customize Optional Inventory & Tools Fields Bar */}
              <Collapse in={invFieldsOpen}>
                <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border-strong)' }}>
                  <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                    <div>
                      <Text size="xs" fw={700} style={{ letterSpacing: '0.03em' }}>
                        CUSTOMIZE INVENTORY &amp; TOOLS FIELDS
                      </Text>
                      <Text size="xs" c="dimmed">
                        Turn off fields your business doesn&apos;t need (e.g. single-location shops can hide Locations). Existing data is always preserved.
                      </Text>
                    </div>
                    <ActionIcon size="xs" variant="subtle" color="gray" onClick={() => setInvFieldsOpen(false)} aria-label="Close fields bar">
                      <IconX size="0.85rem" />
                    </ActionIcon>
                  </Group>
                  <Group gap="md" wrap="wrap">
                    <Switch
                      size="xs"
                      color="teal"
                      label="Physical / Storage Locations"
                      checked={showInvLocations}
                      onChange={e => toggleInventoryField('inventoryLocationsEnabled', e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      color="grape"
                      label="Listing Channels"
                      checked={showInvChannels}
                      onChange={e => toggleInventoryField('inventoryListingChannelEnabled', e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      color="cyan"
                      label="Tested / Condition Status"
                      checked={showInvTested}
                      onChange={e => toggleInventoryField('inventoryTestedStatusEnabled', e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      color="blue"
                      label="Categories"
                      checked={showInvCategories}
                      onChange={e => toggleInventoryField('inventoryCategoriesEnabled', e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      color="indigo"
                      label="SKU / Asset Codes"
                      checked={Boolean(settings.skuEnabled)}
                      onChange={e => toggleInventoryField('skuEnabled', e.currentTarget.checked)}
                    />
                    <Switch
                      size="xs"
                      color="teal"
                      label="Tools & Equipment Tab"
                      checked={showToolsTab}
                      onChange={e => toggleInventoryField('toolsTabEnabled', e.currentTarget.checked)}
                    />
                  </Group>
                </Paper>
              </Collapse>

              {/* KPI Strip: For Sale vs Tools & Equipment */}
              {!isToolsTab ? (
                <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>AVAILABLE ITEMS</Text>
                    <Text size="xl" fw={800} mt="xs">{businessStats.activeProductsCount}</Text>
                    <Text size="xs" c="dimmed" mt={4}>
                      {businessStats.totalUnitsInStock} units on hand
                      {businessStats.soldProductsCount > 0 ? ` · ${businessStats.soldProductsCount} sold` : ''}
                    </Text>
                  </Paper>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>INVENTORY COST VALUE</Text>
                    <Text size="xl" fw={800} c="cyan.4" mt="xs">
                      ${businessStats.inventoryCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>Capital tied in inventory &amp; parts</Text>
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
                    <Text size="xs" c="dimmed" mt={4}>Restockable stock items at/below threshold</Text>
                  </Paper>
                </SimpleGrid>
              ) : (
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>TRACKED TOOLS</Text>
                    <Text size="xl" fw={800} mt="xs">{businessStats.toolsCount}</Text>
                    <Text size="xs" c="dimmed" mt={4}>Workshop gear &amp; equipment</Text>
                  </Paper>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>TOTAL UNITS OWNED</Text>
                    <Text size="xl" fw={800} c="cyan.4" mt="xs">{businessStats.toolsTotalUnits}</Text>
                    <Text size="xs" c="dimmed" mt={4}>Tracked separately from inventory</Text>
                  </Paper>
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>TOOL INVESTMENT</Text>
                    <Text size="xl" fw={800} c="teal.4" mt="xs">
                      ${businessStats.toolsCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>Total purchase cost owned</Text>
                  </Paper>
                </SimpleGrid>
              )}

              {/* Collapsible Add / Edit Form (Strictly Separated: Products vs Tools) */}
              {!isToolsTab ? (
              <Collapse in={productFormOpen}>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border-strong)' }}>
                  <Group justify="space-between" mb="md" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color="cyan" size="sm">
                        <IconPackage size="1rem" />
                      </ThemeIcon>
                      <Title order={4}>
                        {editingProduct ? 'Edit Inventory Item' : 'Add Inventory Item'}
                      </Title>
                    </Group>
                    <Group gap="xs">
                      {productForm.selling_price > 0 && (
                        <Badge color="teal" variant="light">
                          Unit Margin: ${(Number(productForm.selling_price || 0) - Number(productForm.cost_price || 0)).toFixed(2)} (
                          {(((Number(productForm.selling_price || 0) - Number(productForm.cost_price || 0)) / Number(productForm.selling_price)) * 100).toFixed(1)}%)
                        </Badge>
                      )}
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        onClick={() => {
                          setEditingProduct(null);
                          setProductForm(getBlankProductForm());
                          setProductFormOpen(false);
                        }}
                        aria-label="Close product form"
                      >
                        <IconX size="1rem" />
                      </ActionIcon>
                    </Group>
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
                    {showInvCategories && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <CreatableDropdown
                        label="Category"
                        description="Catalog group for this product"
                        placeholder="Select or + add category"
                        addPlaceholder="e.g. Hardware & Electronics, Parts"
                        value={productForm.category}
                        options={allInventoryCategories}
                        onChange={val => setProductForm({ ...productForm, category: val })}
                        onAddOption={val => handleAddSettingOption('inventoryCategories', val)}
                      />
                    </Grid.Col>
                    )}
                    {showInvChannels && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <CreatableDropdown
                        label="Listing Channel"
                        description="Where it's listed for sale (or Inventory)"
                        placeholder="Select or + add channel"
                        addPlaceholder="e.g. eBay, Facebook Marketplace, Mercari"
                        value={productForm.listing_channel || 'Inventory'}
                        options={allListingChannels}
                        clearable={false}
                        onChange={val => setProductForm({ ...productForm, listing_channel: val || 'Inventory' })}
                        onAddOption={val => handleAddSettingOption('listingChannels', val)}
                      />
                    </Grid.Col>
                    )}
                    {showInvTested && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <Select
                        label="Tested Status"
                        description="Working condition of the item"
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
                    )}
                    {showInvLocations && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <CreatableDropdown
                        label="Physical Location"
                        description="Where the item is physically stored"
                        placeholder="Select or + add location"
                        addPlaceholder="e.g. Central Point, Helaman, Shelf A"
                        value={productForm.source_location || ''}
                        options={allSourceLocations}
                        onChange={val => setProductForm({ ...productForm, source_location: val })}
                        onAddOption={val => handleAddSettingOption('sourceLocations', val)}
                      />
                    </Grid.Col>
                    )}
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
                        label={productForm.is_stock_item ? 'Stock Qty' : 'Qty On Hand'}
                        min={0}
                        value={productForm.stock_quantity}
                        onChange={val => setProductForm({ ...productForm, stock_quantity: val })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: productForm.is_stock_item ? 3 : 4 }} style={{ display: 'flex', alignItems: 'center', paddingTop: 18 }}>
                      <Switch
                        size="sm"
                        color="cyan"
                        label="Stock Item (Restockable)"
                        description={productForm.is_stock_item ? 'Tracks reorder threshold & low-stock alerts' : 'One-off item — held until sold'}
                        checked={Boolean(productForm.is_stock_item)}
                        onChange={e => {
                          const checked = e.currentTarget.checked;
                          setProductForm({
                            ...productForm,
                            is_stock_item: checked,
                            reorder_threshold: checked ? (Number(productForm.reorder_threshold) > 0 ? productForm.reorder_threshold : 5) : 0
                          });
                        }}
                      />
                    </Grid.Col>
                    {productForm.is_stock_item && (
                      <Grid.Col span={{ base: 6, md: 2 }}>
                        <NumberInput
                          label="Reorder Threshold"
                          min={0}
                          value={productForm.reorder_threshold}
                          onChange={val => setProductForm({ ...productForm, reorder_threshold: val })}
                        />
                      </Grid.Col>
                    )}
                    <Grid.Col span={{ base: 12, md: productForm.is_stock_item ? 5 : 6 }}>
                      <TextInput
                        label="Description / Specs / Bin Notes"
                        placeholder="e.g. Windows 98, 800w, 3 prong power, VGA, DVI"
                        value={productForm.description}
                        onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <Group align="flex-end" gap="xs" wrap="nowrap">
                        <TextInput
                          style={{ flex: 1 }}
                          size="sm"
                          label="Product Photo / Image (Nextcloud)"
                          placeholder={nextcloudConfig.configured ? "Upload photo, browse Nextcloud, or paste path/URL" : "Paste image URL or connect Nextcloud in Settings"}
                          value={productForm.nextcloud_folder_path || productForm.image_url || ''}
                          rightSection={(productForm.nextcloud_folder_path || productForm.image_url) ? (
                            <CloseButton
                              size="xs"
                              onClick={() => setProductForm({ ...productForm, image_url: '', nextcloud_folder_path: '' })}
                              aria-label="Clear product image"
                            />
                          ) : null}
                          onChange={e => {
                            const v = e.target.value;
                            if (v.startsWith('http://') || v.startsWith('https://')) {
                              setProductForm({ ...productForm, image_url: v, nextcloud_folder_path: '' });
                            } else {
                              setProductForm({ ...productForm, nextcloud_folder_path: v, image_url: '' });
                            }
                          }}
                        />
                        {nextcloudConfig.configured && (
                          <>
                            <Button
                              size="sm"
                              variant="light"
                              color="cyan"
                              loading={ncUploading}
                              leftSection={<IconCloudUpload size="0.9rem" />}
                              onClick={() => ncProductUploadInputRef.current?.click()}
                              title="Upload product photo directly to Nextcloud"
                            >
                              Upload
                            </Button>
                            <Button
                              size="sm"
                              variant="default"
                              leftSection={<IconFolder size="0.9rem" />}
                              onClick={() => openNextcloudBrowser('select_product', '/')}
                              title="Browse Nextcloud for an existing photo"
                            >
                              Browse
                            </Button>
                            {productForm.nextcloud_folder_path && (
                              <ActionIcon
                                size="lg"
                                variant="subtle"
                                color="teal"
                                onClick={() => openNextcloudPreview(productForm.nextcloud_folder_path, productForm.image_url, productForm.name || 'Product Photo')}
                                title="Preview attached photo"
                              >
                                <IconEye size="1rem" />
                              </ActionIcon>
                            )}
                          </>
                        )}
                      </Group>
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <Group justify="flex-end" gap="xs">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            setEditingProduct(null);
                            setProductForm(getBlankProductForm());
                            setProductFormOpen(false);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          color="teal"
                          size="sm"
                          onClick={handleProductSubmit}
                          loading={isSubmitting}
                          disabled={isSubmitting || !productForm.name?.trim()}
                        >
                          {editingProduct ? 'Save Product' : 'Add Product'}
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                </Paper>
              </Collapse>
              ) : (
              <Collapse in={toolFormOpen}>
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border-strong)' }}>
                  <Group justify="space-between" mb="md" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color="teal" size="sm">
                        <IconTool size="1rem" />
                      </ThemeIcon>
                      <Title order={4}>
                        {editingTool ? 'Edit Tool / Equipment' : 'Add Tool / Equipment'}
                      </Title>
                      <Badge size="xs" variant="light" color="teal">Not For Sale</Badge>
                    </Group>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      onClick={() => {
                        setEditingTool(null);
                        setToolForm(getBlankToolForm());
                        setToolFormOpen(false);
                      }}
                      aria-label="Close tool form"
                    >
                      <IconX size="1rem" />
                    </ActionIcon>
                  </Group>

                  <Grid>
                    {settings.skuEnabled && (
                      <Grid.Col span={{ base: 6, md: 2 }}>
                        <TextInput
                          label="Asset Tag / Code"
                          placeholder="e.g. TL-01"
                          value={toolForm.sku}
                          onChange={e => setToolForm({ ...toolForm, sku: e.target.value })}
                        />
                      </Grid.Col>
                    )}
                    <Grid.Col span={{ base: 12, md: settings.skuEnabled ? 4 : 6 }}>
                      <TextInput
                        label="Tool / Equipment Name"
                        placeholder="e.g. Hakko Soldering Station, Fluke Multimeter"
                        required
                        value={toolForm.name}
                        onChange={e => setToolForm({ ...toolForm, name: e.target.value })}
                      />
                    </Grid.Col>
                    {showInvCategories && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <CreatableDropdown
                        label="Category"
                        placeholder="Type or + to add"
                        value={toolForm.category}
                        options={allToolCategories}
                        onChange={val => setToolForm({ ...toolForm, category: val })}
                        onAddOption={val => handleAddSettingOption('toolCategories', val)}
                      />
                    </Grid.Col>
                    )}
                    {showInvLocations && (
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <CreatableDropdown
                        label="Storage Location"
                        placeholder="Type or + to add"
                        addPlaceholder="e.g. Workbench, Central Point, Garage"
                        value={toolForm.source_location || ''}
                        options={allToolLocations}
                        onChange={val => setToolForm({ ...toolForm, source_location: val })}
                        onAddOption={val => handleAddSettingOption('toolLocations', val)}
                      />
                    </Grid.Col>
                    )}
                    <Grid.Col span={{ base: 6, md: 3 }}>
                      <NumberInput
                        label="Purchase Cost"
                        prefix="$"
                        decimalScale={2}
                        min={0}
                        value={toolForm.cost_price}
                        onChange={val => setToolForm({ ...toolForm, cost_price: val })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 6, md: 2 }}>
                      <NumberInput
                        label="Qty Owned"
                        min={0}
                        value={toolForm.stock_quantity}
                        onChange={val => setToolForm({ ...toolForm, stock_quantity: val })}
                      />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, md: 7 }}>
                      <TextInput
                        label="Notes / Serial # / Specs"
                        placeholder="e.g. Model #, warranty, included tips or batteries"
                        value={toolForm.description}
                        onChange={e => setToolForm({ ...toolForm, description: e.target.value })}
                      />
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <Group align="flex-end" gap="xs" wrap="nowrap">
                        <TextInput
                          style={{ flex: 1 }}
                          size="sm"
                          label="Tool Photo / Receipt (Nextcloud)"
                          placeholder={nextcloudConfig.configured ? "Upload photo, browse Nextcloud, or paste path/URL" : "Paste image URL or connect Nextcloud in Settings"}
                          value={toolForm.nextcloud_folder_path || toolForm.image_url || ''}
                          rightSection={(toolForm.nextcloud_folder_path || toolForm.image_url) ? (
                            <CloseButton
                              size="xs"
                              onClick={() => setToolForm({ ...toolForm, image_url: '', nextcloud_folder_path: '' })}
                              aria-label="Clear tool image"
                            />
                          ) : null}
                          onChange={e => {
                            const v = e.target.value;
                            if (v.startsWith('http://') || v.startsWith('https://')) {
                              setToolForm({ ...toolForm, image_url: v, nextcloud_folder_path: '' });
                            } else {
                              setToolForm({ ...toolForm, nextcloud_folder_path: v, image_url: '' });
                            }
                          }}
                        />
                        {nextcloudConfig.configured && (
                          <>
                            <Button
                              size="sm"
                              variant="light"
                              color="cyan"
                              loading={ncUploading}
                              leftSection={<IconCloudUpload size="0.9rem" />}
                              onClick={() => ncToolUploadInputRef.current?.click()}
                              title="Upload tool photo directly to Nextcloud"
                            >
                              Upload
                            </Button>
                            <Button
                              size="sm"
                              variant="default"
                              leftSection={<IconFolder size="0.9rem" />}
                              onClick={() => openNextcloudBrowser('select_tool', '/')}
                              title="Browse Nextcloud for an existing photo"
                            >
                              Browse
                            </Button>
                            {toolForm.nextcloud_folder_path && (
                              <ActionIcon
                                size="lg"
                                variant="subtle"
                                color="teal"
                                onClick={() => openNextcloudPreview(toolForm.nextcloud_folder_path, toolForm.image_url, toolForm.name || 'Tool Photo')}
                                title="Preview attached photo"
                              >
                                <IconEye size="1rem" />
                              </ActionIcon>
                            )}
                          </>
                        )}
                      </Group>
                    </Grid.Col>
                    <Grid.Col span={12}>
                      <Group justify="flex-end" gap="xs">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            setEditingTool(null);
                            setToolForm(getBlankToolForm());
                            setToolFormOpen(false);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          color="teal"
                          size="sm"
                          onClick={handleToolSubmit}
                          loading={isSubmitting}
                          disabled={isSubmitting || !toolForm.name?.trim()}
                        >
                          {editingTool ? 'Save Tool' : 'Add Tool'}
                        </Button>
                      </Group>
                    </Grid.Col>
                  </Grid>
                </Paper>
              </Collapse>
              )}

              {/* Catalog Table: For Sale vs Tools & Equipment */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="sm">
                  <Group gap="xs">
                    <Title order={4}>
                      {isToolsTab ? 'Tools & Equipment Catalog' : 'Inventory Catalog'}
                    </Title>
                    <Badge size="xs" variant="light" color={hasAnyFilterOrSearch ? 'cyan' : 'gray'}>
                      {sortedItems.length !== activeItemsForTab.length
                        ? `${sortedItems.length} of ${activeItemsForTab.length}`
                        : `${sortedItems.length} ${sortedItems.length === 1 ? 'item' : 'items'}`}
                    </Badge>
                  </Group>
                  <Group gap="xs" wrap="wrap">
                    <TextInput
                      size="xs"
                      placeholder={isToolsTab ? 'Search tool, category, location...' : 'Search name, category, channel, location...'}
                      leftSection={<IconSearch size="0.9rem" />}
                      rightSection={invSearch ? (
                        <CloseButton size="xs" onClick={() => setInvSearch('')} aria-label="Clear search" />
                      ) : null}
                      value={invSearch}
                      onChange={e => setInvSearch(e.target.value)}
                      style={{ minWidth: 200 }}
                    />
                        <Group gap={4} wrap="nowrap">
                          <Select
                            size="xs"
                            leftSection={<IconArrowsSort size="0.85rem" />}
                            value={invSortBy}
                            onChange={handleSelectInvSort}
                            data={invSortOptions}
                            style={{ width: 165 }}
                            aria-label="Sort items by"
                          />
                          <ActionIcon
                            size="sm"
                            variant="light"
                            color={settings.accentColor || 'cyan'}
                            onClick={() => setInvSortDir(d => (d === 'asc' ? 'desc' : 'asc'))}
                            title={invSortDir === 'asc' ? 'Ascending (A→Z / Low→High) — click to flip' : 'Descending (Z→A / High→Low) — click to flip'}
                            aria-label="Toggle sort direction"
                          >
                            {invSortDir === 'asc' ? <IconChevronUp size="0.95rem" /> : <IconChevronDown size="0.95rem" />}
                          </ActionIcon>
                        </Group>
                        <Button
                          size="xs"
                          variant={invFiltersOpen || activeFilterCount > 0 ? 'light' : 'default'}
                          color={activeFilterCount > 0 ? 'cyan' : 'gray'}
                          leftSection={<IconFilter size="0.85rem" />}
                          rightSection={activeFilterCount > 0 ? (
                            <Badge size="xs" circle color="cyan" variant="filled">{activeFilterCount}</Badge>
                          ) : null}
                          onClick={() => setInvFiltersOpen(o => !o)}
                        >
                          Filters
                        </Button>
                        {hasAnyFilterOrSearch && (
                          <Button
                            size="xs"
                            variant="subtle"
                            color="gray"
                            leftSection={<IconX size="0.8rem" />}
                            onClick={resetInvFilters}
                          >
                            Reset
                          </Button>
                        )}
                  </Group>
                </Group>

                  <Collapse in={invFiltersOpen}>
                    <Paper
                      p="sm"
                      mb="md"
                      withBorder
                      style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}
                    >
                      <Grid gutter="xs" align="flex-end">
                        {showInvCategories && (
                        <Grid.Col span={{ base: 6, sm: 4, md: 3 }}>
                          <Select
                            size="xs"
                            label="Category"
                            value={invCategoryFilter}
                            onChange={val => setInvCategoryFilter(val || 'all')}
                            data={tabCategoryOptions}
                            searchable={tabCategoryOptions.length > 6}
                          />
                        </Grid.Col>
                        )}
                        {showInvLocations && (
                        <Grid.Col span={{ base: 6, sm: 4, md: 3 }}>
                          <Select
                            size="xs"
                            label={isToolsTab ? 'Storage Location' : 'Physical Location'}
                            value={invLocationFilter}
                            onChange={val => setInvLocationFilter(val || 'all')}
                            data={tabLocationOptions}
                            searchable={tabLocationOptions.length > 6}
                          />
                        </Grid.Col>
                        )}
                        {!isToolsTab ? (
                          <>
                            {showInvChannels && (
                            <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                              <Select
                                size="xs"
                                label="Listing Channel"
                                value={invChannelFilter}
                                onChange={val => setInvChannelFilter(val || 'all')}
                                data={tabChannelOptions}
                              />
                            </Grid.Col>
                            )}
                            {showInvTested && (
                            <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                              <Select
                                size="xs"
                                label="Tested Status"
                                value={invStatusFilter}
                                onChange={val => setInvStatusFilter(val || 'all')}
                                data={[
                                  { label: 'All Statuses', value: 'all' },
                                  { label: 'Works', value: 'Works' },
                                  { label: 'Untested', value: 'Untested' },
                                  { label: 'Needs Repair', value: 'Needs Repair' },
                                  { label: 'For Parts', value: 'For Parts' }
                                ]}
                              />
                            </Grid.Col>
                            )}
                            <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                              <Select
                                size="xs"
                                label="Item Type / Stock"
                                value={invStockTypeFilter}
                                onChange={val => setInvStockTypeFilter(val || 'all')}
                                data={[
                                  { label: 'All Items', value: 'all' },
                                  { label: 'In Stock (Qty > 0)', value: 'in_stock' },
                                  { label: 'Sold / Out of Stock', value: 'out_of_stock' },
                                  { label: 'One-Off Items', value: 'oneoff' },
                                  { label: 'Stock Items (Restockable)', value: 'stock' }
                                ]}
                              />
                            </Grid.Col>
                            <Grid.Col span={12}>
                              <Group gap="md" mt={2} wrap="wrap">
                                <Switch
                                  size="xs"
                                  color="orange"
                                  label="Low stock only"
                                  checked={invLowStockOnly}
                                  onChange={e => setInvLowStockOnly(e.currentTarget.checked)}
                                />
                                <Switch
                                  size="xs"
                                  color="gray"
                                  label={businessStats.soldProductsCount > 0 ? `Show sold (${businessStats.soldProductsCount})` : 'Show sold'}
                                  checked={invShowSold}
                                  onChange={e => setInvShowSold(e.currentTarget.checked)}
                                />
                              </Group>
                            </Grid.Col>
                          </>
                        ) : (
                          <Grid.Col span={{ base: 12, sm: 4, md: 3 }}>
                            <Select
                              size="xs"
                              label="Quantity"
                              value={invStockTypeFilter}
                              onChange={val => setInvStockTypeFilter(val || 'all')}
                              data={[
                                { label: 'All Tools', value: 'all' },
                                { label: 'Owned (Qty > 0)', value: 'in_stock' },
                                { label: 'Qty = 0', value: 'out_of_stock' }
                              ]}
                            />
                          </Grid.Col>
                        )}
                      </Grid>
                    </Paper>
                  </Collapse>

                <ScrollArea type="auto">
                  <Table
                    striped
                    highlightOnHover
                    withTableBorder
                    styles={{
                      table: { backgroundColor: 'var(--app-bg-elevated)' },
                      th: { backgroundColor: 'var(--app-bg-surface)', color: 'var(--app-text)', padding: '8px 12px' },
                      td: { padding: '8px 12px', borderColor: 'var(--app-border-subtle)' }
                    }}
                  >
                    <Table.Thead>
                      {!isToolsTab ? (
                        <Table.Tr>
                          {settings.skuEnabled && renderSortableTh('SKU', 'sku')}
                          {renderSortableTh('Item / Specs', 'name')}
                          {showInvChannels && renderSortableTh('Listing Channel', 'channel')}
                          {showInvTested && renderSortableTh('Tested', 'tested')}
                          {showInvLocations && renderSortableTh('Physical Location', 'location')}
                          {renderSortableTh('Unit Cost', 'cost', 'right')}
                          {renderSortableTh('Sale Price', 'price', 'right')}
                          {renderSortableTh('Stock Qty', 'qty', 'center')}
                          <Table.Th style={{ textAlign: 'center' }}>Status</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                        </Table.Tr>
                      ) : (
                        <Table.Tr>
                          {settings.skuEnabled && renderSortableTh('Code', 'sku')}
                          {renderSortableTh('Tool / Notes', 'name')}
                          {showInvCategories && renderSortableTh('Category', 'category')}
                          {showInvLocations && renderSortableTh('Storage Location', 'location')}
                          {renderSortableTh('Purchase Cost', 'cost', 'right')}
                          {renderSortableTh('Qty', 'qty', 'center')}
                          <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                        </Table.Tr>
                      )}
                    </Table.Thead>
                    <Table.Tbody>
                      {sortedItems.map(p => {
                        const cost = Number(p.cost_price || 0);
                        const sell = Number(p.selling_price || 0);
                        const qty = Number(p.stock_quantity || 0);
                        const isStockItem = Boolean(p.is_stock_item);
                        const threshold = Number(p.reorder_threshold ?? 5);
                        const isOut = qty <= 0;
                        const isLow = isStockItem && !isOut && qty <= threshold;

                        if (isToolsTab) {
                          return (
                            <Table.Tr key={p.id}>
                              {settings.skuEnabled && (
                                <Table.Td ff="monospace" style={{ fontSize: '0.78rem' }}>{p.sku || '—'}</Table.Td>
                              )}
                              <Table.Td>
                                <Group gap={6} align="center" wrap="wrap">
                                  <Text size="sm" fw={600}>{p.name}</Text>
                                  {nextcloudConfig.configured && p.nextcloud_folder_path ? (
                                    <Badge
                                      size="xs"
                                      variant="light"
                                      color="cyan"
                                      leftSection={<IconPhoto size="0.68rem" />}
                                      style={{ cursor: 'pointer' }}
                                      title={`Preview ${p.nextcloud_folder_path}`}
                                      onClick={() => openNextcloudPreview(p.nextcloud_folder_path, p.image_url, p.name)}
                                    >
                                      Photo
                                    </Badge>
                                  ) : p.image_url ? (
                                    <Badge
                                      size="xs"
                                      variant="light"
                                      color="cyan"
                                      leftSection={<IconPhoto size="0.68rem" />}
                                      component="a"
                                      href={p.image_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{ cursor: 'pointer', textDecoration: 'none' }}
                                    >
                                      Photo
                                    </Badge>
                                  ) : null}
                                </Group>
                                {p.description && <Text size="xs" c="dimmed">{p.description}</Text>}
                              </Table.Td>
                              {showInvCategories && (
                              <Table.Td>
                                {p.category ? (
                                  <Badge size="xs" variant="light" color="gray">
                                    {p.category}
                                  </Badge>
                                ) : (
                                  <Text size="xs" c="dimmed">—</Text>
                                )}
                              </Table.Td>
                              )}
                              {showInvLocations && (
                              <Table.Td style={{ fontSize: '0.82rem', color: 'var(--app-text-dimmed)' }}>
                                {p.source_location || '—'}
                              </Table.Td>
                              )}
                              <Table.Td style={{ textAlign: 'right' }}>${cost.toFixed(2)}</Table.Td>
                              <Table.Td style={{ textAlign: 'center' }}>
                                <Group gap={6} justify="center" wrap="nowrap">
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    color="gray"
                                    disabled={qty <= 0}
                                    onClick={() => handleQuickAdjustStock(p, -1)}
                                    title="Decrement quantity by 1"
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
                                    title="Increment quantity by 1"
                                  >
                                    +1
                                  </Button>
                                </Group>
                              </Table.Td>
                              <Table.Td style={{ textAlign: 'right' }}>
                                <Group gap={4} justify="flex-end" wrap="nowrap">
                                  <ActionIcon
                                    variant="subtle"
                                    color="blue"
                                    size="sm"
                                    title="Edit tool"
                                    onClick={() => {
                                      setEditingTool(p);
                                      setToolForm({
                                        sku: p.sku || '',
                                        name: p.name || '',
                                        description: p.description || '',
                                        category: p.category || '',
                                        cost_price: p.cost_price ?? 0,
                                        stock_quantity: p.stock_quantity ?? 1,
                                        source_location: p.source_location || '',
                                        image_url: p.image_url || '',
                                        nextcloud_folder_path: p.nextcloud_folder_path || ''
                                      });
                                      setToolFormOpen(true);
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                  >
                                    <IconPencil size="1rem" />
                                  </ActionIcon>
                                  <ActionIcon
                                    variant="subtle"
                                    color="red"
                                    size="sm"
                                    title="Archive tool"
                                    onClick={() => handleDeleteProduct(p.id, 'tool')}
                                  >
                                    <IconTrash size="1rem" />
                                  </ActionIcon>
                                </Group>
                              </Table.Td>
                            </Table.Tr>
                          );
                        }

                        return (
                          <Table.Tr key={p.id}>
                            {settings.skuEnabled && (
                              <Table.Td ff="monospace" style={{ fontSize: '0.78rem' }}>{p.sku || '—'}</Table.Td>
                            )}
                            <Table.Td>
                              <Group gap={6} align="center" wrap="wrap">
                                <Text size="sm" fw={600}>{p.name}</Text>
                                {isStockItem && (
                                  <Badge size="xs" variant="dot" color="cyan">Stock</Badge>
                                )}
                                {nextcloudConfig.configured && p.nextcloud_folder_path ? (
                                  <Badge
                                    size="xs"
                                    variant="light"
                                    color="cyan"
                                    leftSection={<IconPhoto size="0.68rem" />}
                                    style={{ cursor: 'pointer' }}
                                    title={`Preview ${p.nextcloud_folder_path}`}
                                    onClick={() => openNextcloudPreview(p.nextcloud_folder_path, p.image_url, p.name)}
                                  >
                                    Photo
                                  </Badge>
                                ) : p.image_url ? (
                                  <Badge
                                    size="xs"
                                    variant="light"
                                    color="cyan"
                                    leftSection={<IconPhoto size="0.68rem" />}
                                    component="a"
                                    href={p.image_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ cursor: 'pointer', textDecoration: 'none' }}
                                  >
                                    Photo
                                  </Badge>
                                ) : null}
                              </Group>
                              {p.description && <Text size="xs" c="dimmed">{p.description}</Text>}
                            </Table.Td>
                            {showInvChannels && (
                            <Table.Td>
                              <Badge size="xs" variant="light" color={getListingChannelBadgeColor(p.listing_channel)}>
                                {normalizeListingChannelLabel(p.listing_channel) === 'Inventory'
                                  ? 'Unlisted'
                                  : normalizeListingChannelLabel(p.listing_channel)}
                              </Badge>
                            </Table.Td>
                            )}
                            {showInvTested && (
                            <Table.Td>
                              <Badge size="xs" variant="light" color={statusBadgeColor(p.tested_status, false)}>
                                {p.tested_status || 'Untested'}
                              </Badge>
                            </Table.Td>
                            )}
                            {showInvLocations && (
                            <Table.Td style={{ fontSize: '0.82rem', color: 'var(--app-text-dimmed)' }}>
                              {p.source_location || '—'}
                            </Table.Td>
                            )}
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
                              {isStockItem ? (
                                isOut ? (
                                  <Badge size="xs" color="red" variant="filled">SOLD OUT</Badge>
                                ) : isLow ? (
                                  <Badge size="xs" color="orange" variant="light">LOW STOCK (≤{threshold})</Badge>
                                ) : (
                                  <Badge size="xs" color="green" variant="light">IN STOCK</Badge>
                                )
                              ) : (
                                isOut ? (
                                  <Badge size="xs" color="gray" variant="light">SOLD</Badge>
                                ) : (
                                  <Badge size="xs" color="teal" variant="light">AVAILABLE</Badge>
                                )
                              )}
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'right' }}>
                              <Group gap={4} justify="flex-end" wrap="nowrap">
                                <ActionIcon
                                  variant={isStockItem ? 'light' : 'subtle'}
                                  color={isStockItem ? 'cyan' : 'gray'}
                                  size="sm"
                                  title={isStockItem ? 'Stock item (restockable) — click to switch to One-Off' : 'One-off item — click to mark as Stock item (restockable)'}
                                  aria-label="Toggle stock item"
                                  onClick={() => handleToggleStockItem(p)}
                                >
                                  <IconRepeat size="0.95rem" />
                                </ActionIcon>
                                <ActionIcon
                                  variant="subtle"
                                  color="blue"
                                  size="sm"
                                  title="Edit product"
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setProductForm({
                                      item_type: 'inventory',
                                      is_stock_item: Boolean(p.is_stock_item),
                                      sku: p.sku || '',
                                      name: p.name || '',
                                      description: p.description || '',
                                      category: p.category || '',
                                      cost_price: p.cost_price ?? 0,
                                      selling_price: p.selling_price ?? 0,
                                      stock_quantity: p.stock_quantity ?? 0,
                                      reorder_threshold: p.reorder_threshold ?? 5,
                                      tested_status: p.tested_status || 'Untested',
                                      source_location: p.source_location || '',
                                      listing_channel: normalizeListingChannelLabel(p.listing_channel),
                                      image_url: p.image_url || '',
                                      nextcloud_folder_path: p.nextcloud_folder_path || ''
                                    });
                                    setProductFormOpen(true);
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
                                  onClick={() => handleDeleteProduct(p.id, 'inventory')}
                                >
                                  <IconTrash size="1rem" />
                                </ActionIcon>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        );
                      })}
                      {sortedItems.length === 0 && (
                        <Table.Tr>
                          <Table.Td colSpan={tableColCount} style={{ textAlign: 'center', color: 'var(--app-text-dimmed)', padding: '28px' }}>
                            {activeItemsForTab.length === 0
                              ? (isToolsTab
                                  ? 'No tools or equipment tracked yet. Click "Add Tool" above to log your workshop gear.'
                                  : 'No inventory items added yet. Click "Add Item" above to add your first item.')
                              : (!isToolsTab && !invShowSold && !invLowStockOnly && !invSearch.trim() && invStatusFilter === 'all' && invCategoryFilter === 'all' && invLocationFilter === 'all' && invChannelFilter === 'all' && invStockTypeFilter === 'all' && businessStats.soldProductsCount > 0
                                  ? `All ${businessStats.soldProductsCount} inventory item${businessStats.soldProductsCount === 1 ? '' : 's'} are currently sold or sold out. Toggle "Show sold" in Filters to view them.`
                                  : 'No items match your current search or filters.')}
                          </Table.Td>
                        </Table.Tr>
                      )}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>
              </Paper>
            </Stack>
            );
          })()}

          {/* VIEW: DEDICATED BUDGET POOLS */}
          {view === 'pools' && isBusinessMode && (() => {
            const activePools = Array.isArray(settings.budgetPools) && settings.budgetPools.length > 0
              ? settings.budgetPools
              : DEFAULT_BUDGET_POOLS;

            const totalPercentage = activePools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
            const isSnapshotModel = settings.poolModel === 'snapshot';
            const simBase = parseFloat(poolSimAmount) || 0;

            // Enriched live pool data matching businessStats
            const livePools = activePools.map(p => {
              const found = businessStats?.pools?.find(bp => bp.name.toLowerCase() === p.name.toLowerCase());
              const isSavingsPool = found ? found.isSavingsPool : (p.type === 'savings' || (p.type !== 'budget' && (p.name.toLowerCase().includes('tax') || p.name.toLowerCase().includes('reserve') || p.name.toLowerCase().includes('saving'))));
              const allocated = found ? found.allocated : 0;
              const currentSaved = found ? found.currentSaved : 0;
              const spent = found ? found.spent : 0;
              const transferIn = found ? (found.transferIn || 0) : 0;
              const transferOut = found ? (found.transferOut || 0) : 0;
              const balance = found ? found.balance : 0;
              const percentUsed = found ? found.percentUsed : 0;
              const simulated = (simBase * (Number(p.percentage) || 0)) / 100;
              return {
                ...p,
                type: isSavingsPool ? 'savings' : 'budget',
                isSavingsPool,
                allocated,
                currentSaved,
                spent,
                transferIn,
                transferOut,
                balance,
                percentUsed: Math.min(100, Math.round(percentUsed)),
                isOverBudget: balance < 0,
                simulated
              };
            });

            const totalLiveBalance = livePools.reduce((sum, p) => sum + Math.max(0, p.balance || 0), 0);
            const savingsPools = businessStats.savingsPools || [];
            const totalReservesSaved = businessStats.totalReservesSaved || 0;
            const operatingCash = businessStats.operatingCash || 0;
            const netCashBalance = businessStats.netCashBalance || 0;
            const savingsRate = businessStats.savingsRate || 0;
            const salesTransactions = filteredTransactions.filter(t => isIncomeOrSale(t));
            const reserveSharePct = netCashBalance > 0 ? Math.min(100, Math.max(0, (totalReservesSaved / netCashBalance) * 100)) : 0;
            const operatingSharePct = Math.max(0, 100 - reserveSharePct);

            const poolChartData = livePools.map(p => ({
              name: p.name,
              percentage: Number(p.percentage) || 0,
              liveBalance: Math.max(0, p.balance || 0),
              rawBalance: p.balance || 0,
              allocated: p.allocated || 0,
              spent: p.spent || 0,
              value: poolChartMode === 'balances' ? Math.max(0, p.balance || 0) : (Number(p.percentage) || 0),
              color: POOL_COLOR_MAP[p.color] || '#14B8A6',
              colorKey: p.color || 'teal',
              description: p.description || ''
            }));
            const hasPositiveBalances = totalLiveBalance > 0;

            return (
              <Stack gap="xl">
                {/* Unified Sub-Tab Switcher: Budget Pools & Allocation | Reserves & Bank Checkpoints */}
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                  <SegmentedControl
                    size="sm"
                    radius="md"
                    value={poolsTab}
                    onChange={setPoolsTab}
                    data={[
                      {
                        value: 'pools',
                        label: (
                          <Group gap={6} wrap="nowrap" justify="center">
                            <IconChartPie size="0.95rem" />
                            <span>Budget Pools</span>
                            <Badge size="xs" variant="light" color={totalPercentage === 100 ? 'teal' : (totalPercentage > 100 ? 'red' : 'yellow')} radius="sm">
                              {totalPercentage}%
                            </Badge>
                          </Group>
                        )
                      },
                      {
                        value: 'reserves',
                        label: (
                          <Group gap={6} wrap="nowrap" justify="center">
                            <IconPigMoney size="0.95rem" />
                            <span>Reserves &amp; Checkpoints</span>
                            <Badge size="xs" variant="light" color="orange" radius="sm">
                              ${totalReservesSaved.toFixed(0)}
                            </Badge>
                          </Group>
                        )
                      }
                    ]}
                  />
                  {poolsTab === 'pools' ? (
                    <Group gap="xs" wrap="wrap">
                      <Button
                        variant={showPoolSimulator ? 'filled' : 'light'}
                        color="cyan"
                        size="xs"
                        onClick={() => setShowPoolSimulator(v => !v)}
                      >
                        {showPoolSimulator ? 'Hide What-If Calculator' : 'What-If Calculator'}
                      </Button>
                      <Button
                        leftSection={<IconPlus size="0.9rem" />}
                        color="teal"
                        size="xs"
                        onClick={() => {
                          setEditingPoolIndex(null);
                          setNewPoolForm({ name: '', percentage: 10, color: 'teal', type: 'budget', description: '' });
                          setAddPoolModalOpened(true);
                        }}
                      >
                        ADD BUDGET POOL
                      </Button>
                    </Group>
                  ) : (
                    <Group gap="xs" wrap="wrap">
                      <Button
                        variant="outline"
                        color="teal"
                        size="xs"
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
                        color="orange"
                        size="xs"
                        leftSection={<IconPigMoney size="0.85rem" />}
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
                  )}
                </Group>

                {poolsTab === 'pools' ? (
                  <>
                {/* Top Banner & Header */}
                <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                    <Box>
                      <Group gap="xs" align="center" mb={4}>
                        <IconChartPie size="1.4rem" color="#14B8A6" />
                        <Title order={3}>Budget Pools &amp; Reserves</Title>
                        <Badge size="sm" color={totalPercentage === 100 ? 'teal' : (totalPercentage > 100 ? 'red' : 'yellow')} variant="light">
                          {totalPercentage}% ALLOCATED
                        </Badge>
                      </Group>
                      <Text size="sm" c="dimmed">
                        {isSnapshotModel
                          ? 'Cash Snapshot: Splits your current net cash on hand across pools by target percentage (plus any direct-to-pool income).'
                          : 'True Envelope: Income adds to each pool (by % or 100% direct), and expenses only deduct from the pool they were logged to. Changing % only affects future income — past sales keep their locked-in split.'}
                      </Text>
                    </Box>
                    <Group gap="xs" wrap="wrap" align="flex-end">
                      <SegmentedControl
                        size="xs"
                        value={settings.poolModel || 'envelope'}
                        onChange={val => updateAndSyncSettings({ ...settings, poolModel: val })}
                        data={[
                          { label: 'True Envelope', value: 'envelope' },
                          { label: 'Cash Snapshot', value: 'snapshot' }
                        ]}
                      />
                    </Group>
                  </Group>

                  {/* Cash Partition Summary Strip */}
                  <Paper p="xs" px="md" mt="md" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Group gap="md" wrap="wrap">
                        <Group gap={6}>
                          <Text size="xs" c="dimmed">Net Cash:</Text>
                          <Text size="xs" fw={700} ff="monospace" c="green.4">${netCashBalance.toFixed(2)}</Text>
                        </Group>
                        <Text size="xs" c="dimmed">−</Text>
                        <Group gap={6}>
                          <Text size="xs" c="dimmed">Protected Reserves:</Text>
                          <Text size="xs" fw={700} ff="monospace" c="orange.4">${totalReservesSaved.toFixed(2)}</Text>
                        </Group>
                        <Text size="xs" c="dimmed">=</Text>
                        <Group gap={6}>
                          <Text size="xs" c="dimmed" fw={700}>Operating Cash:</Text>
                          <Text size="xs" fw={800} ff="monospace" c="teal.4">${operatingCash.toFixed(2)}</Text>
                        </Group>
                      </Group>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="orange"
                        leftSection={<IconPigMoney size="0.8rem" />}
                        onClick={() => setPoolsTab('reserves')}
                      >
                        Reserves &amp; Checkpoints →
                      </Button>
                    </Group>
                  </Paper>

                  {/* Optional Collapsible What-If Income Calculator */}
                  {showPoolSimulator && (
                    <>
                      <Divider my="md" style={{ borderColor: 'var(--app-border)' }} />
                      <Stack gap="sm">
                        <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
                          <Group gap="sm" align="flex-end" wrap="wrap">
                            <NumberInput
                              size="xs"
                              label="What-If Income Amount"
                              prefix="$"
                              min={0}
                              decimalScale={2}
                              value={poolSimAmount}
                              onChange={val => setPoolSimAmount(val || 0)}
                              style={{ width: 170 }}
                            />
                            <Group gap={6}>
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
                          </Group>
                          <Text size="xs" c="dimmed">
                            Previewing how <strong>${simBase.toFixed(2)}</strong> of new auto-split income would divide across your pools:
                          </Text>
                        </Group>
                        <Group gap="xs" wrap="wrap">
                          {livePools.map(p => (
                            <Badge key={p.name} size="sm" color={p.isSavingsPool ? 'orange' : p.color} variant="light">
                              {p.name} ({p.percentage}%): +${p.simulated.toFixed(2)}
                            </Badge>
                          ))}
                        </Group>
                      </Stack>
                    </>
                  )}
                </Paper>

                {/* Centerpiece: Pie Chart & Live Pool Breakdown */}
                <Grid gutter="md">
                  {/* Left: Recharts Pie Chart */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                        <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                          BUDGET POOL DISTRIBUTION
                        </Text>
                        <SegmentedControl
                          size="xs"
                          value={poolChartMode}
                          onChange={setPoolChartMode}
                          data={[
                            { label: 'Live Balances ($)', value: 'balances' },
                            { label: 'Target % Split', value: 'target' }
                          ]}
                        />
                      </Group>
                      
                      <Box style={{ height: isMobileViewport ? 260 : 320, width: '100%', position: 'relative' }}>
                        {poolChartMode === 'balances' && !hasPositiveBalances ? (
                          <Stack align="center" justify="center" style={{ height: '100%' }} gap="xs">
                            <Text size="sm" fw={600} c="dimmed">No positive pool balances yet</Text>
                            <Text size="xs" c="dimmed" ta="center" maw={280}>
                              Log income or switch the chart toggle above to &ldquo;Target % Split&rdquo; to preview your allocation percentages.
                            </Text>
                          </Stack>
                        ) : (
                          <>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  isAnimationActive={false}
                                  data={poolChartData.filter(d => d.value > 0)}
                                  innerRadius={isMobileViewport ? '54%' : 70}
                                  outerRadius={isMobileViewport ? '82%' : 115}
                                  paddingAngle={3}
                                  dataKey="value"
                                  nameKey="name"
                                >
                                  {poolChartData.filter(d => d.value > 0).map((entry, index) => (
                                    <Cell key={`pool-cell-${index}`} fill={entry.color} stroke="var(--app-bg-surface)" strokeWidth={2} />
                                  ))}
                                </Pie>
                                <Tooltip
                                  content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                      const data = payload[0].payload;
                                      return (
                                        <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-strong)', minWidth: 180 }}>
                                          <Text size="xs" fw={700} style={{ color: 'var(--app-text)' }}>{data.name}</Text>
                                          <Text size="xs" c="dimmed">Target: {data.percentage}%</Text>
                                          <Text size="sm" fw={800} c={data.rawBalance < 0 ? 'red.4' : 'teal.4'} style={{ fontFamily: 'monospace' }}>
                                            ${data.rawBalance.toFixed(2)} remaining
                                          </Text>
                                          <Text size="10px" c="dimmed" style={{ fontFamily: 'monospace' }}>
                                            Allocated: ${data.allocated.toFixed(2)} · Spent: ${data.spent.toFixed(2)}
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
                              <Text size="xs" c="dimmed" fw={600} style={{ letterSpacing: '0.04em' }}>
                                {poolChartMode === 'balances' ? 'POOL CASH' : 'TARGET'}
                              </Text>
                              <Text size="lg" fw={800} style={{ fontFamily: 'monospace', lineHeight: 1.1 }}>
                                {poolChartMode === 'balances' ? `$${totalLiveBalance.toFixed(0)}` : `${totalPercentage}%`}
                              </Text>
                              <Text size="10px" c="teal.4" fw={700}>
                                {isSnapshotModel ? 'SNAPSHOT' : 'ENVELOPE'}
                              </Text>
                            </Box>
                          </>
                        )}
                      </Box>

                      <Group gap="xs" justify="center" mt="sm" wrap="wrap">
                        {poolChartData.map(p => (
                          <Badge key={p.name} size="xs" color={p.rawBalance < 0 ? 'red' : p.colorKey} variant="light">
                            {p.name}: {poolChartMode === 'balances' ? `$${p.rawBalance.toFixed(2)}` : `${p.percentage}%`}
                          </Badge>
                        ))}
                      </Group>
                    </Paper>
                  </Grid.Col>

                  {/* Right: Live Pool Balances Summary */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Group justify="space-between" align="center" mb="xs">
                        <Text size="sm" fw={700} style={{ letterSpacing: '0.04em' }}>
                          LIVE POOL BALANCES
                        </Text>
                        <Text size="xs" c="teal.4" fw={600} style={{ fontFamily: 'monospace' }}>
                          Net Cash: ${(businessStats?.netCashBalance || 0).toFixed(2)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed" mb="md">
                        {isSnapshotModel
                          ? 'Live net cash on hand split across your pools by target percentage.'
                          : 'Each pool tracks its own income inflows minus expenses logged to that pool. Changing pool % only affects future income.'}
                      </Text>

                      <Stack gap="sm">
                        {livePools.map((pool) => (
                          <Paper key={pool.name} p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: pool.isOverBudget ? '#EF4444' : 'var(--app-border)' }}>
                            <Group justify="space-between" align="center">
                              <Group gap="xs">
                                <Box style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: POOL_COLOR_MAP[pool.color] || '#14B8A6' }} />
                                <Box>
                                  <Group gap={6}>
                                    <Text size="sm" fw={600}>{pool.name}</Text>
                                    {pool.isSavingsPool && (
                                      <Badge size="xs" color="orange" variant="light">RESERVE</Badge>
                                    )}
                                  </Group>
                                  <Text size="xs" c="dimmed">
                                    {pool.description || 'Dedicated pool category'}
                                  </Text>
                                </Box>
                              </Group>
                              <Box style={{ textAlign: 'right' }}>
                                <Text size="md" fw={800} c={pool.isOverBudget ? 'red.4' : (pool.isSavingsPool ? 'orange.4' : 'teal.4')} style={{ fontFamily: 'monospace' }}>
                                  ${pool.balance.toFixed(2)}
                                </Text>
                                <Badge size="xs" color={pool.color} variant="subtle">
                                  {pool.percentage}% target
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
                              : `${100 - totalPercentage}% of auto-split income remains unallocated as a general cash cushion.`}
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
                        Adjust allocation percentages for future income (past recorded sales keep their locked-in split) and log transactions directly to specific pools.
                      </Text>
                    </Box>
                  </Group>

                  {(() => {
                    const totalPoolPct = livePools.reduce((sum, p) => sum + (Number(p.percentage) || 0), 0);
                    if (Math.abs(totalPoolPct - 100) < 0.01) return null;
                    const isOver = totalPoolPct > 100;
                    return (
                      <Alert
                        color={isOver ? 'red' : 'yellow'}
                        variant="light"
                        mb="md"
                        title={isOver ? `Pools Over-Allocated (${totalPoolPct}%)` : `Pools Under-Allocated (${totalPoolPct}%)`}
                      >
                        <Text size="xs">
                          Your pool percentages currently total <strong>{totalPoolPct}%</strong> instead of 100%. Recorded income will be normalized proportionally across pools until adjusted to 100%.
                        </Text>
                      </Alert>
                    );
                  })()}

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
                                  color="blue"
                                  onClick={() => {
                                    setEditingPoolIndex(idx);
                                    setNewPoolForm({
                                      name: pool.name || '',
                                      percentage: Number(pool.percentage) || 0,
                                      color: pool.color || 'teal',
                                      type: pool.isSavingsPool ? 'savings' : 'budget',
                                      description: pool.description || ''
                                    });
                                    setAddPoolModalOpened(true);
                                  }}
                                  title="Edit pool name, type, color, or description"
                                  aria-label={`Edit ${pool.name}`}
                                >
                                  <IconPencil size="0.8rem" />
                                </ActionIcon>
                                <ActionIcon
                                  size="xs"
                                  variant="subtle"
                                  color="red"
                                  disabled={livePools.length <= 1}
                                  onClick={() => {
                                    setPoolToDelete({ index: idx, name: pool.name });
                                    setPoolDeleteConfirmText('');
                                  }}
                                  title="Remove pool"
                                >
                                  <IconTrash size="0.8rem" />
                                </ActionIcon>
                              </Group>
                            </Group>

                            {/* Highlighted Live Pool Balance */}
                            <Paper p="xs" my="xs" withBorder style={{ backgroundColor: pool.isSavingsPool ? 'rgba(249, 115, 22, 0.08)' : 'var(--app-bg-inset)', borderColor: pool.isOverBudget ? '#EF4444' : (pool.isSavingsPool ? '#F97316' : 'var(--app-border)') }}>
                              <Text size="10px" fw={700} c={pool.isOverBudget ? 'red.4' : (pool.isSavingsPool ? 'orange.4' : 'dimmed')} style={{ letterSpacing: '0.04em' }}>
                                {pool.isSavingsPool ? 'PROTECTED RESERVE BALANCE' : 'REMAINING POOL BALANCE'}
                              </Text>
                              <Text size="lg" fw={800} c={pool.isOverBudget ? 'red.4' : (pool.isSavingsPool ? 'orange.4' : 'teal.4')} style={{ fontFamily: 'monospace' }}>
                                ${pool.balance.toFixed(2)}
                              </Text>
                            </Paper>

                            {/* Real Spend Metrics */}
                            <Stack gap={4} my="xs">
                              <Group justify="space-between">
                                <Text size="xs" c="dimmed">{pool.isSavingsPool ? 'Total Reserved:' : 'Pool Income (Allocated):'}</Text>
                                <Text size="xs" fw={700} c={pool.isSavingsPool ? 'orange.4' : 'teal.4'} style={{ fontFamily: 'monospace' }}>${pool.allocated.toFixed(2)}</Text>
                              </Group>
                              {pool.transferIn > 0 && (
                                <Group justify="space-between">
                                  <Text size="xs" c="dimmed">Internal Transfers In:</Text>
                                  <Text size="xs" fw={700} c="teal.4" style={{ fontFamily: 'monospace' }}>+${pool.transferIn.toFixed(2)}</Text>
                                </Group>
                              )}
                              {pool.transferOut > 0 && (
                                <Group justify="space-between">
                                  <Text size="xs" c="dimmed">Internal Transfers Out:</Text>
                                  <Text size="xs" fw={700} c="orange.4" style={{ fontFamily: 'monospace' }}>-${pool.transferOut.toFixed(2)}</Text>
                                </Group>
                              )}
                              <Group justify="space-between">
                                <Text size="xs" c="dimmed">{pool.isSavingsPool ? 'Taxes / Disbursements Paid:' : 'Actual Spent:'}</Text>
                                <Text size="xs" fw={600} style={{ fontFamily: 'monospace' }}>${pool.spent.toFixed(2)}</Text>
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
                              {pool.percentUsed}% of {(pool.transferIn > 0 || pool.transferOut > 0) ? 'total pool funds' : 'revenue allocation'} {(pool.isSavingsPool && !(pool.transferOut > 0 && pool.spent === 0)) ? 'disbursed' : (pool.transferOut > 0 && pool.spent === 0 ? 'used' : 'spent')}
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
                  </>
                ) : (
                  <>
                {/* Reserves & Bank Checkpoints Sub-Tab */}
                <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Box>
                    <Group gap="xs" align="center" mb={4}>
                      <IconPigMoney size="1.4rem" color="#F97316" />
                      <Title order={3}>Protected Reserves &amp; Bank Checkpoints</Title>
                      <Badge size="sm" color="orange" variant="light">
                        ${totalReservesSaved.toFixed(2)} PROTECTED IN RESERVES
                      </Badge>
                    </Group>
                    <Text size="sm" c="dimmed">
                      Automated tax and cash reserve set-asides from your Savings Pools, plus optional physical bank balance checkpoints.
                    </Text>
                  </Box>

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
                        {settings.poolModel === 'snapshot'
                          ? `${savingsRate}% of $${netCashBalance.toFixed(2)} cash balance`
                          : 'Locked from income inflows minus disbursements'}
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
                        Applied to future auto-split sales
                      </Text>
                    </Paper>
                  </SimpleGrid>

                  {/* Visual Allocation Split Bar */}
                  <Paper p="sm" mt="md" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" mb={6}>
                      <Text size="xs" fw={700} style={{ letterSpacing: '0.04em' }}>
                        CASH FLOW PARTITION: SAVINGS RESERVES VS. OPERATING CAPITAL
                      </Text>
                      <Text size="xs" c="dimmed">
                        ${netCashBalance.toFixed(2)} Total Cash
                      </Text>
                    </Group>
                    <Progress.Root size="lg" radius="xl">
                      <Progress.Section value={reserveSharePct} color="orange">
                        <Progress.Label>${totalReservesSaved.toFixed(0)} ({reserveSharePct.toFixed(0)}%)</Progress.Label>
                      </Progress.Section>
                      <Progress.Section value={operatingSharePct} color="teal">
                        <Progress.Label>${operatingCash.toFixed(0)} ({operatingSharePct.toFixed(0)}%)</Progress.Label>
                      </Progress.Section>
                    </Progress.Root>
                    <Group justify="space-between" mt={6}>
                      <Group gap="xs">
                        <Box style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#F97316' }} />
                        <Text size="11px" c="dimmed">Taxes &amp; Protected Reserves (${totalReservesSaved.toFixed(2)})</Text>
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
                        ACTIVE SAVINGS &amp; TAX RESERVE POOLS
                      </Text>
                      <Text size="xs" c="dimmed">
                        These pools automatically accumulate cash whenever income is booked, setting it aside from operating spend.
                      </Text>
                    </Box>
                    <Button
                      size="xs"
                      variant="subtle"
                      color="cyan"
                      onClick={() => {
                        setEditingPoolIndex(null);
                        setNewPoolForm({ name: '', percentage: 10, color: 'orange', type: 'savings', description: '' });
                        setAddPoolModalOpened(true);
                      }}
                      leftSection={<IconPlus size="0.8rem" />}
                    >
                      Add Reserve Pool
                    </Button>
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

                        <Paper p="sm" my="xs" withBorder style={{ backgroundColor: 'rgba(249, 115, 22, 0.08)', borderColor: '#F97316' }}>
                          <Text size="10px" fw={700} c="orange.4" style={{ letterSpacing: '0.04em' }}>
                            CURRENT CASH IN RESERVE
                          </Text>
                          <Group justify="space-between" align="baseline">
                            <Text size="xl" fw={800} c="orange.4" style={{ fontFamily: 'monospace' }}>
                              ${pool.currentSaved.toFixed(2)}
                            </Text>
                            <Text size="xs" c="dimmed">
                              Locked from income inflows minus reserve disbursements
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
                          No active savings pools configured. Click <strong>Add Reserve Pool</strong> above to designate a pool as a Savings Reserve.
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
                        Every time sales income is booked, money automatically routes into your reserve pools.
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
                          let reserveCut = 0;
                          let usedSnapshot = false;
                          if (t.pool_allocations) {
                            try {
                              const obj = typeof t.pool_allocations === 'string' ? JSON.parse(t.pool_allocations) : t.pool_allocations;
                              if (obj && typeof obj === 'object') {
                                usedSnapshot = true;
                                savingsPools.forEach(sp => {
                                  Object.entries(obj).forEach(([k, v]) => {
                                    if (k.toLowerCase() === sp.name.toLowerCase()) {
                                      reserveCut += Number(v) || 0;
                                    }
                                  });
                                });
                              }
                            } catch (e) {}
                          }
                          if (!usedSnapshot) {
                            const rawDept = (t.department || '').trim();
                            if (!rawDept || rawDept === 'Auto-Allocated' || rawDept === 'Revenue (Auto-Allocated)') {
                              reserveCut = (amt * savingsRate) / 100;
                            } else {
                              const isSav = savingsPools.some(sp => sp.name.toLowerCase() === rawDept.toLowerCase());
                              reserveCut = isSav ? amt : 0;
                            }
                          }
                          const operatingCut = Math.max(0, amt - reserveCut);
                          if (reserveCut <= 0) return null;
                          return (
                            <Table.Tr key={t.id}>
                              <Table.Td style={{ fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'nowrap' }}>{formatDisplayDate(t.date)}</Table.Td>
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
                        onChange={val => setSavingForm({...savingForm, date: parseLocalDate(val)})}
                        dateParser={parseLocalDate}
                        valueFormat="MMM Do YYYY"
                        preserveTime={false}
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

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md">
                    <Title order={4}>Business Bank Savings Checkpoints History</Title>
                    <Badge variant="light" color="orange">{savings.length} Checkpoint{savings.length === 1 ? '' : 's'}</Badge>
                  </Group>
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
                            <Table.Td style={{ whiteSpace: 'nowrap' }}>{formatDisplayDate(s.date)}</Table.Td>
                            <Table.Td fw={600}>{s.account_name}</Table.Td>
                            <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: '#F97316' }}>
                              ${Number(s.amount || 0).toFixed(2)}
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
                              No bank savings checkpoints recorded yet.
                            </Table.Td>
                          </Table.Tr>
                        )}
                      </Table.Tbody>
                    </Table>
                  </ScrollArea>
                </Paper>
                  </>
                )}

                {/* Confirm Delete Budget Pool Modal */}
                <Modal
                  opened={Boolean(poolToDelete)}
                  onClose={() => {
                    setPoolToDelete(null);
                    setPoolDeleteConfirmText('');
                  }}
                  title={<Text fw={700} size="sm" c="red.4">Delete Budget Pool</Text>}
                  centered
                >
                  <Stack gap="sm">
                    <Text size="sm">
                      This will permanently remove the <Text span fw={700}>{poolToDelete?.name}</Text> pool from your allocation settings.
                    </Text>
                    <TextInput
                      label={`Type "${poolToDelete?.name || ''}" to confirm`}
                      placeholder={poolToDelete?.name || ''}
                      value={poolDeleteConfirmText}
                      onChange={e => setPoolDeleteConfirmText(e.target.value)}
                    />
                    <Group justify="flex-end" gap="xs" mt="xs">
                      <Button
                        variant="subtle"
                        color="gray"
                        onClick={() => {
                          setPoolToDelete(null);
                          setPoolDeleteConfirmText('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        color="red"
                        disabled={poolDeleteConfirmText !== (poolToDelete?.name || '')}
                        onClick={() => {
                          if (poolToDelete !== null) {
                            handleRemoveBudgetPool(poolToDelete.index);
                          }
                          setPoolToDelete(null);
                          setPoolDeleteConfirmText('');
                        }}
                      >
                        Delete Pool
                      </Button>
                    </Group>
                  </Stack>
                </Modal>

                {/* Add / Edit Dedicated Budget Pool Modal */}
                <Modal
                  opened={addPoolModalOpened}
                  onClose={() => {
                    setAddPoolModalOpened(false);
                    setEditingPoolIndex(null);
                  }}
                  title={<Text fw={700} size="sm">{editingPoolIndex !== null ? 'Edit Budget Pool' : 'Add Dedicated Budget Pool'}</Text>}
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
                        { value: 'savings', label: 'Savings Reserve (Cash automatically set aside and protected from operating spend)' }
                      ]}
                      value={newPoolForm.type || 'budget'}
                      onChange={val => setNewPoolForm({ ...newPoolForm, type: val || 'budget' })}
                    />
                    <NumberInput
                      label="Allocation Percentage (%)"
                      description="Portion of future incoming income reserved for this pool"
                      required
                      min={0}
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
                      <Button variant="default" onClick={() => { setAddPoolModalOpened(false); setEditingPoolIndex(null); }}>
                        Cancel
                      </Button>
                      <Button color="teal" onClick={handleSaveBudgetPool} disabled={!newPoolForm.name.trim()}>
                        {editingPoolIndex !== null ? 'Save Changes' : 'Add Budget Pool'}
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
              {isBusinessMode ? (
                <>
                  {/* Business Mode: Monthly Revenue vs. Operating & Inventory Spend */}
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Title order={4} mb="md">
                      Monthly Revenue vs. Operating &amp; Inventory Spend
                    </Title>
                    <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}>
                          <XAxis dataKey="label" stroke="#9CA3AF" fontSize={12} />
                          <YAxis stroke="#9CA3AF" fontSize={12} />
                          <Tooltip content={<CustomMonthlyTooltip isBusinessMode />} />
                          <Legend />
                          <Bar dataKey="NetIncome" fill="#22C55E" name="Revenue" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="TotalSpending" fill="#EF4444" name="Total Spend & COGS" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Paper>

                  {/* Revenue Breakdown Pie & Rankings */}
                  {renderIncomeBreakdownCard()}

                  {/* Business Mode Budget Pool & Category Breakdown */}
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="center" mb="md">
                      <div>
                        <Group gap="xs">
                          <ThemeIcon variant="light" color="cyan" size="sm">
                            <IconBriefcase size="1rem" />
                          </ThemeIcon>
                          <Title order={4}>Budget Pool &amp; Category Profit/Spend Breakdown</Title>
                        </Group>
                        <Text size="xs" c="dimmed">Revenue inflow vs. COGS and operating expenses by budget pool &amp; category</Text>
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
                          th: { backgroundColor: 'var(--app-bg-surface)', color: 'var(--app-text)', fontSize: '0.78rem', padding: '8px 10px', borderBottom: '1px solid var(--app-border)' },
                          td: { fontSize: '0.78rem', padding: '8px 10px', borderColor: 'var(--app-border-subtle)' }
                        }}
                      >
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>Budget Pool / Category</Table.Th>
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
                                {row.net < 0 ? '-' : ''}${Math.abs(row.net).toFixed(2)}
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
                </>
              ) : (
                <>
                  {/* Personal Mode: Monthly Spending & Rolling Average */}
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="flex-start" mb="md" wrap="wrap" gap="xs">
                      <div>
                        <Title order={4}>Monthly Spending &amp; Rolling Average</Title>
                        <Text size="xs" c="dimmed">
                          {activeMonthKey ? (
                            <span>Filtered to <b>{dayjs(activeMonthKey, 'YYYY-MM').format('MMMM YYYY')}</b> (click bar again to reset)</span>
                          ) : (
                            'Monthly spending totals vs. your period average (click any month bar to focus)'
                          )}
                        </Text>
                      </div>
                      <Group gap="xs" wrap="wrap">
                        <Badge size="sm" variant="light" color="teal">
                          Avg: ${stats.monthlyAvg.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo
                        </Badge>
                        <Badge size="sm" variant="light" color="gray">
                          Total: ${stats.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Badge>
                        {activeMonthKey && (
                          <Button size="compact-xs" variant="light" color="teal" onClick={clearMonthFilter}>
                            Clear Month
                          </Button>
                        )}
                      </Group>
                    </Group>

                    <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={monthlyTrendData}
                          margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}
                          onClick={(state) => {
                            if (state && state.activePayload && state.activePayload.length > 0) {
                              handleMonthBarClick(state.activePayload[0].payload);
                            }
                          }}
                        >
                          <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tick={{ cursor: 'pointer' }} />
                          <YAxis stroke="#9CA3AF" fontSize={12} />
                          {trendMonthlyAvg > 0 && (
                            <ReferenceLine y={trendMonthlyAvg} stroke="#F87171" strokeDasharray="3 3" label={{ position: 'top', value: `Avg: $${trendMonthlyAvg.toFixed(0)}`, fill: '#F87171', fontSize: 11 }} />
                          )}
                          <Tooltip
                            contentStyle={{ backgroundColor: 'var(--app-bg-elevated)', border: '1px solid var(--app-border-strong)', borderRadius: 6, color: 'var(--app-text)' }}
                            itemStyle={{ color: 'var(--app-text)' }}
                            labelStyle={{ color: 'var(--app-text)', fontWeight: 700 }}
                            formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Spent']}
                          />
                          <Bar
                            isAnimationActive={false}
                            dataKey="value"
                            name="Monthly Spend"
                            radius={[4, 4, 0, 0]}
                            minPointSize={3}
                            onClick={handleMonthBarClick}
                            style={{ cursor: 'pointer' }}
                          >
                            {monthlyTrendData.map((entry, index) => {
                              const isSelected = entry.monthKey === activeMonthKey;
                              return (
                                <Cell
                                  key={`trends-month-cell-${index}`}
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

                  {showNecessityRatings ? (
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
                            th: { backgroundColor: 'var(--app-bg-surface)', color: 'var(--app-text)', fontSize: '0.78rem', padding: '8px 10px', borderBottom: '1px solid var(--app-border)' },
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
                            <Table.Tfoot style={{ backgroundColor: 'var(--app-bg-surface)', borderTop: '2px solid var(--app-border)' }}>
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
                  ) : (() => {
                    const expenseTxns = filteredTransactions.filter(t => !isNonExpenseIncome(t));
                    const monthCount = Math.max(1, new Set(expenseTxns.map(t => dayjs(t.date).format('YYYY-MM'))).size);
                    const catBuckets = {};
                    expenseTxns.forEach(t => {
                      const cat = t.category || 'Other';
                      const netAmt = Math.max(0, (Number(t.amount) || 0) - (Number(t.reimbursement_amount) || 0));
                      if (!catBuckets[cat]) catBuckets[cat] = { category: cat, count: 0, total: 0 };
                      catBuckets[cat].count += 1;
                      catBuckets[cat].total += netAmt;
                    });
                    const avgRows = Object.values(catBuckets).sort((a, b) => b.total - a.total);
                    return (
                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Group justify="space-between" align="center" mb="md">
                          <div>
                            <Group gap="xs">
                              <ThemeIcon variant="light" color="teal" size="sm">
                                <IconChartHistogram size="1rem" />
                              </ThemeIcon>
                              <Title order={4}>Category Monthly Averages</Title>
                            </Group>
                            <Text size="xs" c="dimmed">Average monthly and per-purchase spend across {monthCount} active month{monthCount === 1 ? '' : 's'}</Text>
                          </div>
                          <Badge variant="light" color="teal" size="sm">
                            {expenseTxns.length} Total Purchases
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
                              th: { backgroundColor: 'var(--app-bg-surface)', color: 'var(--app-text)', fontSize: '0.78rem', padding: '8px 10px', borderBottom: '1px solid var(--app-border)' },
                              td: { fontSize: '0.78rem', padding: '8px 10px', borderColor: 'var(--app-border-subtle)' }
                            }}
                          >
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th>Category</Table.Th>
                                <Table.Th style={{ textAlign: 'right' }}>Count</Table.Th>
                                <Table.Th style={{ textAlign: 'right' }}>Total Spend</Table.Th>
                                <Table.Th style={{ textAlign: 'right' }}>Avg / Purchase</Table.Th>
                                <Table.Th style={{ textAlign: 'right' }}>Avg / Month</Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {avgRows.map(row => (
                                <Table.Tr key={row.category}>
                                  <Table.Td style={{ fontWeight: 600 }}>
                                    <Group gap={6} wrap="nowrap">
                                      <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getCategoryColor(row.category) }} />
                                      <Text size="xs">{row.category}</Text>
                                    </Group>
                                  </Table.Td>
                                  <Table.Td style={{ textAlign: 'right' }}>{row.count}</Table.Td>
                                  <Table.Td style={{ textAlign: 'right', fontWeight: 600 }}>${row.total.toFixed(2)}</Table.Td>
                                  <Table.Td style={{ textAlign: 'right' }}>${(row.total / row.count).toFixed(2)}</Table.Td>
                                  <Table.Td style={{ textAlign: 'right', fontWeight: 700, color: '#2DD4BF' }}>${(row.total / monthCount).toFixed(2)}/mo</Table.Td>
                                </Table.Tr>
                              ))}
                              {avgRows.length === 0 && (
                                <Table.Tr>
                                  <Table.Td colSpan={5} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                                    No transactions found matching current filters.
                                  </Table.Td>
                                </Table.Tr>
                              )}
                            </Table.Tbody>
                          </Table>
                        </ScrollArea>
                      </Paper>
                    );
                  })()}
                </>
              )}
            </Stack>
          )}

          {/* VIEW: INCOME & CASHFLOW */}
          {!isBusinessMode && view === 'cashflow' && (
            <Stack gap="xl">
              {!isBusinessMode && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Stack gap="md">
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                      <div>
                        <Title order={4}>How would you like to record income?</Title>
                        <Text size="xs" c="dimmed">
                          Choose between tracking expenses only, adding income manually, or inferring income from tithing payments.
                        </Text>
                      </div>
                      {settings.incomeTrackingMode === 'manual' && (
                        <Button
                          size="xs"
                          color="teal"
                          leftSection={<IconPlus size="0.9rem" />}
                          onClick={() => {
                            setEditingId(null);
                            setForm({
                              ...form,
                              date: new Date(),
                              description: '',
                              amount: '',
                              category: 'Income',
                              tag: '',
                              notes: '',
                              is_reimbursed: false,
                              reimbursement_amount: '',
                              location: '',
                              transaction_type: 'sale'
                            });
                            if (!opened) toggleForm();
                          }}
                        >
                          LOG INCOME
                        </Button>
                      )}
                      {settings.incomeTrackingMode === 'tithing' && (
                        <Button
                          size="xs"
                          color="indigo"
                          leftSection={<IconPlus size="0.9rem" />}
                          onClick={() => {
                            setEditingId(null);
                            setForm({
                              ...form,
                              date: new Date(),
                              description: 'Tithing',
                              amount: '',
                              category: 'Tithing',
                              necessity: getDefaultNecessityForCategory('Tithing', settings.categoryNecessityDefaults),
                              tag: '',
                              notes: '',
                              is_reimbursed: false,
                              reimbursement_amount: '',
                              location: '',
                              transaction_type: 'expense'
                            });
                            if (!opened) toggleForm();
                          }}
                        >
                          LOG TITHING
                        </Button>
                      )}
                    </Group>

                    <SegmentedControl
                      fullWidth
                      orientation={isMobileViewport ? 'vertical' : 'horizontal'}
                      size="xs"
                      value={settings.incomeTrackingMode || (settings.tithingEnabled ? 'tithing' : 'manual')}
                      onChange={(val) => {
                        const updated = {
                          ...settings,
                          incomeTrackingMode: val,
                          tithingEnabled: val === 'tithing'
                        };
                        setSettings(updated);
                        syncSettingsToCloud(updated);
                      }}
                      data={[
                        { label: 'Expenses Only (No Income)', value: 'none' },
                        { label: 'Add Income Manually', value: 'manual' },
                        { label: 'Record Tithing', value: 'tithing' }
                      ]}
                      color={settings.incomeTrackingMode === 'tithing' ? 'indigo' : (settings.incomeTrackingMode === 'none' ? 'gray' : 'teal')}
                    />

                    {settings.incomeTrackingMode === 'manual' && (
                      <Group align="flex-end" wrap="wrap" gap="md">
                        <NumberInput
                          size="xs"
                          label="Monthly Income Baseline Target (Fallback)"
                          prefix="$"
                          value={settings.manualIncome}
                          onChange={val => {
                            const updated = { ...settings, manualIncome: String(val || 0) };
                            setSettings(updated);
                            syncSettingsToCloud(updated);
                          }}
                          style={{ minWidth: 240 }}
                        />
                        <Text size="xs" c="dimmed">
                          Used when no explicit Income transactions are logged in the selected period.
                        </Text>
                      </Group>
                    )}

                    {settings.incomeTrackingMode === 'tithing' && (
                      <Text size="xs" c="dimmed">
                        Gross and net income are automatically calculated at a fixed 10% tithing rate from your logged Tithing payments.
                      </Text>
                    )}

                    {settings.incomeTrackingMode === 'none' && (
                      <Text size="xs" c="dimmed">
                        Expenses-only mode is active. You can still review reimbursed expenses below or switch to manual income or tithing anytime.
                      </Text>
                    )}
                  </Stack>
                </Paper>
              )}

              {(!isBusinessMode && (settings.incomeTrackingMode === 'tithing' || settings.tithingEnabled)) ? (() => {
                const pct = incomeStats.tithingPct || 10;
                const grossMult = 100 / pct;
                const netPct = 100 - pct;
                const livingRatio = incomeStats.netIncome > 0 ? (incomeStats.livingSpent / incomeStats.netIncome) * 100 : 0;
                const plannerGrossNum = parseFloat(plannerGrossIncome) || 0;
                const CustomTithingTooltip = ({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0]?.payload || {};
                  return (
                    <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border)' }}>
                      <Text size="xs" fw={700} mb={4}>{d.label || label}</Text>
                      <Text size="xs" c="green.4">Net Income: ${(d.NetIncome || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                      <Text size="xs" c="indigo.4">Tithing Paid: ${(d.Tithing || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                      <Text size="xs" c="orange.4">Total Expenses: ${(d.LivingSpend || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                      <Text size="xs" c={(d.Savings || 0) >= 0 ? 'teal.4' : 'red.4'} fw={700}>
                        Net Savings: ${(d.Savings || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                    </Paper>
                  );
                };
                return (
                  <Stack gap="lg">
                    {incomeStats.tithingPaid === 0 && (
                      <Alert color="orange" variant="light" icon={<IconAlertTriangle size="1.1rem" />} title={`No Tithing Payments Found in Selected Period (${period})`}>
                        <Text size="xs">
                          Gross and net income are inferred from transactions categorized as <strong>Tithing</strong> (or <strong>Giving</strong>) at {pct}% of gross income. Log a Tithing transaction or switch your date range to <strong>This Year</strong> or <strong>All Time</strong>.
                        </Text>
                      </Alert>
                    )}

                    <SimpleGrid cols={{ base: 1, sm: 2, md: 5 }} spacing="md">
                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="xs" c="dimmed" fw={700}>CALCULATED GROSS INCOME</Text>
                        <Text size="xl" fw={800} c="teal.4" mt="xs">
                          ${incomeStats.grossIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text size="xs" c="dimmed" mt={4}>Tithing paid × {Number.isInteger(grossMult) ? grossMult : grossMult.toFixed(2)}</Text>
                      </Paper>

                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="xs" c="dimmed" fw={700}>TITHING PAID ({pct}%)</Text>
                        <Text size="xl" fw={800} c="#6366F1" mt="xs">
                          ${incomeStats.tithingPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text size="xs" c="dimmed" mt={4}>Sum of &apos;Tithing&apos; category</Text>
                      </Paper>

                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="xs" c="dimmed" fw={700}>NET INCOME ({netPct}%)</Text>
                        <Text size="xl" fw={800} c="blue.4" mt="xs">
                          ${incomeStats.netIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text size="xs" c="dimmed" mt={4}>Gross Income minus Tithing</Text>
                      </Paper>

                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="xs" c="dimmed" fw={700}>TOTAL EXPENSES</Text>
                        <Text size="xl" fw={800} c="orange.4" mt="xs">
                          ${incomeStats.livingSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text size="xs" c={incomeStats.netIncome > 0 && livingRatio <= 100 ? 'green.4' : 'red.4'} mt={4} fw={700}>
                          Ratio: {livingRatio.toFixed(1)}% of Net
                        </Text>
                      </Paper>

                      <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                        <Text size="xs" c="dimmed" fw={700}>NET CASHFLOW / SURPLUS</Text>
                        <Text size="xl" fw={800} c={incomeStats.netSavings >= 0 ? 'green.4' : 'red.4'} mt="xs">
                          ${incomeStats.netSavings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text size="xs" c={incomeStats.netSavings >= 0 ? 'green.4' : 'red.4'} mt={4} fw={700}>
                          Savings Rate: {incomeStats.savingsRate.toFixed(1)}%
                        </Text>
                      </Paper>
                    </SimpleGrid>

                    <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                      <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                        <div>
                          <Title order={4}>Monthly Savings vs. Spending</Title>
                          <Text size="xs" c="dimmed">Stacked breakdown of each month&apos;s Net Income ({netPct}%): savings (green) + spending (red)</Text>
                        </div>
                      </Group>
                      <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}>
                            <XAxis dataKey="label" stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                            <YAxis stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                            <Tooltip content={<CustomTithingTooltip />} />
                            <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
                            <Bar isAnimationActive={false} dataKey="SavedPositive" stackId="cashflow" fill="#22C55E" name="Savings" radius={[0, 0, 0, 0]} />
                            <Bar isAnimationActive={false} dataKey="TotalSpending" stackId="cashflow" fill="#EF4444" name="Spending" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </Paper>

                    <Grid>
                      <Grid.Col span={{ base: 12, md: 6 }}>
                        <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                          <Group align="center" gap="xs" mb="xs">
                            <IconCalculator size="1.2rem" color={ACCENT_COLOR} />
                            <Title order={4}>Interactive Tithing &amp; Income Planner</Title>
                          </Group>
                          <Text size="xs" c="dimmed" mb="md">
                            Estimate budgets or back-calculate gross and take-home income based on {pct}% tithing payments.
                          </Text>
                          <Stack gap="md">
                            <NumberInput
                              label="Gross Income ($)"
                              placeholder="Enter gross income, e.g. 5000"
                              value={plannerGrossIncome}
                              onChange={(val) => {
                                setPlannerGrossIncome(val);
                                if (val !== '' && val !== null) {
                                  setPlannerTithing(parseFloat((Number(val) * (pct / 100)).toFixed(2)));
                                } else {
                                  setPlannerTithing('');
                                }
                              }}
                              prefix="$"
                              thousandSeparator
                            />
                            <NumberInput
                              label={`Tithing Amount ($) (${pct}% of Gross)`}
                              placeholder="Enter tithing paid, e.g. 500"
                              value={plannerTithing}
                              onChange={(val) => {
                                setPlannerTithing(val);
                                if (val !== '' && val !== null) {
                                  setPlannerGrossIncome(parseFloat((Number(val) * grossMult).toFixed(2)));
                                } else {
                                  setPlannerGrossIncome('');
                                }
                              }}
                              prefix="$"
                              thousandSeparator
                            />

                            {plannerGrossNum > 0 && (
                              <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                                <Grid>
                                  <Grid.Col span={6}>
                                    <Text size="xs" c="dimmed">Gross Income</Text>
                                    <Text size="sm" fw={700}>${plannerGrossNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                  </Grid.Col>
                                  <Grid.Col span={6}>
                                    <Text size="xs" c="dimmed">Required Tithing ({pct}%)</Text>
                                    <Text size="sm" fw={700} c="#6366F1">${(plannerGrossNum * (pct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                  </Grid.Col>
                                  <Grid.Col span={6}>
                                    <Text size="xs" c="dimmed">Net Income ({netPct}%)</Text>
                                    <Text size="sm" fw={700} c="blue.4">${(plannerGrossNum * (netPct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                  </Grid.Col>
                                  <Grid.Col span={6}>
                                    <Text size="xs" c="dimmed">Suggested Max Spending</Text>
                                    <Text size="sm" fw={700} c="orange.4">${(plannerGrossNum * (netPct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                  </Grid.Col>
                                </Grid>
                              </Paper>
                            )}
                          </Stack>
                        </Paper>
                      </Grid.Col>

                      <Grid.Col span={{ base: 12, md: 6 }}>
                        <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                          <Title order={4} mb="md">Tithing &amp; Income Inference Guide</Title>
                          <Stack gap="sm">
                            <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                              <strong style={{ color: 'var(--app-text)' }}>1. The {pct}% Principle:</strong> BudgetStar infers your total Gross Income by multiplying logged <strong>Tithing</strong> transactions by {Number.isInteger(grossMult) ? grossMult : grossMult.toFixed(2)}.
                            </Text>
                            <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                              <strong style={{ color: 'var(--app-text)' }}>2. Net Take-Home ({netPct}%):</strong> Net Income is calculated as Gross Income minus Tithing Paid, showing how much remains for expenses and savings.
                            </Text>
                            <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                              <strong style={{ color: 'var(--app-text)' }}>3. Clean Spending Ratios:</strong> Total Expenses and your 3-month variable pacing baseline automatically exclude Tithing payments so donations are never counted as expenses.
                            </Text>
                          </Stack>
                        </Paper>
                      </Grid.Col>
                    </Grid>
                  </Stack>
                );
              })() : (isBusinessMode || settings.incomeTrackingMode !== 'none') ? (
              <Stack gap="lg">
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
                  <Text size="xs" c="dimmed" fw={700}>{isBusinessMode ? 'TOTAL OPERATING & COGS' : 'TOTAL EXPENSES'}</Text>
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
                    {incomeStats.netSavings < 0 ? '-' : ''}${Math.abs(incomeStats.netSavings).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

              <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', marginTop: 0 }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                  <div>
                    <Title order={4}>Monthly Savings vs. Spending</Title>
                    <Text size="xs" c="dimmed">Stacked breakdown of each month&apos;s income: savings (green) + spending (red)</Text>
                  </div>
                </Group>
                <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}>
                      <XAxis dataKey="label" stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                      <YAxis stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                      <Tooltip content={<CustomMonthlyTooltip />} />
                      <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
                      <Bar isAnimationActive={false} dataKey="SavedPositive" stackId="cashflow" fill="#22C55E" name="Savings" radius={[0, 0, 0, 0]} />
                      <Bar isAnimationActive={false} dataKey="TotalSpending" stackId="cashflow" fill="#EF4444" name="Spending" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
              </Stack>
              ) : null}

              {/* Personal Mode Income Breakdown */}
              {!isBusinessMode && settings.incomeTrackingMode !== 'none' && renderIncomeBreakdownCard()}

              {/* Optional Giving / Tithing Planner (superseded by unified Income & Tithing view) */}
              {false && (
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
                              <Table.Td>{formatDisplayDate(t.date)}</Table.Td>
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

          {/* VIEW: INCOME & TITHING */}
          {view === 'income-tithing' && !isBetaActive && !isBusinessMode && settings.tithingEnabled && (() => {
            const pct = incomeStats.tithingPct || 10;
            const grossMult = 100 / pct;
            const netPct = 100 - pct;
            const livingRatio = incomeStats.netIncome > 0 ? (incomeStats.livingSpent / incomeStats.netIncome) * 100 : 0;
            const plannerGrossNum = parseFloat(plannerGrossIncome) || 0;
            const CustomTithingTooltip = ({ active, payload, label }) => {
              if (!active || !payload || !payload.length) return null;
              const d = payload[0]?.payload || {};
              return (
                <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" fw={700} mb={4}>{d.label || label}</Text>
                  <Text size="xs" c="green.4">Net Income: ${(d.NetIncome || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                  <Text size="xs" c="indigo.4">Tithing Paid: ${(d.Tithing || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                  <Text size="xs" c="orange.4">Living Spend: ${(d.LivingSpend || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                  <Text size="xs" c="red.4">Total Spending: ${(d.TotalSpending || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                  <Text size="xs" c={(d.Savings || 0) >= 0 ? 'teal.4' : 'red.4'} fw={700}>
                    Net Savings: ${(d.Savings || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                </Paper>
              );
            };
            return (
              <Stack gap="lg">
                {incomeStats.tithingPaid === 0 && (
                  <Alert color="orange" variant="light" icon={<IconAlertTriangle size="1.1rem" />} title={`No Tithing Payments Found in Selected Period (${period})`}>
                    <Text size="xs">
                      Gross and net income are inferred from transactions categorized as <strong>Tithing</strong> (or <strong>Giving</strong>) at {pct}% of gross income. Log a Tithing transaction or switch your date range to <strong>This Year</strong> or <strong>All Time</strong>.
                    </Text>
                  </Alert>
                )}

                <SimpleGrid cols={{ base: 1, sm: 2, md: 5 }} spacing="md">
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>CALCULATED GROSS INCOME</Text>
                    <Text size="xl" fw={800} c="teal.4" mt="xs">
                      ${incomeStats.grossIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>Tithing paid × {Number.isInteger(grossMult) ? grossMult : grossMult.toFixed(2)}</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>TITHING PAID ({pct}%)</Text>
                    <Text size="xl" fw={800} c="#6366F1" mt="xs">
                      ${incomeStats.tithingPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>Sum of &apos;Tithing&apos; category</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>NET INCOME ({netPct}%)</Text>
                    <Text size="xl" fw={800} c="blue.4" mt="xs">
                      ${incomeStats.netIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>Gross Income minus Tithing</Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>LIVING SPENDING</Text>
                    <Text size="xl" fw={800} c="orange.4" mt="xs">
                      ${incomeStats.livingSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c={incomeStats.netIncome > 0 && livingRatio <= 100 ? 'green.4' : 'red.4'} mt={4} fw={700}>
                      Ratio: {livingRatio.toFixed(1)}% of Net
                    </Text>
                  </Paper>

                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Text size="xs" c="dimmed" fw={700}>NET SAVINGS / REMAINING</Text>
                    <Text size="xl" fw={800} c={incomeStats.netSavings >= 0 ? 'green.4' : 'red.4'} mt="xs">
                      ${incomeStats.netSavings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                    <Text size="xs" c={incomeStats.netSavings >= 0 ? 'green.4' : 'red.4'} mt={4} fw={700}>
                      Savings Rate: {incomeStats.savingsRate.toFixed(1)}%
                    </Text>
                  </Paper>
                </SimpleGrid>

                <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                    <div>
                      <Title order={4}>Monthly Savings vs. Spending</Title>
                      <Text size="xs" c="dimmed">Stacked breakdown of each month&apos;s Net Income ({netPct}%): savings (green) + spending (red)</Text>
                    </div>
                  </Group>
                  <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}>
                        <XAxis dataKey="label" stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                        <YAxis stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                        <Tooltip content={<CustomTithingTooltip />} />
                        <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
                        <Bar isAnimationActive={false} dataKey="SavedPositive" stackId="cashflow" fill="#22C55E" name="Savings" radius={[0, 0, 0, 0]} />
                        <Bar isAnimationActive={false} dataKey="TotalSpending" stackId="cashflow" fill="#EF4444" name="Spending" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </Paper>

                <Grid>
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Group align="center" gap="xs" mb="xs">
                        <IconCalculator size="1.2rem" color={ACCENT_COLOR} />
                        <Title order={4}>Interactive Tithing &amp; Income Planner</Title>
                      </Group>
                      <Text size="xs" c="dimmed" mb="md">
                        Estimate budgets or back-calculate gross and take-home income based on {pct}% tithing payments.
                      </Text>
                      <Stack gap="md">
                        <NumberInput
                          label="Gross Income ($)"
                          placeholder="Enter gross income, e.g. 5000"
                          value={plannerGrossIncome}
                          onChange={(val) => {
                            setPlannerGrossIncome(val);
                            if (val !== '' && val !== null) {
                              setPlannerTithing(parseFloat((Number(val) * (pct / 100)).toFixed(2)));
                            } else {
                              setPlannerTithing('');
                            }
                          }}
                          prefix="$"
                          thousandSeparator
                        />
                        <NumberInput
                          label={`Tithing Amount ($) (${pct}% of Gross)`}
                          placeholder="Enter tithing paid, e.g. 500"
                          value={plannerTithing}
                          onChange={(val) => {
                            setPlannerTithing(val);
                            if (val !== '' && val !== null) {
                              setPlannerGrossIncome(parseFloat((Number(val) * grossMult).toFixed(2)));
                            } else {
                              setPlannerGrossIncome('');
                            }
                          }}
                          prefix="$"
                          thousandSeparator
                        />

                        {plannerGrossNum > 0 && (
                          <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                            <Grid>
                              <Grid.Col span={6}>
                                <Text size="xs" c="dimmed">Gross Income</Text>
                                <Text size="sm" fw={700}>${plannerGrossNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                              </Grid.Col>
                              <Grid.Col span={6}>
                                <Text size="xs" c="dimmed">Required Tithing ({pct}%)</Text>
                                <Text size="sm" fw={700} c="#6366F1">${(plannerGrossNum * (pct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                              </Grid.Col>
                              <Grid.Col span={6}>
                                <Text size="xs" c="dimmed">Net Income ({netPct}%)</Text>
                                <Text size="sm" fw={700} c="blue.4">${(plannerGrossNum * (netPct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                              </Grid.Col>
                              <Grid.Col span={6}>
                                <Text size="xs" c="dimmed">Suggested Max Spending</Text>
                                <Text size="sm" fw={700} c="orange.4">${(plannerGrossNum * (netPct / 100)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                              </Grid.Col>
                            </Grid>
                          </Paper>
                        )}
                      </Stack>
                    </Paper>
                  </Grid.Col>

                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)', height: '100%' }}>
                      <Title order={4} mb="md">Tithing &amp; Income Inference Guide</Title>
                      <Stack gap="sm">
                        <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                          <strong style={{ color: 'var(--app-text)' }}>1. The {pct}% Principle:</strong> BudgetStar infers your total Gross Income by multiplying logged <strong>Tithing</strong> transactions by {Number.isInteger(grossMult) ? grossMult : grossMult.toFixed(2)}.
                        </Text>
                        <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                          <strong style={{ color: 'var(--app-text)' }}>2. Net Take-Home ({netPct}%):</strong> Net Income is calculated as Gross Income minus Tithing Paid, showing how much remains for living expenses and savings.
                        </Text>
                        <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
                          <strong style={{ color: 'var(--app-text)' }}>3. Clean Living Ratios:</strong> Living Spending and your 3-month variable pacing baseline automatically exclude Tithing payments so lump-sum donations never distort daily spending targets.
                        </Text>
                      </Stack>
                    </Paper>
                  </Grid.Col>
                </Grid>
              </Stack>
            );
          })()}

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
                      placeholder={isBusinessMode ? "Search description, tag, vendor, customer, invoice, SKU..." : "Search description, category, tag, user, notes..."}
                      leftSection={<IconSearch size="1rem" />}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      style={{ minWidth: 200, flex: 1 }}
                    />
                    {allTags.length > 0 && (
                      <Select
                        size="xs"
                        leftSection={<IconTag size="0.85rem" />}
                        value={selectedTag}
                        onChange={val => setSelectedTag(val || 'all')}
                        data={[
                          { label: 'All Tags', value: 'all' },
                          ...allTags.map(tg => ({ label: `#${tg}`, value: tg }))
                        ]}
                        style={{ width: 145 }}
                        styles={{ input: { backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' } }}
                        aria-label="Filter by tag"
                      />
                    )}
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
                      styles={{ input: { backgroundColor: 'var(--app-bg-inset)', border: '1px solid var(--app-border)' } }}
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
                      variant="light"
                      color="cyan"
                      size="sm"
                      leftSection={<IconUpload size="1rem" />}
                      onClick={openPasteCsvModal}
                      title="Paste CSV plain text from ChatGPT/Claude/Gemini and preview before adding"
                    >
                      Paste CSV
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
                      LOG TRANSACTION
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
                      th: { backgroundColor: 'var(--app-bg-surface)', color: 'var(--app-text)', padding: '8px 12px' },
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
                        {showNecessityRatings && <Table.Th style={{ textAlign: 'center' }}>Rating</Table.Th>}
                        <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {sortedTransactions.map(t => {
                        const txType = (t.transaction_type || 'expense').toLowerCase();
                        const linkedProd = t.inventory_item_id ? products.find(p => p.id === Number(t.inventory_item_id)) : null;
                        const isRevenue = isNonExpenseIncome(t);
                        const splitGroup = t.split_group_id ? splitGroupsMap[t.split_group_id] : null;
                        const isPartOfSplit = Boolean(splitGroup && splitGroup.count >= 2);

                        return (
                          <Table.Tr key={t.id}>
                            <Table.Td style={{ whiteSpace: 'nowrap' }}>{formatDisplayDate(t.date)}</Table.Td>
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
                              <Group gap={6} align="center" wrap="wrap">
                                <Text size="sm" fw={600}>{t.description}</Text>
                                {t.tag && (
                                  <Badge
                                    size="xs"
                                    variant="light"
                                    color="grape"
                                    leftSection={<IconTag size="0.65rem" />}
                                    style={{ cursor: 'pointer' }}
                                    title={`Filter log by tag "${t.tag}"`}
                                    onClick={() => setSelectedTag(prev => (prev.toLowerCase() === t.tag.toLowerCase() ? 'all' : t.tag))}
                                  >
                                    {t.tag}
                                  </Badge>
                                )}
                                {isPartOfSplit && (
                                  <Badge
                                    size="xs"
                                    variant="light"
                                    color="violet"
                                    leftSection={<IconArrowsSplit size="0.68rem" />}
                                    style={{ cursor: 'pointer' }}
                                    title={`Part ${splitGroup.indexById[t.id]}/${splitGroup.count} of $${splitGroup.total.toFixed(2)} split receipt — click to edit split`}
                                    onClick={() => handleEditSplitGroup(t.split_group_id)}
                                  >
                                    Split {splitGroup.indexById[t.id]}/{splitGroup.count} · ${splitGroup.total.toFixed(2)}
                                  </Badge>
                                )}
                              </Group>
                              {t.notes && <Text size="xs" c="dimmed">{t.notes}</Text>}
                              {(t.nextcloud_file_path || t.nextcloud_file_url) && (
                                <Group gap={6} mt={3} wrap="wrap">
                                  {nextcloudConfig.configured && t.nextcloud_file_path ? (
                                    <Badge
                                      size="xs"
                                      variant="light"
                                      color="cyan"
                                      leftSection={<IconPaperclip size="0.68rem" />}
                                      style={{ cursor: 'pointer' }}
                                      title={`Preview ${t.nextcloud_file_path}`}
                                      onClick={() => openNextcloudPreview(t.nextcloud_file_path, t.nextcloud_file_url)}
                                    >
                                      View Receipt
                                    </Badge>
                                  ) : t.nextcloud_file_path && !t.nextcloud_file_url ? (
                                    <Badge size="xs" variant="outline" color="gray" leftSection={<IconPaperclip size="0.68rem" />}>
                                      {t.nextcloud_file_path}
                                    </Badge>
                                  ) : null}
                                  {t.nextcloud_file_url && (
                                    <Text
                                      size="xs"
                                      component="a"
                                      href={t.nextcloud_file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      c="cyan.4"
                                      style={{ textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    >
                                      <IconExternalLink size="0.72rem" />
                                      {nextcloudConfig.configured && t.nextcloud_file_path ? 'Nextcloud' : 'Open Receipt File'}
                                    </Text>
                                  )}
                                </Group>
                              )}
                            </Table.Td>
                            {isBusinessMode && (
                              <Table.Td>
                                <Stack gap={2}>
                                  {(t.to_party || t.from_party) && (
                                    <Text size="xs" style={{ color: 'var(--app-text)' }}>
                                      {t.from_party ? `From: ${t.from_party}` : ''}{t.from_party && t.to_party ? ' → ' : ''}{t.to_party ? `To: ${t.to_party}` : ''}
                                    </Text>
                                  )}
                                  {(t.customer || t.invoice_ref) && (
                                    <Text size="xs" c="dimmed">
                                      {t.customer ? `Customer: ${t.customer}` : ''}{t.customer && t.invoice_ref ? ' · ' : ''}{t.invoice_ref ? `Ref: ${t.invoice_ref}` : ''}
                                    </Text>
                                  )}
                                  {linkedProd && (
                                    (linkedProd.item_type || 'inventory') === 'tool' ? (
                                      <Badge size="xs" variant="light" color="teal" leftSection={<IconTool size="0.68rem" />} style={{ width: 'fit-content' }}>
                                        Tool: {linkedProd.name}{(t.inventory_quantity || 1) > 1 ? ` (×${t.inventory_quantity})` : ''}
                                      </Badge>
                                    ) : (
                                      <Badge size="xs" variant="outline" color="cyan" style={{ width: 'fit-content' }}>
                                        {linkedProd.sku ? `[${linkedProd.sku}] ` : ''}{linkedProd.name} ({txType === 'sale' ? '-' : '+'}{t.inventory_quantity || 0})
                                      </Badge>
                                    )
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
                                (!t.department || t.department === 'Auto-Allocated' || t.department === 'Revenue (Auto-Allocated)') ? (
                                  <Badge size="xs" variant="light" color="teal">
                                    Auto-Split (Pools)
                                  </Badge>
                                ) : (
                                  <Badge size="xs" variant="light" color="green">
                                    Direct: {t.department}
                                  </Badge>
                                )
                              ) : txType === 'transfer' ? (
                                <Badge size="xs" variant="light" color="cyan">
                                  Transfer: {t.from_party || '?'} → {t.department || t.to_party || '?'}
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
                            {showNecessityRatings && (
                              <Table.Td style={{ textAlign: 'center', color: '#FACC15', fontWeight: 600 }}>
                                {t.necessity}★
                              </Table.Td>
                            )}
                            <Table.Td style={{ textAlign: 'right' }}>
                              <Group gap={4} justify="flex-end" wrap="nowrap">
                                {isPartOfSplit && (
                                  <ActionIcon
                                    variant="subtle"
                                    color="violet"
                                    size="sm"
                                    title="Edit full split receipt"
                                    aria-label="Edit full split receipt"
                                    onClick={() => handleEditSplitGroup(t.split_group_id)}
                                  >
                                    <IconArrowsSplit size="0.95rem" />
                                  </ActionIcon>
                                )}
                                <ActionIcon 
                                  variant="subtle" 
                                  color="blue" 
                                  size="sm"
                                  title="Edit transaction"
                                  onClick={() => {
                                    setIsSplitMode(false);
                                    setEditingSplitGroupId(null);
                                    setQuickProductOpen(false);
                                    setQuickToolOpen(false);
                                    setEditingId(t.id);
                                    setForm({
                                      date: parseLocalDate(t.date) || new Date(),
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
                                      department: isRevenue ? (t.department || 'Auto-Allocated') : (t.department || ''),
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
                          <Table.Td colSpan={isBusinessMode ? 10 : (showNecessityRatings ? 8 : 7)} style={{ textAlign: 'center', color: '#777', padding: '24px' }}>
                            No transactions found matching search or active filters.
                          </Table.Td>
                        </Table.Tr>
                      )}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>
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
                          setGoalForm({ categories: [allCategories[0] || (isBusinessMode ? '' : 'Groceries')].filter(Boolean), amount: 100, period: 'month', user: selectedUser !== 'All' ? selectedUser : 'Shared', next_amount: '', effective_month: '' });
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
                          {settings.multiUserEnabled && (
                            <Badge size="xs" variant="outline" color={getUserColor(g.user)}>{g.user || 'Shared'}</Badge>
                          )}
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
                    {isBusinessMode ? (
                      <CreatableDropdown
                        label="Category"
                        placeholder="Type or + to add"
                        addPlaceholder="e.g. Software, Rent, Hosting"
                        value={recurringForm.category || ''}
                        options={allCategories}
                        onChange={val => setRecurringForm({...recurringForm, category: val || ''})}
                        onAddOption={val => handleAddSettingOption('businessCategories', val)}
                      />
                    ) : (
                      <CreatableDropdown
                        label="Category"
                        placeholder="Select or + add"
                        addPlaceholder="e.g. Subscription, Utilities"
                        value={recurringForm.category || ''}
                        options={allCategories}
                        clearable={false}
                        onChange={val => setRecurringForm({...recurringForm, category: val || 'Subscription'})}
                        onAddOption={val => handleAddSettingOption('customCategories', val)}
                      />
                    )}
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <CreatableDropdown
                      label="Payment Method"
                      placeholder="Select or + add method"
                      addPlaceholder={isBusinessMode ? 'e.g. Business Checking, Stripe' : 'e.g. Credit Card, Debit'}
                      value={recurringForm.method || ''}
                      options={allMethods}
                      onChange={val => setRecurringForm({...recurringForm, method: val || ''})}
                      onAddOption={val => handleAddSettingOption(isBusinessMode ? 'businessPaymentMethods' : 'paymentMethods', val)}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <Select
                      label="Frequency"
                      data={[
                        { value: 'month', label: 'Monthly' },
                        { value: 'week', label: 'Weekly' },
                        { value: 'year', label: 'Yearly' }
                      ]}
                      value={recurringForm.period || 'month'}
                      onChange={val => {
                        const nextPeriod = val || 'month';
                        let nextDay = recurringForm.day || '';
                        const isWeekday = WEEKDAY_TOKENS.some(w => w.names.includes(nextDay.trim().toLowerCase()));
                        if (nextPeriod === 'week' && !isWeekday) {
                          nextDay = 'Monday';
                        } else if (nextPeriod === 'month' && (!nextDay || isWeekday)) {
                          nextDay = '1st';
                        } else if (nextPeriod === 'year' && (!nextDay || isWeekday)) {
                          nextDay = dayjs().format('MMM D');
                        }
                        setRecurringForm({ ...recurringForm, period: nextPeriod, day: nextDay });
                      }}
                      allowDeselect={false}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 6, md: 3 }}>
                    <Autocomplete
                      label={recurringForm.period === 'week' ? 'Day of Week' : (recurringForm.period === 'year' ? 'Annual Date' : 'Billing Day')}
                      placeholder={recurringForm.period === 'week' ? 'e.g. Friday, Monday' : (recurringForm.period === 'year' ? 'e.g. Nov 15, Jan 1' : 'e.g. 1st, 15th, Last Day')}
                      data={
                        recurringForm.period === 'week'
                          ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
                          : recurringForm.period === 'year'
                            ? [dayjs().format('MMM D'), 'Jan 1', 'Apr 15', 'Jul 1', 'Oct 1']
                            : ['1st', '5th', '10th', '15th', '20th', '28th', 'Last Day']
                      }
                      value={recurringForm.day || ''}
                      onChange={val => setRecurringForm({...recurringForm, day: val})}
                    />
                  </Grid.Col>
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <TextInput
                      label="Notes / Rationale"
                      placeholder="Purpose, terms, or cancellation reminders"
                      value={recurringForm.notes || ''}
                      onChange={e => setRecurringForm({...recurringForm, notes: e.target.value})}
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Switch
                      color="teal"
                      checked={recurringForm.auto_log !== false}
                      onChange={e => setRecurringForm({...recurringForm, auto_log: e.currentTarget.checked})}
                      label="Auto-log transaction on billing day"
                      description="Automatically creates an expense on each matching monthly date, weekly weekday, or yearly renewal date."
                    />
                  </Grid.Col>
                  <Grid.Col span={12}>
                    <Group justify="flex-end">
                      {editingRecurring && (
                        <Button variant="default" onClick={() => {
                          setEditingRecurring(null);
                          setRecurringForm({ name: '', category: isBusinessMode ? 'Operations' : 'Subscription', amount: 10, period: 'month', notes: '', day: '1st', method: allMethods[0] || 'Cash', auto_log: true });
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
                  Est. ${scopedRecurrings.reduce((acc, r) => {
                    const amt = Number(r.amount || 0);
                    if (r.period === 'week') return acc + (amt * 52) / 12;
                    if (r.period === 'year') return acc + amt / 12;
                    return acc + amt;
                  }, 0).toFixed(2)}/month
                </Badge>
              </Group>

              <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="md">
                {scopedRecurrings.map(r => {
                  const nextRun = r.auto_log !== false ? getNextRecurringDateStr(r) : null;
                  const sched = parseRecurringSchedule(r.day, r.period, r.auto_log_start);
                  const periodSuffix = r.period === 'week' ? '/wk' : (r.period === 'year' ? '/yr' : '/mo');
                  return (
                  <Paper key={r.id} p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="flex-start" mb="xs">
                      <div>
                        <Text fw={700} size="sm">{r.name}</Text>
                        <Group gap={6} mt={4} wrap="wrap">
                          <Badge size="xs" variant="outline" color={getCategoryColor(r.category)}>
                            {r.category}
                          </Badge>
                          <Badge size="xs" variant="light" color="indigo">
                            {r.period === 'week' ? 'Weekly' : (r.period === 'year' ? 'Yearly' : 'Monthly')}
                          </Badge>
                          {r.method && (
                            <Badge size="xs" variant="light" color="gray">
                              {r.method}
                            </Badge>
                          )}
                          {r.auto_log !== false && sched && (
                            <Badge size="xs" variant="light" color="teal">
                              AUTO-LOG
                            </Badge>
                          )}
                        </Group>
                      </div>
                      <Text fw={800} size="md" c="teal.4">${Number(r.amount || 0).toFixed(2)}{periodSuffix}</Text>
                    </Group>
                    {r.day && (
                      <Text size="xs" c="dimmed">
                        Schedule: {sched ? sched.label : r.day}{nextRun ? ` · Next: ${formatDisplayDate(nextRun)}` : ''}
                      </Text>
                    )}
                    {r.last_logged_date && (
                      <Text size="xs" c="dimmed">
                        Last auto-logged: {formatDisplayDate(r.last_logged_date)}
                      </Text>
                    )}
                    {r.notes && <Text size="xs" c="dimmed" mt={4}>{r.notes}</Text>}
                    <Divider my="sm" color="var(--app-border-subtle)" />
                    <Group justify="space-between" gap="xs">
                      <Button
                        size="compact-xs"
                        variant="light"
                        color="teal"
                        leftSection={<IconPlus size="0.8rem" />}
                        onClick={() => handleLogRecurringNow(r)}
                      >
                        LOG NOW
                      </Button>
                      <Group gap="xs">
                        <ActionIcon variant="subtle" color="blue" size="sm" onClick={() => {
                          setEditingRecurring(r);
                          setRecurringForm({
                            name: r.name,
                            amount: r.amount,
                            category: r.category,
                            period: r.period || 'month',
                            notes: r.notes || '',
                            day: r.day || '',
                            method: r.method || allMethods[0] || 'Cash',
                            auto_log: r.auto_log !== false
                          });
                        }}>
                          <IconPencil size="1rem" />
                        </ActionIcon>
                        <ActionIcon variant="subtle" color="red" size="sm" onClick={() => handleDeleteRecurring(r.id)}>
                          <IconTrash size="1rem" />
                        </ActionIcon>
                      </Group>
                    </Group>
                  </Paper>
                  );
                })}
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
                      onChange={val => setAssetForm({...assetForm, purchase_date: parseLocalDate(val)})}
                      dateParser={parseLocalDate}
                      valueFormat="MMM Do YYYY"
                      preserveTime={false}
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
                        {settings.multiUserEnabled && (
                          <Badge size="xs" variant="outline" color={getUserColor(a.user)} mt={4}>
                            {a.user || 'User 1'}
                          </Badge>
                        )}
                      </div>
                      <Text fw={800} size="md" c="teal.4">${a.estimated_value.toFixed(2)}</Text>
                    </Group>
                    <Text size="xs" c="dimmed">Purchase Cost: ${a.purchase_price.toFixed(2)} ({formatDisplayDate(a.purchase_date)})</Text>
                    {a.description && <Text size="xs" c="dimmed" mt={4}>{a.description}</Text>}
                    <Divider my="sm" color="var(--app-border-subtle)" />
                    <Group justify="flex-end" gap="xs">
                      <ActionIcon variant="subtle" color="blue" size="sm" onClick={() => {
                        setEditingAsset(a);
                        setAssetForm({
                          name: a.name,
                          purchase_date: parseLocalDate(a.purchase_date) || new Date(),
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
          {!isBusinessMode && view === 'savings' && (() => {
            const totalSavingsBalance = (savings || []).reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
            const netSav = incomeStats.netSavings || 0;
            return (
            <Stack gap="xl">
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>RECORDED SAVINGS BALANCES</Text>
                  <Text size="xl" fw={800} c="teal.4" mt="xs">
                    ${totalSavingsBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>{savings.length} checkpoint{savings.length === 1 ? '' : 's'} logged</Text>
                </Paper>

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>PERIOD NET SAVINGS / SURPLUS</Text>
                  <Text size="xl" fw={800} c={netSav >= 0 ? 'green.4' : 'red.4'} mt="xs">
                    {netSav < 0 ? '-' : ''}${Math.abs(netSav).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    {settings.incomeTrackingMode === 'none' ? 'Expenses-only mode active' : 'Income minus spending for selected period'}
                  </Text>
                </Paper>

                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Text size="xs" c="dimmed" fw={700}>SAVINGS RATE</Text>
                  <Text size="xl" fw={800} c={settings.incomeTrackingMode === 'none' ? 'dimmed' : (incomeStats.savingsRate >= 20 ? 'green.4' : 'teal.4')} mt="xs">
                    {settings.incomeTrackingMode === 'none' ? '—' : `${incomeStats.savingsRate.toFixed(1)}%`}
                  </Text>
                  <Text size="xs" c="dimmed" mt={4}>
                    {settings.incomeTrackingMode === 'none' ? 'Enable income tracking to calculate' : 'Percent of income saved'}
                  </Text>
                </Paper>
              </SimpleGrid>

              <Paper p={{ base: 'sm', sm: 'md' }} withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
                  <div>
                    <Title order={4}>Monthly Savings vs. Spending</Title>
                    <Text size="xs" c="dimmed">Stacked monthly breakdown: money saved (green) on bottom with spending (red) on top</Text>
                  </div>
                </Group>
                {monthlyIncomeSpendingData.length === 0 ? (
                  <Text size="sm" c="dimmed" ta="center" py="lg">No monthly transactions in the selected period.</Text>
                ) : (
                  <Box style={{ height: isMobileViewport ? 250 : 320, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyIncomeSpendingData} margin={{ top: 10, right: isMobileViewport ? 8 : 20, left: isMobileViewport ? -12 : 10, bottom: 5 }}>
                        <XAxis dataKey="label" stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                        <YAxis stroke="var(--app-text-dimmed)" fontSize={isMobileViewport ? 11 : 12} />
                        <ReferenceLine y={0} stroke="var(--app-border-strong)" />
                        <Tooltip content={<CustomMonthlyTooltip />} />
                        <Legend wrapperStyle={{ fontSize: isMobileViewport ? 11 : 12 }} />
                        <Bar isAnimationActive={false} dataKey="SavedPositive" stackId="cashflow" fill="#22C55E" name="Savings" radius={[0, 0, 0, 0]} />
                        <Bar isAnimationActive={false} dataKey="TotalSpending" stackId="cashflow" fill="#EF4444" name="Spending" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>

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
                      onChange={val => setSavingForm({...savingForm, date: parseLocalDate(val)})}
                      dateParser={parseLocalDate}
                      valueFormat="MMM Do YYYY"
                      preserveTime={false}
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
                        <Table.Td>{formatDisplayDate(s.date)}</Table.Td>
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
            );
          })()}

          {/* VIEW: SETTINGS */}
          {view === 'settings' && (() => {
            const allSettingsKeys = [
              'display',
              'features-income',
              'ledger-config',
              'data-backups',
              'ai-beta',
            ];
            const allExpanded = allSettingsKeys.every(k => openSettingsSections.includes(k));
            return (
            <Stack gap="md">
              <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                <div>
                  <Title order={3} style={{ color: ACCENT_COLOR, letterSpacing: '-0.5px' }}>Settings</Title>
                  <Text size="xs" c="dimmed">
                    Display, features &amp; income, categories, backups, AI prompts, and MCP keys. Guides live in About &amp; Changelog.
                  </Text>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  color="gray"
                  leftSection={allExpanded ? <IconChevronUp size="0.85rem" /> : <IconChevronDown size="0.85rem" />}
                  onClick={() => setOpenSettingsSections(allExpanded ? [] : allSettingsKeys)}
                >
                  {allExpanded ? 'Collapse all' : 'Expand all'}
                </Button>
              </Group>

              <Accordion
                multiple
                variant="separated"
                radius="md"
                value={openSettingsSections}
                onChange={setOpenSettingsSections}
                styles={{
                  item: {
                    backgroundColor: 'var(--app-bg-surface)',
                    border: '1px solid var(--app-border)',
                  },
                  control: {
                    padding: '12px 16px',
                  },
                  content: {
                    padding: '4px 16px 16px 16px',
                  },
                }}
              >
                <Accordion.Item value="display">
                  <Accordion.Control
                    icon={
                      <ThemeIcon variant="light" color="teal" size="md">
                        <IconPalette size="1.1rem" />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between" align="center" wrap="wrap" pr="xs">
                      <div>
                        <Text size="sm" fw={700}>Display &amp; Navigation</Text>
                        <Text size="xs" c="dimmed">
                          Light/Dark theme, accent color, and sidebar tab order
                        </Text>
                      </div>
                      <Badge size="xs" variant="light" color="gray" style={{ textTransform: 'capitalize' }}>
                        {settings.theme} · {settings.accentColor}
                      </Badge>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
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
                  SURFACE THEME
                </Text>
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" mb="md">
                  {THEME_OPTIONS.map((themeOpt) => {
                    const isSelected = activeThemeMode === themeOpt.id;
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
                            <Badge size="xs" color={normalizeAccentId(settings.accentColor)} variant="filled">
                              Active
                            </Badge>
                          ) : (
                            <Badge size="xs" variant="outline" style={{ color: themeOpt.text, borderColor: themeOpt.border }}>
                              {themeOpt.tag}
                            </Badge>
                          )}
                        </Group>
                        <Text size="xs" style={{ color: themeOpt.dimmed, lineHeight: 1.4 }}>
                          {themeOpt.desc}
                        </Text>
                        <Group gap={4} mt="xs">
                          <Box style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: themeOpt.canvas }} />
                          <Box style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: themeOpt.surface, border: `1px solid ${themeOpt.border}` }} />
                          <Box style={{ width: 14, height: 6, borderRadius: 2, backgroundColor: isSelected ? activeAccent : '#7AA2C4' }} />
                        </Group>
                      </Paper>
                    );
                  })}
                </SimpleGrid>

                {/* Accent Color Swatches */}
                <Divider my="sm" color="var(--app-border-subtle)" />
                <Text size="xs" fw={700} c="dimmed" mb="xs" style={{ letterSpacing: '0.5px' }}>
                  ACCENT COLOR
                </Text>
                <Group gap="sm" wrap="wrap" mb="xs">
                  {ACCENT_OPTIONS.map((accent) => {
                    const currentAccentId = normalizeAccentId(settings.accentColor);
                    const isSelected = currentAccentId === accent.id;
                    const swatchHex = activeThemeMode === 'light' ? accent.lightColor : accent.color;
                    return (
                      <MantineTooltip key={accent.id} label={accent.name} withArrow position="top">
                        <Box
                          className="budgetstar-accent-swatch"
                          onClick={() => handleAccentChange(accent.id)}
                          style={{
                            backgroundColor: swatchHex,
                            border: '1px solid var(--app-border-strong)',
                            boxShadow: isSelected ? `0 0 0 3px var(--app-bg-surface), 0 0 0 5px ${swatchHex}` : 'none',
                            transform: isSelected ? 'scale(1.08)' : 'scale(1)'
                          }}
                        >
                          {isSelected && <IconCheck size="1rem" color={accent.id === 'mono' && activeThemeMode !== 'light' ? '#141413' : '#FFFFFF'} stroke={3} />}
                        </Box>
                      </MantineTooltip>
                    );
                  })}
                </Group>
              </Paper>

              {/* Sidebar Tab Ordering & Visibility */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="xs" wrap="wrap">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color={normalizeAccentId(settings.accentColor)} size="sm">
                      <IconArrowsExchange size="1rem" />
                    </ThemeIcon>
                    <div>
                      <Title order={4}>Sidebar Tab Order &amp; Visibility</Title>
                      <Text size="xs" c="dimmed">
                        Drag rows or use the arrows to arrange tabs, or click the eye icon to hide tabs you don&apos;t need.
                      </Text>
                    </div>
                  </Group>
                  <Button
                    size="xs"
                    variant="outline"
                    color="gray"
                    onClick={() => updateAndSyncSettings({ ...settings, tabOrder: DEFAULT_TAB_ORDER, hiddenTabs: [] })}
                  >
                    Reset order
                  </Button>
                </Group>
                <Stack gap={6} mt="sm">
                  {orderedConfigurableItems.map((item, idx) => {
                    const isHidden = hiddenTabsSet.has(item.id);
                    const isLocked = LOCKED_VISIBLE_TABS.has(item.id);
                    return (
                    <Group
                      key={item.id}
                      justify="space-between"
                      align="center"
                      px="sm"
                      py={6}
                      draggable
                      onDragStart={(e) => {
                        setDraggedTabId(item.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedTabId && draggedTabId !== item.id) {
                          reorderTabs(draggedTabId, item.id);
                        }
                        setDraggedTabId(null);
                      }}
                      onDragEnd={() => setDraggedTabId(null)}
                      style={{
                        borderRadius: 8,
                        backgroundColor: 'var(--app-bg-inset)',
                        border: draggedTabId === item.id ? '1px dashed var(--app-accent)' : '1px solid var(--app-border)',
                        opacity: draggedTabId === item.id ? 0.55 : (isHidden ? 0.58 : 1),
                        cursor: 'grab'
                      }}
                    >
                      <Group gap="sm">
                        <Box style={{ color: 'var(--app-text-dimmed)', display: 'flex', alignItems: 'center' }}>
                          {item.icon}
                        </Box>
                        <Text
                          size="sm"
                          fw={600}
                          style={isHidden ? { textDecoration: 'line-through', color: 'var(--app-text-dimmed)' } : undefined}
                        >
                          {item.label}
                        </Text>
                        {isHidden && (
                          <Badge size="xs" variant="light" color="gray">Hidden</Badge>
                        )}
                      </Group>
                      <Group gap={4} wrap="nowrap">
                        <ActionIcon
                          size="sm"
                          variant={isHidden ? 'light' : 'subtle'}
                          color={isHidden ? 'orange' : 'gray'}
                          disabled={isLocked}
                          onClick={() => toggleHideTab(item.id)}
                          title={isLocked ? 'Required tab (cannot be hidden)' : (isHidden ? `Show ${item.label} in sidebar` : `Hide ${item.label} from sidebar`)}
                          aria-label={isHidden ? `Show ${item.label}` : `Hide ${item.label}`}
                        >
                          {isHidden ? <IconEyeOff size="0.95rem" /> : <IconEye size="0.95rem" />}
                        </ActionIcon>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="gray"
                          disabled={idx === 0}
                          onClick={() => moveVisibleTab(idx, -1, orderedConfigurableItems)}
                          title="Move up"
                          aria-label={`Move ${item.label} up`}
                        >
                          <IconChevronUp size="0.95rem" />
                        </ActionIcon>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="gray"
                          disabled={idx === orderedConfigurableItems.length - 1}
                          onClick={() => moveVisibleTab(idx, 1, orderedConfigurableItems)}
                          title="Move down"
                          aria-label={`Move ${item.label} down`}
                        >
                          <IconChevronDown size="0.95rem" />
                        </ActionIcon>
                      </Group>
                    </Group>
                    );
                  })}
                </Stack>
              </Paper>

              {/* Customizable Dashboard Layout & Widgets */}
              {(() => {
                const cardKey = isBusinessMode ? 'businessDashboardCards' : 'personalDashboardCards';
                const cardOptions = isBusinessMode ? ALL_BUSINESS_DASHBOARD_CARD_OPTIONS : ALL_PERSONAL_DASHBOARD_CARD_OPTIONS;
                const defaultCards = isBusinessMode ? DEFAULT_BUSINESS_DASHBOARD_CARDS : DEFAULT_PERSONAL_DASHBOARD_CARDS;
                const activeCards = Array.isArray(settings[cardKey]) ? settings[cardKey] : defaultCards;
                const dashSections = { ...DEFAULT_DASHBOARD_SECTIONS, ...(settings.dashboardSections || {}) };

                const toggleDashboardCard = (cardId) => {
                  const next = activeCards.includes(cardId)
                    ? activeCards.filter(id => id !== cardId)
                    : [...activeCards, cardId];
                  updateAndSyncSettings({ ...settings, [cardKey]: next });
                };

                const moveDashboardCard = (cardId, dir) => {
                  const idx = activeCards.indexOf(cardId);
                  if (idx < 0) return;
                  const target = idx + dir;
                  if (target < 0 || target >= activeCards.length) return;
                  const next = [...activeCards];
                  const [moved] = next.splice(idx, 1);
                  next.splice(target, 0, moved);
                  updateAndSyncSettings({ ...settings, [cardKey]: next });
                };

                const toggleDashboardSection = (secKey, val) => {
                  updateAndSyncSettings({
                    ...settings,
                    dashboardSections: { ...dashSections, [secKey]: val }
                  });
                };

                const orderedOptions = [
                  ...activeCards.map(id => cardOptions.find(o => o.id === id)).filter(Boolean),
                  ...cardOptions.filter(o => !activeCards.includes(o.id))
                ];

                return (
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <ThemeIcon variant="light" color="cyan" size="md">
                          <IconDashboard size="1.1rem" />
                        </ThemeIcon>
                        <div>
                          <Group gap="xs" align="center">
                            <Title order={4}>Dashboard Layout &amp; Widgets</Title>
                            <Badge size="xs" variant="light" color={isBusinessMode ? 'cyan' : 'teal'}>
                              {isBusinessMode ? 'Business Mode' : 'Personal Mode'}
                            </Badge>
                          </Group>
                          <Text size="xs" c="dimmed">
                            Choose which KPI cards (such as Tools, Inventory Stock, Retail Value, or Profit) and sections appear on your Dashboard, and reorder them.
                          </Text>
                        </div>
                      </Group>
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="gray"
                        onClick={() => updateAndSyncSettings({
                          ...settings,
                          [cardKey]: [...defaultCards],
                          dashboardSections: { ...DEFAULT_DASHBOARD_SECTIONS }
                        })}
                      >
                        Reset defaults
                      </Button>
                    </Group>

                    <Divider my="sm" color="var(--app-border-subtle)" />

                    <Text size="xs" fw={700} c="dimmed" mb="xs">KPI METRIC CARDS ({activeCards.length} ACTIVE)</Text>
                    <Stack gap={6} mb="md">
                      {orderedOptions.map((opt) => {
                        const isEnabled = activeCards.includes(opt.id);
                        const activeIdx = activeCards.indexOf(opt.id);
                        return (
                          <Group
                            key={opt.id}
                            justify="space-between"
                            align="center"
                            px="sm"
                            py={6}
                            wrap="nowrap"
                            style={{
                              borderRadius: 8,
                              backgroundColor: 'var(--app-bg-inset)',
                              border: '1px solid var(--app-border)',
                              opacity: isEnabled ? 1 : 0.65
                            }}
                          >
                            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                              <Switch
                                size="xs"
                                color="teal"
                                checked={isEnabled}
                                onChange={() => toggleDashboardCard(opt.id)}
                                aria-label={`Toggle ${opt.label}`}
                              />
                              <div style={{ minWidth: 0 }}>
                                <Text size="sm" fw={600} truncate>{opt.label}</Text>
                                <Text size="xs" c="dimmed" truncate>{opt.desc}</Text>
                              </div>
                            </Group>
                            {isEnabled && (
                              <Group gap={4} wrap="nowrap">
                                <ActionIcon
                                  size="sm"
                                  variant="subtle"
                                  color="gray"
                                  disabled={activeIdx <= 0}
                                  onClick={() => moveDashboardCard(opt.id, -1)}
                                  title="Move earlier"
                                >
                                  <IconChevronUp size="0.9rem" />
                                </ActionIcon>
                                <ActionIcon
                                  size="sm"
                                  variant="subtle"
                                  color="gray"
                                  disabled={activeIdx === activeCards.length - 1}
                                  onClick={() => moveDashboardCard(opt.id, 1)}
                                  title="Move later"
                                >
                                  <IconChevronDown size="0.9rem" />
                                </ActionIcon>
                              </Group>
                            )}
                          </Group>
                        );
                      })}
                    </Stack>

                    <Text size="xs" fw={700} c="dimmed" mb="xs">DASHBOARD SECTIONS</Text>
                    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                      <Switch
                        size="sm"
                        color="teal"
                        label="Top KPI Metric Cards"
                        checked={dashSections.kpi_cards !== false}
                        onChange={(e) => toggleDashboardSection('kpi_cards', e.currentTarget.checked)}
                      />
                      <Switch
                        size="sm"
                        color="teal"
                        label={isBusinessMode ? 'Available Cash by Budget Pool' : 'Budget Goals (Battery Bars)'}
                        checked={dashSections.pools_or_goals !== false}
                        onChange={(e) => toggleDashboardSection('pools_or_goals', e.currentTarget.checked)}
                      />
                      <Switch
                        size="sm"
                        color="teal"
                        label="Spending by Category Chart"
                        checked={dashSections.spending_chart !== false}
                        onChange={(e) => toggleDashboardSection('spending_chart', e.currentTarget.checked)}
                      />
                      <Switch
                        size="sm"
                        color="teal"
                        label="Monthly Trend Bar Chart"
                        checked={dashSections.monthly_trend !== false}
                        onChange={(e) => toggleDashboardSection('monthly_trend', e.currentTarget.checked)}
                      />
                      <Switch
                        size="sm"
                        color="teal"
                        label="Recent Transactions Quick List"
                        checked={Boolean(dashSections.recent_transactions)}
                        onChange={(e) => toggleDashboardSection('recent_transactions', e.currentTarget.checked)}
                      />
                    </SimpleGrid>
                  </Paper>
                );
              })()}


                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>

                <Accordion.Item value="features-income">
                  <Accordion.Control
                    icon={
                      <ThemeIcon variant="light" color="orange" size="md">
                        <IconCalculator size="1.1rem" />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between" align="center" wrap="wrap" pr="xs">
                      <div>
                        <Text size="sm" fw={700}>Features &amp; Income</Text>
                        <Text size="xs" c="dimmed">
                          {isBusinessMode
                            ? 'Feature toggles, revenue baselines, and inventory options'
                            : 'Assets, household profiles, and personal income tracking mode'}
                        </Text>
                      </div>
                      {!isBusinessMode && (
                        <Badge size="xs" variant="light" color={settings.incomeTrackingMode === 'tithing' ? 'indigo' : (settings.incomeTrackingMode === 'none' ? 'gray' : 'teal')}>
                          {settings.incomeTrackingMode === 'tithing' ? 'Tithing Mode' : (settings.incomeTrackingMode === 'none' ? 'Expenses Only' : 'Manual Income')}
                        </Badge>
                      )}
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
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

                  {!isBusinessMode && (
                    <>
                        <>
                          <Divider color="var(--app-border)" />
                          <Group justify="space-between" align="center">
                            <div style={{ maxWidth: '80%' }}>
                              <Text size="sm" fw={600}>Necessity Star Ratings (1★–5★)</Text>
                              <Text size="xs" c="dimmed">
                                Show the 1★–5★ necessity rating slider when logging expenses, plus the Rating column and Category Necessity breakdown.
                              </Text>
                            </div>
                            <Switch
                              color="teal"
                              checked={settings.necessityRatingsEnabled !== false}
                              onChange={e => {
                                const updated = { ...settings, necessityRatingsEnabled: e.currentTarget.checked };
                                setSettings(updated);
                                syncSettingsToCloud(updated);
                              }}
                            />
                          </Group>

                          {settings.necessityRatingsEnabled !== false && (
                            <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                              <Group justify="space-between" align="center" wrap="wrap" gap="xs" mb="xs">
                                <div>
                                  <Text size="xs" fw={700}>Default Star Ratings by Category</Text>
                                  <Text size="xs" c="dimmed">
                                    Defaults to 4★ for all categories except Tithing (5★), Rent (5★), Fun (3★), and Eat out (3★). Customize any category below.
                                  </Text>
                                </div>
                                <Button
                                  size="compact-xs"
                                  variant="subtle"
                                  color="gray"
                                  onClick={() => {
                                    const updated = {
                                      ...settings,
                                      categoryNecessityDefaults: { ...DEFAULT_CATEGORY_NECESSITY_RATINGS }
                                    };
                                    setSettings(updated);
                                    syncSettingsToCloud(updated);
                                  }}
                                >
                                  Reset to Defaults
                                </Button>
                              </Group>

                              <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="xs">
                                {Array.from(new Set([
                                  ...(settings.customCategories || DEFAULT_SETTINGS_OBJ.customCategories),
                                  'Tithing',
                                  'Rent',
                                  ...Object.keys(settings.categoryNecessityDefaults || {})
                                ]))
                                  .filter(c => String(c || '').trim().toLowerCase() !== 'income')
                                  .map(cat => {
                                    const currentStar = getDefaultNecessityForCategory(cat, settings.categoryNecessityDefaults);
                                    return (
                                      <Group
                                        key={cat}
                                        justify="space-between"
                                        align="center"
                                        wrap="nowrap"
                                        gap="xs"
                                        p={6}
                                        style={{
                                          backgroundColor: 'var(--app-bg-surface)',
                                          border: '1px solid var(--app-border)',
                                          borderRadius: 6
                                        }}
                                      >
                                        <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                                          <Box
                                            style={{
                                              width: 8,
                                              height: 8,
                                              borderRadius: '50%',
                                              backgroundColor: getCategoryColor(cat),
                                              flexShrink: 0
                                            }}
                                          />
                                          <Text size="xs" fw={600} truncate>{cat}</Text>
                                        </Group>
                                        <Select
                                          size="xs"
                                          value={String(currentStar)}
                                          allowDeselect={false}
                                          data={[
                                            { value: '1', label: '1★' },
                                            { value: '2', label: '2★' },
                                            { value: '3', label: '3★' },
                                            { value: '4', label: '4★' },
                                            { value: '5', label: '5★' }
                                          ]}
                                          onChange={val => {
                                            const num = parseInt(val || '4', 10);
                                            const updated = {
                                              ...settings,
                                              categoryNecessityDefaults: {
                                                ...(settings.categoryNecessityDefaults || DEFAULT_CATEGORY_NECESSITY_RATINGS),
                                                [cat]: num
                                              }
                                            };
                                            setSettings(updated);
                                            syncSettingsToCloud(updated);
                                          }}
                                          style={{ width: 72, flexShrink: 0 }}
                                        />
                                      </Group>
                                    );
                                  })}
                              </SimpleGrid>
                            </Paper>
                          )}
                        </>

                      <Divider color="var(--app-border)" />
                      {true ? (
                        <Stack gap="sm">
                          <div>
                            <Text size="sm" fw={600}>Personal Income Tracking Mode</Text>
                            <Text size="xs" c="dimmed">
                              Choose whether to track expenses only, log income manually, or infer income from tithing payments.
                            </Text>
                          </div>
                          <SegmentedControl
                            fullWidth
                            orientation={isMobileViewport ? 'vertical' : 'horizontal'}
                            size="xs"
                            value={settings.incomeTrackingMode || (settings.tithingEnabled ? 'tithing' : 'manual')}
                            onChange={(val) => {
                              const updated = {
                                ...settings,
                                incomeTrackingMode: val,
                                tithingEnabled: val === 'tithing'
                              };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                            }}
                            data={[
                              { label: 'Expenses Only (None)', value: 'none' },
                              { label: 'Add Income Manually', value: 'manual' },
                              { label: 'Record Tithing', value: 'tithing' }
                            ]}
                            color={settings.incomeTrackingMode === 'tithing' ? 'indigo' : (settings.incomeTrackingMode === 'none' ? 'gray' : 'teal')}
                          />
                          {settings.incomeTrackingMode === 'manual' && (
                            <NumberInput
                              size="xs"
                              label="Manual Monthly Income Baseline Target"
                              prefix="$"
                              value={settings.manualIncome}
                              onChange={val => {
                                const updated = { ...settings, manualIncome: String(val || 0) };
                                setSettings(updated);
                                syncSettingsToCloud(updated);
                              }}
                              style={{ maxWidth: 300 }}
                            />
                          )}
                          {settings.incomeTrackingMode === 'tithing' && (
                            <Text size="xs" c="dimmed">
                              Tithing income inference uses a fixed 10% tithing rate (Gross = Tithing × 10).
                            </Text>
                          )}
                        </Stack>
                      ) : (
                        <Group justify="space-between" align="center">
                          <div style={{ maxWidth: '80%' }}>
                            <Text size="sm" fw={600}>Tithing &amp; Income Inference</Text>
                            <Text size="xs" c="dimmed">
                              Adds the dedicated Income &amp; Tithing tab and mathematically infers gross and take-home income from logged Tithing transactions.
                            </Text>
                          </div>
                          <Switch
                            color="indigo"
                            checked={Boolean(settings.tithingEnabled)}
                            onChange={e => {
                              const checked = e.currentTarget.checked;
                              const updated = {
                                ...settings,
                                tithingEnabled: checked,
                                incomeTrackingMode: checked ? 'tithing' : 'manual'
                              };
                              setSettings(updated);
                              syncSettingsToCloud(updated);
                            }}
                          />
                        </Group>
                      )}
                    </>
                  )}
                </Stack>
              </Paper>

{false && (
<>
              {/* Income & Math Settings */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Title order={4} mb="xs">{isBusinessMode ? "Revenue Baseline & Targets" : "Income & Baseline Settings"}</Title>
                {isBetaActive && !isBusinessMode ? (
                  <Stack gap="md">
                    <div>
                      <Text size="xs" fw={600} mb={6}>Personal Income Tracking Mode</Text>
                      <SegmentedControl
                        fullWidth
                        orientation={isMobileViewport ? 'vertical' : 'horizontal'}
                        size="xs"
                        value={settings.incomeTrackingMode || (settings.tithingEnabled ? 'tithing' : 'manual')}
                        onChange={(val) => {
                          const updated = {
                            ...settings,
                            incomeTrackingMode: val,
                            tithingEnabled: val === 'tithing'
                          };
                          setSettings(updated);
                          syncSettingsToCloud(updated);
                        }}
                        data={[
                          { label: 'Expenses Only (None)', value: 'none' },
                          { label: 'Add Income Manually', value: 'manual' },
                          { label: 'Record Tithing', value: 'tithing' }
                        ]}
                        color={settings.incomeTrackingMode === 'tithing' ? 'indigo' : (settings.incomeTrackingMode === 'none' ? 'gray' : 'teal')}
                      />
                    </div>

                    {settings.incomeTrackingMode === 'none' && (
                      <Alert color="gray" variant="light" title="Expenses-Only Tracking Active">
                        <Text size="xs">
                          Income &amp; Cashflow and Income &amp; Tithing tabs are hidden so you can track expenses without logging income. You can switch back at any time.
                        </Text>
                      </Alert>
                    )}

                    {settings.incomeTrackingMode === 'manual' && (
                      <div>
                        <NumberInput
                          label="Manual Monthly Income Baseline Target"
                          prefix="$"
                          value={settings.manualIncome}
                          onChange={val => {
                            const updated = { ...settings, manualIncome: String(val || 0) };
                            setSettings(updated);
                            syncSettingsToCloud(updated);
                          }}
                          style={{ maxWidth: 320 }}
                        />
                        <Text size="xs" c="dimmed" mt={4}>
                          Used for baseline cashflow analysis when no explicit Income transactions are entered.
                        </Text>
                      </div>
                    )}

                    {settings.incomeTrackingMode === 'tithing' && (
                      <Text size="xs" c="dimmed">
                        Infers gross and take-home income mathematically based on a fixed 10% tithing principle and unlocks the dedicated Income &amp; Tithing tab.
                      </Text>
                    )}
                  </Stack>
                ) : (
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
                      <Stack gap="xs" mt="md">
                        <Switch
                          color="indigo"
                          label="Enable Charitable Giving / Tithing Inference Mode"
                          checked={Boolean(settings.tithingEnabled)}
                          onChange={e => {
                            const checked = e.currentTarget.checked;
                            const updated = {
                              ...settings,
                              tithingEnabled: checked,
                              incomeTrackingMode: checked ? 'tithing' : 'manual'
                            };
                            setSettings(updated);
                            syncSettingsToCloud(updated);
                          }}
                        />
                        <Text size="xs" c="dimmed">
                          Infers gross and take-home income mathematically based on a fixed 10% tithing or giving principle and unlocks the dedicated Income &amp; Tithing tab.
                        </Text>
                      </Stack>
                    </Grid.Col>
                  )}
                </Grid>
                )}
                <Divider my="sm" color="var(--app-border-subtle)" />
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Text size="xs" c="dimmed">
                    Looking for how pacing baselines, battery percentages, or rolling periods are calculated?
                  </Text>
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="gray"
                    leftSection={<IconInfoCircle size="0.85rem" />}
                    onClick={() => setView('info')}
                  >
                    Open Calculation Guide in About &amp; Changelog
                  </Button>
                </Group>
              </Paper>

</>
)}
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>

                <Accordion.Item value="ledger-config">
                  <Accordion.Control
                    icon={
                      <ThemeIcon variant="light" color="blue" size="md">
                        <IconUsers size="1.1rem" />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between" align="center" wrap="wrap" pr="xs">
                      <div>
                        <Text size="sm" fw={700}>Categories, Accounts &amp; People</Text>
                        <Text size="xs" c="dimmed">
                          {isBusinessMode
                            ? 'Team members, funding methods, categories, departments & budget pools'
                            : 'Household members, payment cards/accounts, and spending categories'}
                        </Text>
                      </div>
                      <Badge size="xs" variant="light" color="blue">
                        {isBusinessMode ? 'Business' : 'Personal'}
                      </Badge>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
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
              {(() => {
                const methodKey = isBusinessMode ? 'businessPaymentMethods' : 'paymentMethods';
                const savedMethods = (isBusinessMode ? (settings.businessPaymentMethods || []) : (settings.paymentMethods || []));
                const savedMethodsLower = new Set(savedMethods.map(m => String(m).trim().toLowerCase()));
                const ledgerOnlyMethods = allMethods.filter(m => !savedMethodsLower.has(String(m).trim().toLowerCase()));
                return (
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="teal" size="sm">
                      <IconCreditCard size="1rem" />
                    </ThemeIcon>
                    <Title order={4}>{isBusinessMode ? 'Business Funding & Payment Methods' : 'Payment Methods'}</Title>
                  </Group>
                  <Badge size="xs" variant="light" color="teal">
                    {allMethods.length} active
                  </Badge>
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
                    placeholder={isBusinessMode ? "e.g. Chase Business, Amex Corporate, Petty Cash" : "e.g. Apple Pay, Chase Sapphire, Cash"}
                    style={{ flex: 1, maxWidth: 300 }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = e.currentTarget.value.trim();
                        if (!val) return;
                        handleAddSettingOption(methodKey, val);
                        e.currentTarget.value = '';
                      }
                    }}
                  />
                  <Button
                    size="xs"
                    color="teal"
                    leftSection={<IconPlus size="0.85rem" />}
                    onClick={() => {
                      const input = document.getElementById('new-payment-method-input');
                      const val = input.value.trim();
                      if (!val) return;
                      handleAddSettingOption(methodKey, val);
                      input.value = '';
                    }}
                  >
                    ADD METHOD
                  </Button>
                </Group>

                {allMethods.length === 0 ? (
                  <Text size="xs" c="dimmed">
                    No payment methods yet. Add your own above or click <strong>+</strong> inside the Payment Method field when logging a transaction.
                  </Text>
                ) : (
                  <Stack gap="xs">
                    {savedMethods.length > 0 && (
                      <Group gap="xs" wrap="wrap">
                        {savedMethods.map(m => (
                          <Badge key={m} variant="outline" color="gray" size="md" rightSection={
                            <ActionIcon 
                              variant="transparent" 
                              size="xs" 
                              color="red"
                              title={`Remove "${m}"`}
                              onClick={() => handleRemoveSettingOption(methodKey, m)}
                            >
                              <IconX size="0.75rem" />
                            </ActionIcon>
                          }>
                            {m}
                          </Badge>
                        ))}
                      </Group>
                    )}
                    {ledgerOnlyMethods.length > 0 && (
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between" align="center" mb={6} wrap="wrap" gap="xs">
                          <Text size="xs" c="dimmed">
                            <strong>Detected in existing transactions</strong> (not yet pinned to your saved list):
                          </Text>
                          <Button
                            size="compact-xs"
                            variant="light"
                            color="teal"
                            leftSection={<IconPlus size="0.75rem" />}
                            onClick={() => {
                              const merged = Array.from(new Set([...savedMethods, ...ledgerOnlyMethods]));
                              updateAndSyncSettings({ ...settings, [methodKey]: merged });
                            }}
                          >
                            Save all to list
                          </Button>
                        </Group>
                        <Group gap="xs" wrap="wrap">
                          {ledgerOnlyMethods.map(m => (
                            <Badge
                              key={m}
                              variant="light"
                              color="teal"
                              size="md"
                              rightSection={
                                <ActionIcon
                                  variant="transparent"
                                  size="xs"
                                  color="teal"
                                  title={`Pin "${m}" to your saved payment methods`}
                                  onClick={() => handleAddSettingOption(methodKey, m)}
                                >
                                  <IconPlus size="0.75rem" />
                                </ActionIcon>
                              }
                            >
                              {m}
                            </Badge>
                          ))}
                        </Group>
                      </Paper>
                    )}
                  </Stack>
                )}
              </Paper>
                );
              })()}

              {/* Spending Categories Manager */}
              {(() => {
                const catKey = isBusinessMode ? 'businessCategories' : 'customCategories';
                const savedCats = isBusinessMode
                  ? (settings.businessCategories || [])
                  : (settings.customCategories || Object.keys(CATEGORY_COLORS));
                const savedCatsLower = new Set(savedCats.map(c => String(c).trim().toLowerCase()));
                const ledgerOnlyCats = allCategories.filter(c => !savedCatsLower.has(String(c).trim().toLowerCase()));
                return (
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="orange" size="sm">
                      <IconTarget size="1rem" />
                    </ThemeIcon>
                    <Title order={4}>{isBusinessMode ? 'Business Ledger Categories' : 'Personal Spending Categories'}</Title>
                  </Group>
                  <Badge size="xs" variant="light" color="orange">
                    {allCategories.length} active
                  </Badge>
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
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = e.currentTarget.value.trim();
                        if (!val) return;
                        handleAddSettingOption(catKey, val);
                        e.currentTarget.value = '';
                      }
                    }}
                  />
                  <Button
                    size="xs"
                    color="orange"
                    leftSection={<IconPlus size="0.85rem" />}
                    onClick={() => {
                      const input = document.getElementById('new-category-input');
                      const val = input.value.trim();
                      if (!val) return;
                      handleAddSettingOption(catKey, val);
                      input.value = '';
                    }}
                  >
                    ADD CATEGORY
                  </Button>
                </Group>

                {allCategories.length === 0 ? (
                  <Text size="xs" c="dimmed">
                    No {isBusinessMode ? 'business ' : ''}categories yet. Add your own above or click <strong>+</strong> inside the Category field when logging a transaction.
                  </Text>
                ) : (
                <Stack gap="xs">
                  {savedCats.length > 0 && (
                    <Group gap="xs" wrap="wrap">
                      {savedCats.map(c => (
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
                              title={`Remove "${c}"`}
                              onClick={() => handleRemoveSettingOption(catKey, c)}
                            >
                              <IconX size="0.75rem" />
                            </ActionIcon>
                          }
                        >
                          {c}
                        </Badge>
                      ))}
                    </Group>
                  )}
                  {ledgerOnlyCats.length > 0 && (
                    <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                      <Group justify="space-between" align="center" mb={6} wrap="wrap" gap="xs">
                        <Text size="xs" c="dimmed">
                          <strong>Detected in existing transactions</strong> (not yet pinned to your saved list):
                        </Text>
                        <Button
                          size="compact-xs"
                          variant="light"
                          color="orange"
                          leftSection={<IconPlus size="0.75rem" />}
                          onClick={() => {
                            const merged = Array.from(new Set([...savedCats, ...ledgerOnlyCats]));
                            updateAndSyncSettings({ ...settings, [catKey]: merged });
                          }}
                        >
                          Save all to list
                        </Button>
                      </Group>
                      <Group gap="xs" wrap="wrap">
                        {ledgerOnlyCats.map(c => (
                          <Badge
                            key={c}
                            variant="light"
                            color="orange"
                            size="md"
                            leftSection={
                              <Box style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: getCategoryColor(c), marginRight: 4 }} />
                            }
                            rightSection={
                              <ActionIcon
                                variant="transparent"
                                size="xs"
                                color="orange"
                                title={`Pin "${c}" to your saved categories`}
                                onClick={() => handleAddSettingOption(catKey, c)}
                              >
                                <IconPlus size="0.75rem" />
                              </ActionIcon>
                            }
                          >
                            {c}
                          </Badge>
                        ))}
                      </Group>
                    </Paper>
                  )}
                </Stack>
                )}
              </Paper>
                );
              })()}

              {/* Tags & Conditions (Auto-Fill Rules) */}
              {(() => {
                const tagSettingKey = isBusinessMode ? 'businessTags' : 'customTags';
                const savedTags = settings[tagSettingKey] || [];
                const scopedConditions = (settings.tagConditions || []).filter(r => (r.scope || 'personal') === ledgerScope);
                const categoryChoices = isBusinessMode
                  ? allCategories
                  : (settings.customCategories || Object.keys(CATEGORY_COLORS));

                const handleSaveCondition = () => {
                  const cleanTag = (conditionForm.tag || '').trim();
                  if (!cleanTag) return;
                  const hasAction = Boolean(
                    conditionForm.category ||
                    (!isBusinessMode && conditionForm.necessity !== '') ||
                    (isBusinessMode && conditionForm.department) ||
                    conditionForm.method
                  );
                  if (!hasAction) return;

                  // Ensure the tag also exists in saved tags
                  const nextTags = savedTags.some(t => t.toLowerCase() === cleanTag.toLowerCase())
                    ? savedTags
                    : [...savedTags, cleanTag];

                  const existing = settings.tagConditions || [];
                  // Replace existing condition for the same scope + tag (case-insensitive)
                  const filtered = existing.filter(
                    r => !((r.scope || 'personal') === ledgerScope && (r.tag || '').trim().toLowerCase() === cleanTag.toLowerCase())
                  );
                  const newRule = {
                    id: `cond_${Date.now()}`,
                    scope: ledgerScope,
                    tag: cleanTag,
                    category: conditionForm.category || '',
                    necessity: !isBusinessMode && conditionForm.necessity !== '' ? Number(conditionForm.necessity) : '',
                    department: isBusinessMode ? (conditionForm.department || '') : '',
                    method: conditionForm.method || ''
                  };
                  updateAndSyncSettings({
                    ...settings,
                    [tagSettingKey]: nextTags,
                    tagConditions: [...filtered, newRule]
                  });
                  setConditionForm({ tag: '', category: '', necessity: '', department: '', method: '' });
                };

                const handleDeleteCondition = (condId) => {
                  const nextConds = (settings.tagConditions || []).filter(r => r.id !== condId);
                  updateAndSyncSettings({ ...settings, tagConditions: nextConds });
                };

                return (
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <ThemeIcon variant="light" color="grape" size="sm">
                          <IconTag size="1rem" />
                        </ThemeIcon>
                        <Title order={4}>Tags &amp; Conditions (Auto-Fill Rules)</Title>
                      </Group>
                      <Badge size="xs" variant="light" color="grape">
                        {savedTags.length} {savedTags.length === 1 ? 'tag' : 'tags'} · {scopedConditions.length} {scopedConditions.length === 1 ? 'rule' : 'rules'}
                      </Badge>
                    </Group>
                    <Text size="xs" c="dimmed" mb="md">
                      Tags act as sub-categories (e.g. <code>Decoration</code> under <strong>Living/Utilities</strong>). Start blank and add tags as you go—then create <strong>Conditions</strong> so picking a tag while logging automatically sets its Category{isBusinessMode ? ', Budget Pool,' : ', Necessity Stars,'} or Payment Method.
                    </Text>

                    {/* Manage Tags */}
                    <Group mb="sm">
                      <TextInput
                        id="new-tag-input"
                        size="xs"
                        placeholder={isBusinessMode ? "e.g. eBay Lot, Repair Parts, Trade Show" : "e.g. Decoration, Coffee, Date Night, Car Wash"}
                        style={{ flex: 1, maxWidth: 300 }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = e.currentTarget.value.trim();
                            if (!val) return;
                            handleAddSettingOption(tagSettingKey, val);
                            e.currentTarget.value = '';
                          }
                        }}
                      />
                      <Button
                        size="xs"
                        color="grape"
                        leftSection={<IconPlus size="0.85rem" />}
                        onClick={() => {
                          const input = document.getElementById('new-tag-input');
                          const val = input.value.trim();
                          if (!val) return;
                          handleAddSettingOption(tagSettingKey, val);
                          input.value = '';
                        }}
                      >
                        ADD TAG
                      </Button>
                    </Group>

                    {savedTags.length === 0 ? (
                      <Text size="xs" c="dimmed" mb="md">
                        No tags yet. Add one above or click <strong>+</strong> inside the Tag field when logging a transaction.
                      </Text>
                    ) : (
                      <Group gap="xs" wrap="wrap" mb="md">
                        {savedTags.map(tg => (
                          <Badge
                            key={tg}
                            variant="light"
                            color="grape"
                            size="md"
                            leftSection={<IconTag size="0.7rem" />}
                            rightSection={
                              <ActionIcon
                                variant="transparent"
                                size="xs"
                                color="red"
                                onClick={() => {
                                  const updated = { ...settings, [tagSettingKey]: savedTags.filter(x => x !== tg) };
                                  updateAndSyncSettings(updated);
                                }}
                              >
                                <IconX size="0.75rem" />
                              </ActionIcon>
                            }
                          >
                            {tg}
                          </Badge>
                        ))}
                      </Group>
                    )}

                    <Divider my="sm" color="var(--app-border-subtle)" />

                    {/* Tag Conditions Builder */}
                    <Text size="xs" fw={700} c="dimmed" mb={6}>
                      CONDITIONS — WHEN TAG IS SELECTED, AUTO-FILL:
                    </Text>
                    <Grid gutter="xs" align="flex-end" mb="sm">
                      <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                        <CreatableDropdown
                          size="xs"
                          label="If Tag is..."
                          placeholder="Pick or + add tag"
                          value={conditionForm.tag}
                          options={allTags}
                          onChange={val => setConditionForm(prev => ({ ...prev, tag: val || '' }))}
                          onAddOption={val => handleAddSettingOption(tagSettingKey, val)}
                        />
                      </Grid.Col>
                      <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                        {isBusinessMode ? (
                          <CreatableDropdown
                            size="xs"
                            label="Set Category"
                            placeholder="Leave unchanged or + add"
                            value={conditionForm.category || ''}
                            options={categoryChoices}
                            onChange={val => setConditionForm(prev => ({ ...prev, category: val || '' }))}
                            onAddOption={val => handleAddSettingOption('businessCategories', val)}
                          />
                        ) : (
                          <CreatableDropdown
                            size="xs"
                            label="Set Category"
                            placeholder="Leave unchanged or + add"
                            value={conditionForm.category || ''}
                            options={categoryChoices}
                            onChange={val => setConditionForm(prev => ({ ...prev, category: val || '' }))}
                            onAddOption={val => handleAddSettingOption('customCategories', val)}
                          />
                        )}
                      </Grid.Col>
                      {!isBusinessMode ? (
                        <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                          <Select
                            size="xs"
                            label="Set Stars"
                            placeholder="Unchanged"
                            clearable
                            data={[
                              { value: '1', label: '1★ (Impulse)' },
                              { value: '2', label: '2★ (Low)' },
                              { value: '3', label: '3★ (Moderate)' },
                              { value: '4', label: '4★ (Important)' },
                              { value: '5', label: '5★ (Essential)' }
                            ]}
                            value={conditionForm.necessity !== '' ? String(conditionForm.necessity) : null}
                            onChange={val => setConditionForm(prev => ({ ...prev, necessity: val || '' }))}
                          />
                        </Grid.Col>
                      ) : (
                        <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                          <Select
                            size="xs"
                            label="Set Budget Pool"
                            placeholder="Unchanged"
                            clearable
                            data={(settings.budgetPools || DEFAULT_BUDGET_POOLS).map(p => p.name)}
                            value={conditionForm.department || null}
                            onChange={val => setConditionForm(prev => ({ ...prev, department: val || '' }))}
                          />
                        </Grid.Col>
                      )}
                      <Grid.Col span={{ base: 6, sm: 4, md: 2 }}>
                        <CreatableDropdown
                          size="xs"
                          label="Set Method (Opt.)"
                          placeholder="Unchanged or + add"
                          value={conditionForm.method || ''}
                          options={allMethods}
                          onChange={val => setConditionForm(prev => ({ ...prev, method: val || '' }))}
                          onAddOption={val => handleAddSettingOption(isBusinessMode ? 'businessPaymentMethods' : 'paymentMethods', val)}
                        />
                      </Grid.Col>
                      <Grid.Col span={{ base: 12, sm: 4, md: 2 }}>
                        <Button
                          size="xs"
                          color="teal"
                          fullWidth
                          leftSection={<IconPlus size="0.85rem" />}
                          disabled={
                            !(conditionForm.tag || '').trim() ||
                            (!conditionForm.category && !conditionForm.method && (isBusinessMode ? !conditionForm.department : conditionForm.necessity === ''))
                          }
                          onClick={handleSaveCondition}
                        >
                          Add Rule
                        </Button>
                      </Grid.Col>
                    </Grid>

                    {scopedConditions.length === 0 ? (
                      <Text size="xs" c="dimmed">
                        No conditions yet. Example: <strong>If Tag is <code>Decoration</code> → Category: <code>Living/Utilities</code> · <code>3★</code></strong>.
                      </Text>
                    ) : (
                      <Stack gap={6}>
                        {scopedConditions.map(rule => (
                          <Group
                            key={rule.id}
                            justify="space-between"
                            align="center"
                            px="sm"
                            py={6}
                            wrap="wrap"
                            gap="xs"
                            style={{
                              borderRadius: 8,
                              backgroundColor: 'var(--app-bg-inset)',
                              border: '1px solid var(--app-border)'
                            }}
                          >
                            <Group gap={6} wrap="wrap" align="center">
                              <Text size="xs" c="dimmed">If Tag is</Text>
                              <Badge size="xs" variant="light" color="grape" leftSection={<IconTag size="0.65rem" />}>
                                {rule.tag}
                              </Badge>
                              <Text size="xs" c="dimmed">→</Text>
                              {rule.category && (
                                <Badge size="xs" variant="outline" color="orange">
                                  Category: {rule.category}
                                </Badge>
                              )}
                              {!isBusinessMode && rule.necessity !== '' && rule.necessity !== null && rule.necessity !== undefined && (
                                <Badge size="xs" variant="light" color="yellow">
                                  {rule.necessity}★
                                </Badge>
                              )}
                              {isBusinessMode && rule.department && (
                                <Badge size="xs" variant="light" color="cyan">
                                  Pool: {rule.department}
                                </Badge>
                              )}
                              {rule.method && (
                                <Badge size="xs" variant="light" color="gray">
                                  Method: {rule.method}
                                </Badge>
                              )}
                            </Group>
                            <ActionIcon
                              size="xs"
                              variant="subtle"
                              color="red"
                              title="Delete condition"
                              onClick={() => handleDeleteCondition(rule.id)}
                            >
                              <IconX size="0.8rem" />
                            </ActionIcon>
                          </Group>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                );
              })()}

              {/* Business Dropdown Lists Manager (v2.6.0b) */}
              {isBusinessMode && (() => {
                const catalogListConfigs = {
                  sourceLocations: {
                    label: 'Physical Locations',
                    color: 'teal',
                    placeholder: 'e.g. Central Point, Helaman, Shelf A, Garage',
                    description: 'Physical storage spots where your inventory items are kept.'
                  },
                  listingChannels: {
                    label: 'Channels',
                    color: 'grape',
                    placeholder: 'e.g. eBay, Facebook Marketplace, Mercari, Local Store',
                    description: 'Shared sales & purchase channels used across both Inventory Listing Channels and Business Transactions.'
                  },
                  inventoryCategories: {
                    label: 'Product Categories',
                    color: 'cyan',
                    placeholder: 'e.g. Hardware & Electronics, Parts, Systems',
                    description: 'Catalog categories used when adding or filtering inventory products.'
                  },
                  businessVendors: {
                    label: 'Vendors',
                    color: 'orange',
                    placeholder: 'e.g. USPS, Amazon, Local Supplier',
                    description: 'Payees and suppliers shown in the To (Vendor / Payee) dropdown when logging expenses.'
                  },
                  toolCategories: {
                    label: 'Tool Categories',
                    color: 'blue',
                    placeholder: 'e.g. Hand Tools, Soldering, Test Equipment',
                    description: 'Categories for your workshop tools & equipment.'
                  },
                  toolLocations: {
                    label: 'Tool Locations',
                    color: 'indigo',
                    placeholder: 'e.g. Workbench, Tool Chest, Garage',
                    description: 'Storage spots where your workshop tools are kept.'
                  }
                };
                const activeCfg = catalogListConfigs[catalogListTab] || catalogListConfigs.sourceLocations;
                const activeItems = Array.isArray(settings[catalogListTab])
                  ? settings[catalogListTab]
                  : (DEFAULT_SETTINGS_OBJ[catalogListTab] || []);
                const addActiveCatalogOption = () => {
                  const clean = catalogListInput.trim();
                  if (!clean) return;
                  handleAddSettingOption(catalogListTab, clean);
                  setCatalogListInput('');
                };
                return (
                  <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                    <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                      <Group gap="xs">
                        <ThemeIcon variant="light" color={activeCfg.color} size="sm">
                          <IconPackage size="1rem" />
                        </ThemeIcon>
                        <Title order={4}>Business Dropdown Lists</Title>
                      </Group>
                      <Badge size="xs" variant="light" color={activeCfg.color}>
                        {activeItems.length} saved
                      </Badge>
                    </Group>
                    <Text size="xs" c="dimmed" mb="sm">
                      Manage the dropdown choices for your Inventory, Tools, Channels, and Vendors. You can also add new entries on the fly anywhere using the <strong>+</strong> button inside dropdowns.
                    </Text>

                    <SegmentedControl
                      size="xs"
                      fullWidth
                      orientation={isMobileViewport ? 'vertical' : 'horizontal'}
                      mb="sm"
                      value={catalogListTab}
                      onChange={val => {
                        setCatalogListTab(val);
                        setCatalogListInput('');
                      }}
                      data={[
                        { label: 'Physical Locations', value: 'sourceLocations' },
                        { label: 'Channels', value: 'listingChannels' },
                        { label: 'Product Categories', value: 'inventoryCategories' },
                        { label: 'Vendors', value: 'businessVendors' },
                        { label: 'Tool Categories', value: 'toolCategories' },
                        { label: 'Tool Locations', value: 'toolLocations' }
                      ]}
                    />

                    <Text size="xs" c="dimmed" mb="xs">{activeCfg.description}</Text>

                    <Group mb="sm">
                      <TextInput
                        size="xs"
                        placeholder={activeCfg.placeholder}
                        value={catalogListInput}
                        onChange={e => setCatalogListInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addActiveCatalogOption();
                          }
                        }}
                        style={{ flex: 1, maxWidth: 340 }}
                      />
                      <Button
                        size="xs"
                        color={activeCfg.color}
                        leftSection={<IconPlus size="0.85rem" />}
                        disabled={!catalogListInput.trim()}
                        onClick={addActiveCatalogOption}
                      >
                        ADD OPTION
                      </Button>
                    </Group>

                    {activeItems.length === 0 ? (
                      <Text size="xs" c="dimmed">
                        No saved {activeCfg.label.toLowerCase()} yet. Add one above or type a new value and click <strong>+</strong> inside the Inventory form.
                      </Text>
                    ) : (
                      <Group gap="xs" wrap="wrap">
                        {activeItems.map(item => (
                          <Badge
                            key={item}
                            variant="outline"
                            color={activeCfg.color}
                            size="md"
                            rightSection={
                              <ActionIcon
                                variant="transparent"
                                size="xs"
                                color="red"
                                title={`Remove "${item}"`}
                                aria-label={`Remove ${item}`}
                                onClick={() => handleRemoveSettingOption(catalogListTab, item)}
                              >
                                <IconX size="0.75rem" />
                              </ActionIcon>
                            }
                          >
                            {item}
                          </Badge>
                        ))}
                      </Group>
                    )}
                  </Paper>
                );
              })()}

              {/* Business Profile & Department Configuration (Only shown when in Business Mode) */}
              {isBusinessMode && (
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color="cyan" size="md">
                        <IconBriefcase size="1.2rem" />
                      </ThemeIcon>
                      <div>
                        <Title order={4}>Business Workspace Configuration</Title>
                        <Text size="xs" c="dimmed">
                          Configure your business name, optional SKU item codes, and budget pool preferences.
                        </Text>
                      </div>
                    </Group>
                    <Badge color="cyan" variant="light" size="sm">BUSINESS WORKSPACE</Badge>
                  </Group>

                  <Divider my="sm" color="var(--app-border-subtle)" />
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
                    style={{ maxWidth: 420 }}
                  />

                  <Divider my="sm" color="var(--app-border-subtle)" />
                  <Text size="xs" fw={700} c="dimmed" mb="xs" style={{ letterSpacing: '0.04em' }}>
                    INVENTORY &amp; TOOLS OPTIONAL FIELDS
                  </Text>
                  <Text size="xs" c="dimmed" mb="sm">
                    Keep your catalog simple for a single-location or small business, or turn on extra fields for multi-location and resale workflows. Turning a field off only hides it — your existing data stays safe.
                  </Text>
                  <Stack gap="sm">
                    {[
                      {
                        key: 'inventoryLocationsEnabled',
                        color: 'teal',
                        label: 'Physical & Storage Locations',
                        desc: 'Track where products and tools are stored (e.g. Central Point, Shelf A, Garage). Turn off if everything lives in one spot.',
                        value: Boolean(settings.inventoryLocationsEnabled)
                      },
                      {
                        key: 'inventoryListingChannelEnabled',
                        color: 'grape',
                        label: 'Listing Channels (eBay, Facebook, etc.)',
                        desc: 'Track which marketplace or sales channel each product is listed on. Turn off for single-channel or in-shop businesses.',
                        value: Boolean(settings.inventoryListingChannelEnabled)
                      },
                      {
                        key: 'inventoryTestedStatusEnabled',
                        color: 'cyan',
                        label: 'Tested / Condition Status',
                        desc: 'Track Works, Untested, Needs Repair, or For Parts status. Turn off if you sell new goods or standardized products.',
                        value: Boolean(settings.inventoryTestedStatusEnabled)
                      },
                      {
                        key: 'inventoryCategoriesEnabled',
                        color: 'blue',
                        label: 'Product & Tool Categories',
                        desc: 'Group inventory products and tools into categories. Turn off for a simpler flat list.',
                        value: settings.inventoryCategoriesEnabled !== false
                      },
                      {
                        key: 'skuEnabled',
                        color: 'indigo',
                        label: 'Product SKU / Asset Codes',
                        desc: 'Show SKU and tool asset code input fields and table columns across your catalog.',
                        value: Boolean(settings.skuEnabled)
                      },
                      {
                        key: 'toolsTabEnabled',
                        color: 'teal',
                        label: 'Tools & Equipment Tracking',
                        desc: 'Enable the Tools & Equipment catalog sub-tab and expense tool linking. Turn off if your business doesn’t track workshop tools.',
                        value: Boolean(settings.toolsTabEnabled)
                      }
                    ].map(item => (
                      <Group key={item.key} justify="space-between" align="center" wrap="nowrap" gap="md">
                        <div>
                          <Text size="xs" fw={600}>{item.label}</Text>
                          <Text size="xs" c="dimmed">{item.desc}</Text>
                        </div>
                        <Switch
                          size="sm"
                          color={item.color}
                          checked={item.value}
                          onChange={e => {
                            const updated = { ...settings, [item.key]: e.currentTarget.checked };
                            updateAndSyncSettings(updated);
                          }}
                        />
                      </Group>
                    ))}
                  </Stack>

                  <Divider my="sm" color="var(--app-border-subtle)" />
                  <Text size="xs" fw={700} c="dimmed" mb="xs" style={{ letterSpacing: '0.04em' }}>
                    TRANSACTION OPTIONAL FIELDS
                  </Text>
                  <Stack gap="sm">
                    {[
                      {
                        key: 'businessMilesEnabled',
                        color: 'cyan',
                        label: 'Business Miles Driven',
                        desc: 'Show the mileage input when logging business transactions for pickup/delivery IRS deduction tracking.',
                        value: Boolean(settings.businessMilesEnabled)
                      },
                      {
                        key: 'invoiceRefEnabled',
                        color: 'blue',
                        label: 'Invoice / Order Ref #',
                        desc: 'Show the Invoice / PO / Order Reference field when logging business transactions.',
                        value: Boolean(settings.invoiceRefEnabled)
                      }
                    ].map(item => (
                      <Group key={item.key} justify="space-between" align="center" wrap="nowrap" gap="md">
                        <div>
                          <Text size="xs" fw={600}>{item.label}</Text>
                          <Text size="xs" c="dimmed">{item.desc}</Text>
                        </div>
                        <Switch
                          size="sm"
                          color={item.color}
                          checked={item.value}
                          onChange={e => {
                            const updated = { ...settings, [item.key]: e.currentTarget.checked };
                            updateAndSyncSettings(updated);
                          }}
                        />
                      </Group>
                    ))}
                  </Stack>

                  <Divider my="md" color="var(--app-border-subtle)" />
                  <Paper p="sm" withBorder style={{ backgroundColor: 'var(--app-bg-surface)' }}>
                    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                      <div>
                        <Group gap="xs" align="center">
                          <ThemeIcon variant="light" color="cyan" size="sm">
                            <IconChartPie size="1rem" />
                          </ThemeIcon>
                          <Text size="sm" fw={700}>Budget Pools &amp; Reserves (% Allocation)</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2}>
                          Budget pools, automated tax reserves, and bank savings checkpoints are unified in the Budget Pools &amp; Reserves tab.
                        </Text>
                      </div>
                      <Button
                        size="xs"
                        variant="light"
                        color="cyan"
                        leftSection={<IconChartPie size="0.85rem" />}
                        onClick={() => { setPoolsTab('pools'); setView('pools'); }}
                      >
                        OPEN BUDGET POOLS &amp; RESERVES
                      </Button>
                    </Group>
                  </Paper>

                  <Divider my="md" color="var(--app-border-subtle)" />
                  <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                    <div>
                      <Text size="sm" fw={700}>Excel Spreadsheet Import (.xlsx)</Text>
                      <Text size="xs" c="dimmed">
                        Upload an Excel workbook with Transactions and/or Inventory sheets to import records into your Business ledger.
                      </Text>
                    </div>
                    <Group gap="xs" wrap="wrap">
                      <input
                        type="file"
                        id="business-xlsx-upload"
                        accept=".xlsx"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImportSpreadsheet('append', file);
                          }
                          e.target.value = '';
                        }}
                      />
                      <Button
                        size="xs"
                        variant="light"
                        color="cyan"
                        leftSection={<IconUpload size="0.85rem" />}
                        loading={importingSpreadsheet}
                        onClick={() => document.getElementById('business-xlsx-upload')?.click()}
                      >
                        Upload .xlsx (Append)
                      </Button>
                      {isBetaEligible && (
                        <Button
                          size="xs"
                          variant="subtle"
                          color="gray"
                          loading={importingSpreadsheet}
                          onClick={() => {
                            if (confirm('Import transactions and products from local server inbox spreadsheet? Existing records will be preserved.')) {
                              handleImportSpreadsheet('append');
                            }
                          }}
                        >
                          Import Server Inbox
                        </Button>
                      )}
                    </Group>
                  </Group>
                </Paper>
              )}

                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>

                <Accordion.Item value="data-backups">
                  <Accordion.Control
                    icon={
                      <ThemeIcon variant="light" color={isSignedIn ? 'teal' : 'gray'} size="md">
                        <IconDatabase size="1.1rem" />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between" align="center" wrap="wrap" pr="xs">
                      <div>
                        <Text size="sm" fw={700}>Data, Import &amp; Backups</Text>
                        <Text size="xs" c="dimmed">
                          Cloud sync status, Nextcloud WebDAV receipts &amp; backups, JSON/CSV import &amp; export, demo data, and app cache reset
                        </Text>
                      </div>
                      <Group gap={6}>
                        <Badge size="xs" variant="light" color={nextcloudConfig.configured ? 'cyan' : 'gray'}>
                          {nextcloudConfig.configured ? 'Nextcloud Connected' : 'Nextcloud Off'}
                        </Badge>
                        <Badge size="xs" variant="light" color={isSignedIn ? 'teal' : 'gray'}>
                          {isSignedIn ? 'Synced' : 'Local Only'}
                        </Badge>
                      </Group>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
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

              {/* Nextcloud WebDAV Integration */}
                <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: nextcloudConfig.configured ? '#14b8a6' : 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" mb="sm" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color={nextcloudConfig.configured ? 'teal' : 'cyan'} size="md">
                        <IconCloud size="1.2rem" />
                      </ThemeIcon>
                      <div>
                        <Title order={4}>Nextcloud WebDAV Integration</Title>
                        <Text size="xs" c="dimmed">
                          Upload receipts &amp; invoices straight from BudgetStar, browse files, preview inline, and save encrypted cloud backups to your own Nextcloud.
                        </Text>
                      </div>
                    </Group>
                    <Badge color={nextcloudConfig.configured ? 'teal' : 'gray'} variant="light" size="sm">
                      {nextcloudConfig.configured ? 'CONNECTED' : 'NOT CONFIGURED'}
                    </Badge>
                  </Group>

                  {/* Step-by-Step Setup Instructions */}
                  <Paper p="sm" mb="md" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Text size="xs" fw={700} c="cyan.4" mb={6}>
                      HOW TO ADD NEXTCLOUD TO BUDGETSTAR
                    </Text>
                    <Stack gap={6}>
                      <Text size="xs">
                        <strong>1. Find your Nextcloud Server URL:</strong> Copy your Nextcloud web address (for example, <code>https://nextcloud.serpilas.com</code> or <code>https://cloud.yourdomain.com</code>). Do <em>not</em> include <code>/remote.php/...</code> or trailing file paths.
                      </Text>
                      <Text size="xs">
                        <strong>2. Create a Nextcloud App Password:</strong> Log into your Nextcloud in another tab, click your profile avatar (top right) → <strong>Personal settings</strong> (or <strong>Settings</strong>) → <strong>Security</strong> → scroll to <strong>Devices &amp; sessions</strong>. Enter <code>BudgetStar</code> as the app name and click <strong>Create new app password</strong>. Copy the generated <strong>Username</strong> and <strong>App Password</strong> (using an App Password is required if you have 2FA enabled, and lets you revoke BudgetStar anytime without changing your main password).
                      </Text>
                      <Text size="xs">
                        <strong>3. Choose your Receipts &amp; Backups Folder:</strong> Enter where BudgetStar should store files inside your Nextcloud (default: <code>/BudgetStar/Receipts</code>). BudgetStar automatically creates this folder on your first connection test, and saves JSON backups inside <code>{nextcloudForm.receipts_folder || '/BudgetStar/Receipts'}/Backups/</code>.
                      </Text>
                      <Text size="xs">
                        <strong>4. Save &amp; Test Connection:</strong> Paste your details below, click <strong>Save Settings</strong> (your App Password is encrypted at rest and never returned to the browser), then click <strong>Test Connection</strong> to verify access and auto-create the folder.
                      </Text>
                      <Text size="xs" c="dimmed">
                        <strong>Once connected:</strong> You&apos;ll see <strong>Upload</strong> and <strong>Browse</strong> buttons inside <strong>Log Transaction</strong> (Personal &amp; Business modes) to attach receipts/invoices up to 20 MB, click any attached receipt in the Transactions Log to preview images &amp; PDFs inline, or click <strong>Backup Now to Nextcloud</strong> below.
                      </Text>
                    </Stack>
                  </Paper>

                  {!isSignedIn && !isStandalone ? (
                    <Alert color="yellow" variant="light" icon={<IconInfoCircle size="1rem" />}>
                      <Group justify="space-between" align="center" wrap="wrap">
                        <Text size="xs">
                          Sign in to your Serpilas Cloud Account to connect Nextcloud and store an encrypted App Password.
                        </Text>
                        <SignInButton mode="modal">
                          <Button size="xs" color="cyan">SIGN IN TO CONNECT</Button>
                        </SignInButton>
                      </Group>
                    </Alert>
                  ) : (
                    <Stack gap="sm">
                      <Grid gutter="sm">
                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <TextInput
                            size="sm"
                            label="Nextcloud Server URL"
                            description="Base URL of your Nextcloud instance (https://...)"
                            placeholder="https://nextcloud.serpilas.com"
                            value={nextcloudForm.url}
                            onChange={e => setNextcloudForm({ ...nextcloudForm, url: e.target.value })}
                          />
                        </Grid.Col>
                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <TextInput
                            size="sm"
                            label="Nextcloud Username"
                            description="Your Nextcloud login username (not email, unless email is your username)"
                            placeholder="your-username"
                            value={nextcloudForm.username}
                            onChange={e => setNextcloudForm({ ...nextcloudForm, username: e.target.value })}
                          />
                        </Grid.Col>
                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <PasswordInput
                            size="sm"
                            label="Nextcloud App Password"
                            description="Generated under Nextcloud → Settings → Security → Devices & sessions"
                            placeholder={nextcloudConfig.has_token ? 'Saved — leave blank to keep current password' : 'Paste generated App Password'}
                            value={nextcloudForm.token}
                            onChange={e => setNextcloudForm({ ...nextcloudForm, token: e.target.value })}
                          />
                        </Grid.Col>
                        <Grid.Col span={{ base: 12, sm: 6 }}>
                          <TextInput
                            size="sm"
                            label="Receipts & Backups Folder"
                            description="Folder path in Nextcloud (created automatically if missing)"
                            placeholder="/BudgetStar/Receipts"
                            value={nextcloudForm.receipts_folder}
                            onChange={e => setNextcloudForm({ ...nextcloudForm, receipts_folder: e.target.value })}
                          />
                        </Grid.Col>
                      </Grid>

                      <Group gap="xs" wrap="wrap" mt={4}>
                        <Button
                          size="xs"
                          color="cyan"
                          loading={ncSaving}
                          leftSection={<IconDeviceFloppy size="0.9rem" />}
                          onClick={handleSaveNextcloudConfig}
                        >
                          Save Settings
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="teal"
                          loading={ncTesting}
                          leftSection={<IconCheck size="0.9rem" />}
                          onClick={handleTestNextcloudConnection}
                        >
                          Test Connection
                        </Button>
                        {nextcloudConfig.configured && (
                          <>
                            <Button
                              size="xs"
                              variant="default"
                              leftSection={<IconFolder size="0.9rem" />}
                              onClick={() => openNextcloudBrowser('browse')}
                            >
                              Browse Files
                            </Button>
                            <Button
                              size="xs"
                              variant="light"
                              color="violet"
                              loading={ncBackingUp}
                              leftSection={<IconCloudUpload size="0.9rem" />}
                              onClick={handleBackupToNextcloud}
                            >
                              Backup Now to Nextcloud
                            </Button>
                            <Button
                              size="xs"
                              variant="subtle"
                              color="red"
                              onClick={handleDisconnectNextcloud}
                            >
                              Disconnect
                            </Button>
                          </>
                        )}
                      </Group>

                      {ncTestResult && (
                        <Alert
                          color={ncTestResult.ok ? 'teal' : 'red'}
                          variant="light"
                          withCloseButton
                          onClose={() => setNcTestResult(null)}
                          icon={ncTestResult.ok ? <IconCheck size="1rem" /> : <IconAlertTriangle size="1rem" />}
                        >
                          <Text size="xs">{ncTestResult.message}</Text>
                        </Alert>
                      )}

                      {ncBackupResult && (
                        <Alert
                          color={ncBackupResult.ok ? 'violet' : 'red'}
                          variant="light"
                          withCloseButton
                          onClose={() => setNcBackupResult(null)}
                          icon={ncBackupResult.ok ? <IconCloudUpload size="1rem" /> : <IconAlertTriangle size="1rem" />}
                        >
                          <Group justify="space-between" gap="xs" wrap="wrap">
                            <Text size="xs">{ncBackupResult.message}</Text>
                            {ncBackupResult.url && (
                              <Text
                                size="xs"
                                component="a"
                                href={ncBackupResult.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                c="cyan.4"
                                style={{ textDecoration: 'underline' }}
                              >
                                Open in Nextcloud
                              </Text>
                            )}
                          </Group>
                        </Alert>
                      )}
                    </Stack>
                  )}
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
                    title="Adds rows from a CSV file onto your existing transactions (never replaces them)"
                    onClick={() => document.getElementById('settings-csv-import').click()}
                  >
                    IMPORT CSV (APPEND)
                  </Button>
                  <Button
                    variant="light"
                    color="cyan"
                    size="sm"
                    leftSection={<IconCopy size="1rem" />}
                    title="Paste plain-text CSV directly from ChatGPT, Claude, or Gemini with live preview (never replaces existing transactions)"
                    onClick={openPasteCsvModal}
                  >
                    PASTE CSV TEXT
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

                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>

                <Accordion.Item value="ai-beta">
                  <Accordion.Control
                    icon={
                      <ThemeIcon variant="light" color="teal" size="md">
                        <IconRobot size="1.1rem" />
                      </ThemeIcon>
                    }
                  >
                    <Group justify="space-between" align="center" wrap="wrap" pr="xs">
                      <div>
                        <Text size="sm" fw={700}>AI, Prompts &amp; Beta</Text>
                        <Text size="xs" c="dimmed">
                          Bank screenshot CSV prompt for LLMs, MCP API keys, and Beta channel access
                        </Text>
                      </div>
                      <Group gap={6}>
                        {isBetaEligible && (
                          <Badge size="xs" variant="light" color={isBetaActive ? 'yellow' : 'gray'}>
                            {isBetaActive ? 'Beta' : 'Stable'}
                          </Badge>
                        )}
                        <Badge size="xs" variant="light" color="teal">
                          {mcpKeys.length} {mcpKeys.length === 1 ? 'key' : 'keys'}
                        </Badge>
                      </Group>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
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
                          Authorized beta account (<Text span ff="monospace" style={{ color: 'var(--app-text)' }}>{userEmail || 'Beta Account'}</Text>). Toggle between the public <code>v{STABLE_VERSION}</code> release and the <code>v{BETA_VERSION}</code> beta channel.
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
                </Paper>
              )}

              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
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
                        backgroundColor: 'var(--app-bg-inset)',
                        border: '1px solid var(--app-border)'
                      },
                      indicator: {
                        backgroundColor: 'var(--app-accent-soft)',
                        border: '1px solid var(--app-accent-border)'
                      },
                      label: {
                        color: 'var(--app-text)',
                        fontWeight: 600,
                        fontSize: '11px'
                      }
                    }}
                  />
                </Group>
              </Paper>


              {/* Serpilas AI & Model Context Protocol (MCP) Connection */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap" mb="xs">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="teal" size="md">
                      <IconRobot size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Group gap="xs" align="center">
                        <Title order={4}>Serpilas AI &amp; Model Context Protocol (MCP)</Title>
                      </Group>
                      <Text size="xs" c="dimmed">
                        Connect Claude Desktop, Cursor, or custom AI agents to query your BudgetStar ledgers, log transactions, manage inventory stock, and inspect your Serpilas account.
                      </Text>
                    </div>
                  </Group>
                  <Badge color="teal" variant="light" size="sm">MCP ACTIVE</Badge>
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
                      <Select
                        size="xs"
                        label="Access Scope"
                        value={mcpKeyScope}
                        onChange={val => setMcpKeyScope(val || 'read_write')}
                        data={[
                          { value: 'read_write', label: 'Read & Write' },
                          { value: 'read_only', label: 'Read Only' }
                        ]}
                        style={{ width: 150 }}
                        allowDeselect={false}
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
                              <Table.Th>Scope</Table.Th>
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
                                <Table.Td>
                                  <Badge size="xs" variant="light" color={k.scope === 'read_only' ? 'gray' : 'teal'}>
                                    {k.scope === 'read_only' ? 'READ ONLY' : 'READ & WRITE'}
                                  </Badge>
                                </Table.Td>
                                <Table.Td>{k.created_at ? formatDisplayDate(k.created_at) : '—'}</Table.Td>
                                <Table.Td>{k.last_used_at ? `${formatDisplayDate(k.last_used_at)} ${dayjs(k.last_used_at).format('HH:mm')}` : 'Never'}</Table.Td>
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
                        Available AI Tools: <code>budgetstar_get_summary</code>, <code>budgetstar_list_transactions</code>, <code>budgetstar_log_transaction</code>, <code>budgetstar_get_inventory</code>, <code>budgetstar_update_stock</code>, <code>serpilas_account_status</code>.
                      </Text>
                    </Paper>
                  </Stack>
                )}

                <Divider my="md" color="var(--app-border-subtle)" />

                <Stack gap="xs">
                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <div>
                      <Text size="sm" fw={700}>Bank Screenshot to BudgetStar CSV (LLM Prompt)</Text>
                      <Text size="xs" c="dimmed">
                        Use ChatGPT, Claude, or Gemini to turn screenshots of your banking app transactions into a ready-to-import BudgetStar CSV file.
                      </Text>
                    </div>
                    <Badge size="xs" variant="light" color="cyan">NO API KEY NEEDED</Badge>
                  </Group>

                  <Alert color="teal" variant="light" p="xs">
                    <Text size="xs" fw={600} mb={4}>How to use (3 steps):</Text>
                    <Text size="xs" c="dimmed" style={{ lineHeight: 1.5 }}>
                      1. Copy the system prompt below and paste it into your LLM chat.<br />
                      2. Upload one or more screenshots of your banking app or credit card transactions.<br />
                      3. Copy the LLM&apos;s CSV output and click <strong>PASTE CSV TEXT</strong> below (no need to save a file!), or save as <code>.csv</code> and use <strong>IMPORT CSV (APPEND)</strong>.
                    </Text>
                  </Alert>

                  {(() => {
                    const cats = (isBusinessMode ? settings.businessCategories : settings.customCategories) || [];
                    const methods = (isBusinessMode ? settings.businessPaymentMethods : settings.paymentMethods) || [];
                    const defaultUser = settings.users?.[0]?.name || 'User 1';
                    const llmPromptText = `You are a financial data extractor. Convert the transactions visible in the uploaded banking app screenshot(s) into a clean CSV file compatible with BudgetStar.

STRICT OUTPUT RULES:
1. Output ONLY a single raw CSV code block with no extra commentary before or after.
2. Use this exact header row:
Date,Description,Amount,Category,Method,User,Necessity,Notes,Reimbursed,ReimbursementAmount
3. Format Date strictly as YYYY-MM-DD (if the year is missing in the screenshot, infer the most likely year).
4. Amount must be a plain positive number with decimals and NO currency symbols or commas (e.g. 42.50).
5. Remove or replace any commas inside Description or Notes with spaces or dashes so columns never shift.
6. Choose Category from this list (use "Income" for deposits/paychecks, or the closest match): ${cats.join(', ')}, Miscellaneous.
7. Choose Method from this list (or closest match): ${methods.join(', ')}.
8. Set User to "${defaultUser}", Necessity to an integer 1-5 (5 = essential, 3 = normal, 1 = discretionary/impulse), Notes to blank or short merchant note, Reimbursed to 0, and ReimbursementAmount to 0.`;

                    return (
                      <>
                        <Code block style={{ backgroundColor: '#09090B', color: '#E4E4E7', fontSize: '0.72rem', maxHeight: 220, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                          {llmPromptText}
                        </Code>
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                          <Button
                            size="xs"
                            color="teal"
                            variant="light"
                            leftSection={<IconCopy size="0.85rem" />}
                            onClick={() => {
                              navigator.clipboard.writeText(llmPromptText);
                              setDemoNotice("LLM Bank Screenshot prompt copied to clipboard.");
                              setTimeout(() => setDemoNotice(null), 3000);
                            }}
                          >
                            COPY LLM PROMPT
                          </Button>
                          <Group gap="xs">
                            <Button
                              size="xs"
                              color="cyan"
                              variant="light"
                              leftSection={<IconUpload size="0.85rem" />}
                              onClick={openPasteCsvModal}
                            >
                              PASTE CSV TEXT
                            </Button>
                            <Button
                              size="xs"
                              color="gray"
                              variant="subtle"
                              leftSection={<IconFile size="0.85rem" />}
                              onClick={() => {
                                setOpenSettingsSections(prev => prev.includes('data-backups') ? prev : [...prev, 'data-backups']);
                                setTimeout(() => document.getElementById('settings-csv-import')?.click(), 120);
                              }}
                            >
                              UPLOAD .CSV FILE
                            </Button>
                          </Group>
                        </Group>
                      </>
                    );
                  })()}
                </Stack>
              </Paper>

                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
</Accordion>
            </Stack>
            );
          })()}

          {/* VIEW: ABOUT & CHANGELOG */}
          {view === 'info' && (
            <Stack gap="xl">
              {/* Comprehensive Financial Calculation & Math Guide (Documentation) */}
              <Paper p="lg" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" mb="xs" wrap="wrap">
                  <div>
                    <Title order={4} style={{ color: ACCENT_COLOR }}>Financial Calculation &amp; Math Guide</Title>
                    <Text size="xs" c="dimmed">
                      Transparent breakdown of how BudgetStar calculates pacing, monthly averages, and budget limits.
                    </Text>
                  </div>
                  <Badge color="teal" variant="light">Documentation</Badge>
                </Group>

                <Stack gap="md" mt="sm">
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
                    <Text fw={700} size="xs" c="teal.4">2. Daily Pace Limit &amp; Target</Text>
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

              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                  <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <ThemeIcon variant="light" color={nextcloudConfig.configured ? 'teal' : 'cyan'} size="md">
                        <IconCloud size="1.2rem" />
                      </ThemeIcon>
                      <div>
                        <Group gap="xs" align="center">
                          <Title order={4}>Nextcloud WebDAV Integration</Title>
                          <Badge color={nextcloudConfig.configured ? 'teal' : 'gray'} variant="light" size="xs">
                            {nextcloudConfig.configured ? 'CONNECTED' : 'NOT CONFIGURED'}
                          </Badge>
                        </Group>
                        <Text size="xs" c="dimmed">
                          Connect your own Nextcloud server to upload receipts, preview files inline, and save full JSON backups.
                        </Text>
                      </div>
                    </Group>
                    <Button
                      size="xs"
                      variant="light"
                      color="cyan"
                      onClick={() => {
                        setOpenSettingsSections(prev => prev.includes('data-backups') ? prev : [...prev, 'data-backups']);
                        setView('settings');
                      }}
                    >
                      Configure in Settings
                    </Button>
                  </Group>
                </Paper>

              {/* Support Serpilas */}
              <Paper p="md" withBorder style={{ backgroundColor: 'var(--app-bg-surface)', borderColor: 'var(--app-border)' }}>
                <Group justify="space-between" align="center" wrap="wrap">
                  <Group gap="xs">
                    <ThemeIcon variant="light" color="teal" size="md">
                      <IconHeart size="1.2rem" />
                    </ThemeIcon>
                    <div>
                      <Title order={4}>Support Serpilas</Title>
                      <Text size="xs" c="dimmed">
                        BudgetStar is free and ad-free for personal use. Optional contributions help cover server and domain costs.
                      </Text>
                    </div>
                  </Group>
                  <Button
                    component="a"
                    href="https://serpilas.com/support"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="light"
                    color="teal"
                    size="xs"
                    leftSection={<IconHeart size="0.9rem" />}
                  >
                    CHIP IN
                  </Button>
                </Group>
              </Paper>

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
                <Text size="xs" c="dimmed" mb="lg" style={{ lineHeight: 1.6 }}>
                  BudgetStar is vibe-coded with AI assistance, thoroughly human-tested, and self-hosted on real bare-metal hardware. AI automation enables solo builders to craft durable, high-quality, completely free tools without ads, venture capital, or paywalls.
                </Text>

                <Paper p="md" withBorder mb="xl" style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'rgba(251, 146, 60, 0.35)' }}>
                  <Group justify="space-between" align="center" mb="xs" wrap="wrap" gap="xs">
                    <Group gap="xs">
                      <ThemeIcon color="orange" variant="light" size="sm">
                        <IconAlertTriangle size="0.95rem" />
                      </ThemeIcon>
                      <Text fw={700} size="xs" c="orange.4" style={{ letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                        Hardware &amp; Backup Disclosure
                      </Text>
                    </Group>
                    <Button
                      variant="outline"
                      color="teal"
                      size="xs"
                      leftSection={<IconDownload size="0.85rem" />}
                      onClick={handleExportJSON}
                    >
                      DOWNLOAD BACKUP (.JSON)
                    </Button>
                  </Group>
                  <Stack gap="xs">
                    <Text size="xs" c="dimmed" style={{ lineHeight: 1.55 }}>
                      <strong style={{ color: 'var(--app-text)' }}>The Hardware Reality:</strong> Serpilas does not run in a hyperscale enterprise data center. It is hosted on two refurbished consumer desktop computers (<em>Susan</em> and <em>Lenny</em>) with minimal RAID configuration out of a personal home workshop. Because consumer hardware can experience drive failure, power flickers, or physical wear over time, data integrity and 100% permanence cannot be insured against hardware loss.
                    </Text>
                    <Text size="xs" c="dimmed" style={{ lineHeight: 1.55 }}>
                      <strong style={{ color: 'var(--app-text)' }}>Keep Your Own Backups:</strong> BudgetStar gives you full ownership of your records. You can download a complete, unencrypted <code>.json</code> backup of your entire budgeting database at any time and keep a local copy on your computer or phone.
                    </Text>
                  </Stack>
                </Paper>

                <Title order={4} mb="xs">Version History &amp; Changelog</Title>
                <Stack gap="xs">
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.6.0</Text>
                      <Text size="xs" c="teal.4" fw={700}>Current Release</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Major public release promoting the full v2.5.5b–v2.6.0b suite to all users: Tags &amp; Auto-Fill Tag Conditions, Paste CSV / Plain Text Import with Live Preview &amp; Duplicate Detection, Continuous Transactions Log &amp; Sidebar Category Filter, Friendly Ordinal Display Dates, Universal &ldquo;+&rdquo; CreatableDropdown across Business &amp; Personal categories and dropdowns (with blank-by-default Business dropdowns), Modular Business Feature &amp; Field Toggles (Physical/Storage Locations, Listing Channels, Tested Status, Categories, SKU Codes, Tools &amp; Equipment, Business Miles, Invoice Ref #), Unified Business Budget Pools &amp; Reserves tab with inline Pool Editing, Business Dropdown Lists manager (including Vendors &amp; unified Channels), Synced Settings Payment Methods &amp; Categories, Stacked Personal Savings vs. Spending bar charts, Light Mode Switch contrast &amp; theme polish, and cleaner single-user Goal &amp; Asset cards.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.5.4</Text>
                      <Text size="xs" c="dimmed">December 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Public release promoting the full v2.5.1b–v2.5.3b suite plus Dashboard &amp; UX upgrades: Full Nextcloud WebDAV integration in Settings → Data, Import &amp; Backups (step-by-step setup guide, encrypted App Password storage, live Connection Test, 1-click receipt uploads &amp; File Browser in Log Transaction, inline Receipt Preview Modal, and 1-click JSON backups), Customizable Dashboard Widgets &amp; KPI Cards (toggle and reorder Business &amp; Personal metrics including Workshop Tools, Inventory Stock Count, Retail Value, Net Profit, Reserves, Subscriptions, Savings, Assets, and Recent Transactions), Inventory &amp; Tools full Filter &amp; Sort bar with clickable sortable columns, Quick-Create &amp; Auto-Link Workshop Tool on Business Expenses, blank-by-default Payment Methods with + add-on-the-fly, and hardened Nextcloud SSRF &amp; OpenAPI docs.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.5.0</Text>
                      <Text size="xs" c="dimmed">December 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Major public release promoting the full v2.4.5b–v2.4.9b suite: Split Transactions across categories &amp; Budget Pools for both Personal and Business modes, Business Mode Tools &amp; Equipment tracking with strictly separated Product/Tool forms, One-Off vs. Restockable Stock Item toggle, automatic hiding of sold/sold-out items, Revenue/Income Breakdown pie chart in Averages &amp; Trends, Hideable Sidebar Tabs in Settings, 2-column mobile drawer with inline tab reordering, cross-theme dropdown &amp; CreatableDropdown redesign (Dark, Deep Dark, Slate Dark, Light), compact Business Dashboard pool cards, context-aware Business Transaction form, COGS double-counting &amp; internal transfer accuracy fixes, and 3-way Personal Income &amp; Necessity Star Rating controls for all users.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.4.4</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Public release of the v2.4.x series (v2.4.0b–v2.4.4b), including the BudgetStar Business pool auto-allocation rounding fix so 100% of recorded income is distributed in integer cents with any remainder cents assigned to the lowest-percentage pools first.
                    </Text>
                  </Paper>
                  {isBetaActive && (
                    <>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.6.0b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Merged Business Mode&apos;s Department Budget Pools and Reserves &amp; Savings into one unified Budget Pools &amp; Reserves tab (with Budget Pools and Reserves &amp; Checkpoints sub-tabs plus inline Edit on every pool card), added modular Business toggles for Physical/Storage Locations, Listing Channels, Tested Status, Categories, SKU Codes, Tools &amp; Equipment, Business Miles, and Invoice Ref # (minimal defaults for brand-new businesses while preserving existing workspaces), made all Business dropdown lists blank-by-default with the &ldquo;+&rdquo; CreatableDropdown method across the entire app, unified Transaction Channels with Inventory Listing Channels, added a Business Settings → Business Dropdown Lists manager (including Vendors), and fixed Settings Payment Methods &amp; Categories to stay in sync with existing ledger transactions (excluding synthetic Internal transfer tags).
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.7b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Removed default Business Mode categories (including preventing personal defaults like Groceries from carrying over into Business Mode), replaced Business Mode Category selectors with CreatableDropdown (+ add-on-the-fly) across Transaction logging, Split Breakdown, Recurring Expenses, and Tag Conditions while preserving existing user categories, and added a New Product quick-create option directly inside Business Expense transaction logging.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.6b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added the Paste CSV / Plain Text Import &amp; Live Preview Modal (strips markdown/chat noise, previews rows with checkboxes, flags duplicates, auto-applies Tag Conditions, strictly additive), a Continuous unpaginated Transactions Log, a Sidebar Category Filter with color dots and 1-click &ldquo;only&rdquo; / Clear toggles, friendly ordinal display dates (Dec 5th 2026) while keeping DB/API/CSV in YYYY-MM-DD, CSV normalization &amp; Tag Condition support on file uploads, and Averages/Trends/Income/Savings consistency fixes (moving Monthly Savings vs. Spending into Savings, adding Manual-mode Income vs. Spending &amp; Income Breakdown in Income &amp; Cashflow, and adding Business Bank Savings Checkpoints History in Business Savings).
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.5b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Tags (blank-by-default sub-categories with + add-on-the-fly in Log Transaction, clickable Tag badges, search, and Tag filtering in the Transactions Log) and Tag Conditions (Auto-Fill Rules) in Settings → Categories, Accounts &amp; People so selecting a tag like Decoration automatically sets its Category, Necessity Stars (or Budget Pool in Business Mode), and optional Payment Method.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.3b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Full Nextcloud WebDAV API integration: encrypted App Password storage at rest, live Connection Test &amp; automatic folder creation in Settings, direct 1-click receipt/invoice uploads (up to 20 MB) and Nextcloud File Browser picker inside Log Transaction (both Personal &amp; Business modes), authenticated inline Receipt Preview Modal (images &amp; PDFs) right from the Transactions Log, and 1-click Full BudgetStar JSON Backup to Nextcloud.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.2b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a full Filter &amp; Sort bar and clickable sortable column headers to both Inventory and Tools &amp; Equipment catalogs (dynamic Category, Location, Channel/State, Tested Status, Item Type/Stock, and Qty filters built from your actual items with 1-click Reset, plus natural A–Z/numeric sorting by name, category, location, cost, sale price, unit margin, qty, or recently added), renamed the For Sale tab to Inventory for non-sale parts and supplies, and removed bloated default Tool Category/Location dropdown presets so fields start blank with a + button to add.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.5.1b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Quick-Create &amp; Auto-Link Workshop Tool right inside Business Expense logging: select an existing tool or click New Tool to create and link a tool (pre-filled from your expense description and cost) directly as you log or save the purchase, with dedicated teal Tool badges in the Transactions Log.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.9b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Split Transactions for both Personal and Business modes (split one store receipt across multiple categories and Budget Pools with live remaining balance, Fill remaining, linked Split badges, and full split editing), strictly separated Products and Tools forms/handlers (fixing Tools opening the Product form and removing Tested Status/Condition from Tools), added a Revenue / Income Breakdown pie chart (with Rankings view and Group By selector) to Averages &amp; Trends, added a hide/show eye toggle next to the up/down arrows in Settings → Sidebar Tab Order &amp; Visibility, removed the redundant Revenue &amp; Cashflow tab and dead Business Settings in Business Mode, made Log Business Transaction hide irrelevant fields per transaction type, renamed Inventory Source Location to Location, excluded Internal Transfers from spending/charts, and prevented double-counting inventory COGS across both frontend and backend.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.8b</Text>
                          <Text size="xs" c="dimmed">December 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Business Mode Tools &amp; Equipment tracking as a dedicated sub-tab inside Inventory &amp; Tools (backed by the same inventory storage while kept separate from For-Sale KPIs, low-stock alerts, and sale pickers), added a Stock Item (Restockable) toggle so one-off items never trigger low-stock alerts, automatically hid sold and sold-out items by default with a Show sold toggle, made the Add Product/Tool form collapsible, redesigned dropdown popovers and CreatableDropdown across all four themes (Dark, Deep Dark, Slate Dark, Light), upgraded the Inventory Product picker options, and made Business Dashboard Budget Pool cards more compact by removing verbose descriptions from the dashboard view.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.7b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Redesigned the mobile navigation drawer for better screen-space efficiency: navigation tabs now display in a 2-column grid with an inline Reorder mode (fully synced with Settings → Sidebar Tab Order), and Custom Range dates and Payment Method checkboxes also use 2-column grids on mobile.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.6b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Fixed mobile header wrapping that pushed the hamburger navigation toggle above the top of the screen, updated mobile aspect ratios and responsive radii/heights for Dashboard, Pools, Trends, and Cashflow charts, switched 3-option income mode toggles to stack vertically on mobile, and added horizontal overflow containment.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.5b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a non-blocking warning banner in Pool Management when pool percentages do not total 100% (over- or under-allocated), and normalized the live pool summary fallback so non-snapshot revenue and cash allocations divide by total pool percentage instead of 100.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.4b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Fixed BudgetStar Business pool auto-allocation rounding for uneven percentage splits (e.g. 33% / 33% / 34%) so 100% of recorded income is distributed in integer cents, giving any remainder cents to the lowest-percentage pools first.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.3b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Deep Dark and Slate Dark surface themes alongside 4 new accent colors (Deep Teal, Burnt Ochre, Muted Coral, Dusty Rose), set Eat out to default to 3★ in Category Default Star Ratings, locked Tithing to a fixed 10% rate (removing the percentage selector), merged Income &amp; Cashflow and Income &amp; Tithing into a single unified tab, and fixed Tithing transactions behaving as expenses when Tithing mode is active. Tithing now excludes itself from Dashboard spending totals, category Pie/Ranking charts, Monthly Trend bars, and Necessity breakdown, renders as income (+$) in Purchase Log, and accurately drives Gross/Net Income, comparison charts, and planner tools inside the unified tab.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.2b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Renamed &quot;TOTAL LIVING EXPENSES&quot; on the Income &amp; Cashflow tab to &quot;TOTAL EXPENSES&quot; so it is clear the metric sums all expenses rather than a single category.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.1b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added Default Star Ratings by Category under Settings → Features &amp; Income → Necessity Star Ratings (1★–5★). All categories default to 4★ except Tithing (5★), Rent (5★), and Fun (3★), and users can customize or reset any category&apos;s default star rating anytime.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.4.0b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Defaulted Necessity Rating to 5★ whenever Tithing is selected on transactions, quick-log Tithing actions, recurring auto-logs, and CSV imports without an explicit rating, and fixed Personal Mode initial transaction form defaulting payment method to &quot;Company Cash&quot;.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.9b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a Frequency selector (Monthly by default, Weekly, or Yearly) to Subscriptions &amp; Recurring Overhead with frequency-aware schedule suggestions, auto-logging across monthly/weekly/yearly cycles, and monthly-normalized cost totals.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.8b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a Necessity Star Ratings (1★–5★) toggle in Settings to completely hide star ratings, added Subscription Payment Method &amp; Auto-Log Scheduling (auto-creates recurring transactions on the selected day of the month or day of the week), expanded default Personal payment methods to Cash/Debit/Credit/Bank Transfer, fixed Light Mode table header contrast and Dashboard chart tooltip readability, upgraded CSV import to support quote-escaped fields and BudgetStar 17-column exports, hid Necessity &amp; Reimbursed fields when logging Income, fixed the -1 day timezone shift on transaction/asset dates, and auto-selected newly added payment methods in the sidebar filter.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.7b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a Bank Screenshot to BudgetStar CSV LLM prompt with step-by-step instructions under Serpilas AI &amp; Model Context Protocol (MCP), and reorganized Settings into 5 clearer sections (Display &amp; Navigation, Features &amp; Income, Categories, Accounts &amp; People, Data, Import &amp; Backups, and AI, Prompts &amp; Beta).
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.6b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Removed the separate Income &amp; Baseline Settings section from Personal accounts and consolidated Personal Income Tracking Mode (Expenses Only, Add Income Manually, or Record Tithing) cleanly inside Feature Modules &amp; Simplicity.
                        </Text>
                      </Paper>
                      <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                        <Group justify="space-between">
                          <Text fw={700} size="xs">v2.3.5b</Text>
                          <Text size="xs" c="dimmed">November 2026</Text>
                        </Group>
                        <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                          Added a 3-way Personal Income Tracking Mode selector in Settings allowing users to choose between Expenses Only (None), Add Income Manually, or Record Tithing, hiding income and cashflow tabs when tracking expenses only.
                        </Text>
                      </Paper>
                    </>
                  )}
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.3.4</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Released Tithing &amp; Income Inference to the public: toggleable in Feature Modules and Income Settings with a dedicated Income &amp; Tithing view (5-card KPI summary, Monthly Income vs. Spending comparison chart, interactive Tithing &amp; Income Planner, automatic Tithing category provisioning, and variable pace baseline exclusion). Also prevented offline sample/demo data from automatically uploading into new Clerk cloud accounts on sign-up.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.3.3</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
                    </Group>
                    <Text size="xs" c="dimmed" mt={2} style={{ lineHeight: 1.5 }}>
                      Promoted the Business Workshop &amp; Budget Pools beta suite (v2.3.1b–v2.3.3b) to the public release: flexible Income Allocation (Auto-Split vs. Direct to Pool), True Envelope Department Budget Pools with Live Balances ($) and What-If Calculator, Business Reserves &amp; Savings, inline New Product quick-creator, searchable creatable business dropdowns, toggleable SKUs, and employee payout &amp; reimbursement reconciliation.
                    </Text>
                  </Paper>
                  <Paper p="xs" withBorder style={{ backgroundColor: 'var(--app-bg-elevated)', borderColor: 'var(--app-border-subtle)' }}>
                    <Group justify="space-between">
                      <Text fw={700} size="xs">v2.3.0</Text>
                      <Text size="xs" c="dimmed">November 2026</Text>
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

    {/* Hidden File Inputs for Nextcloud Uploads */}
    <input
      ref={ncTxUploadInputRef}
      type="file"
      accept="image/*,.pdf,.txt,.csv,.xlsx,.xls,.doc,.docx,.json"
      style={{ display: 'none' }}
      onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const dateStr = form.date ? dayjs(form.date).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
        const descSlug = (form.description || '').trim().slice(0, 32);
        const prefix = descSlug ? `${dateStr}_${descSlug}` : dateStr;
        await handleNextcloudFileUpload(f, nextcloudConfig.receipts_folder || '/BudgetStar/Receipts', prefix, (uploaded) => {
          setForm(prev => ({
            ...prev,
            nextcloud_file_path: uploaded.path || '',
            nextcloud_file_url: uploaded.url || ''
          }));
        });
      }}
    />
    <input
      ref={ncBrowserUploadInputRef}
      type="file"
      accept="image/*,.pdf,.txt,.csv,.xlsx,.xls,.doc,.docx,.json"
      style={{ display: 'none' }}
      onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        await handleNextcloudFileUpload(f, ncBrowserPath || nextcloudConfig.receipts_folder || '/BudgetStar/Receipts', '', () => {
          loadNextcloudFolder(ncBrowserPath);
        });
      }}
    />
    <input
      ref={ncProductUploadInputRef}
      type="file"
      accept="image/*,.pdf"
      style={{ display: 'none' }}
      onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const baseFolder = (nextcloudConfig.receipts_folder || '/BudgetStar/Receipts').replace(/\/+$/, '');
        const slug = (productForm.name || 'product').trim().slice(0, 32);
        await handleNextcloudFileUpload(f, `${baseFolder}/Inventory`, slug, (uploaded) => {
          setProductForm(prev => ({
            ...prev,
            nextcloud_folder_path: uploaded.path || '',
            image_url: uploaded.url || ''
          }));
        });
      }}
    />
    <input
      ref={ncToolUploadInputRef}
      type="file"
      accept="image/*,.pdf"
      style={{ display: 'none' }}
      onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const baseFolder = (nextcloudConfig.receipts_folder || '/BudgetStar/Receipts').replace(/\/+$/, '');
        const slug = (toolForm.name || 'tool').trim().slice(0, 32);
        await handleNextcloudFileUpload(f, `${baseFolder}/Tools`, slug, (uploaded) => {
          setToolForm(prev => ({
            ...prev,
            nextcloud_folder_path: uploaded.path || '',
            image_url: uploaded.url || ''
          }));
        });
      }}
    />

    {/* Nextcloud File Browser & Picker Modal */}
    <Modal
      opened={ncBrowserOpen}
      onClose={() => setNcBrowserOpen(false)}
      title={
        <Group gap="xs">
          <ThemeIcon variant="light" color="cyan" size="sm">
            <IconCloud size="0.95rem" />
          </ThemeIcon>
          <Text fw={700} size="sm">
            {ncBrowserMode === 'select_tx'
              ? 'Select Receipt / File from Nextcloud'
              : ncBrowserMode === 'select_product'
                ? 'Select Product Photo from Nextcloud'
                : ncBrowserMode === 'select_tool'
                  ? 'Select Tool Photo / Receipt from Nextcloud'
                  : 'Nextcloud Files'}
          </Text>
        </Group>
      }
      size="lg"
      centered
    >
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
            <Button
              size="xs"
              variant="default"
              disabled={!ncBrowserParent || ncBrowserPath === '/' || ncBrowserLoading}
              leftSection={<IconChevronLeft size="0.85rem" />}
              onClick={() => ncBrowserParent && loadNextcloudFolder(ncBrowserParent)}
            >
              Up
            </Button>
            <Code style={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {ncBrowserPath}
            </Code>
          </Group>
          <Group gap="xs">
            <Button
              size="xs"
              variant="light"
              color="cyan"
              loading={ncUploading}
              leftSection={<IconCloudUpload size="0.85rem" />}
              onClick={() => ncBrowserUploadInputRef.current?.click()}
            >
              Upload Here
            </Button>
            <ActionIcon
              size="sm"
              variant="subtle"
              color="gray"
              loading={ncBrowserLoading}
              onClick={() => loadNextcloudFolder(ncBrowserPath)}
              title="Refresh folder"
            >
              <IconRefresh size="0.9rem" />
            </ActionIcon>
          </Group>
        </Group>

        {ncBrowserError && (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size="1rem" />}>
            <Text size="xs">{ncBrowserError}</Text>
          </Alert>
        )}

        <ScrollArea.Autosize mah={380}>
          {ncBrowserLoading ? (
            <Text size="sm" c="dimmed" ta="center" py="xl">Loading Nextcloud folder...</Text>
          ) : ncBrowserItems.length === 0 ? (
            <Text size="sm" c="dimmed" ta="center" py="xl">
              This folder is empty. Click <strong>Upload Here</strong> to add a file.
            </Text>
          ) : (
            <Stack gap={4}>
              {ncBrowserItems.map((item) => {
                const isImg = (item.content_type || '').startsWith('image/');
                return (
                  <Paper
                    key={item.path}
                    p="xs"
                    withBorder
                    style={{
                      backgroundColor: 'var(--app-bg-elevated)',
                      borderColor: 'var(--app-border-subtle)',
                      cursor: item.is_dir ? 'pointer' : 'default'
                    }}
                    onClick={() => {
                      if (item.is_dir) loadNextcloudFolder(item.path);
                    }}
                  >
                    <Group justify="space-between" wrap="nowrap" gap="xs">
                      <Group gap="xs" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
                        <ThemeIcon size="sm" variant="light" color={item.is_dir ? 'yellow' : isImg ? 'teal' : 'cyan'}>
                          {item.is_dir ? <IconFolder size="0.9rem" /> : isImg ? <IconPhoto size="0.9rem" /> : <IconFile size="0.9rem" />}
                        </ThemeIcon>
                        <Box style={{ minWidth: 0, flex: 1 }}>
                          <Text size="sm" fw={500} truncate>{item.name}</Text>
                          <Text size="xs" c="dimmed" truncate>
                            {item.is_dir ? 'Folder' : formatFileSize(item.size)}
                            {item.last_modified ? ` · ${item.last_modified}` : ''}
                          </Text>
                        </Box>
                      </Group>
                      <Group gap={4} wrap="nowrap" onClick={(e) => e.stopPropagation()}>
                        {item.is_dir ? (
                          <Button size="compact-xs" variant="subtle" onClick={() => loadNextcloudFolder(item.path)}>
                            Open
                          </Button>
                        ) : (
                          <>
                            <ActionIcon
                              size="sm"
                              variant="subtle"
                              color="teal"
                              title="Preview file"
                              onClick={() => openNextcloudPreview(item.path, item.url, item.name)}
                            >
                              <IconEye size="0.95rem" />
                            </ActionIcon>
                            {(ncBrowserMode === 'select_tx' || ncBrowserMode === 'select_product' || ncBrowserMode === 'select_tool') && (
                              <Button
                                size="compact-xs"
                                color="cyan"
                                onClick={() => {
                                  if (ncBrowserMode === 'select_tx') {
                                    setForm(prev => ({
                                      ...prev,
                                      nextcloud_file_path: item.path,
                                      nextcloud_file_url: item.url || ''
                                    }));
                                  } else if (ncBrowserMode === 'select_product') {
                                    setProductForm(prev => ({
                                      ...prev,
                                      nextcloud_folder_path: item.path,
                                      image_url: item.url || ''
                                    }));
                                  } else if (ncBrowserMode === 'select_tool') {
                                    setToolForm(prev => ({
                                      ...prev,
                                      nextcloud_folder_path: item.path,
                                      image_url: item.url || ''
                                    }));
                                  }
                                  setNcBrowserOpen(false);
                                }}
                              >
                                Select
                              </Button>
                            )}
                          </>
                        )}
                      </Group>
                    </Group>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </ScrollArea.Autosize>
      </Stack>
    </Modal>

    {/* Nextcloud Authenticated Inline Receipt Preview Modal */}
    <Modal
      opened={ncPreviewOpen}
      onClose={closeNextcloudPreview}
      title={
        <Group gap="xs" wrap="nowrap">
          <ThemeIcon variant="light" color="teal" size="sm">
            <IconPaperclip size="0.9rem" />
          </ThemeIcon>
          <Text fw={700} size="sm" truncate>{ncPreviewFile?.name || 'Receipt Preview'}</Text>
        </Group>
      }
      size="xl"
      centered
    >
      <Stack gap="sm">
        {ncPreviewLoading ? (
          <Text size="sm" c="dimmed" ta="center" py="xl">Fetching file securely from Nextcloud...</Text>
        ) : ncPreviewError ? (
          <Alert color="red" variant="light" icon={<IconAlertTriangle size="1rem" />}>
            <Text size="xs">{ncPreviewError}</Text>
          </Alert>
        ) : ncPreviewFile?.blobUrl ? (
          <>
            {(ncPreviewFile.contentType || '').startsWith('image/') ? (
              <Box style={{ textAlign: 'center', maxHeight: '65vh', overflow: 'auto' }}>
                <img
                  src={ncPreviewFile.blobUrl}
                  alt={ncPreviewFile.name}
                  style={{ maxWidth: '100%', maxHeight: '62vh', borderRadius: 8, objectFit: 'contain' }}
                />
              </Box>
            ) : (ncPreviewFile.contentType || '').includes('pdf') ? (
              <iframe
                src={ncPreviewFile.blobUrl}
                title={ncPreviewFile.name}
                style={{ width: '100%', height: '65vh', border: '1px solid var(--app-border)', borderRadius: 8 }}
              />
            ) : (
              <Paper p="lg" withBorder ta="center" style={{ backgroundColor: 'var(--app-bg-elevated)' }}>
                <Text size="sm" fw={600}>{ncPreviewFile.name}</Text>
                <Text size="xs" c="dimmed" mt={4}>
                  Inline preview is not available for {ncPreviewFile.contentType || 'this file type'}. Click Download below to view it.
                </Text>
              </Paper>
            )}
            <Group justify="space-between" wrap="wrap" gap="xs">
              <Code style={{ fontSize: '0.72rem' }}>{ncPreviewFile.path}</Code>
              <Group gap="xs">
                <Button
                  size="xs"
                  variant="light"
                  color="teal"
                  component="a"
                  href={ncPreviewFile.blobUrl}
                  download={ncPreviewFile.name}
                  leftSection={<IconDownload size="0.85rem" />}
                >
                  Download
                </Button>
                {ncPreviewFile.url && (
                  <Button
                    size="xs"
                    variant="default"
                    component="a"
                    href={ncPreviewFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    leftSection={<IconExternalLink size="0.85rem" />}
                  >
                    Open in Nextcloud
                  </Button>
                )}
              </Group>
            </Group>
          </>
        ) : null}
      </Stack>
    </Modal>

    {/* Paste CSV / Plain Text Import & Live Preview Modal (v2.5.6b Beta) */}
    <input
      ref={csvModalFileInputRef}
      type="file"
      accept=".csv,.txt"
      style={{ display: 'none' }}
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          setCsvPasteText(String(ev.target.result || ''));
          setCsvPasteResult(null);
        };
        reader.readAsText(f);
      }}
    />
    <Modal
      opened={csvPasteModalOpen}
      onClose={() => !csvPasteImporting && setCsvPasteModalOpen(false)}
      title={
        <Group gap="xs" wrap="wrap">
          <ThemeIcon variant="light" color="cyan" size="sm">
            <IconUpload size="0.9rem" />
          </ThemeIcon>
          <Text fw={700} size="sm">Paste CSV / Plain Text Import</Text>
          <Badge size="xs" variant="light" color="teal">APPENDS ONLY — NEVER REPLACES</Badge>
        </Group>
      }
      size="xl"
      centered
    >
      {(() => {
        const rows = csvPastePreview.rows;
        const selectedCount = rows.filter(r => csvPasteSelectedKeys[r.key]).length;
        const dupCount = rows.filter(r => r.isPossibleDuplicate).length;
        const allSelected = rows.length > 0 && selectedCount === rows.length;

        return (
          <Stack gap="sm">
            <Group justify="space-between" align="center" wrap="wrap" gap="xs">
              <Text size="xs" c="dimmed">
                Paste plain text directly from ChatGPT, Claude, or Gemini (markdown <code>```csv</code> fences and extra chat lines are stripped automatically).
              </Text>
              <Group gap="xs">
                <Button
                  size="compact-xs"
                  variant="light"
                  color="cyan"
                  leftSection={<IconCopy size="0.8rem" />}
                  onClick={handlePasteFromClipboard}
                >
                  Paste Clipboard
                </Button>
                <Button
                  size="compact-xs"
                  variant="default"
                  leftSection={<IconFile size="0.8rem" />}
                  onClick={() => csvModalFileInputRef.current?.click()}
                >
                  Load .csv File
                </Button>
                {csvPasteText && (
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="gray"
                    onClick={() => { setCsvPasteText(''); setCsvPasteResult(null); }}
                  >
                    Clear
                  </Button>
                )}
              </Group>
            </Group>

            <Textarea
              minRows={5}
              maxRows={8}
              autosize
              placeholder={`Paste ChatGPT output or raw CSV here, e.g.:\nDate,Description,Amount,Category,Method,User,Necessity,Notes\n2026-12-06,Trader Joes,64.20,Groceries,Credit Card,User 1,5,Weekly groceries`}
              value={csvPasteText}
              onChange={(e) => { setCsvPasteText(e.currentTarget.value); setCsvPasteResult(null); }}
              styles={{ input: { fontFamily: 'monospace', fontSize: '0.76rem' } }}
            />

            {csvPasteResult && (
              <Alert
                color={csvPasteResult.ok ? 'teal' : 'red'}
                variant="light"
                icon={csvPasteResult.ok ? <IconCheck size="1rem" /> : <IconAlertTriangle size="1rem" />}
              >
                <Text size="xs">{csvPasteResult.message}</Text>
              </Alert>
            )}

            {csvPasteText.trim().length > 0 && (
              <>
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap={6} wrap="wrap">
                    <Badge size="xs" variant="light" color={selectedCount > 0 ? 'teal' : 'gray'}>
                      {selectedCount} of {rows.length} selected to add
                    </Badge>
                    {dupCount > 0 && (
                      <Badge size="xs" variant="light" color="orange">
                        {dupCount} possible duplicate{dupCount === 1 ? '' : 's'}
                      </Badge>
                    )}
                    {csvPastePreview.skippedCount > 0 && (
                      <Badge size="xs" variant="light" color="gray">
                        {csvPastePreview.skippedCount} skipped line{csvPastePreview.skippedCount === 1 ? '' : 's'}
                      </Badge>
                    )}
                  </Group>
                  {rows.length > 0 && (
                    <Group gap="xs">
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color="gray"
                        onClick={() => {
                          const next = {};
                          rows.forEach(r => { next[r.key] = !allSelected; });
                          setCsvPasteSelectedKeys(next);
                        }}
                      >
                        {allSelected ? 'Deselect All' : 'Select All'}
                      </Button>
                      {dupCount > 0 && (
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          color="orange"
                          onClick={() => {
                            const next = { ...csvPasteSelectedKeys };
                            rows.forEach(r => { if (r.isPossibleDuplicate) next[r.key] = false; });
                            setCsvPasteSelectedKeys(next);
                          }}
                        >
                          Skip Duplicates
                        </Button>
                      )}
                    </Group>
                  )}
                </Group>

                {rows.length === 0 ? (
                  <Alert color="yellow" variant="light" icon={<IconAlertTriangle size="1rem" />}>
                    <Text size="xs">
                      No valid transaction rows detected yet. Make sure each line includes at least a <strong>Date</strong>, <strong>Description</strong>, and <strong>Amount</strong> separated by commas.
                    </Text>
                  </Alert>
                ) : (
                  <ScrollArea.Autosize mah={300}>
                    <Table striped withTableBorder styles={{ td: { fontSize: '0.78rem', padding: '6px 8px' }, th: { fontSize: '0.72rem', padding: '6px 8px' } }}>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th style={{ width: 32 }}></Table.Th>
                          <Table.Th>Date</Table.Th>
                          <Table.Th>Description</Table.Th>
                          <Table.Th>Category</Table.Th>
                          <Table.Th>Method</Table.Th>
                          <Table.Th style={{ textAlign: 'right' }}>Amount</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {rows.map(r => {
                          const checked = Boolean(csvPasteSelectedKeys[r.key]);
                          const p = r.payload;
                          return (
                            <Table.Tr key={r.key} style={{ opacity: checked ? 1 : 0.45 }}>
                              <Table.Td>
                                <Checkbox
                                  size="xs"
                                  checked={checked}
                                  onChange={(e) => setCsvPasteSelectedKeys(prev => ({ ...prev, [r.key]: e.currentTarget.checked }))}
                                />
                              </Table.Td>
                              <Table.Td ff="monospace" style={{ whiteSpace: 'nowrap' }}>{formatDisplayDate(p.date)}</Table.Td>
                              <Table.Td>
                                <Group gap={5} wrap="wrap" align="center">
                                  <Text size="xs" fw={600}>{p.description}</Text>
                                  {p.tag && (
                                    <Badge size="xs" variant="light" color="grape" leftSection={<IconTag size="0.62rem" />}>
                                      {p.tag}
                                    </Badge>
                                  )}
                                  {r.isExactDuplicate ? (
                                    <Badge size="xs" variant="filled" color="orange" title="Exact Date + Amount + Description already exists (auto-unchecked)">
                                      Exact Duplicate
                                    </Badge>
                                  ) : r.isPossibleDuplicate ? (
                                    <Badge size="xs" variant="light" color="orange" title="Same Date + Amount already exists in ledger">
                                      Possible Duplicate
                                    </Badge>
                                  ) : null}
                                  {r.ruleApplied && (
                                    <Badge size="xs" variant="light" color="teal">Rule Applied</Badge>
                                  )}
                                </Group>
                                {p.notes && <Text size="11px" c="dimmed">{p.notes}</Text>}
                              </Table.Td>
                              <Table.Td>
                                <Badge size="xs" variant="outline" color="gray">{p.category}</Badge>
                              </Table.Td>
                              <Table.Td>{p.method || '—'}</Table.Td>
                              <Table.Td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'monospace' }}>
                                ${p.amount.toFixed(2)}
                              </Table.Td>
                            </Table.Tr>
                          );
                        })}
                      </Table.Tbody>
                    </Table>
                  </ScrollArea.Autosize>
                )}
              </>
            )}

            <Group justify="flex-end" gap="xs" mt="xs">
              <Button
                size="xs"
                variant="default"
                disabled={csvPasteImporting}
                onClick={() => setCsvPasteModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="xs"
                color="teal"
                loading={csvPasteImporting}
                disabled={selectedCount === 0 || csvPasteImporting}
                leftSection={<IconCheck size="0.9rem" />}
                onClick={handleConfirmPasteCsvImport}
              >
                Add {selectedCount} Transaction{selectedCount === 1 ? '' : 's'} (Append)
              </Button>
            </Group>
          </Stack>
        );
      })()}
    </Modal>
    </>
  );
}