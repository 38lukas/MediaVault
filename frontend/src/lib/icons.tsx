// Every icon used in the app is declared here and imported from '@/lib/icons', so all icons live in one spot:
// swap an icon once and it changes everywhere. Do not import from '@mui/icons-material' anywhere else.

import type { ElementType } from 'react';
import { SvgIcon, type SvgIconProps } from '@mui/material';
import type { SortField, TypeFilter } from '@/types/media';
import { default as AcUnitRoundedIcon } from '@mui/icons-material/AcUnitRounded';
import { default as AccountBalanceRoundedIcon } from '@mui/icons-material/AccountBalanceRounded';
import { default as AllInclusiveRoundedIcon } from '@mui/icons-material/AllInclusiveRounded';
import { default as AnimationRoundedIcon } from '@mui/icons-material/AnimationRounded';
import { default as AutoAwesomeRoundedIcon } from '@mui/icons-material/AutoAwesomeRounded';
import { default as BoltRoundedIcon } from '@mui/icons-material/BoltRounded';
import { default as BrushRoundedIcon } from '@mui/icons-material/BrushRounded';
import { default as CalendarMonthRoundedIcon } from '@mui/icons-material/CalendarMonthRounded';
import { default as CelebrationRoundedIcon } from '@mui/icons-material/CelebrationRounded';
import { default as DevicesRoundedIcon } from '@mui/icons-material/DevicesRounded';
import { default as EditCalendarRoundedIcon } from '@mui/icons-material/EditCalendarRounded';
import { default as EditNoteRoundedIcon } from '@mui/icons-material/EditNoteRounded';
import { default as EqualizerRoundedIcon } from '@mui/icons-material/EqualizerRounded';
import { default as EventAvailableRoundedIcon } from '@mui/icons-material/EventAvailableRounded';
import { default as ExploreRoundedIcon } from '@mui/icons-material/ExploreRounded';
import { default as FavoriteRoundedIcon } from '@mui/icons-material/FavoriteRounded';
import { default as HistoryRoundedIcon } from '@mui/icons-material/HistoryRounded';
import { default as HourglassBottomRoundedIcon } from '@mui/icons-material/HourglassBottomRounded';
import { default as HubRoundedIcon } from '@mui/icons-material/HubRounded';
import { default as Inventory2RoundedIcon } from '@mui/icons-material/Inventory2Rounded';
import { default as StarsRoundedIcon } from '@mui/icons-material/StarsRounded';
import { default as TerminalRoundedIcon } from '@mui/icons-material/TerminalRounded';
import { default as SnoozeRoundedIcon } from '@mui/icons-material/SnoozeRounded';
import { default as RecordVoiceOverRoundedIcon } from '@mui/icons-material/RecordVoiceOverRounded';
import { default as LocalFireDepartmentRoundedIcon } from '@mui/icons-material/LocalFireDepartmentRounded';
import { default as LocalFloristRoundedIcon } from '@mui/icons-material/LocalFloristRounded';
import { default as MenuBookRoundedIcon } from '@mui/icons-material/MenuBookRounded';
import { default as MovieRoundedIcon } from '@mui/icons-material/MovieRounded';
import { default as NewReleasesRoundedIcon } from '@mui/icons-material/NewReleasesRounded';
import { default as NightsStayRoundedIcon } from '@mui/icons-material/NightsStayRounded';
import { default as PaletteRoundedIcon } from '@mui/icons-material/PaletteRounded';
import { default as ReplayRoundedIcon } from '@mui/icons-material/ReplayRounded';
import { default as RestoreRoundedIcon } from '@mui/icons-material/RestoreRounded';
import { default as SportsEsportsRoundedIcon } from '@mui/icons-material/SportsEsportsRounded';
import { default as SportsScoreRoundedIcon } from '@mui/icons-material/SportsScoreRounded';
import { default as StarRoundedIcon } from '@mui/icons-material/StarRounded';
import { default as ThumbDownRoundedIcon } from '@mui/icons-material/ThumbDownRounded';
import { default as TodayRoundedIcon } from '@mui/icons-material/TodayRounded';
import { default as TvRoundedIcon } from '@mui/icons-material/TvRounded';
import { default as VideogameAssetRoundedIcon } from '@mui/icons-material/VideogameAssetRounded';
import { default as WeekendRoundedIcon } from '@mui/icons-material/WeekendRounded';
import { default as LayersRoundedIcon } from '@mui/icons-material/LayersRounded';
import { default as MoneyOffRoundedIcon } from '@mui/icons-material/MoneyOffRounded';
import { default as IcecreamRoundedIcon } from '@mui/icons-material/IcecreamRounded';
import { default as RepeatOneRoundedIcon } from '@mui/icons-material/RepeatOneRounded';
import { default as TimerRoundedIcon } from '@mui/icons-material/TimerRounded';
import { default as RocketLaunchRoundedIcon } from '@mui/icons-material/RocketLaunchRounded';
import { default as ThunderstormRoundedIcon } from '@mui/icons-material/ThunderstormRounded';
import { default as BedtimeRoundedIcon } from '@mui/icons-material/BedtimeRounded';
import { default as FaceRetouchingNaturalRoundedIcon } from '@mui/icons-material/FaceRetouchingNaturalRounded';
import { default as PsychologyAltRoundedIcon } from '@mui/icons-material/PsychologyAltRounded';
import { default as CasinoRoundedIcon } from '@mui/icons-material/CasinoRounded';
import { default as LockOpenRoundedIcon } from '@mui/icons-material/LockOpenRounded';
import { default as EggRoundedIcon } from '@mui/icons-material/EggRounded';
import { default as KeyboardRoundedIcon } from '@mui/icons-material/KeyboardRounded';
import { default as WorkspacePremiumRoundedIcon } from '@mui/icons-material/WorkspacePremiumRounded';
import { default as AppsOutlined } from '@mui/icons-material/AppsOutlined';
import { default as AutoAwesomeOutlined } from '@mui/icons-material/AutoAwesomeOutlined';
import { default as CalendarMonthOutlined } from '@mui/icons-material/CalendarMonthOutlined';
import { default as CheckCircleOutlineOutlined } from '@mui/icons-material/CheckCircleOutlineOutlined';
import { default as DateRangeOutlined } from '@mui/icons-material/DateRangeOutlined';
import { default as FlagOutlined } from '@mui/icons-material/FlagOutlined';
import { default as HistoryOutlined } from '@mui/icons-material/HistoryOutlined';
import { default as MenuBookOutlined } from '@mui/icons-material/MenuBookOutlined';
import { default as MovieOutlined } from '@mui/icons-material/MovieOutlined';
import { default as PlayCircleOutlineOutlined } from '@mui/icons-material/PlayCircleOutlineOutlined';
import { default as SortByAlpha } from '@mui/icons-material/SortByAlpha';
import { default as SportsEsportsOutlined } from '@mui/icons-material/SportsEsportsOutlined';
import { default as StarBorder } from '@mui/icons-material/StarBorder';
import { default as TvOutlined } from '@mui/icons-material/TvOutlined';

