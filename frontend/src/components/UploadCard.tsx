import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { FileText, Image, UploadCloud, X } from 'lucide-react'

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
}

function fileIcon(file: File) {
  if (file.type.startsWith('image/')) return <Image className="w-5 h-5 text-brand-600" />
  return <FileText className="w-5 h-5 text-brand-600" />
}

function fileTypeLabel(file: File) {
  if (file.type === 'image/png') return 'PNG'
  if (file.type === 'image/jpeg') return 'JPEG'
  return 'PDF'
}

interface SingleProps {
  file: File | null
  onChange: (file: File | null) => void
  label?: string
  hint?: string
}

export function UploadZone({ file, onChange, label = 'Drop file here', hint = 'PDF, PNG, or JPEG · max 20 MB' }: SingleProps) {
  const [dragOver, setDragOver] = useState(false)

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) onChange(accepted[0])
    setDragOver(false)
  }, [onChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxFiles: 1,
    onDragEnter: () => setDragOver(true),
    onDragLeave: () => setDragOver(false),
  })

  if (file) {
    return (
      <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-brand-300 bg-brand-50">
        <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
          {fileIcon(file)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-brand-900 truncate">{file.name}</p>
          <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB · {fileTypeLabel(file)}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="p-1 text-slate-400 hover:text-red-500 rounded-md hover:bg-red-50 transition-colors"
          title="Remove file"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return (
    <div
      {...getRootProps()}
      className={`
        relative cursor-pointer rounded-xl border-2 border-dashed p-8
        flex flex-col items-center justify-center gap-3
        transition-all duration-200
        ${isDragActive || dragOver
          ? 'border-brand-400 bg-brand-50'
          : 'border-slate-300 bg-slate-50 hover:border-brand-300 hover:bg-blue-50/40'
        }
      `}
    >
      <input {...getInputProps()} />
      <div className={`
        w-12 h-12 rounded-2xl flex items-center justify-center transition-colors duration-200
        ${isDragActive ? 'bg-brand-100' : 'bg-white border border-slate-200 shadow-sm'}
      `}>
        <UploadCloud className={`w-6 h-6 transition-colors duration-200 ${isDragActive ? 'text-brand-600' : 'text-slate-400'}`} />
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-brand-900">
          {isDragActive ? 'Drop it here' : label}
        </p>
        <p className="text-xs text-slate-500 mt-1">or click to browse · {hint}</p>
      </div>
      <div className="absolute inset-0 pointer-events-none flex items-center justify-between px-6 opacity-[0.04] select-none">
        <span className="text-5xl font-bold font-mono text-brand-900">∫</span>
        <span className="text-5xl font-bold font-mono text-brand-900">∑</span>
      </div>
    </div>
  )
}

// Legacy default export for backwards compat
export default function UploadCard({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  return <UploadZone file={file} onChange={onChange} />
}
