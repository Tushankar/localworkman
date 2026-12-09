import { HugeiconsIcon } from '@hugeicons/react';
import {
  AddCircleIcon,
  AlertCircleIcon,
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  AuctionIcon,
  Bookmark01Icon,
  Briefcase01Icon,
  Calendar03Icon,
  CallingIcon,
  Camera01Icon,
  Cancel01Icon,
  ClipboardIcon,
  Clock01Icon,
  CreditCardIcon,
  Delete02Icon,
  Download01Icon,
  File01Icon,
  Flag01Icon,
  Globe02Icon,
  Gps01Icon,
  HierarchySquare01Icon,
  Home01Icon,
  Image01Icon,
  InboxIcon as HugeInboxIcon,
  Invoice01Icon,
  JusticeScale01Icon,
  LanguagesIcon as HugeLanguagesIcon,
  Layers01Icon,
  LayoutThreeColumnIcon,
  LinkSquare01Icon,
  Location01Icon,
  LockIcon as HugeLockIcon,
  Logout01Icon,
  Menu01Icon,
  Message01Icon,
  MessageMultiple01Icon,
  Moon02Icon,
  Notification01Icon,
  Package01Icon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PencilEdit01Icon,
  PlusSignIcon,
  DashboardSquare01Icon,
  Search01Icon,
  SecurityCheckIcon,
  SentIcon,
  Settings01Icon,
  Share01Icon,
  Shield01Icon,
  SlidersHorizontalIcon,
  SparklesIcon,
  StarIcon as HugeStarIcon,
  Store01Icon,
  Sun01Icon,
  Tag01Icon,
  TaskDone01Icon,
  ThumbsUpIcon as HugeThumbsUpIcon,
  Tick02Icon,
  ToolsIcon,
  Upload01Icon,
  User02Icon,
  UserGroupIcon,
  UserSettings01Icon,
} from '@hugeicons/core-free-icons';

const huge = (icon, defaultSize = 16, defaultStroke = 1.65) =>
  function HugeIcon({ size = defaultSize, strokeWidth = defaultStroke, ...rest }) {
    return <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} color="currentColor" aria-hidden="true" {...rest} />;
  };

const Svg = ({ size = 16, strokeWidth = 1.65, viewBox = '0 0 24 24', children }) => (
  <svg width={size} height={size} viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const HomeIcon = huge(Home01Icon, 18);
export const PlusCircleIcon = huge(AddCircleIcon, 18);
export const ChatIcon = huge(Message01Icon, 18);
export const CardIcon = huge(CreditCardIcon, 18);
export const PinIcon = huge(Location01Icon, 18);
export const LocateFixedIcon = huge(Gps01Icon, 16, 1.75);
export const LayersIcon = huge(Layers01Icon, 16);
export const ShieldIcon = huge(Shield01Icon, 16);
export const ChevronLeftIcon = huge(ArrowLeft01Icon, 16, 1.9);
export const ChevronRightIcon = huge(ArrowRight01Icon, 16, 1.9);
export const UserIcon = huge(User02Icon, 17);

export const BellIcon = ({ size = 20, strokeWidth = 1.65 }) => (
  <Svg size={size} strokeWidth={strokeWidth} viewBox="0 0 28 28">
    <circle cx="14" cy="4.6" r="1.45" />
    <path d="M8.3 12.2a5.7 5.7 0 0 1 11.4 0c0 3.7 1.15 5.9 2.65 7.45H5.65c1.5-1.55 2.65-3.75 2.65-7.45Z" />
    <path d="M11.8 19.65a2.2 2.2 0 0 0 4.4 0" />
    <path d="M6.1 8.4a9.2 9.2 0 0 0-1.65 5.1" />
    <path d="M21.9 8.4a9.2 9.2 0 0 1 1.65 5.1" />
  </Svg>
);

export const UsersIcon = huge(UserGroupIcon, 18);
export const BriefcaseIcon = huge(Briefcase01Icon, 18);
export const StarIcon = huge(HugeStarIcon, 18);
export const SettingsIcon = huge(Settings01Icon, 18);
export const LogoutIcon = huge(Logout01Icon, 17);
export const FlagIcon = huge(Flag01Icon, 17);
export const GlobeIcon = huge(Globe02Icon, 18);
export const LanguagesIcon = huge(HugeLanguagesIcon, 18);

export function LanguageIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.5 3.5h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1.2v2.4l-2.6-2.4H10.5" />
      <path
        d="M3.5 9.5h8.5a1.8 1.8 0 0 1 1.8 1.8v5.9a1.8 1.8 0 0 1-1.8 1.8H7.3L4.7 21.5V19H3.5a1.8 1.8 0 0 1-1.8-1.8v-5.9a1.8 1.8 0 0 1 1.8-1.8Z"
        fill="var(--pt-lang-fill, var(--color-paper))"
      />
      <path d="M5.7 16.7 7.75 11.7 9.8 16.7M6.35 15.1h2.8" strokeWidth="1.45" />
      <path d="M14.2 6.4c1.1-.4 2.1.2 1.7 1.1-.3.6-.9.8-1.4.8.8.1 1.4.7 1.3 1.5-.1.9-.9 1.4-1.9 1.2-.5-.1-.9-.3-1.1-.6M16 8.3h2.1M18.1 5.8v5.1M13.5 5.8h5.3" strokeWidth="1.3" />
    </svg>
  );
}

