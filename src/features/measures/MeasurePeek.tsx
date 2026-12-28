import { updateSettings, useSettings } from '../../state/settings'
import { Choices, Peek } from '../../ui/controls'
import { explain, type FoundMeasure } from './measures'

export function MeasurePeek({ found, label }: { found: FoundMeasure; label: string }) {
  const { units } = useSettings()
  const { value, comparison } = explain(found, units)

  return (
    <Peek
      label={`Modern equivalent of ${label}`}
      trigger={
        <button
          type="button"
          className="inline underline decoration-muted decoration-double underline-offset-4"
          onClick={(event) => event.stopPropagation()}
        >
          {label}
        </button>
      }
    >
      <p className="text-muted">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
      <p className="mb-2">{comparison}</p>
      <p className="mb-3 text-xs text-muted">
        {found.unit.about} Ancient measures are approximate.
      </p>
      <Choices
        label="Show in"
        value={units}
        onChange={(next) => updateSettings({ units: next })}
        options={[
          { value: 'metric', label: 'Metric' },
          { value: 'us', label: 'US' },
          { value: 'imperial', label: 'Imperial' },
        ]}
      />
    </Peek>
  )
}
