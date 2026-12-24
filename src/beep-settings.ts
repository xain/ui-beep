/**
 * Beep preferences: the plugin's own Host `Config` schema, surfaced to the
 * browser through the settings form seam.
 *
 * DSH 0.1.7 replaced the `settingsScope` service (and the `settings.yaml`
 * document it read) with profile-backed configuration forms: a plugin's
 * settings ARE its cordis `Config`. Every field is declared `.volatile()` so a
 * change written from the Settings page is adopted live, without restarting
 * the plugin. The Host half receives the validated `Config` in `apply`, and
 * the browser half reads/writes the same entry through
 * `ctx.configForms.get(BEEP_SETTINGS_NAMESPACE)`.
 *
 * Volume is deliberately unbounded upward: the plugin does not cap loudness at
 * 1.0 (Web Audio's nominal full scale). Defaults stay conservative so a
 * first-time user is not startled; anyone who opens the Settings page can
 * raise any slider — including past 100% — and decide for themselves how loud
 * the beeps should be. Values above 1.0 amplify the tone peaks beyond full
 * scale and may clip; that trade-off is the user's.
 */

import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** Settings namespace owned by the ui-beep plugin. */
export const BEEP_SETTINGS_NAMESPACE = 'ui-beep'

/** One playable beep voice — shared by the audio engine and the host routes. */
export type BeepVoice = 'tick' | 'hum' | 'chime'

/** Field carrying whether any beep plays. */
export const ENABLED_FIELD = 'enabled'

/** Field carrying the master gain applied to every voice. */
export const MASTER_VOLUME_FIELD = 'masterVolume'

/** Field carrying the streaming-output tick gain. */
export const TICK_VOLUME_FIELD = 'tickVolume'

/** Field carrying the working heartbeat hum gain. */
export const HUM_VOLUME_FIELD = 'humVolume'

/** Field carrying the awaiting-input chime gain. */
export const CHIME_VOLUME_FIELD = 'chimeVolume'

/** Field carrying the custom audio path for the streaming tick. */
export const TICK_PATH_FIELD = 'tickPath'

/** Field carrying the custom audio path for the working hum. */
export const HUM_PATH_FIELD = 'humPath'

/** Field carrying the custom audio path for the awaiting-input chime. */
export const CHIME_PATH_FIELD = 'chimePath'

/** Field carrying the named three-voice presets (durable, Host-owned). */
export const PRESETS_FIELD = 'presets'

/** Longest preset name accepted by the schema and the editor input. */
export const PRESET_NAME_MAX = 40

/**
 * Prefix marking an audio path as an asset shipped inside this package:
 * `bundle:assets/<file>` is resolved against the plugin root by the Host
 * audio route, so a built-in preset never depends on an absolute path or a
 * file outside the package.
 */
export const BUNDLED_AUDIO_PREFIX = 'bundle:'

/**
 * One saved preset: the three voices' gains plus their custom audio choices.
 * The master gain and the enabled/muted switch are deliberately NOT part of a
 * preset — switching a sound scheme must not change overall loudness or mute
 * the plugin behind the user's back.
 */
export interface BeepPreset {
  /** Unique, user-chosen preset name. */
  name: string
  /** Streaming-output tick gain 0…2. */
  tickVolume: number
  /** Working heartbeat hum gain 0…2. */
  humVolume: number
  /** Awaiting-input chime gain 0…2. */
  chimeVolume: number
  /** Custom audio path for the tick; absent = built-in tone. */
  tickPath?: string
  /** Custom audio path for the hum; absent = built-in tone. */
  humPath?: string
  /** Custom audio path for the chime; absent = built-in tone. */
  chimePath?: string
}

/** Smallest accepted volume (silent). */
export const VOLUME_MIN = 0

/**
 * Largest accepted volume. 1.0 is Web Audio's nominal full scale; values
 * above it amplify the tone peaks and may clip — deliberately allowed so the
 * user, not the plugin, decides the ceiling.
 */
export const VOLUME_MAX = 2

/**
 * Presets shipped with the plugin. `游戏对讲机` is the user's own scheme
 * (two 8-bit/radio sounds + their gains) with the audio embedded under
 * `assets/presets/game-walkie-talkie/`; switching applies those three gains
 * and the two bundled audio paths, leaving the master gain and the mute
 * switch alone. Users can overwrite, delete or add presets from the Settings
 * page (the saved list then overrides this default).
 */
export const DEFAULT_PRESETS: BeepPreset[] = [
  {
    name: '游戏对讲机',
    tickVolume: 0.29,
    humVolume: 0,
    chimeVolume: 1,
    tickPath: `${BUNDLED_AUDIO_PREFIX}assets/presets/game-walkie-talkie/SFX_UI_Tick_8Bit_01.wav`,
    chimePath: `${BUNDLED_AUDIO_PREFIX}assets/presets/game-walkie-talkie/SFX_UI_Notify_Radio_01.wav`,
  },
]

