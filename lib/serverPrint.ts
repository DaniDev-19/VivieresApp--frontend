import api from "@/lib/api";
import { toast } from "sonner";

/**
 * Envía un archivo PDF generado en el navegador directamente a la cola de impresión
 * del PC servidor (útil desde teléfonos o laptops conectados por WiFi).
 */
export async function printPdfOnServer(pdfBlob: Blob, filename: string): Promise<void> {
    const toastId = toast.loading("Enviando ticket a la impresora del servidor...");
    try {
        const formData = new FormData();
        formData.append("file", pdfBlob, filename);
        const { data } = await api.post("/print/server-print", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success(data?.message || "Enviado a la impresora del servidor", { id: toastId });
    } catch (err: any) {
        const detail = err?.response?.data?.detail || "No se pudo imprimir en el servidor";
        toast.error(detail, { id: toastId });
    }
}
