import { formatIDR } from '../utils/format';

export default function OrderSummary({ items, subtotal, serviceFee, total }) {
  return (
    <div className="bg-[#F5EFE5] border border-[#E4DED2] p-5 sm:p-6 space-y-4">
      <h3 className="font-serif text-xl text-[#174B38]">Order Summary</h3>

      <div className="divide-y divide-[#E4DED2]">
        {items.map((item) => (
          <div key={item.itemKey || item.id} className="py-3 flex justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-[#252923]">
                {item.quantity}x {item.name}
              </p>
              {item.selectedOption && (
                <p className="text-xs text-[#77766F]">{item.selectedOption}</p>
              )}
              {item.note && (
                <p className="text-xs text-[#174B38] italic">Note: {item.note}</p>
              )}
            </div>
            <span className="font-semibold text-[#252923] shrink-0">
              {formatIDR(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-[#E4DED2] space-y-2 text-sm">
        <div className="flex justify-between text-[#77766F]">
          <span>Subtotal</span>
          <span>{formatIDR(subtotal)}</span>
        </div>
        <div className="flex justify-between text-[#77766F]">
          <span>Service Charge (5%)</span>
          <span>{formatIDR(serviceFee)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold text-[#252923] pt-2 border-t border-[#E4DED2]">
          <span>Total Payment</span>
          <span className="text-[#174B38]">{formatIDR(total)}</span>
        </div>
      </div>
    </div>
  );
}
