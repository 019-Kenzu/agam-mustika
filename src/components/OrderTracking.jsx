import { Check, ChefHat, Clock, Utensils } from 'lucide-react';
import { ORDER_STATUS_STEPS } from '../services/orderService';

export default function OrderTracking({ order, onAdvanceDemo }) {
  const currentStep = order.statusIndex ?? 0;

  return (
    <div className="bg-[#FFFCF6] border border-[#E4DED2] p-6 sm:p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E4DED2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F]">
            Live Order Status
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#174B38] mt-1">
            {ORDER_STATUS_STEPS[currentStep]?.label}
          </h2>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#EDE2CC] text-[#174B38] text-xs font-semibold uppercase tracking-wider">
          <Utensils className="w-3.5 h-3.5" />
          <span>Table No. {order.tableNumber}</span>
        </div>
      </div>

      {/* 6-Step Progress Timeline */}
      <ol className="space-y-0">
        {ORDER_STATUS_STEPS.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLast = index === ORDER_STATUS_STEPS.length - 1;

          return (
            <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[15px] top-8 bottom-0 w-px ${
                    isCompleted ? 'bg-[#174B38]' : 'bg-[#E4DED2]'
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-8 h-8 shrink-0 flex items-center justify-center border text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'bg-[#174B38] border-[#174B38] text-[#FFFCF6]'
                    : isCurrent
                      ? 'bg-[#EDE2CC] border-[#174B38] text-[#174B38]'
                      : 'bg-[#FFFCF6] border-[#E4DED2] text-[#77766F]'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : isCurrent ? (
                  <Clock className="w-4 h-4" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>

              <div className="pt-1">
                <p
                  className={`text-sm sm:text-base font-semibold ${
                    isCompleted || isCurrent ? 'text-[#252923]' : 'text-[#77766F]'
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-xs sm:text-sm text-[#77766F] mt-0.5">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>

    </div>
  );
}
