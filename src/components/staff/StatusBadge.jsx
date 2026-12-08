const STATUS_STYLES = {
  PENDING: 'bg-[#EDE2CC] text-[#77766F]',
  WAITING_PAYMENT: 'bg-[#EDE2CC] text-[#77766F]',
  WAITING_CONFIRMATION: 'bg-amber-100 text-amber-800',
  PAID: 'bg-[#174B38]/15 text-[#174B38]',
  QUEUED: 'bg-sky-100 text-sky-800',
  PROCESSING: 'bg-amber-100 text-amber-800',
  READY: 'bg-[#174B38] text-[#FFFCF6]',
  DELIVERED: 'bg-[#245B45]/15 text-[#245B45]',
  REJECTED: 'bg-[#F04438]/15 text-[#F04438]',
  CANCELLED: 'bg-[#F04438]/15 text-[#F04438]',
  OPEN: 'bg-[#F04438]/15 text-[#F04438]',
  RESOLVED: 'bg-[#174B38]/15 text-[#174B38]',
  active: 'bg-[#174B38]/15 text-[#174B38]',
  inactive: 'bg-[#EDE2CC] text-[#77766F]',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-[#EDE2CC] text-[#252923]';
  return (
    <span className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${style}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}
