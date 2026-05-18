import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check } from 'lucide-react';

interface QRCodeModalProps {
  roomId: string;
  code: string;
  onClose: () => void;
}

export default function QRCodeModal({ roomId, code, onClose }: QRCodeModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/rooms/${roomId}/qrcode`)
      .then((res) => res.blob())
      .then((blob) => {
        setQrUrl(URL.createObjectURL(blob));
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [roomId]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="card-industrial p-6 max-w-sm w-full mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-primary">房间二维码</h3>
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
              <X size={20} className="text-industrial-muted" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4">
            {loading ? (
              <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : qrUrl ? (
              <img src={qrUrl} alt="QR Code" className="w-48 h-48 rounded-lg" />
            ) : (
              <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center text-industrial-muted text-sm">
                二维码加载失败
              </div>
            )}

            <div className="flex items-center gap-3 bg-primary-50 px-4 py-3 rounded-lg">
              <span className="text-sm text-industrial-muted">房间号</span>
              <span className="text-2xl font-bold text-primary tracking-widest">{code}</span>
              <button
                onClick={handleCopyCode}
                className="p-1.5 hover:bg-primary-100 rounded transition-colors"
              >
                {copied ? (
                  <Check size={16} className="text-green-600" />
                ) : (
                  <Copy size={16} className="text-primary" />
                )}
              </button>
            </div>

            <p className="text-sm text-industrial-muted text-center">
              扫描二维码或输入房间号加入游戏
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