// ---------------------------------------------------------------- Material icons
export { default as AddIcon } from '@mui/icons-material/Add';
export { default as AppsOutlinedIcon } from '@mui/icons-material/AppsOutlined';
export { default as ArrowBackIcon } from '@mui/icons-material/ArrowBack';
export { default as ArrowDownwardIcon } from '@mui/icons-material/ArrowDownward';
export { default as ArrowForwardIcon } from '@mui/icons-material/ArrowForward';
export { default as ArrowRightAltIcon } from '@mui/icons-material/ArrowRightAlt';
export { default as ArrowUpwardIcon } from '@mui/icons-material/ArrowUpward';
export { default as AutoAwesomeOutlinedIcon } from '@mui/icons-material/AutoAwesomeOutlined';
export { default as EmojiEventsOutlinedIcon } from '@mui/icons-material/EmojiEventsOutlined';
export { default as QuestionMarkRoundedIcon } from '@mui/icons-material/QuestionMarkRounded';
export { default as CasinoOutlinedIcon } from '@mui/icons-material/CasinoOutlined';
export { default as CalendarMonthOutlinedIcon } from '@mui/icons-material/CalendarMonthOutlined';
export { default as CalendarTodayOutlinedIcon } from '@mui/icons-material/CalendarTodayOutlined';
export { default as CheckCircleOutlineOutlinedIcon } from '@mui/icons-material/CheckCircleOutlineOutlined';
export { default as StarIcon } from '@mui/icons-material/Star';
export { default as CheckIcon } from '@mui/icons-material/Check';
export { default as ChevronLeftIcon } from '@mui/icons-material/ChevronLeft';
export { default as ChevronRightIcon } from '@mui/icons-material/ChevronRight';
export { default as CloseIcon } from '@mui/icons-material/Close';
export { default as ContentCopyOutlinedIcon } from '@mui/icons-material/ContentCopyOutlined';
export { default as ContentPasteOutlinedIcon } from '@mui/icons-material/ContentPasteOutlined';
export { default as DateRangeOutlinedIcon } from '@mui/icons-material/DateRangeOutlined';
export { default as DeleteOutlinedIcon } from '@mui/icons-material/DeleteOutlined';
export { default as DownloadIcon } from '@mui/icons-material/Download';
export { default as ImportExportIcon } from '@mui/icons-material/ImportExport';
export { default as DragIndicatorIcon } from '@mui/icons-material/DragIndicator';
export { default as EditOutlinedIcon } from '@mui/icons-material/EditOutlined';
export { default as PaymentsOutlinedIcon } from '@mui/icons-material/PaymentsOutlined';
export { default as LocalOfferOutlinedIcon } from '@mui/icons-material/LocalOfferOutlined';
export { default as ExpandMoreIcon } from '@mui/icons-material/ExpandMore';
export { default as FavoriteBorderIcon } from '@mui/icons-material/FavoriteBorder';
export { default as FavoriteIcon } from '@mui/icons-material/Favorite';
export { default as FilterListOffIcon } from '@mui/icons-material/FilterListOff';
export { default as FlagOutlinedIcon } from '@mui/icons-material/FlagOutlined';
export { default as FormatListBulletedOutlinedIcon } from '@mui/icons-material/FormatListBulletedOutlined';
export { default as HistoryOutlinedIcon } from '@mui/icons-material/HistoryOutlined';
export { default as InfoOutlinedIcon } from '@mui/icons-material/InfoOutlined';
export { default as ErrorOutlineIcon } from '@mui/icons-material/ErrorOutlineOutlined';
export { default as ImageOutlinedIcon } from '@mui/icons-material/ImageOutlined';
export { default as LinkIcon } from '@mui/icons-material/Link';
export { default as OpenInNewIcon } from '@mui/icons-material/OpenInNew';
export { default as ManageSearchIcon } from '@mui/icons-material/ManageSearch';
export { default as WarningAmberIcon } from '@mui/icons-material/WarningAmber';
export { default as CloudDownloadOutlinedIcon } from '@mui/icons-material/CloudDownloadOutlined';
export { default as KeyboardArrowDownIcon } from '@mui/icons-material/KeyboardArrowDown';
export { default as KeyboardArrowUpIcon } from '@mui/icons-material/KeyboardArrowUp';
export { default as ListAltIcon } from '@mui/icons-material/ListAlt';
export { default as MenuBookOutlinedIcon } from '@mui/icons-material/MenuBookOutlined';
export { default as MoreHorizIcon } from '@mui/icons-material/MoreHoriz';
export { default as MovieOutlinedIcon } from '@mui/icons-material/MovieOutlined';
export { default as NotificationsOutlinedIcon } from '@mui/icons-material/NotificationsOutlined';
export { default as NotesOutlinedIcon } from '@mui/icons-material/NotesOutlined';
export { default as PaletteIcon } from '@mui/icons-material/Palette';
export { default as PauseIcon } from '@mui/icons-material/Pause';
export { default as PlayArrowIcon } from '@mui/icons-material/PlayArrow';
export { default as PeopleOutlinedIcon } from '@mui/icons-material/PeopleOutlined';
export { default as PersonAddOutlinedIcon } from '@mui/icons-material/PersonAddOutlined';
export { default as PersonIcon } from '@mui/icons-material/Person';
export { default as PersonOutlinedIcon } from '@mui/icons-material/PersonOutlined';
export { default as PlayCircleOutlineOutlinedIcon } from '@mui/icons-material/PlayCircleOutlineOutlined';
export { default as RemoveIcon } from '@mui/icons-material/Remove';
export { default as ReplayIcon } from '@mui/icons-material/Replay';
export { default as StickyNoteIcon } from '@mui/icons-material/StickyNote2Outlined';
export { default as ScheduleOutlinedIcon } from '@mui/icons-material/ScheduleOutlined';
export { default as SearchIcon } from '@mui/icons-material/Search';
export { default as SettingsIcon } from '@mui/icons-material/Settings';
export { default as SortByAlphaIcon } from '@mui/icons-material/SortByAlpha';
export { default as SyncIcon } from '@mui/icons-material/Sync';
export { default as BlockIcon } from '@mui/icons-material/Block';
export { default as TuneIcon } from '@mui/icons-material/Tune';
export { default as LinkOffIcon } from '@mui/icons-material/LinkOff';
export { default as EventAvailableOutlinedIcon } from '@mui/icons-material/EventAvailableOutlined';
export { default as LocalFireDepartmentOutlinedIcon } from '@mui/icons-material/LocalFireDepartmentOutlined';
export { default as WhatshotOutlinedIcon } from '@mui/icons-material/WhatshotOutlined';
export { default as SportsEsportsOutlinedIcon } from '@mui/icons-material/SportsEsportsOutlined';
export { default as AddCircleOutlinedIcon } from '@mui/icons-material/AddCircleOutlined';
export { default as BadgeOutlinedIcon } from '@mui/icons-material/BadgeOutlined';
export { default as CategoryOutlinedIcon } from '@mui/icons-material/CategoryOutlined';
export { default as FactCheckOutlinedIcon } from '@mui/icons-material/FactCheckOutlined';
export { default as GridViewOutlinedIcon } from '@mui/icons-material/GridViewOutlined';
export { default as LiveTvOutlinedIcon } from '@mui/icons-material/LiveTvOutlined';
export { default as PaletteOutlinedIcon } from '@mui/icons-material/PaletteOutlined';
export { default as StyleOutlinedIcon } from '@mui/icons-material/StyleOutlined';
export { default as VisibilityOutlinedIcon } from '@mui/icons-material/VisibilityOutlined';
export { default as SellOutlinedIcon } from '@mui/icons-material/SellOutlined';
export { default as StarBorderIcon } from '@mui/icons-material/StarBorder';
export { default as TvOutlinedIcon } from '@mui/icons-material/TvOutlined';
export { default as VisibilityIcon } from '@mui/icons-material/Visibility';
export { default as VisibilityOffIcon } from '@mui/icons-material/VisibilityOff';