/** Beeps play when the document has no override. */
export const DEFAULT_ENABLED = true

/** Master gain when the document has no override — conservative by design. */
export const DEFAULT_MASTER_VOLUME = 0.4

/** Per-voice gains default to full: the baked per-voice peaks stay untouched. */
export const DEFAULT_VOICE_VOLUME = 1

/**
 * Durable beep values shared by the Host Config schema and the browser form.
 * The `*Path` fields are optional absolute filesystem paths to a user-supplied
 * audio file for that voice; an absent or unreadable path falls back to the
 * built-in synthesized tone.
 */
export interface BeepSettings {
  /** Whether any beep plays at all. */
  enabled: boolean
  /** Master gain 0…2 applied to every voice. */
  masterVolume: number
  /** Streaming-output tick gain 0…2. */
  tickVolume: number
  /** Working heartbeat hum gain 0…2. */
  humVolume: number
  /** Awaiting-input chime gain 0…2. */
  chimeVolume: number
  /** Custom audio file path for the streaming tick; undefined = built-in tone. */
  tickPath?: string
  /** Custom audio file path for the working hum; undefined = built-in tone. */
  humPath?: string
  /** Custom audio file path for the awaiting-input chime; undefined = built-in tone. */
  chimePath?: string
  /** Named presets: three-voice audio choices and gains, applied as one scheme. */
  presets: BeepPreset[]
}

/**
 * The Host plugin's live configuration schema — every field `.volatile()` so a
 * Settings-page write is adopted without restarting the plugin. The field names
 * are also the browser form's entry fields (`configForms.get`), so a value
 * written from either side is the same document entry.
 */
export const Config = z.object({
  [ENABLED_FIELD]: z.boolean().default(DEFAULT_ENABLED).volatile(),
  [MASTER_VOLUME_FIELD]: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_MASTER_VOLUME).volatile(),
  [TICK_VOLUME_FIELD]: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME).volatile(),
  [HUM_VOLUME_FIELD]: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME).volatile(),
  [CHIME_VOLUME_FIELD]: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME).volatile(),
  [TICK_PATH_FIELD]: z.string().required(false).volatile(),
  [HUM_PATH_FIELD]: z.string().required(false).volatile(),
  [CHIME_PATH_FIELD]: z.string().required(false).volatile(),
  [PRESETS_FIELD]: z.array(z.object({
    name: z.string().min(1).max(PRESET_NAME_MAX),
    tickVolume: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME),
    humVolume: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME),
    chimeVolume: z.number().min(VOLUME_MIN).max(VOLUME_MAX).default(DEFAULT_VOICE_VOLUME),
    tickPath: z.string().required(false),
    humPath: z.string().required(false),
    chimePath: z.string().required(false),
  })).default(DEFAULT_PRESETS).volatile(),
})

/**
 * The Host `Config` value type: schemastery hands every `.volatile()` field to
 * `apply` as a live reference rather than a plain value.
 */
export interface BeepConfig {
  /** Whether any beep plays at all. */
  enabled: Volatile<boolean>
  /** Master gain 0…2 applied to every voice. */
  masterVolume: Volatile<number>
  /** Streaming-output tick gain 0…2. */
  tickVolume: Volatile<number>
  /** Working heartbeat hum gain 0…2. */
  humVolume: Volatile<number>
  /** Awaiting-input chime gain 0…2. */
  chimeVolume: Volatile<number>
  /** Custom audio path for the streaming tick; undefined = built-in tone. */
  tickPath: Volatile<string | undefined>
  /** Custom audio path for the working hum; undefined = built-in tone. */
  humPath: Volatile<string | undefined>
  /** Custom audio path for the awaiting-input chime; undefined = built-in tone. */
  chimePath: Volatile<string | undefined>
  /** Named three-voice presets; the Host stores them, the browser page edits them. */
  presets: Volatile<BeepPreset[]>
}

/** The Host Config field carrying one voice's custom audio path.
 * @param voice - which voice's path field to name.
 */
export function voicePathField(voice: BeepVoice): string {
  switch (voice) {
    case 'tick': return TICK_PATH_FIELD
    case 'hum': return HUM_PATH_FIELD
    case 'chime': return CHIME_PATH_FIELD
  }
}

/**
 * Schema defaults as a plain document. The browser half folds its own
 * per-browser choices over this before (or without) a resolved Host form.
 */
export const BEEP_SETTINGS_DEFAULTS: BeepSettings = {
  enabled: DEFAULT_ENABLED,
  masterVolume: DEFAULT_MASTER_VOLUME,
  tickVolume: DEFAULT_VOICE_VOLUME,
  humVolume: DEFAULT_VOICE_VOLUME,
  chimeVolume: DEFAULT_VOICE_VOLUME,
  presets: DEFAULT_PRESETS,
}