export const TagIcon = huge(Tag01Icon, 18);
export const ChartIcon = huge(Analytics01Icon, 18);
export const FileIcon = huge(File01Icon, 18);
export const AlertIcon = huge(AlertCircleIcon, 16);
export const ListIcon = huge(ClipboardIcon, 18);
export const SendIcon = huge(SentIcon, 16);
export const PhoneIcon = huge(CallingIcon, 16);
export const ClockIcon = huge(Clock01Icon, 16);
export const ShareIcon = huge(Share01Icon, 16);
export const BookmarkIcon = huge(Bookmark01Icon, 16);
export const ThumbsUpIcon = huge(HugeThumbsUpIcon, 16);
export const CameraIcon = huge(Camera01Icon, 16);

export const StarFilledIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

export const VerifiedSealIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1d4ed8" />
    <path d="M8.5 12.2l2.3 2.3 4.8-4.8" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---- Portal & 21st.dev Hugeicons ----
export const CalendarIcon = huge(Calendar03Icon, 18);
export const InboxIcon = huge(HugeInboxIcon, 18);
export const StoreIcon = huge(Store01Icon, 18);
export const CheckIcon = huge(Tick02Icon, 16, 1.9);
export const XIcon = huge(Cancel01Icon, 18);
export const MenuIcon = huge(Menu01Icon, 20);
export const PlusIcon = huge(PlusSignIcon, 16, 1.85);
export const SlidersIcon = huge(SlidersHorizontalIcon, 18);
export const ExternalLinkIcon = huge(LinkSquare01Icon, 16);

// Sidebar collapse/expand
export const PanelLeftIcon = ({ open = true, size = 18, strokeWidth = 1.65, ...rest }) => (
  <HugeiconsIcon
    icon={open ? PanelLeftCloseIcon : PanelLeftOpenIcon}
    size={size}
    strokeWidth={strokeWidth}
    color="currentColor"
    aria-hidden="true"
    {...rest}
  />
);

export const ChevronDownIcon = huge(ArrowDown01Icon, 15, 1.9);
export const SearchIcon = huge(Search01Icon, 17);
export const DownloadIcon = huge(Download01Icon, 16);
export const UploadIcon = huge(Upload01Icon, 16);
export const LockIcon = huge(HugeLockIcon, 16);
export const ReceiptIcon = huge(Invoice01Icon, 16);
export const GridIcon = huge(DashboardSquare01Icon, 18);
export const ColumnsIcon = huge(LayoutThreeColumnIcon, 16);
export const ImageIcon = huge(Image01Icon, 16);
export const TrashIcon = huge(Delete02Icon, 16);
export const EditIcon = huge(PencilEdit01Icon, 16);
export const ScaleIcon = huge(JusticeScale01Icon, 18);

// Portal-specific semantic icons
export const PortalBellIcon = huge(Notification01Icon, 18);
export const PortalSunIcon = huge(Sun01Icon, 18);
export const PortalMoonIcon = huge(Moon02Icon, 18);
export const PackageIcon = huge(Package01Icon, 18);
export const VerificationIcon = huge(SecurityCheckIcon, 18);
export const MediationIcon = huge(AuctionIcon, 18);
export const WorkforceIcon = huge(ToolsIcon, 18);
export const TaskDoneIcon = huge(TaskDone01Icon, 18);
export const CommunityIcon = huge(MessageMultiple01Icon, 18);
export const SparklesIconSvg = huge(SparklesIcon, 18);
export const UserCogIconSvg = huge(UserSettings01Icon, 18);
export const HierarchyIconSvg = huge(HierarchySquare01Icon, 18);
export const ModerationIcon = huge(Shield01Icon, 18);

export const SunIcon = ({ size = 20, strokeWidth = 1.65 }) => (
  <Svg size={size} strokeWidth={strokeWidth} viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="4.3" />
    <path d="M14 4.8v2.1M14 21.1v2.1M4.8 14h2.1M21.1 14h2.1M7.5 7.5l1.5 1.5M19 19l1.5 1.5M20.5 7.5 19 9M9 19l-1.5 1.5" />
  </Svg>
);

export const MoonIcon = ({ size = 20, strokeWidth = 1.65 }) => (
  <Svg size={size} strokeWidth={strokeWidth} viewBox="0 0 28 28">
    <path d="M20.4 16.5A7.6 7.6 0 0 1 11.5 7.6a7.6 7.6 0 1 0 8.9 8.9Z" />
    <path d="M19.2 5.4v3.4M17.5 7.1h3.4" strokeWidth={Math.max(1.2, strokeWidth - 0.15)} />
    <circle cx="22.1" cy="10.7" r="0.65" fill="currentColor" stroke="none" />
  </Svg>
);
