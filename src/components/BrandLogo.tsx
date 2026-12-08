interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export default function BrandLogo({
  variant = "light",
  size = "sm",
  showText = true,
}: BrandLogoProps) {
  const imgSize =
    size === "lg" ? "h-16 w-auto" : size === "md" ? "h-12 w-auto" : "h-10 w-auto";

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={
          variant === "dark"
            ? "overflow-hidden rounded-xl bg-white px-2 py-1 shadow-sm"
            : "overflow-hidden rounded-lg bg-white"
        }
      >
        <img
          src="/images/alert-ride-logo.jpg"
          alt="AlertRide — Scan • Connect • Get Help"
          className={`${imgSize} object-contain`}
        />
      </div>
      {showText && (
        <div className="leading-tight">
          <span
            className={`block text-base font-extrabold tracking-tight ${
              variant === "dark" ? "text-white" : "text-[#0B1F3A]"
            }`}
          >
            Alert
            <span className={variant === "dark" ? "text-red-400" : "text-red-600"}>Ride</span>
          </span>
          <span
            className={`block text-[10px] font-semibold tracking-wide ${
              variant === "dark" ? "text-slate-300" : "text-slate-600"
            }`}
          >
            Scan • Connect • Get Help
          </span>
        </div>
      )}
    </div>
  );
}
