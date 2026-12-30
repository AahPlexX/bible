import { DEFAULT_SETTINGS, updateSettings, useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Range, Toggle } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { Sheet } from '../../ui/Sheet'
import { FONTS } from '../reader/ReaderPage'
import { Profiles } from './Profiles'

/** A side sheet that leaves the text visible, so each change previews live. */
export function DisplayPanel() {
  const settings = useSettings()

  return (
    <Sheet
      title="Text and appearance"
      placement="side"
      modal={false}
      onClose={() => useUi.getState().openDialog(null)}
    >
      <div className="space-y-5">
        {/* Styled as the reader styles the text, so the sliders show their effect here. */}
        <p
          className={cx('rounded-lg bg-sunken p-3', FONTS[settings.font])}
          style={{
            fontSize: `${settings.fontSize / 16}rem`,
            lineHeight: settings.lineHeight,
            maxWidth: `${settings.columnWidth}ch`,
          }}
        >
          The LORD is my shepherd; I shall not want.
          <span className="mt-1 block font-sans text-xs text-muted">Psalm 23:1, BSB</span>
        </p>
        <Choices
          label="Theme"
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'auto', label: 'Match device' },
            { value: 'light', label: 'Light' },
            { value: 'paper', label: 'Paper' },
            { value: 'dim', label: 'Dim' },
            { value: 'contrast', label: 'High contrast' },
          ]}
        />
        <Choices
          label="Typeface"
          value={settings.font}
          onChange={(font) => updateSettings({ font })}
          options={[
            { value: 'book', label: <span className="font-book">Book</span> },
            { value: 'clean', label: <span className="font-sans">Clean</span> },
            { value: 'legible', label: <span className="font-legible">Legible</span> },
          ]}
        />
        <Range
          label="Text size"
          value={settings.fontSize}
          min={14}
          max={36}
          step={1}
          format={(value) => `${value}px`}
          onChange={(fontSize) => updateSettings({ fontSize })}
        />
        <Range
          label="Line spacing"
          value={settings.lineHeight}
          min={1.3}
          max={2.4}
          step={0.05}
          format={(value) => value.toFixed(2)}
          onChange={(lineHeight) => updateSettings({ lineHeight })}
        />
        <Range
          label="Column width"
          value={settings.columnWidth}
          min={40}
          max={100}
          step={4}
          format={(value) => `${value} characters`}
          onChange={(columnWidth) => updateSettings({ columnWidth })}
        />
        <div>
          <Toggle
            label="Verse numbers"
            checked={settings.verseNumbers}
            onChange={(verseNumbers) => updateSettings({ verseNumbers })}
          />
          <Toggle
            label="Section headings"
            checked={settings.headings}
            onChange={(headings) => updateSettings({ headings })}
          />
          <Toggle
            label="Note and study markers"
            checked={settings.markers}
            onChange={(markers) => updateSettings({ markers })}
          />
          <Toggle
            label="Reflection prompts"
            checked={settings.prompts}
            onChange={(prompts) => updateSettings({ prompts })}
          />
          <Toggle
            label="Show who is speaking"
            checked={settings.speakers}
            onChange={(speakers) => updateSettings({ speakers })}
          />
          <Toggle
            label="Literary structure"
            checked={settings.structure}
            onChange={(structure) => updateSettings({ structure })}
          />
        </div>
        <Choices
          label="Pause before reading"
          value={settings.stillness}
          onChange={(stillness) => updateSettings({ stillness })}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'breath', label: 'One breath' },
            { value: 'moments', label: 'A few moments' },
          ]}
        />
        <Profiles />
        <Button
          onClick={() => {
            const { theme, font, fontSize, lineHeight, columnWidth } = DEFAULT_SETTINGS
            updateSettings({ theme, font, fontSize, lineHeight, columnWidth })
          }}
        >
          Reset appearance
        </Button>
      </div>
    </Sheet>
  )
}
