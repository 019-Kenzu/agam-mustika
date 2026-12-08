import { CheckCircle2, Clock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import qrisImg from '../assets/qris.jpeg';
import { formatIDR } from '../utils/format';

export default function PaymentSection({
  order,
  qrisSession,
  paymentStatus,
  verifying,
  onSimulateWebhook,
}) {
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [proofFile, setProofFile] = useState(null);

  useEffect(() => {
    if (!qrisSession?.expiresAt || paymentStatus === 'PAID') return;

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(qrisSession.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [qrisSession, paymentStatus]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="bg-[#FFFCF6] border border-[#E4DED2] p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E4DED2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F]">
            QRIS Payment
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#174B38] mt-1">
            {formatIDR(order.total)}
          </h2>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#EDE2CC] text-[#174B38] text-xs font-semibold">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {paymentStatus === 'PAID' ? 'Payment Verified' : `Expires in ${minutes}:${seconds}`}
          </span>
        </div>
      </div>

      {/* QRIS Display */}
      <div className="flex flex-col items-center text-center py-4 space-y-4">
        {paymentStatus === 'PAID' ? (
          <div className="py-8 flex flex-col items-center space-y-3">
            <CheckCircle2 className="w-14 h-14 text-[#174B38]" />
            <p className="font-serif text-2xl text-[#174B38]">Payment Successful</p>
            <p className="text-sm text-[#77766F]">
              Redirecting you to live order tracking...
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 sm:p-5 bg-[#FFFCF6] border-2 border-[#174B38] flex flex-col items-center space-y-3">
              <div className="w-56 sm:w-64 bg-[#F5EFE5] border border-[#E4DED2] overflow-hidden">
                <img
                  src={qrisImg}
                  alt="QRIS Agam Mustika"
                  className="w-full h-auto object-contain"
                />
              </div>
              <div className="text-xs text-[#77766F] space-y-0.5">
                <p className="font-semibold text-[#252923]">{qrisSession?.merchantName}</p>
                <p>NMID: {qrisSession?.nmid}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#77766F] max-w-sm">
              <ShieldCheck className="w-4 h-4 text-[#174B38] shrink-0" />
              <span>
                Status pembayaran akan otomatis terverifikasi setelah di-ACC oleh kasir.
              </span>
            </div>

            {/* Upload Payment Proof */}
            <div className="pt-4 w-full max-w-sm border-t border-[#E4DED2] space-y-3">
              {paymentStatus === 'WAITING_CONFIRMATION' ? (
                <div className="p-3 bg-amber-50 border border-amber-300 text-amber-800 text-xs font-medium">
                  Bukti pembayaran telah dikirim. Menunggu konfirmasi kasir...
                </div>
              ) : (
                <>
                  <p className="text-[11px] uppercase tracking-wider text-[#77766F]">
                    Upload Bukti Pembayaran QRIS
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#252923] file:mr-3 file:py-2 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#EDE2CC] file:text-[#174B38] hover:file:bg-[#E4DED2]"
                  />
                  <button
                    type="button"
                    disabled={verifying || !proofFile}
                    onClick={() => onSimulateWebhook(proofFile)}
                    className="w-full py-3 px-4 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#245B45] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                    <span>{verifying ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}</span>
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
