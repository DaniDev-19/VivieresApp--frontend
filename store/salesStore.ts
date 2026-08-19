import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PriceType = 'normal' | 'offer';

export interface CartItem {
    product_id: number;
    barcode: string;
    name: string;
    price: number; // Unit price activo (USD)
    price_usd: number; // Precio normal
    offer_price_usd?: number | null;
    priceType: PriceType;
    quantity: number;
    stock_quantity?: number;
    tax_rate: number;
    profit_margin: number;
    priceBasis?: 'USD' | 'BCV' | 'USDT' | 'COP';
}

export interface ExchangeRates {
    BCV: number;
    USDT: number;
    COP: number;
}

export interface AddToCartResult {
    success: boolean;
    quantity: number;
    maxStock?: number;
    reason?: 'max_stock_reached' | 'out_of_stock';
}

export interface UpdateQuantityResult {
    success: boolean;
    quantity: number;
    maxStock?: number;
    reason?: 'max_stock_reached' | 'not_found';
}

interface SalesState {
    cart: CartItem[];
    rates: ExchangeRates;
    displayCurrency: 'USD' | 'BCV' | 'USDT' | 'COP';
    deliveryUSD: number;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    addToCart: (product: any, priceType?: PriceType) => AddToCartResult;
    removeFromCart: (productId: number) => void;
    updateQuantity: (productId: number, quantity: number, maxStock?: number) => UpdateQuantityResult;
    updateItemBasis: (productId: number, basis: CartItem['priceBasis']) => void;
    updateItemPriceType: (productId: number, priceType: PriceType) => void;
    clearCart: () => void;

    setRates: (rates: ExchangeRates) => void;
    setDisplayCurrency: (currency: SalesState['displayCurrency']) => void;
    setDeliveryUSD: (amount: number) => void;

    // Computed
    totalUSD: () => number;
    totalTax: () => number;
    totalConverted: () => number;
    totalItems: () => number;
}

export const useSalesStore = create<SalesState>()(
    persist(
        (set, get) => ({
            cart: [],
            rates: { BCV: 0, USDT: 0, COP: 0 },
            displayCurrency: 'USD',
            deliveryUSD: 0,

            addToCart: (product, priceType = 'normal') => {
                const { cart, displayCurrency } = get();
                const maxStock = Number(product.stock_quantity ?? 0);
                const existing = cart.find((item) => item.product_id === product.id);
                const currentQty = existing ? existing.quantity : 0;

                if (maxStock <= 0) {
                    return { success: false, quantity: 0, maxStock: 0, reason: 'out_of_stock' };
                }

                if (currentQty + 1 > maxStock) {
                    return { success: false, quantity: currentQty, maxStock, reason: 'max_stock_reached' };
                }

                const resolvedType: PriceType =
                    priceType === 'offer' && product.offer_price_usd != null && product.offer_price_usd > 0
                        ? 'offer'
                        : 'normal';
                const unitPrice =
                    resolvedType === 'offer'
                        ? Number(product.offer_price_usd)
                        : Number(product.price_usd);

                if (existing) {
                    const newQty = existing.quantity + 1;
                    set({
                        cart: cart.map((item) =>
                            item.product_id === product.id
                                ? {
                                    ...item,
                                    quantity: newQty,
                                    stock_quantity: maxStock,
                                    priceType: resolvedType,
                                    price: unitPrice,
                                    offer_price_usd: product.offer_price_usd ?? null,
                                    price_usd: Number(product.price_usd),
                                }
                                : item
                        ),
                    });
                    return { success: true, quantity: newQty, maxStock };
                } else {
                    set({
                        cart: [
                            ...cart,
                            {
                                product_id: product.id,
                                barcode: product.barcode,
                                name: product.name,
                                price: unitPrice,
                                price_usd: Number(product.price_usd),
                                offer_price_usd: product.offer_price_usd ?? null,
                                priceType: resolvedType,
                                quantity: 1,
                                stock_quantity: maxStock,
                                tax_rate: product.tax_rate ?? 0,
                                profit_margin: product.profit_margin,
                                priceBasis: displayCurrency === 'USD' ? 'USD' : (displayCurrency as any),
                            },
                        ],
                    });
                    return { success: true, quantity: 1, maxStock };
                }
            },

            removeFromCart: (productId) => {
                set({ cart: get().cart.filter((item) => item.product_id !== productId) });
            },

            updateQuantity: (productId, quantity, maxStock) => {
                const { cart } = get();
                const item = cart.find((i) => i.product_id === productId);
                if (!item) return { success: false, quantity: 0, reason: 'not_found' };

                if (quantity <= 0) {
                    get().removeFromCart(productId);
                    return { success: true, quantity: 0 };
                }

                const limit = maxStock ?? item.stock_quantity ?? Infinity;
                if (quantity > limit) {
                    set({
                        cart: cart.map((i) =>
                            i.product_id === productId ? { ...i, quantity: limit } : i
                        ),
                    });
                    return { success: false, quantity: limit, maxStock: limit, reason: 'max_stock_reached' };
                }

                set({
                    cart: cart.map((i) =>
                        i.product_id === productId ? { ...i, quantity } : i
                    ),
                });
                return { success: true, quantity };
            },

            updateItemBasis: (productId, basis) => {
                set({
                    cart: get().cart.map((item) =>
                        item.product_id === productId ? { ...item, priceBasis: basis } : item
                    ),
                });
            },

            updateItemPriceType: (productId, priceType) => {
                set({
                    cart: get().cart.map((item) => {
                        if (item.product_id !== productId) return item;
                        if (priceType === 'offer' && (item.offer_price_usd == null || item.offer_price_usd <= 0)) {
                            return item;
                        }
                        return {
                            ...item,
                            priceType,
                            price: priceType === 'offer' ? Number(item.offer_price_usd) : item.price_usd,
                        };
                    }),
                });
            },

            clearCart: () => set({ cart: [] }),

            setRates: (rates) => set({ rates }),
            setDisplayCurrency: (displayCurrency) => set({ displayCurrency }),
            setDeliveryUSD: (deliveryUSD) => set({ deliveryUSD: Number(deliveryUSD) || 0 }),

            // Total en USD (sin IVA)
            totalUSD: () => {
                const state = get();
                return state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
            },

            // Total de IVA
            totalTax: () => {
                const state = get();
                return state.cart.reduce((sum, item) => {
                    const itemSubtotal = item.price * item.quantity;
                    const itemTax = itemSubtotal * (item.tax_rate || 0);
                    return sum + itemTax;
                }, 0);
            },

            // Total convertido a la moneda de visualización (incluyendo IVA y Delivery)
            totalConverted: () => {
                const { displayCurrency, rates, deliveryUSD } = get();
                const totalUSD = get().totalUSD() + get().totalTax() + deliveryUSD;

                if (displayCurrency === 'USD') return totalUSD;

                const rate = rates[displayCurrency as keyof ExchangeRates] || 1;
                return Number((totalUSD * rate).toFixed(2));
            },

            totalItems: () => {
                return get().cart.reduce((total, item) => total + item.quantity, 0);
            }
        }),
        {
            name: 'sales-storage',
        }
    )
);
