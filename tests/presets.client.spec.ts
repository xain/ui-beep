/** Embedded default preset: schema default, packaged assets, path resolution. */
import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import { BEEP_SETTINGS_DEFAULTS, BUNDLED_AUDIO_PREFIX, Config, DEFAULT_PRESETS } from '../src/beep-settings.ts'
import { resolveAudioPath } from '../src/host.ts'

const GAME = DEFAULT_PRESETS.find(preset => preset.name === '游戏对讲机')

describe('the built-in 游戏对讲机 preset', () => {
  it('is part of the Config defaults and of the plain defaults', () => {
    expect(GAME).toBeDefined()
    expect(BEEP_SETTINGS_DEFAULTS.presets).toContain(GAME)
    const parsed = Config({}) as unknown as { presets: { get(): typeof DEFAULT_PRESETS } }
    expect(JSON.stringify(parsed.presets.get())).toContain('游戏对讲机')
  })

  it('captures the three voice gains and leaves the master/mute out', () => {
    expect(GAME).toMatchObject({ tickVolume: 0.29, humVolume: 0, chimeVolume: 1 })
    expect(GAME).not.toHaveProperty('masterVolume')
    expect(GAME).not.toHaveProperty('enabled')
  })

  it('points at package assets that exist', () => {
    for (const key of ['tickPath', 'chimePath'] as const) {
      const stored = GAME?.[key] ?? ''
      expect(stored.startsWith(BUNDLED_AUDIO_PREFIX)).toBe(true)
      const resolved = resolveAudioPath(stored)
      expect(resolved).toBeDefined()
      expect(isAbsolute(resolved ?? '')).toBe(true)
      expect(existsSync(resolved ?? '')).toBe(true)
      expect(resolved).toContain('game-walkie-talkie')
    }
  })

  it('leaves absolute user paths alone and refuses bundle traversal', () => {
    expect(resolveAudioPath('C:/music/x.wav')).toBe('C:/music/x.wav')
    expect(resolveAudioPath(`${BUNDLED_AUDIO_PREFIX}../outside.wav`)).toBeUndefined()
    expect(resolveAudioPath(`${BUNDLED_AUDIO_PREFIX}/abs.wav`)).toBeUndefined()
  })
})
