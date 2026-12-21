"use client";

/** A submit button that asks "are you sure?" first; cancelling stops the form from being sent. */
export default function ConfirmButton({
  message,
  className,
  disabled,
  ariaLabel,
  title,
  children,
}: {
  message: string;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
