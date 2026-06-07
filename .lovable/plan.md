Implement a comprehensive PDV (Point of Sale) module that acts as the source of truth for all sales operations.

### Frontend Enhancements
- **Barcode Scanner**: Simulated barcode search by SKU/Code using a dedicated dialog.
- **Variant Grid**: Replace simple list selection with a visual grid for color x size variants.
- **Role-based Discounts**: Implement server-side role check (Seller: 5%, Manager: 10%, Admin: Unlimited) to validate discounts.
- **Customer Integration**:
    - Quick inline customer registration.
    - Display wallet balance and loyalty points upon selection.
- **Advanced Payments**:
    - Mixed payment support (e.g., Cash + Pix).
    - Automatic calculation of card machine fees based on the `financeiro_taxas_maquininhas` table.
    - Change calculation for cash payments.
    - PIX QR Code simulation.
- **Upsell System**: Display "frequently bought together" suggestions when adding items.
- **WhatsApp Receipts**: Option to send sale confirmation via WhatsApp.

### Backend/RPC Updates
- **Atomic `finalizar_venda`**: Enhance the existing RPC to handle:
    - Wallet credit deduction.
    - Crediário (Installments) generation.
    - Precise tax recording.
    - Loyalty point accumulation.

### Technical Details
- Use `lucide-react` for iconography.
- Implement state management for the complex "Mixed Payments" flow.
- Ensure all operations are wrapped in the `finalizar_venda` RPC to maintain data integrity.
