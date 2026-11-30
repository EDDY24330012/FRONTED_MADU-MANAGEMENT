import { RotateCcw } from 'lucide-react'

export default function CancelButton({
  onClick,
  disabled = false,
  variant = 'footer',
  showIcon = false,
}) {
  const className = variant === 'heading' ? 'heading-cancel-button' : 'cancel-button'

  return (
    <button className={className} type="button" onClick={onClick} disabled={disabled}>
      {showIcon && <RotateCcw size={14} />}
      Cancelar
    </button>
  )
}
