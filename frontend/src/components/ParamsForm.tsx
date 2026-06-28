import type { JobParams } from '../lib/types'

interface Props {
  params: Partial<JobParams>
  onChange: (params: Partial<JobParams>) => void
}

interface FieldDef {
  key: keyof JobParams
  label: string
  placeholder: string
  required: boolean
}

const REQUIRED_FIELDS: FieldDef[] = [
  { key: 'course',    label: 'Course',    placeholder: 'AP Calculus AB',      required: true },
  { key: 'hw_number', label: 'Assignment', placeholder: 'Homework 3',          required: true },
  { key: 'topic',     label: 'Topic',     placeholder: 'Limits & Continuity', required: true },
]

const OPTIONAL_FIELDS: FieldDef[] = [
  { key: 'instructor',   label: 'Instructor (optional)',   placeholder: 'Mrs. Ramirez',          required: false },
  { key: 'term',         label: 'Term (optional)',         placeholder: 'Fall 2026',             required: false },
  { key: 'student_name', label: 'Student Name (optional)', placeholder: 'Kieran',                required: false },
  { key: 'textbook',     label: 'Textbook (optional)',     placeholder: 'Stewart, Calculus: ET', required: false },
  { key: 'sections',     label: 'Sections (optional)',     placeholder: '§1.1–1.8, 2.5',        required: false },
]

export default function ParamsForm({ params, onChange }: Props) {
  function set(key: keyof JobParams, value: string) {
    onChange({ ...params, [key]: value })
  }

  return (
    <div className="space-y-5">
      {/* Required fields grid */}
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Assignment Details
        </p>
        <div className="grid grid-cols-2 gap-3">
          {REQUIRED_FIELDS.map(({ key, label, placeholder }) => (
            <div key={key} className={key === 'topic' ? 'col-span-2' : ''}>
              <label className="label">{label}</label>
              <input
                type="text"
                className="input-field"
                placeholder={placeholder}
                value={params[key] ?? ''}
                onChange={(e) => set(key, e.target.value)}
                required
              />
            </div>
          ))}
        </div>
      </div>

      {/* Optional fields */}
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Optional
        </p>
        <div className="grid grid-cols-2 gap-3">
          {OPTIONAL_FIELDS.map(({ key, label, placeholder }) => (
            <div key={key} className={key === 'sections' ? 'col-span-2' : ''}>
              <label className="label">{label}</label>
              <input
                type="text"
                className="input-field"
                placeholder={placeholder}
                value={params[key] ?? ''}
                onChange={(e) => set(key, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
