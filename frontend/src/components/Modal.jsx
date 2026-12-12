import { useEffect } from 'react';
import { X } from 'lucide-react';
import './Modal.css';

export default function Modal({
    isOpen,
    onClose,
    title,
    message,
    icon: Icon,
    iconBgColor = 'bg-blue-100',
    iconColor = 'text-blue-600',
    primaryButton,
    secondaryButton,
    closeOnBackdrop = true
}) {
    // Add escape key listener
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleEscape);
            return () => window.removeEventListener('keydown', handleEscape);
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleBackdropClick = (e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className="modal-backdrop"
            onClick={handleBackdropClick}
        >
            <div className="modal-container">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="modal-close-btn"
                    aria-label="Close modal"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Icon */}
                {Icon && (
                    <div className={`modal-icon ${iconBgColor}`}>
                        <Icon className={`w-6 h-6 ${iconColor}`} />
                    </div>
                )}

                {/* Title */}
                <h2 className="modal-title">{title}</h2>

                {/* Message */}
                {message && <p className="modal-message">{message}</p>}

                {/* Buttons */}
                <div className="modal-buttons">
                    {secondaryButton && (
                        <button
                            onClick={secondaryButton.onClick}
                            className="modal-btn modal-btn-secondary"
                            disabled={secondaryButton.disabled}
                        >
                            {secondaryButton.text}
                        </button>
                    )}
                    {primaryButton && (
                        <button
                            onClick={primaryButton.onClick}
                            className="modal-btn modal-btn-primary"
                            disabled={primaryButton.disabled}
                        >
                            {primaryButton.text}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
