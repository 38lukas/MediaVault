'use client';

import { useState, type ElementType, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  AddIcon,
  BlockIcon,
  BookshelfIcon,
  CalendarTodayOutlinedIcon,
  HistoryOutlinedIcon,
  LinkOffIcon,
  ReplayIcon,
  SportsEsportsOutlinedIcon,
  SyncIcon,
  TuneIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useLocale, useT, type TranslationKey } from '@/i18n';
import {
  useGetLinkedAccountsQuery,
  useGetSteamIgnoredQuery,
  useLinkSteamMutation,
  useUnignoreSteamGameMutation,
  useUnlinkSteamMutation,
  useUpdateSteamSettingsMutation,
  type AddGamesMode,
  type JournalMode,
  type LinkedAccount,
  type PlaytimeSyncResponse,
  type SteamSyncSettings,
} from '@/redux/api';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { openSteamDialog } from '@/redux/slices/steamSyncSlice';
import { formatMinutes } from '@/components/steam/steamSyncUtils';
import { useSteamSync } from '@/components/steam/useSteamSync';

type BoolSetting = Exclude<keyof SteamSyncSettings, 'min_minutes' | 'add_games' | 'journal_mode'>;
type SwitchSpec = { key: BoolSetting; title: TranslationKey; hint: TranslationKey };

// Shown above the add-games choice.
const GENERAL_SWITCHES: SwitchSpec[] = [
  { key: 'require_review', title: 'steam.settings.review', hint: 'steam.settings.reviewHint' },
  { key: 'auto_sync', title: 'steam.settings.autoSync', hint: 'steam.settings.autoSyncHint' },
];
// What a sync may change on games.
const CHANGE_SWITCHES: SwitchSpec[] = [
  { key: 'update_status', title: 'steam.settings.status', hint: 'steam.settings.statusHint' },
  { key: 'adopt_steam_total', title: 'steam.settings.adopt', hint: 'steam.settings.adoptHint' },
];
const MIN_MINUTES_OPTIONS = [0, 5, 15, 30, 60, 120];
const MAX_NEW_PER_SYNC = 100; // Backend playtime_sync.MAX_NEW_ENTRIES_PER_SYNC.

type ModeOption<T extends string> = { value: T; title: TranslationKey; hint: TranslationKey; icon: ElementType };

const ADD_GAMES_OPTIONS: ModeOption<AddGamesMode>[] = [
  { value: 'off', title: 'steam.settings.addGames.off', hint: 'steam.settings.addGames.offHint', icon: BlockIcon },
  { value: 'new', title: 'steam.settings.addGames.new', hint: 'steam.settings.addGames.newHint', icon: AddIcon },
  { value: 'all', title: 'steam.settings.addGames.all', hint: 'steam.settings.addGames.allHint', icon: BookshelfIcon },
];

const JOURNAL_OPTIONS: ModeOption<JournalMode>[] = [
  { value: 'off', title: 'steam.settings.journal.off', hint: 'steam.settings.journal.offHint', icon: BlockIcon },
  { value: 'new', title: 'steam.settings.journal.new', hint: 'steam.settings.journal.newHint', icon: CalendarTodayOutlinedIcon },
  { value: 'all', title: 'steam.settings.journal.all', hint: 'steam.settings.journal.allHint', icon: HistoryOutlinedIcon },
];

