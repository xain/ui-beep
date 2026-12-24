/**
 * UI Beep settings section: enable switch, one volume row per voice, and per
 * voice a custom-audio picker (choose a file, restore the built-in sound).
 * The section is a pure preference surface — the persisted section comes
 * through the injected store hooks and writes go through the injected faces,
 * so the component holds no settings state of its own beyond the picker
 * dialog's open voice.
 */
import { useState } from 'react'
import type {
  InjectFace, PropsLocale, PropsRuntime, PropsStore,
} from '@deepseek-ai/dsh-client-ui-slots'
import type { BeepVoice } from './audio.ts'
import { BUNDLED_AUDIO_PREFIX, PRESET_NAME_MAX } from '../beep-settings.ts'
import type { BeepKey } from './locales.ts'
import type { createBeepSettingsRowStore } from './settings-store.ts'
import { AudioFileBrowser } from './AudioFileBrowser.tsx'
import { VolumeRow } from './VolumeRow.tsx'
import css from './BeepSettingsSection.module.css'

/** Injected business face: the settings writes, the preview play, and the custom audio write. */
export interface BeepSettingsSectionInjected {
  /** Toggle whether any beep plays. */
  setEnabled: (enabled: boolean) => void
  /** Set one voice's volume 0…2 (and the master gain when voice is 'master'). */
  setVolume: (voice: BeepVoice | 'master', value: number) => void
  /** Play one voice through the engine (preview audition). */
  preview: (voice: BeepVoice) => void
  /** Set one voice's custom audio path (undefined restores the built-in tone). */
  setCustomAudio: (voice: BeepVoice, path: string | undefined) => void
  /** Switch to a saved preset: apply its three voice gains and audio paths. */
  applyPreset: (name: string) => void
  /** Save the current three-voice settings under a name (same name overwrites). */
  savePreset: (name: string) => void
  /** Delete one named preset. */
  deletePreset: (name: string) => void
}

/** Full component props: runtime share + store share + locale seat + injected face. */
export type BeepSettingsSectionProps =
  PropsRuntime<'settings.section'>
  & PropsStore<ReturnType<typeof createBeepSettingsRowStore>>
  & PropsLocale<'settings.beep'>
  & Partial<InjectFace<BeepSettingsSectionInjected>>

/** Voice rows in display order, with the copy keys for volume and picker. */
const VOICE_ROWS: readonly {
  voice: BeepVoice
  title: BeepKey
  description: BeepKey
  previewLabel: BeepKey
  selectLabel: BeepKey
  restoreLabel: BeepKey
}[] = [
  {
    voice: 'tick', title: 'tick.title', description: 'tick.description',
    previewLabel: 'previewTick', selectLabel: 'custom.selectTick', restoreLabel: 'custom.restoreTick',
  },
  {
    voice: 'hum', title: 'hum.title', description: 'hum.description',
    previewLabel: 'previewHum', selectLabel: 'custom.selectHum', restoreLabel: 'custom.restoreHum',
  },
  {
    voice: 'chime', title: 'chime.title', description: 'chime.description',
    previewLabel: 'previewChime', selectLabel: 'custom.selectChime', restoreLabel: 'custom.restoreChime',
  },
]

/**
 * Render the UI Beep settings section content column.
 * @param props - composed slot props.
 * @returns the section element tree.
 */
