import { Check } from 'lucide-react'

export default function ConfirmButton({
  operation,
  onClick,
  disabled = false,
  variant = 'footer',
}) {
  const className = variant === 'heading' ? 'heading-save-button' : 'submit-button'

  return (
    <button className={className} type="button" onClick={onClick} disabled={disabled}>
      <Check size={variant === 'heading' ? 15 : 16} />
      Confirmar y Guardar {operation}
    </button>
  )
}
