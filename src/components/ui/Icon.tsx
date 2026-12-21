import { 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  X,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  FileText,
  Trash2,
  RefreshCw,
  Home,
  BarChart2,
  History,
  Settings,
  Leaf,
  Zap,
  Calculator,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Building,
  House,
  Warehouse,
  Search,
  Filter,
  Eye,
  Edit,
  Copy,
  ExternalLink,
  Menu,
  Sun,
  Moon,
} from 'lucide-react';

export type IconName = 
  | 'check-circle'
  | 'alert-triangle'
  | 'alert-circle'
  | 'info'
  | 'x'
  | 'chevron-down'
  | 'chevron-up'
  | 'download'
  | 'upload'
  | 'file-text'
  | 'trash-2'
  | 'refresh-cw'
  | 'home'
  | 'bar-chart-2'
  | 'history'
  | 'settings'
  | 'leaf'
  | 'zap'
  | 'calculator'
  | 'arrow-up-right'
  | 'arrow-down-right'
  | 'clock'
  | 'building'
  | 'house'
  | 'warehouse'
  | 'search'
  | 'filter'
  | 'eye'
  | 'edit'
  | 'copy'
  | 'external-link'
  | 'menu'
  | 'sun'
  | 'moon';

const iconMap: Record<IconName, React.ComponentType<{ className?: string }>> = {
  'check-circle': CheckCircle,
  'alert-triangle': AlertTriangle,
  'alert-circle': AlertCircle,
  'info': Info,
  'x': X,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  'download': Download,
  'upload': Upload,
  'file-text': FileText,
  'trash-2': Trash2,
  'refresh-cw': RefreshCw,
  'home': Home,
  'bar-chart-2': BarChart2,
  'history': History,
  'settings': Settings,
  'leaf': Leaf,
  'zap': Zap,
  'calculator': Calculator,
  'arrow-up-right': ArrowUpRight,
  'arrow-down-right': ArrowDownRight,
  'clock': Clock,
  'building': Building,
  'house': House,
  'warehouse': Warehouse,
  'search': Search,
  'filter': Filter,
  'eye': Eye,
  'edit': Edit,
  'copy': Copy,
  'external-link': ExternalLink,
  'menu': Menu,
  'sun': Sun,
  'moon': Moon,
};

interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className = 'w-5 h-5' }: IconProps) {
  const Component = iconMap[name];
  if (!Component) {
    console.warn(`Icon "${name}" not found`);
    return null;
  }
  return <Component className={className} aria-hidden="true" />;
}