export function BeepSettingsSection({
  t, useStore, setEnabled, setVolume, preview, setCustomAudio,
  applyPreset, savePreset, deletePreset,
}: BeepSettingsSectionProps) {
  const state = useStore(s => s)
  const writable = state.ready && state.writable
  const [pickingVoice, setPickingVoice] = useState<BeepVoice | undefined>(undefined)
  const [pickedPreset, setPickedPreset] = useState('')
  const [presetName, setPresetName] = useState('')
  const presets = state.presets
  // Fall back to the first preset when the picked name disappeared (deleted,
  // or replaced by a fresh Host snapshot).
  const activePreset = presets.some(preset => preset.name === pickedPreset)
    ? pickedPreset
    : (presets[0]?.name ?? '')
  const savePresetFromInput = (): void => {
    const name = presetName.trim()
    if (name.length === 0) return
    savePreset?.(name)
    setPresetName('')
    setPickedPreset(name)
  }
  const deleteActivePreset = (): void => {
    if (activePreset === '') return
    if (!window.confirm(`${t('presets.deleteConfirm')}「${activePreset}」？`)) return
    deletePreset?.(activePreset)
    setPickedPreset('')
  }
  // A bundled preset points at an asset inside the plugin; show its file name
  // with a "Built-in" badge instead of the raw `bundle:` token.
  const displayPath = (path: string): string => {
    if (!path.startsWith(BUNDLED_AUDIO_PREFIX)) return path
    const relative = path.slice(BUNDLED_AUDIO_PREFIX.length)
    return `${t('custom.bundled')} · ${relative.slice(relative.lastIndexOf('/') + 1)}`
  }
  const voiceVolume = (voice: BeepVoice): number =>
    voice === 'tick' ? state.tickVolume : voice === 'hum' ? state.humVolume : state.chimeVolume
  const voicePath = (voice: BeepVoice): string | undefined =>
    voice === 'tick' ? state.tickPath : voice === 'hum' ? state.humPath : state.chimePath
  const picking = VOICE_ROWS.find(row => row.voice === pickingVoice)
  return (
    <div className={css.section}>
      <h2 className={css.heading}>{t('title')}</h2>
      <p className={css.intro}>{t('intro')}</p>
      {/* Named presets: one click applies a saved three-voice scheme. */}
      <div className={css.presets}>
        <div className={css.presetsTitle}>{t('presets.title')}</div>
        <div className={css.presetRow}>
          <select
            className={css.presetSelect}
            aria-label={t('presets.selectLabel')}
            value={activePreset}
            disabled={presets.length === 0 || !writable}
            onChange={(event) => { setPickedPreset(event.target.value) }}
          >
            {presets.length === 0 && <option value="">{t('presets.empty')}</option>}
            {presets.map(preset => (
              <option key={preset.name} value={preset.name}>{preset.name}</option>
            ))}
          </select>
          <button
            type="button"
            className={css.presetButton}
            disabled={activePreset === '' || !writable}
            onClick={() => { applyPreset?.(activePreset) }}
          >
            {t('presets.apply')}
          </button>
          <button
            type="button"
            className={css.presetButton}
            disabled={activePreset === '' || !writable}
            onClick={deleteActivePreset}
          >
            {t('presets.delete')}
          </button>
        </div>
        <div className={css.presetSaveRow}>
          <input
            className={css.presetInput}
            type="text"
            aria-label={t('presets.nameLabel')}
            placeholder={t('presets.namePlaceholder')}
            maxLength={PRESET_NAME_MAX}
            value={presetName}
            onChange={(event) => { setPresetName(event.target.value) }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                savePresetFromInput()
              }
            }}
          />
          <button
            type="button"
            className={css.presetButton}
            disabled={presetName.trim() === '' || !writable}
            onClick={savePresetFromInput}
          >
            {t('presets.save')}
          </button>
        </div>
        <p className={css.presetHint}>{t('presets.hint')}</p>
      </div>
      <div className={css.enableRow}>
        <div className={css.enableText}>
          <div className={css.title}>{t('enabled.title')}</div>
          <div className={css.desc}>{t('enabled.description')}</div>
        </div>
        {/*
          The switch is per-browser (localStorage), so it stays clickable even
          when the Host document refuses writes — and it is the same state the
          composer speaker button shows.
        */}
        <button
          type="button"
          role="switch"
          aria-checked={state.enabled}
          aria-label={t('enabled.title')}
          className={css.switch}
          data-on={state.enabled ? 'true' : undefined}
          onClick={() => { setEnabled?.(!state.enabled) }}
        >
          <span className={css.thumb} />
        </button>
      </div>
      <VolumeRow
        title="master.title"
        description="master.description"
        value={state.masterVolume}
        disabled={!writable}
        onChange={(value) => { setVolume?.('master', value) }}
        t={t}
      />
      {VOICE_ROWS.map(({ voice, title, description, previewLabel, selectLabel, restoreLabel }) => {
        const path = voicePath(voice)
        return (
          <div key={voice} className={css.voiceBlock}>
            <VolumeRow
              title={title}
              description={description}
              previewLabel={previewLabel}
              value={voiceVolume(voice)}
              disabled={!writable}
              onChange={(value) => { setVolume?.(voice, value) }}
              onPreview={() => { preview?.(voice) }}
              t={t}
            />
            <div className={css.customRow}>
              <button
                type="button"
                className={css.customButton}
                aria-label={t(selectLabel)}
                disabled={!writable}
                onClick={() => { setPickingVoice(voice) }}
              >
                {t('custom.select')}
              </button>
              {path === undefined
                ? null
                : (
                  <>
                    <span className={css.customBadge}>{t('custom.badge')}</span>
                    <span className={css.customPath} title={path}>{displayPath(path)}</span>
                    <button
                      type="button"
                      className={css.customRestore}
                      aria-label={t(restoreLabel)}
                      disabled={!writable}
                      onClick={() => { setCustomAudio?.(voice, undefined) }}
                    >
                      {t('custom.restore')}
                    </button>
                  </>
                )}
            </div>
          </div>
        )
      })}
      {picking !== undefined && (
        <AudioFileBrowser
          voiceLabel={picking.title}
          t={t}
          onCancel={() => { setPickingVoice(undefined) }}
          onPick={(path) => {
            setPickingVoice(undefined)
            setCustomAudio?.(picking.voice, path)
          }}
        />
      )}
    </div>
  )
}
