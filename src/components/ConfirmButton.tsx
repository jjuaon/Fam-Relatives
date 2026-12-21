"use client";

/** A submit button that asks "are you sure?" first; cancelling stops the form from being sent. */
export default function ConfirmButton({
  message,
  className,
  disabled,
  ariaLabel,
  children,
}: {
  message: string;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-label={ariaLabel}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