// ---------------------------------------------------------------- Custom icons
// Bookshelf, used for the Library (header navigation and settings).
export function BookshelfIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props} viewBox="0 0 24 24">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect x={5} y={3.5} width={14} height={5} rx={0.7} />
        <path d="M7.25 3.5v5" />
        <rect x={3.5} y={9.5} width={15} height={5} rx={0.7} />
        <path d="M5.75 9.5v5" />
        <rect x={4.5} y={15.5} width={16} height={5} rx={0.7} />
        <path d="M6.75 15.5v5" />
      </g>
    </SvgIcon>
  );
}

// ---------------------------------------------------------------- Icon sets by purpose
// Library media type filter chips.
export const TYPE_FILTER_ICONS: Record<TypeFilter, ElementType> = {
  All: AppsOutlined,
  'Game/DLC': SportsEsportsOutlined,
  Movie: MovieOutlined,
  Series: TvOutlined,
  Anime: AutoAwesomeOutlined,
  Book: MenuBookOutlined,
};

// "Sort by" options (library toolbar and the default-sort setting).
export const SORT_FIELD_ICONS: Record<SortField, ElementType> = {
  status: FlagOutlined,
  title: SortByAlpha,
  rating: StarBorder,
  started_at: PlayCircleOutlineOutlined,
  finished_at: CheckCircleOutlineOutlined,
  last_played: HistoryOutlined,
  months: CalendarMonthOutlined,
  year: DateRangeOutlined,
};

