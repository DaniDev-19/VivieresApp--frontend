
import {
    LayoutDashboard,
    ShoppingBasket,
    Package,
    Users,
    FileText,
    Settings,
    BookType,
    ScanBarcode,
    Store,
    ShoppingBag,
    Receipt,
    Truck,
    Megaphone,
    HelpCircle,
    Wallet,
    HandCoins,
    DollarSign,
    LucideIcon
} from "lucide-react";

export type UserRole = 'admin' | 'worker' | 'inventory_manager' | 'delivery';

export interface NavItem {
    name: string;
    href: string;
    icon: LucideIcon;
    roles: UserRole[];
}

export const ROLE_PERMISSIONS: NavItem[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ['admin'] },
    { name: "POS (Venta)", href: "/pos", icon: ScanBarcode, roles: ['admin', 'worker'] },
    { name: "Caja (Turnos)", href: "/cash-register", icon: Wallet, roles: ['admin', 'worker'] },
    { name: "Ventas", href: "/sales", icon: Receipt, roles: ['admin', 'worker'] },
    { name: "Cuentas por Cobrar", href: "/credits", icon: HandCoins, roles: ['admin', 'worker'] },
    { name: "Clientes", href: "/customers", icon: Users, roles: ['admin', 'worker'] },
    { name: "Campañas", href: "/campaigns", icon: Megaphone, roles: ['admin', 'worker'] },
    { name: "Inventario", href: "/inventory", icon: Package, roles: ['admin', 'worker', 'inventory_manager'] },
    { name: "Compras", href: "/purchases", icon: ShoppingBasket, roles: ['admin', 'inventory_manager'] },
    { name: "Gastos", href: "/expenses", icon: DollarSign, roles: ['admin'] },
    { name: "Pedidos Web", href: "/web-orders", icon: ShoppingBag, roles: ['admin', 'delivery'] },
    { name: "Envíos (Delivery)", href: "/deliveries", icon: Truck, roles: ['admin', 'worker', 'delivery'] },
    { name: "Reportes", href: "/reports", icon: FileText, roles: ['admin'] },
    { name: "Facturero", href: "/sales/facturero", icon: BookType, roles: ['admin', 'worker'] },
    { name: "Configuración", href: "/settings", icon: Settings, roles: ['admin'] },
    { name: "Centro de Ayuda", href: "/help", icon: HelpCircle, roles: ['admin', 'worker', 'inventory_manager', 'delivery'] },
    { name: "Tienda (Vista Cliente)", href: "/", icon: Store, roles: ['admin', 'worker'] },
];
