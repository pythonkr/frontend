export const formatPrice = (price: number) => `₩${price.toLocaleString()}`

export const formatSoldCount = (sold: number | undefined) => (sold === undefined ? '—' : sold.toLocaleString())