// Achievement emblems by kind (backend app/services/achievements/catalog.py); unknown kinds get a medal.
export const ACHIEVEMENT_ICONS: Record<string, ElementType> = {
  games_logged: SportsEsportsRoundedIcon,
  movies_logged: MovieRoundedIcon,
  series_logged: TvRoundedIcon,
  anime_logged: AnimationRoundedIcon,
  books_logged: MenuBookRoundedIcon,
  library_size: Inventory2RoundedIcon,
  favorites: FavoriteRoundedIcon,
  finished_total: SportsScoreRoundedIcon,
  all_rounder: PaletteRoundedIcon,
  rewatches: ReplayRoundedIcon,
  hours_total: HourglassBottomRoundedIcon,
  hours_games: VideogameAssetRoundedIcon,
  hours_watch: WeekendRoundedIcon,
  streak: LocalFireDepartmentRoundedIcon,
  journal_days: EditCalendarRoundedIcon,
  devotion: AllInclusiveRoundedIcon,
  busy_day: BoltRoundedIcon,
  ratings: StarRoundedIcon,
  perfect_scores: AutoAwesomeRoundedIcon,
  full_scale: EqualizerRoundedIcon,
  notes: EditNoteRoundedIcon,
  genres: ExploreRoundedIcon,
  decades: HistoryRoundedIcon,
  classics: AccountBalanceRoundedIcon,
  fresh: NewReleasesRoundedIcon,
  franchise: HubRoundedIcon,
  creator: BrushRoundedIcon,
  platforms: DevicesRoundedIcon,
  harsh: ThumbDownRoundedIcon,
  new_year: CelebrationRoundedIcon,
  holidays: AcUnitRoundedIcon,
  comeback: RestoreRoundedIcon,
  halloween: NightsStayRoundedIcon,
  valentine: LocalFloristRoundedIcon,
  media_mix: AutoAwesomeRoundedIcon,
  leap_day: EventAvailableRoundedIcon,
  year_finished: CalendarMonthRoundedIcon,
  year_days: TodayRoundedIcon,
  year_variety: PaletteRoundedIcon,
  pile_of_shame: LayersRoundedIcon,
  sunk_cost: MoneyOffRoundedIcon,
  guilty_pleasure: IcecreamRoundedIcon,
  on_repeat: RepeatOneRoundedIcon,
  speedrun: TimerRoundedIcon,
  the_answer: RocketLaunchRoundedIcon,
  friday_13th: ThunderstormRoundedIcon,
  night_owl: BedtimeRoundedIcon,
  mirror: FaceRetouchingNaturalRoundedIcon,
  curious: PsychologyAltRoundedIcon,
  fate: CasinoRoundedIcon,
  vault_cracker: LockOpenRoundedIcon,
  easter_egg: EggRoundedIcon,
  konami: KeyboardRoundedIcon,
  grand_finale: StarsRoundedIcon,
  leet: TerminalRoundedIcon,
  afk: SnoozeRoundedIcon,
  vault_whisperer: RecordVoiceOverRoundedIcon,
};

export const ACHIEVEMENT_FALLBACK_ICON: ElementType = WorkspacePremiumRoundedIcon;
