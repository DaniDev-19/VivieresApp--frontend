/**
 * Helpers de formato fiscal en Bolívares (Bs.) para tickets SENIAT.
 * Garantiza exactamente 2 decimales y elimina cualquier monto en divisas.
 */

export function formatBs(amount: number): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    return `Bs. ${new Intl.NumberFormat("es-VE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safe)}`;
}

export function formatBsNumber(amount: number): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    return new Intl.NumberFormat("es-VE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(safe);
}

/**
 * Convierte un pago a Bolívares para mostrarlo en el ticket.
 * Si el pago ya fue en VES, usa su monto directo.
 * Si fue en otra moneda, usa amount_usd_equivalent (o amount) multiplicado por la tasa efectiva.
 */
export function getPaymentAmountBs(
    payment: {
        amount: number;
        currency?: string;
        exchange_rate?: number;
        amount_usd_equivalent?: number | null;
    },
    effectiveRate: number
): number {
    if (payment.currency === "VES") {
        return payment.amount;
    }
    const usdAmount =
        payment.amount_usd_equivalent !== undefined && payment.amount_usd_equivalent !== null
            ? payment.amount_usd_equivalent
            : payment.amount;
    const rate =
        payment.exchange_rate && payment.exchange_rate > 1
            ? payment.exchange_rate
            : effectiveRate;
    return usdAmount * rate;
}
