import { useId } from "react";
import { Link } from "react-router";

function LogoTile() {
  const gradient = useId();
  return (
    <svg className="logo" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
      <defs>
        <radialGradient id={gradient} cx="1" cy="0" r="1">
          <stop offset="0" stopColor="#E44857" />
          <stop offset="0.504" stopColor="#C711E1" />
          <stop offset="1" stopColor="#7F52FF" />
        </radialGradient>
      </defs>
      <rect className="logo-tile" width="36" height="36" rx="8" />
      <path
        transform="translate(8 8) scale(0.83333)"
        d="M22 22H2V2H22L12 12L22 22Z"
        fill={`url(#${gradient})`}
      />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      className={className ? `brand ${className}` : "brand"}
      to="/"
      aria-label="Android254, home"
    >
      <LogoTile />
      <span>
        <span className="brand-name">Android254</span>
        <span className="overline brand-tagline">Android · Kotlin · Kenya</span>
      </span>
    </Link>
  );
}