// A setting with three selectable cards (radio group).
function ModePicker<T extends string>({
  title: heading,
  hint: description,
  options,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  options: ModeOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const t = useT();
  return (
    <Box sx={{ py: 1.5 }}>
      <Typography variant="body1" sx={{ fontWeight: 600 }}>
        {heading}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        {description}
      </Typography>
      <Box
        role="radiogroup"
        aria-label={heading}
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.25 }}
      >
        {options.map(({ value: option, title, hint, icon: Icon }) => {
          const selected = option === value;
          return (
            <ButtonBase
              key={option}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                textAlign: 'left',
                gap: 0.75,
                p: 1.5,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: selected ? palette.primary : palette.borderMuted,
                backgroundColor: selected ? `color-mix(in srgb, ${palette.primary} 10%, transparent)` : palette.fieldBg,
                transition: 'border-color 150ms ease, background-color 150ms ease',
                '&:hover': { borderColor: selected ? palette.primary : palette.borderSelected },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                <Icon sx={{ fontSize: 18, color: selected ? palette.primary : 'text.secondary' }} />
                <Typography variant="body2" sx={{ fontWeight: 700, flex: 1 }}>
                  {t(title)}
                </Typography>
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: selected ? palette.primary : palette.borderStrong,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {selected && <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: palette.primary }} />}
                </Box>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.45 }}>
                {t(hint)}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

// Message for a failed Steam request, by HTTP status (server details are English-only).
function steamErrorKey(error: unknown): TranslationKey {
  const status = (error as { status?: unknown } | undefined)?.status;
  if (status === 400) return 'steam.error.profile';
  if (status === 503) return 'steam.error.notConfigured';
  if (status === 502) return 'steam.error.unreachable';
  if (status === 429) return 'steam.error.tooSoon';
  return 'steam.error.generic';
}

function Card({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: ElementType;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surfaceElevated,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 2, borderBottom: `1px solid ${palette.borderSubtle}` }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            display: 'grid',
            placeItems: 'center',
            color: palette.primary,
            backgroundColor: `color-mix(in srgb, ${palette.primary} 14%, transparent)`,
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      <Box sx={{ px: 2.5, py: 2 }}>{children}</Box>
    </Box>
  );
}

function SettingRow({
  title,
  hint,
  control,
  highlight,
}: {
  title: string;
  hint: string;
  control: ReactNode;
  highlight?: boolean;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        py: 1.5,
        px: highlight ? 1.5 : 0,
        my: highlight ? 0.5 : 0,
        borderRadius: 1.5,
        border: highlight ? `1px solid color-mix(in srgb, ${palette.primary} 35%, transparent)` : 'none',
        backgroundColor: highlight ? `color-mix(in srgb, ${palette.primary} 6%, transparent)` : 'transparent',
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {hint}
        </Typography>
      </Box>
      <Box sx={{ flexShrink: 0 }}>{control}</Box>
    </Box>
  );
}

