import { useAudio } from '../audio/AudioProvider'

export function AudioSettings() {
  const { preferences, change } = useAudio()
  return <div className="audio-settings">
    {([['music', 'musicVolume', 'Music'], ['effects', 'effectsVolume', 'Sound effects']] as const).map(([enabled, volume, label]) =>
      <fieldset key={enabled}>
        <label><input type="checkbox" checked={preferences[enabled]}
          onChange={(event) => change({ [enabled]: event.target.checked })} /> {label}</label>
        <label>{label} volume <span aria-hidden="true">{Math.round(preferences[volume] * 100)}%</span>
          <input type="range" min={0} max={100} value={Math.round(preferences[volume] * 100)}
            aria-valuetext={`${Math.round(preferences[volume] * 100)} percent`}
            onChange={(event) => change({ [volume]: event.target.valueAsNumber / 100 })} />
        </label>
      </fieldset>)}
  </div>
}
