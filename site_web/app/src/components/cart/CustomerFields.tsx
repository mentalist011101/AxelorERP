import { useCart } from '../../cart/cart-context'

// Champs facultatifs repris dans le message WhatsApp. Ils restent dans le navigateur.

const FIELD_CLASSES =
  'mt-1 h-12 w-full rounded-field border border-line-strong bg-surface px-3 text-base placeholder:text-ink-muted'

export function CustomerFields() {
  const { customerName, district, setCustomerName, setDistrict } = useCart()

  return (
    <fieldset className="mt-2 border-t border-line pt-4">
      <legend className="sr-only">Vos coordonnées (facultatif)</legend>
      <p className="text-sm text-ink-muted">Facultatif : ajoutés au message pour préparer la livraison.</p>
      <div className="mt-3 grid gap-3">
        <label className="block text-sm font-semibold">
          Votre nom
          <input
            type="text"
            autoComplete="name"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            className={FIELD_CLASSES}
          />
        </label>
        <label className="block text-sm font-semibold">
          Votre quartier
          <input
            type="text"
            autoComplete="address-level3"
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            className={FIELD_CLASSES}
          />
        </label>
      </div>
    </fieldset>
  )
}