// Connect form, or the connected account with sync / change / disconnect.
function ConnectionCard({ steam }: { steam: LinkedAccount | undefined }) {
  const t = useT();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const [linkSteam, linkState] = useLinkSteamMutation();
  const [unlinkSteam, unlinkState] = useUnlinkSteamMutation();
  const [runSync, syncState] = useSteamSync();
  const [profileDraft, setProfileDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [lastRun, setLastRun] = useState<PlaytimeSyncResponse | null>(null);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const showForm = !steam || editing;
  const busy = linkState.isLoading || syncState.isLoading || unlinkState.isLoading;

  const sync = async () => {
    setErrorKey(null);
    setLastRun(null);
    try {
      setLastRun(await runSync());
    } catch (error) {
      setErrorKey(steamErrorKey(error));
    }
  };

  const handleConnect = async () => {
    setErrorKey(null);
    setLastRun(null);
    try {
      await linkSteam(profileDraft.trim()).unwrap();
    } catch (error) {
      setErrorKey(steamErrorKey(error));
      return;
    }
    setProfileDraft('');
    setEditing(false);
    await sync();
  };

  const handleUnlink = async () => {
    setConfirmUnlink(false);
    setErrorKey(null);
    setLastRun(null);
    try {
      await unlinkSteam().unwrap();
    } catch (error) {
      setErrorKey(steamErrorKey(error));
    }
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const counts = lastRun?.result;

  return (
    <Card icon={SportsEsportsOutlinedIcon} title={t('steam.connection.title')} subtitle={t('steam.connection.subtitle')}>
      <Stack spacing={2}>
        {steam && !editing && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                flexShrink: 0,
                backgroundColor: steam.last_sync_error ? 'warning.main' : 'success.main',
                boxShadow: (theme) =>
                  `0 0 0 4px color-mix(in srgb, ${steam.last_sync_error ? theme.palette.warning.main : theme.palette.success.main} 20%, transparent)`,
              }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                {t('steam.connection.connectedAs', { name: steam.display_name ?? steam.account_id })}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {steam.last_synced_at
                  ? t('steam.connection.lastSync', { date: formatDate(steam.last_synced_at) })
                  : t('steam.connection.neverSynced')}
              </Typography>
            </Box>
          </Box>
        )}

        {showForm && (
          <TextField
            fullWidth
            label={t('steam.connection.profileLabel')}
            placeholder="https://steamcommunity.com/id/..."
            value={profileDraft}
            onChange={(e) => setProfileDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && profileDraft.trim() && !busy) void handleConnect();
            }}
            helperText={t('steam.connection.profileHint')}
            disabled={busy}
          />
        )}

        {steam?.last_sync_error && !errorKey && !lastRun && (
          <Alert severity="warning">{t('steam.connection.lastError')}</Alert>
        )}
        {errorKey && <Alert severity="error">{t(errorKey)}</Alert>}
        {lastRun && counts && (lastRun.applied || lastRun.changes.length === 0) && (
          <Alert
            severity="success"
            action={
              lastRun.applied && lastRun.changes.length > 0 ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() =>
                    dispatch(openSteamDialog({ mode: 'report', changes: lastRun.changes, syncedAt: lastRun.synced_at }))
                  }
                >
                  {t('steam.connection.details')}
                </Button>
              ) : undefined
            }
          >
            {lastRun.changes.length === 0
              ? t('steam.result.nothing')
              : t('steam.result.applied', {
                  updated: counts.updated,
                  created: counts.created,
                  days: counts.journal_days,
                  statuses: counts.status_changes,
                })}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          {showForm ? (
            <>
              <Button variant="contained" disabled={!profileDraft.trim() || busy} onClick={() => void handleConnect()}>
                {linkState.isLoading ? t('steam.connection.connecting') : t('steam.connection.connect')}
              </Button>
              {editing && (
                <Button color="inherit" onClick={() => setEditing(false)} sx={{ color: 'text.secondary' }}>
                  {t('common.cancel')}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                variant="contained"
                startIcon={syncState.isLoading ? <CircularProgress size={16} color="inherit" /> : <SyncIcon />}
                disabled={busy}
                onClick={() => void sync()}
              >
                {syncState.isLoading ? t('steam.connection.syncing') : t('steam.connection.syncNow')}
              </Button>
              <Button variant="outlined" disabled={busy} onClick={() => setEditing(true)}>
                {t('steam.connection.change')}
              </Button>
              <Button
                color="error"
                startIcon={<LinkOffIcon />}
                disabled={busy}
                onClick={() => setConfirmUnlink(true)}
                sx={{ ml: { sm: 'auto' } }}
              >
                {t('steam.connection.disconnect')}
              </Button>
            </>
          )}
        </Box>
      </Stack>

      <Dialog open={confirmUnlink} onClose={() => setConfirmUnlink(false)}>
        <DialogContent>
          <Typography>{t('steam.connection.disconnectConfirm')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setConfirmUnlink(false)}>
            {t('common.cancel')}
          </Button>
          <Button color="error" variant="contained" onClick={() => void handleUnlink()}>
            {t('steam.connection.disconnect')}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

// Sync settings as a draft; nothing is saved until Apply.
function SettingsCard({ steam }: { steam: LinkedAccount }) {
  const t = useT();
  const [updateSettings, updateState] = useUpdateSteamSettingsMutation();
  const [draft, setDraft] = useState<Partial<SteamSyncSettings>>({});
  const current: SteamSyncSettings = {
    require_review: steam.require_review,
    auto_sync: steam.auto_sync,
    add_games: steam.add_games,
    update_status: steam.update_status,
    journal_mode: steam.journal_mode,
    adopt_steam_total: steam.adopt_steam_total,
    min_minutes: steam.min_minutes,
    ...draft,
  };
  const changes = Object.fromEntries(
    Object.entries(draft).filter(([key, value]) => steam[key as keyof SteamSyncSettings] !== value),
  ) as Partial<SteamSyncSettings>;
  const dirty = Object.keys(changes).length > 0;

  const handleApply = async () => {
    try {
      await updateSettings(changes).unwrap();
      setDraft({});
    } catch {
      // Keep the draft so the user can try again.
    }
  };

  const renderSwitch = ({ key, title, hint }: SwitchSpec) => (
    <SettingRow
      key={key}
      title={t(title)}
      hint={t(hint)}
      highlight={key === 'require_review'}
      control={
        <Switch
          checked={current[key]}
          onChange={(e) => setDraft((previous) => ({ ...previous, [key]: e.target.checked }))}
          slotProps={{ input: { 'aria-label': t(title) } }}
        />
      }
    />
  );

  const minutesLabel = (minutes: number) =>
    minutes === 0 ? t('steam.settings.minMinutesOff') : formatMinutes(minutes);

  return (
    <Card icon={TuneIcon} title={t('steam.settings.title')} subtitle={t('steam.settings.subtitle')}>
      <Stack divider={<Divider flexItem sx={{ borderColor: palette.borderSubtle }} />}>
        {GENERAL_SWITCHES.map(renderSwitch)}
        <Box>
          <ModePicker
            title={t('steam.settings.addGames')}
            hint={t('steam.settings.addGamesHint')}
            options={ADD_GAMES_OPTIONS}
            value={current.add_games}
            onChange={(value) => setDraft((previous) => ({ ...previous, add_games: value }))}
          />
          {current.add_games === 'all' && steam.add_games !== 'all' && (
            <Alert severity="info" sx={{ mb: 1.5 }}>
              {t('steam.settings.addGames.allNotice', { count: MAX_NEW_PER_SYNC })}
            </Alert>
          )}
        </Box>
        <Box>
          <ModePicker
            title={t('steam.settings.journal')}
            hint={t('steam.settings.journalHint')}
            options={JOURNAL_OPTIONS}
            value={current.journal_mode}
            onChange={(value) => setDraft((previous) => ({ ...previous, journal_mode: value }))}
          />
          {current.journal_mode === 'all' && steam.journal_mode !== 'all' && (
            <Alert severity="warning" sx={{ mb: 1.5 }}>
              {t('steam.settings.journal.allNotice')}
            </Alert>
          )}
        </Box>
        {CHANGE_SWITCHES.map(renderSwitch)}
        <SettingRow
          title={t('steam.settings.minMinutes')}
          hint={t('steam.settings.minMinutesHint')}
          control={
            <Select
              size="small"
              value={current.min_minutes}
              onChange={(e) => setDraft((previous) => ({ ...previous, min_minutes: Number(e.target.value) }))}
              sx={{ minWidth: 110 }}
            >
              {[...new Set([...MIN_MINUTES_OPTIONS, steam.min_minutes])]
                .sort((a, b) => a - b)
                .map((minutes) => (
                  <MenuItem key={minutes} value={minutes}>
                    {minutesLabel(minutes)}
                  </MenuItem>
                ))}
            </Select>
          }
        />
      </Stack>
      {updateState.isError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {t('steam.settings.saveFailed')}
        </Alert>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 2 }}>
        <Button variant="contained" disabled={!dirty || updateState.isLoading} onClick={() => void handleApply()}>
          {updateState.isLoading ? t('common.applying') : t('common.apply')}
        </Button>
        {dirty && !updateState.isLoading && (
          <Button color="inherit" onClick={() => setDraft({})} sx={{ color: 'text.secondary' }}>
            {t('common.discard')}
          </Button>
        )}
      </Box>
    </Card>
  );
}

function IgnoredCard() {
  const t = useT();
  const { data: ignored, isLoading } = useGetSteamIgnoredQuery();
  const [unignore, unignoreState] = useUnignoreSteamGameMutation();

  return (
    <Card icon={BlockIcon} title={t('steam.ignored.title')} subtitle={t('steam.ignored.subtitle')}>
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={22} />
        </Box>
      ) : !ignored || ignored.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
          {t('steam.ignored.empty')}
        </Typography>
      ) : (
        <Stack divider={<Divider flexItem sx={{ borderColor: palette.borderSubtle }} />}>
          {ignored.map((game) => (
            <Box key={game.source_game_id} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {game.title ?? `Steam app ${game.source_game_id}`}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {t('steam.ignored.onSteam', { time: formatMinutes(game.minutes) })}
                </Typography>
              </Box>
              <Button
                size="small"
                startIcon={<ReplayIcon />}
                disabled={unignoreState.isLoading}
                onClick={() => void unignore(game.source_game_id)}
              >
                {t('steam.ignored.restore')}
              </Button>
            </Box>
          ))}
        </Stack>
      )}
    </Card>
  );
}

// Settings → Steam Sync: connection, sync settings and the ignore list.
export function SteamSyncSection() {
  const t = useT();
  const username = useAppSelector((state) => state.auth.username);
  const { data: accounts, isLoading } = useGetLinkedAccountsQuery(undefined, { skip: !username });
  const steam = accounts?.find((account) => account.provider === 'steam');

  if (isLoading && !accounts) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {t('steam.title')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('steam.intro')}
        </Typography>
      </Box>
      <ConnectionCard steam={steam} />
      {steam && <SettingsCard key={steam.account_id} steam={steam} />}
      {steam && <IgnoredCard />}
    </Stack>
  );
}
