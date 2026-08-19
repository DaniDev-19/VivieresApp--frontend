import { useState, useMemo } from "react";
import { Eye, ImageIcon, Package, Plus, ShoppingCart, Tag } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { Product } from "@/types";
import { CartItem } from "@/store/salesStore";

interface PosProductListProps {
    products: Product[];
    isLoading?: boolean;
    cartItems?: CartItem[];
    onAdd: (product: Product, priceType: "normal" | "offer") => void;
    onViewDetail: (product: Product) => void;
}

export function PosProductList({
    products,
    isLoading,
    cartItems = [],
    onAdd,
    onViewDetail,
}: PosProductListProps) {
    const [imageProduct, setImageProduct] = useState<Product | null>(null);

    const cartMap = useMemo(() => {
        const map = new Map<number, number>();
        cartItems.forEach((item) => {
            map.set(item.product_id, item.quantity);
        });
        return map;
    }, [cartItems]);

    if (isLoading) {
        return (
            <div className="flex h-32 items-center justify-center text-sm text-gray-500">
                Cargando productos...
            </div>
        );
    }

    if (products.length === 0) {
        return null;
    }

    return (
        <>
            <table className="w-full min-w-0 table-fixed text-left text-sm">
                <thead className="sticky top-0 z-10 bg-gray-50 text-[10px] uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400 sm:text-xs">
                    <tr>
                        <th className="w-[40%] px-2 py-2 font-semibold sm:px-3 sm:py-2.5 sm:w-[38%]">
                            Producto
                        </th>
                        <th className="hidden w-[18%] px-2 py-2 font-semibold xl:table-cell xl:px-3">
                            Categoría
                        </th>
                        <th className="w-[22%] px-2 py-2 font-semibold sm:w-[20%] sm:px-3">
                            Precio
                        </th>
                        <th className="w-[10%] px-1 py-2 text-center font-semibold sm:px-2">
                            Stock
                        </th>
                        <th className="w-[28%] px-1 py-2 text-right font-semibold sm:w-[22%] sm:px-2">
                            <span className="sr-only">Acciones</span>
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {products.map((product) => {
                        const hasOffer =
                            product.offer_price_usd != null && product.offer_price_usd > 0;
                        const productId = product.id ?? 0;
                        const cartQty = cartMap.get(productId) || 0;
                        const isInCart = cartQty > 0;
                        const isMaxStock = cartQty >= product.stock_quantity;

                        return (
                            <tr
                                key={product.id}
                                title={
                                    isMaxStock
                                        ? `${product.name} (Stock máximo en carrito)`
                                        : product.name
                                }
                                onClick={() => onAdd(product, "normal")}
                                className={`group cursor-pointer transition-all duration-150 ${
                                    isInCart
                                        ? "bg-indigo-50/90 dark:bg-indigo-950/40 shadow-xs ring-1 ring-indigo-500/20 border-l-4 border-l-indigo-600 dark:border-l-indigo-500"
                                        : "hover:bg-indigo-50/60 dark:hover:bg-indigo-900/10 border-l-4 border-l-transparent"
                                }`}
                            >
                                <td className="px-2 py-2 sm:px-3 sm:py-2.5">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <div className={`hidden h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors sm:flex ${
                                            isInCart 
                                                ? "bg-indigo-600 text-white dark:bg-indigo-500" 
                                                : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                                        }`}>
                                            {isInCart ? (
                                                <ShoppingCart className="h-3.5 w-3.5" />
                                            ) : (
                                                <Package className="h-3.5 w-3.5" />
                                            )}
                                        </div>
                                        <div className="min-w-0 overflow-hidden">
                                            <p className={`wrap-break-words text-xs font-medium sm:text-sm ${
                                                isInCart 
                                                    ? "font-semibold text-indigo-950 dark:text-indigo-100" 
                                                    : "text-gray-900 dark:text-white"
                                            }`}>
                                                {product.name}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                <p className="truncate text-[12px] text-gray-400 font-mono">
                                                    {product.barcode}
                                                </p>
                                                {isInCart && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs dark:bg-indigo-500">
                                                        <ShoppingCart className="h-2.5 w-2.5" />
                                                        <span>{cartQty} en carrito</span>
                                                    </span>
                                                )}
                                                {isMaxStock && (
                                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                        Stock Máx. ({product.stock_quantity})
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td className="hidden truncate px-2 py-2 text-xs text-gray-500 xl:table-cell xl:px-3 dark:text-gray-400">
                                    {product.category?.name || "—"}
                                </td>
                                <td className="px-2 py-2 sm:px-3 sm:py-2.5">
                                    <div className="min-w-0">
                                        <span className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 sm:text-sm">
                                            ${Number(product.price_usd).toFixed(2)}
                                        </span>
                                        {hasOffer && (
                                            <span className="block truncate text-[14px] font-semibold text-orange-600 dark:text-orange-400">
                                                ${Number(product.offer_price_usd).toFixed(2)}
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-1 py-2 text-center text-xs font-medium sm:px-2">
                                    <span className={isMaxStock ? "font-bold text-amber-600 dark:text-amber-400" : "text-gray-700 dark:text-gray-300"}>
                                        {product.stock_quantity}
                                    </span>
                                    {isInCart && (
                                        <span className="block text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                                            ({product.stock_quantity - cartQty} disp.)
                                        </span>
                                    )}
                                </td>
                                <td className="px-1 py-2 sm:px-2">
                                    <div
                                        className="flex items-center justify-end gap-0.5"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {product.image_url && (
                                            <button
                                                type="button"
                                                onClick={() => setImageProduct(product)}
                                                className="cursor-pointer rounded-md bg-indigo-600 p-1.5 text-white hover:bg-indigo-700 transition-all"
                                                title="Ver imagen"
                                            >
                                                <ImageIcon className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => onViewDetail(product)}
                                            className="cursor-pointer rounded-md bg-indigo-600 p-1.5 text-white hover:bg-indigo-700 transition-all"
                                            title="Ver detalle"
                                        >
                                            <Eye className="h-3.5 w-3.5" />
                                        </button>
                                        {hasOffer && (
                                            <button
                                                type="button"
                                                onClick={() => onAdd(product, "offer")}
                                                className={`cursor-pointer rounded-md p-1.5 text-white transition-all ${
                                                    isMaxStock
                                                        ? "bg-orange-400 opacity-60 dark:bg-orange-700"
                                                        : "bg-orange-600 hover:bg-orange-700"
                                                }`}
                                                title={isMaxStock ? "Stock máximo alcanzado" : "Agregar en oferta"}
                                            >
                                                <Tag className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => onAdd(product, "normal")}
                                            className={`cursor-pointer rounded-md p-1.5 text-white transition-all ${
                                                isMaxStock
                                                    ? "bg-gray-400 opacity-60 dark:bg-gray-600"
                                                    : "bg-indigo-600 hover:bg-indigo-700"
                                            }`}
                                            title={isMaxStock ? "Stock máximo alcanzado" : "Agregar al carrito"}
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {imageProduct?.image_url && (
                <div
                    className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                    onClick={() => setImageProduct(null)}
                >
                    <div
                        className="relative max-h-[85vh] max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={getImageUrl(imageProduct.image_url)!}
                            alt={imageProduct.name}
                            className="max-h-[80vh] w-full object-contain"
                        />
                        <p className="truncate px-4 py-2 text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                            {imageProduct.name}
                        </p>
                    </div>
                </div>
            )}
        </>
    );
}
