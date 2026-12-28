/** Every destination in the app, grouped by what the visitor is trying to do. */
import {
  BookOpen,
  Brain,
  CalendarDays,
  ChartColumn,
  Clock,
  Compass,
  Footprints,
  GitBranch,
  GraduationCap,
  HandHeart,
  House,
  Library,
  Map,
  Radio,
  Search,
  Settings,
  Signpost,
  Sofa,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface Section {
  to: string
  label: string
  icon: LucideIcon
  /** "bar" shows on every screen size; "rail" only beside the text on wide screens. */
  pinned?: 'bar' | 'rail'
}

export const SECTION_GROUPS: { title: string; sections: Section[] }[] = [
  {
    title: 'Read and discover',
    sections: [
      { to: '/', label: 'Home', icon: House, pinned: 'bar' },
      { to: '/read', label: 'Read', icon: BookOpen, pinned: 'bar' },
      { to: '/search', label: 'Search', icon: Search, pinned: 'bar' },
      { to: '/start', label: 'Start here', icon: Signpost },
      { to: '/topics', label: 'Topics', icon: Compass, pinned: 'rail' },
      { to: '/seasons', label: 'Seasons', icon: Sun },
      { to: '/words', label: 'Word study', icon: ChartColumn },
      { to: '/map', label: 'Maps', icon: Map },
      { to: '/timeline', label: 'Timeline', icon: Clock },
    ],
  },
  {
    title: 'My rhythm',
    sections: [
      { to: '/library', label: 'Library', icon: Library, pinned: 'bar' },
      { to: '/plans', label: 'Plans', icon: CalendarDays, pinned: 'rail' },
      { to: '/prayer', label: 'Prayer', icon: HandHeart, pinned: 'rail' },
      { to: '/memorize', label: 'Memorize', icon: Brain },
      { to: '/coverage', label: 'Where I’ve been', icon: Footprints },
    ],
  },
  {
    title: 'Together and teaching',
    sections: [
      { to: '/groups', label: 'Groups', icon: Users, pinned: 'rail' },
      { to: '/live', label: 'Live reading', icon: Radio },
      { to: '/family', label: 'Family', icon: Sofa },
      { to: '/lessons', label: 'Lessons', icon: GraduationCap },
      { to: '/diagram', label: 'Diagrams', icon: GitBranch },
    ],
  },
  {
    title: 'App',
    sections: [{ to: '/settings', label: 'Settings', icon: Settings, pinned: 'rail' }],
  },
]

export const SECTIONS = SECTION_GROUPS.flatMap((group) => group.sections)
